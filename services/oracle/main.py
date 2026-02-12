"""
Ledger — Oracle/Verifier FastAPI Server

Verifies task submissions using LLM judge and posts verdict on-chain.

Endpoints:
  POST /verify       — Verify a task submission
  GET  /verdict      — Get verdict for a task
  POST /auto-verify  — Poll for SUBMITTED tasks and auto-verify
"""
import asyncio
import json
import traceback
from typing import Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from web3 import Web3
from web3.middleware import ExtraDataToPOAMiddleware

import config

app = FastAPI(title="Ledger Oracle", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Blockchain Setup ────────────────────────────────────────────

w3 = Web3(Web3.HTTPProvider(config.RPC_URL))
w3.middleware_onion.inject(ExtraDataToPOAMiddleware, layer=0)

account = w3.eth.account.from_key(config.ORACLE_PRIVATE_KEY)
ORACLE_WALLET = account.address

task_manager = w3.eth.contract(
    address=Web3.to_checksum_address(config.TASK_MANAGER_ADDRESS),
    abi=config.load_abi("TaskManager"),
)

# In-memory verdict store
verdict_store: dict[int, dict] = {}

# ── Models ──────────────────────────────────────────────────────


class VerifyRequest(BaseModel):
    task_id: int
    prompt: str = ""
    proof_uri: str = ""
    proof_hash: str = ""
    criteria: str = ""


# ── Helpers ─────────────────────────────────────────────────────


def _send_tx(func):
    tx = func.build_transaction({
        "from": ORACLE_WALLET,
        "nonce": w3.eth.get_transaction_count(ORACLE_WALLET),
        "gas": 500_000,
        "gasPrice": w3.eth.gas_price,
        "chainId": config.CHAIN_ID,
    })
    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    return receipt


async def _fetch_proof(proof_uri: str) -> dict:
    """Fetch proof content from the agent's proof endpoint."""
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(proof_uri)
            resp.raise_for_status()
            return resp.json()
    except Exception as e:
        return {"error": str(e), "raw": None}


async def _llm_judge(prompt: str, result: str, criteria: str) -> dict:
    """Use LLM to judge if the result satisfies the task."""
    if not config.OPENAI_API_KEY:
        return _mock_judge(prompt, result)

    from openai import OpenAI
    client = OpenAI(api_key=config.OPENAI_API_KEY)

    judge_prompt = f"""You are a verification oracle for an AI agent marketplace.

Task prompt: {prompt}

Agent's result:
{result[:3000]}

Verification criteria: {criteria or "The result should be relevant, coherent, and address the task prompt."}

Evaluate whether the agent's output satisfies the task requirements.
Respond in JSON format:
{{"pass": true/false, "score": 0-100, "reason": "brief explanation"}}
"""

    response = client.chat.completions.create(
        model=config.OPENAI_MODEL,
        messages=[{"role": "user", "content": judge_prompt}],
        max_tokens=500,
        temperature=0.3,
    )

    text = response.choices[0].message.content.strip()
    # Parse JSON from response
    try:
        # Try to extract JSON from markdown code blocks
        if "```" in text:
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except json.JSONDecodeError:
        # Fallback: if it contains "pass" somewhere, consider it a pass
        is_pass = '"pass": true' in text.lower() or '"pass":true' in text.lower()
        return {"pass": is_pass, "score": 70 if is_pass else 30, "reason": text}


def _mock_judge(prompt: str, result: str) -> dict:
    """Mock judge for demos without API key. Passes if result has enough content."""
    has_content = len(result) > 100
    return {
        "pass": has_content,
        "score": 85 if has_content else 20,
        "reason": (
            "Result contains sufficient content and addresses the topic."
            if has_content
            else "Result is too short or empty."
        ),
    }


# ── Endpoints ───────────────────────────────────────────────────


@app.get("/health")
async def health():
    return {"status": "ok", "oracle": ORACLE_WALLET}


@app.post("/verify")
async def verify(req: VerifyRequest):
    """Verify a task submission and post verdict on-chain."""
    # Get task from chain
    task = task_manager.functions.getTask(req.task_id).call()
    status = task[10]

    if status != 3:  # Not SUBMITTED
        raise HTTPException(status_code=400, detail=f"Task is not in SUBMITTED state (status={status})")

    # Get prompt from request or task
    prompt = req.prompt or task[6]  # taskURI

    # Fetch proof
    proof_uri = req.proof_uri or task[8]
    proof_content = await _fetch_proof(proof_uri)
    result_text = proof_content.get("result", "") if isinstance(proof_content, dict) else str(proof_content)

    # LLM judge
    verdict = await _llm_judge(prompt, result_text, req.criteria)
    is_pass = verdict.get("pass", False)
    reason = verdict.get("reason", "No reason provided")

    # Post verdict on-chain
    try:
        receipt = await asyncio.to_thread(
            _send_tx,
            task_manager.functions.verify(req.task_id, is_pass, reason[:200])
        )
        tx_hash = receipt.transactionHash.hex()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"On-chain verification failed: {e}")

    result = {
        "task_id": req.task_id,
        "verdict": "pass" if is_pass else "fail",
        "score": verdict.get("score", 0),
        "reason": reason,
        "tx_hash": tx_hash,
    }
    verdict_store[req.task_id] = result
    return result


@app.get("/verdict")
async def get_verdict(task_id: int = 0):
    """Get verdict for a task."""
    if task_id in verdict_store:
        return verdict_store[task_id]

    # Try from chain
    try:
        task = task_manager.functions.getTask(task_id).call()
        status = task[10]
        if status >= 4:
            return {
                "task_id": task_id,
                "verdict": "pass" if task[11] else "fail",
                "reason": task[12],
                "tx_hash": None,
            }
    except Exception:
        pass

    raise HTTPException(status_code=404, detail="Verdict not found")


@app.post("/auto-verify")
async def auto_verify():
    """Poll for SUBMITTED tasks and auto-verify them."""
    task_count = task_manager.functions.getTaskCount().call()
    verified = []

    for i in range(task_count):
        task = task_manager.functions.getTask(i).call()
        if task[10] == 3:  # SUBMITTED
            try:
                req = VerifyRequest(
                    task_id=i,
                    prompt=task[6],
                    proof_uri=task[8],
                )
                result = await verify(req)
                verified.append(result)
            except Exception as e:
                verified.append({"task_id": i, "error": str(e)})

    return {"verified": verified, "total_checked": task_count}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=config.ORACLE_PORT)
