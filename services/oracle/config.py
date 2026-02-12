"""
Ledger — Oracle Configuration
"""
import os
import json
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

RPC_URL = os.getenv("RPC_URL", "http://127.0.0.1:8545")
CHAIN_ID = int(os.getenv("CHAIN_ID", "31337"))
ORACLE_PRIVATE_KEY = os.getenv("ORACLE_PRIVATE_KEY", "")

_SHARED_DIR = Path(__file__).resolve().parent.parent.parent / "packages" / "shared"
_ADDR_FILE = _SHARED_DIR / "addresses.json"

_addresses = {}
if _ADDR_FILE.exists():
    with open(_ADDR_FILE) as f:
        _addresses = json.load(f)

TASK_MANAGER_ADDRESS = os.getenv("TASK_MANAGER_ADDRESS", _addresses.get("TaskManager", ""))

ORACLE_PORT = int(os.getenv("ORACLE_PORT", "8002"))

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

_ABI_DIR = _SHARED_DIR / "abis"


def load_abi(contract_name: str) -> list:
    abi_file = _ABI_DIR / f"{contract_name}.json"
    if abi_file.exists():
        with open(abi_file) as f:
            return json.load(f)
    raise FileNotFoundError(f"ABI not found: {abi_file}")
