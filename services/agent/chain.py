"""
Ledger — Blockchain interaction helpers for the Agent Runtime.
"""
from web3 import Web3
from web3.middleware import ExtraDataToPOAMiddleware
import config

w3 = Web3(Web3.HTTPProvider(config.RPC_URL))
w3.middleware_onion.inject(ExtraDataToPOAMiddleware, layer=0)

account = w3.eth.account.from_key(config.AGENT_PRIVATE_KEY)
AGENT_WALLET = account.address

# Contract instances
task_manager = w3.eth.contract(
    address=Web3.to_checksum_address(config.TASK_MANAGER_ADDRESS),
    abi=config.load_abi("TaskManager"),
)

agent_registry = w3.eth.contract(
    address=Web3.to_checksum_address(config.AGENT_REGISTRY_ADDRESS),
    abi=config.load_abi("AgentRegistry"),
)

token = w3.eth.contract(
    address=Web3.to_checksum_address(config.SURGE_TOKEN_ADDRESS),
    abi=config.load_abi("SurgeToken"),
)


def _send_tx(func):
    """Build, sign, send a transaction and wait for receipt."""
    tx = func.build_transaction({
        "from": AGENT_WALLET,
        "nonce": w3.eth.get_transaction_count(AGENT_WALLET),
        "gas": 500_000,
        "gasPrice": w3.eth.gas_price,
        "chainId": config.CHAIN_ID,
    })
    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    return receipt


def accept_task(task_id: int):
    """Accept a task on-chain."""
    return _send_tx(task_manager.functions.acceptTask(task_id))


def start_task(task_id: int):
    """Mark task as IN_PROGRESS."""
    return _send_tx(task_manager.functions.startTask(task_id))


def submit_proof(task_id: int, proof_uri: str, proof_hash: bytes):
    """Submit proof on-chain."""
    return _send_tx(task_manager.functions.submitProof(task_id, proof_uri, proof_hash))


def get_task(task_id: int):
    """Fetch task details from chain."""
    return task_manager.functions.getTask(task_id).call()


def get_task_count():
    """Get total number of tasks."""
    return task_manager.functions.getTaskCount().call()


def get_agent_info(agent_id: int):
    """Get agent details from registry."""
    return agent_registry.functions.getAgent(agent_id).call()
