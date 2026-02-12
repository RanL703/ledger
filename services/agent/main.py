"""
Ledger — Agent Runtime FastAPI Server

Endpoints:
  POST /agent/price    — Get a price quote for a task
  POST /agent/execute  — Execute a task (async)
  GET  /agent/status   — Check task status
  POST /agent/proof    — (internal) Generate and submit proof
  GET  /proofs/{file}  — Serve proof artifacts
  POST /agent/poll     — Poll blockchain for new tasks and auto-process
"""
import asyncio
import hashlib
import json
import traceback
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

import config
import agent_engine

app = FastAPI(title="Ledger Agent Runtime", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory task tracking
task_store: dict[int, dict] = {}


# ── Models ──────────────────────────────────────────────────────

class PriceRequest(BaseModel):
    task_id: int
    prompt: str
    budget: int = 0
    deadline: int = 0
    agent_id: int = 0


class ExecuteRequest(BaseModel):
    task_id: int
    prompt: str
    agent_id: int = 0
    tools_allowed: list[str] = []
    constraints: dict = {}


class ProofRequest(BaseModel):
    task_id: int
    result: str = ""
    attachments: list[str] = []


# ── Endpoints ───────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok", "agent_id": config.AGENT_ID}


@app.post("/agent/price")
async def get_price(req: PriceRequest):
    """Return a price quote for the given task."""
    estimate = agent_engine.estimate_price(req.prompt, req.budget)
    return {
        "task_id": req.task_id,
        "quote": estimate["quote"],
        "currency": estimate["currency"],
        "rationale": estimate["rationale"],
        "expires_at": 0,
    }


@app.post("/agent/execute")
async def execute_task(req: ExecuteRequest):
    """
    Execute a task. This:
    1. Accepts the task on-chain
    2. Runs the agent engine
    3. Submits proof on-chain
    All in the background so the HTTP call returns immediately.
    """
    task_store[req.task_id] = {
        "status": "ACCEPTED",
        "progress": 0,
        "logs": [],
        "result_uri": None,
        "error": None,
    }

    # Run execution in background
    asyncio.create_task(_run_task(req.task_id, req.prompt, req.agent_id))

    return {"run_id": f"run-{req.task_id}", "status": "ACCEPTED"}


@app.get("/agent/status")
async def get_status(task_id: int = 0):
    """Check the status of a running task."""
    if task_id not in task_store:
        # Try to get from chain
        try:
            import chain
            task = chain.get_task(task_id)
            status_map = {
                0: "CREATED", 1: "ACCEPTED", 2: "IN_PROGRESS",
                3: "SUBMITTED", 4: "VERIFIED", 5: "PAID", 6: "REFUNDED"
            }
            return {
                "task_id": task_id,
                "status": status_map.get(task[10], "UNKNOWN"),
                "progress": 100 if task[10] >= 3 else 0,
                "logs": [],
                "result_uri": task[8] if task[8] else None,
            }
        except Exception:
            raise HTTPException(status_code=404, detail="Task not found")

    entry = task_store[task_id]
    return {
        "task_id": task_id,
        "status": entry["status"],
        "progress": entry["progress"],
        "logs": entry["logs"][-10:],
        "result_uri": entry.get("result_uri"),
        "error": entry.get("error"),
    }


@app.post("/agent/proof")
async def generate_proof(req: ProofRequest):
    """Generate a proof artifact for a completed task."""
    if req.task_id in task_store and task_store[req.task_id].get("result_uri"):
        return {
            "proof_uri": task_store[req.task_id]["result_uri"],
            "proof_hash": task_store[req.task_id].get("proof_hash", ""),
        }
    raise HTTPException(status_code=404, detail="No result available for this task")


@app.get("/proofs/{filename}")
async def serve_proof(filename: str):
    """Serve proof artifacts."""
    filepath = config.PROOF_STORAGE_DIR / filename
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="Proof not found")
    return FileResponse(filepath, media_type="application/json")


@app.post("/agent/poll")
async def poll_tasks():
    """
    Poll blockchain for tasks assigned to this agent that are in CREATED state.
    Auto-accept and execute them.
    """
    import chain

    processed = []
    try:
        task_count = chain.get_task_count()
        for i in range(task_count):
            task = chain.get_task(i)
            # task struct: taskId, user, agentId, agentWallet, price, deadline,
            #              taskURI, taskHash, proofURI, proofHash, status, verdictPass, verdictReason
            status = task[10]
            agent_wallet = task[3]
            task_id = task[0]

            if status == 0 and agent_wallet.lower() == chain.AGENT_WALLET.lower():
                # Auto-accept and execute
                agent_id = task[2]  # agentId from on-chain struct
                task_store[task_id] = {
                    "status": "POLLING",
                    "progress": 0,
                    "logs": ["Detected new task via polling"],
                    "result_uri": None,
                    "error": None,
                }
                prompt = task[6]  # taskURI as prompt for MVP
                asyncio.create_task(_run_task(task_id, prompt, agent_id))
                processed.append(task_id)
    except Exception as e:
        return {"error": str(e), "processed": processed}

    return {"processed": processed, "total_tasks": chain.get_task_count()}


# ── Background Task Runner ──────────────────────────────────────

async def _run_task(task_id: int, prompt: str, agent_id: int = 0):
    """Background coroutine that processes a task end-to-end."""
    import chain

    entry = task_store.setdefault(task_id, {
        "status": "STARTING",
        "progress": 0,
        "logs": [],
        "result_uri": None,
        "error": None,
    })

    try:
        # Step 1: Accept on-chain
        entry["logs"].append("Accepting task on-chain...")
        entry["status"] = "ACCEPTING"
        entry["progress"] = 10
        await asyncio.to_thread(chain.accept_task, task_id)
        entry["logs"].append("Task accepted on-chain")

        # Step 2: Start task
        entry["status"] = "IN_PROGRESS"
        entry["progress"] = 20
        entry["logs"].append("Starting execution...")
        await asyncio.to_thread(chain.start_task, task_id)

        # Step 3: Execute with agent-specific personality
        entry["progress"] = 30
        entry["logs"].append(f"Running agent #{agent_id} engine...")
        result = await asyncio.to_thread(agent_engine.execute_task, prompt, task_id, agent_id)
        entry["progress"] = 80
        entry["logs"].append(f"Execution complete. Proof: {result['proof_uri']}")

        # Step 4: Submit proof on-chain
        entry["status"] = "SUBMITTING"
        entry["progress"] = 90
        entry["logs"].append("Submitting proof on-chain...")
        proof_hash_bytes = bytes.fromhex(result["proof_hash"])
        # Pad to 32 bytes for bytes32
        proof_hash_bytes32 = proof_hash_bytes.ljust(32, b'\x00')

        await asyncio.to_thread(
            chain.submit_proof,
            task_id,
            result["proof_uri"],
            proof_hash_bytes32,
        )

        entry["status"] = "SUBMITTED"
        entry["progress"] = 100
        entry["result_uri"] = result["proof_uri"]
        entry["proof_hash"] = result["proof_hash"]
        entry["logs"].append("Proof submitted on-chain. Awaiting verification.")

    except Exception as e:
        entry["status"] = "ERROR"
        entry["error"] = str(e)
        entry["logs"].append(f"Error: {traceback.format_exc()}")


# ── Run ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=config.AGENT_PORT)
