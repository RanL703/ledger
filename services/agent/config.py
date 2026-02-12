"""
Ledger — Agent Runtime Configuration
"""
import os
import json
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# ---------- Blockchain ----------
RPC_URL = os.getenv("RPC_URL", "http://127.0.0.1:8545")
CHAIN_ID = int(os.getenv("CHAIN_ID", "31337"))
AGENT_PRIVATE_KEY = os.getenv("AGENT_PRIVATE_KEY", "")

# ---------- Contract Addresses ----------
# Try loading from shared addresses file first, env vars override
_SHARED_DIR = Path(__file__).resolve().parent.parent.parent / "packages" / "shared"
_ADDR_FILE = _SHARED_DIR / "addresses.json"

_addresses = {}
if _ADDR_FILE.exists():
    with open(_ADDR_FILE) as f:
        _addresses = json.load(f)

TASK_MANAGER_ADDRESS = os.getenv("TASK_MANAGER_ADDRESS", _addresses.get("TaskManager", ""))
AGENT_REGISTRY_ADDRESS = os.getenv("AGENT_REGISTRY_ADDRESS", _addresses.get("AgentRegistry", ""))
ESCROW_VAULT_ADDRESS = os.getenv("ESCROW_VAULT_ADDRESS", _addresses.get("EscrowVault", ""))
SURGE_TOKEN_ADDRESS = os.getenv("SURGE_TOKEN_ADDRESS", _addresses.get("SurgeToken", ""))

# ---------- Agent Config ----------
AGENT_ID = int(os.getenv("AGENT_ID", "0"))
AGENT_ENDPOINT = os.getenv("AGENT_ENDPOINT", "http://localhost:8001")
AGENT_PORT = int(os.getenv("AGENT_PORT", "8001"))

# ---------- OpenAI ----------
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

# ---------- Storage ----------
PROOF_STORAGE_DIR = Path(os.getenv("PROOF_STORAGE_DIR", "./proofs"))
PROOF_STORAGE_DIR.mkdir(parents=True, exist_ok=True)

# ---------- ABIs ----------
_ABI_DIR = _SHARED_DIR / "abis"


def load_abi(contract_name: str) -> list:
    abi_file = _ABI_DIR / f"{contract_name}.json"
    if abi_file.exists():
        with open(abi_file) as f:
            return json.load(f)
    raise FileNotFoundError(f"ABI not found: {abi_file}")
