import hashlib
import json
import os
import secrets
import shutil
import subprocess
import time

from typing import Any
from urllib.parse import urlsplit

import uvicorn

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from pydantic import BaseModel, Field

# ==================================================
# CONFIGURATION
# ==================================================

APP_VERSION = "3.1.0"

BRIDGE_HOST = "127.0.0.1"
BRIDGE_PORT = 8765

SESSION_DURATION = 12 * 60 * 60

# ==================================================
# ELECTRUM EXECUTABLE DETECTION
# ==================================================


def find_electrum_cli() -> str:

    configured_path = os.getenv("ELECTRUM_CLI_PATH")

    candidates = []

    if configured_path:
        candidates.append(os.path.expandvars(configured_path.strip().strip('"')))

    candidates.extend(
        [
            r"C:\Program Files\Electrum\electrum-4.8.4-debug.exe",
            r"C:\Program Files\Electrum\electrum-4.8.4.exe",
            r"C:\Program Files\Electrum\electrum.exe",
            r"C:\Program Files (x86)\Electrum\electrum.exe",
        ]
    )

    path_candidate = shutil.which("electrum")

    if path_candidate:
        candidates.append(path_candidate)

    for candidate in candidates:

        if candidate and os.path.isfile(candidate):
            return os.path.abspath(candidate)

    return ""


ELECTRUM_CLI = find_electrum_cli()


# ==================================================
# PAIRING TOKEN
# ==================================================

PAIRING_TOKEN = secrets.token_urlsafe(32)


# ==================================================
# ALLOWED WEBSITE ORIGINS
# ==================================================

DEFAULT_ORIGINS = (
    "http://localhost:3000,"
    "http://127.0.0.1:3000,"
    "https://walletra-ten.vercel.app,"
    "http://localhost:5173,"
    "http://127.0.0.1:5173,"
    "http://localhost:8080"
)

ALLOWED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "WALLETRA_ALLOWED_ORIGINS",
        DEFAULT_ORIGINS,
    ).split(",")
    if origin.strip()
]


def validate_allowed_origins() -> None:

    if not ALLOWED_ORIGINS:
        raise RuntimeError("WALLETRA_ALLOWED_ORIGINS must contain at least one origin.")

    for origin in ALLOWED_ORIGINS:

        parsed = urlsplit(origin)

        if (
            origin == "*"
            or parsed.scheme not in ("http", "https")
            or not parsed.netloc
            or parsed.path
            or parsed.query
            or parsed.fragment
        ):
            raise RuntimeError(f"Invalid allowed origin configuration: {origin}")


validate_allowed_origins()


# ==================================================
# SESSION STORAGE
# ==================================================

SESSIONS: dict[str, dict[str, Any]] = {}


def hash_token(token: str) -> str:

    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def remove_expired_sessions() -> None:

    now = time.time()

    expired = [
        token_hash
        for token_hash, session in SESSIONS.items()
        if session["expires_at"] <= now
    ]

    for token_hash in expired:
        SESSIONS.pop(token_hash, None)


def create_session() -> dict[str, Any]:

    remove_expired_sessions()

    session_token = secrets.token_urlsafe(48)

    token_hash = hash_token(session_token)

    expires_at = time.time() + SESSION_DURATION

    SESSIONS[token_hash] = {
        "created_at": time.time(),
        "expires_at": expires_at,
    }

    return {
        "sessionToken": session_token,
        "expiresIn": SESSION_DURATION,
    }


# ==================================================
# APPLICATION
# ==================================================

app = FastAPI(
    title="Walletra Electrum Bridge",
    version=APP_VERSION,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
    max_age=600,
)


bearer_scheme = HTTPBearer(auto_error=False)


# ==================================================
# REQUEST MODELS
# ==================================================


class CreateSessionRequest(BaseModel):

    model_config = {"extra": "forbid"}

    pairingToken: str = Field(
        min_length=32,
        max_length=256,
    )


# ==================================================
# AUTHENTICATION
# ==================================================


def require_bridge_access(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, str]:

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
        )

    supplied_token = credentials.credentials

    if not supplied_token or len(supplied_token) > 256:
        raise HTTPException(
            status_code=401,
            detail="Invalid bridge credentials.",
        )

    if secrets.compare_digest(
        supplied_token,
        PAIRING_TOKEN,
    ):
        return {"type": "pairing"}

    remove_expired_sessions()

    token_hash = hash_token(supplied_token)

    session = SESSIONS.get(token_hash)

    if session is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired bridge session.",
        )

    if session["expires_at"] <= time.time():

        SESSIONS.pop(token_hash, None)

        raise HTTPException(
            status_code=401,
            detail="Bridge session expired.",
        )

    return {
        "type": "session",
        "token_hash": token_hash,
    }


# ==================================================
# ELECTRUM COMMAND EXECUTION
# ==================================================


def run_electrum(*arguments: str) -> Any:

    if not ELECTRUM_CLI or not os.path.isfile(ELECTRUM_CLI):

        raise HTTPException(
            status_code=503,
            detail=(
                "Electrum executable was not found. "
                "Set ELECTRUM_CLI_PATH to its installed location."
            ),
        )

    try:

        result = subprocess.run(
            [ELECTRUM_CLI, *arguments],
            capture_output=True,
            text=True,
            timeout=30,
            shell=False,
            check=False,
            encoding="utf-8",
            errors="replace",
            creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
        )

    except subprocess.TimeoutExpired:

        raise HTTPException(
            status_code=504,
            detail="Electrum command timed out after 30 seconds.",
        )

    except OSError as exc:

        raise HTTPException(
            status_code=503,
            detail=f"Could not execute Electrum: {str(exc)[:300]}",
        )

    if result.returncode != 0:

        error = (
            result.stderr or result.stdout or "Electrum returned an unknown error."
        ).strip()

        # Record the real error locally for troubleshooting.
        print(
            "\n[WALLETRA ELECTRUM ERROR]"
            f"\nExecutable: {ELECTRUM_CLI}"
            f"\nArguments: {arguments}"
            f"\nExit code: {result.returncode}"
            f"\nError: {error[:1000]}\n",
            flush=True,
        )

        raise HTTPException(
            status_code=503,
            detail=f"Electrum command failed: {error[:500]}",
        )

    output = result.stdout.strip()

    if not output:
        return None

    try:

        return json.loads(output)

    except json.JSONDecodeError:

        raise HTTPException(
            status_code=502,
            detail="Electrum returned an unexpected response.",
        )


# ==================================================
# WALLET HELPERS
# ==================================================


def get_loaded_wallet() -> dict[str, Any]:

    wallets = run_electrum("list_wallets")

    if not isinstance(wallets, list) or not wallets:

        raise HTTPException(
            status_code=409,
            detail="No Electrum wallet is currently loaded.",
        )

    if len(wallets) > 1:

        raise HTTPException(
            status_code=409,
            detail=(
                "Multiple wallets are loaded. " "Close extra wallets before connecting."
            ),
        )

    wallet = wallets[0]

    if not isinstance(wallet, dict) or not wallet.get("path"):

        raise HTTPException(
            status_code=502,
            detail="Could not identify the loaded wallet.",
        )

    return wallet


def run_wallet_command(
    wallet: dict[str, Any],
    *arguments: str,
) -> Any:

    return run_electrum(
        "-w",
        wallet["path"],
        *arguments,
    )


# ==================================================
# HEALTH CHECK
# ==================================================


@app.get("/health")
def health():

    return {
        "success": True,
        "service": "Walletra Electrum Bridge",
        "version": APP_VERSION,
        "electrumDetected": bool(ELECTRUM_CLI),
    }


# ==================================================
# ELECTRUM DIAGNOSTICS
# ==================================================


@app.get("/api/electrum/diagnostics")
def electrum_diagnostics(
    _: dict[str, str] = Depends(require_bridge_access),
):

    info = run_electrum("getinfo")

    wallets = run_electrum("list_wallets")

    if not isinstance(info, dict):
        raise HTTPException(
            status_code=502,
            detail="Invalid Electrum status response.",
        )

    if not isinstance(wallets, list):
        raise HTTPException(
            status_code=502,
            detail="Invalid Electrum wallet response.",
        )

    return {
        "success": True,
        "electrumExecutableDetected": bool(ELECTRUM_CLI),
        "electrumVersion": info.get("version"),
        "network": info.get("network"),
        "connected": bool(info.get("connected")),
        "walletCount": len(wallets),
        "wallets": [
            {
                "synchronized": wallet.get("synchronized", False),
                "unlocked": wallet.get("unlocked", False),
            }
            for wallet in wallets
            if isinstance(wallet, dict)
        ],
    }


# ==================================================
# CREATE SESSION
# ==================================================


@app.post("/api/electrum/session")
def create_bridge_session(
    request: CreateSessionRequest,
):

    supplied_token = request.pairingToken

    if not secrets.compare_digest(
        supplied_token,
        PAIRING_TOKEN,
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid pairing token.",
        )

    info = run_electrum("getinfo")

    if not isinstance(info, dict) or not info.get("connected"):

        raise HTTPException(
            status_code=503,
            detail="Electrum is not connected to the Bitcoin network.",
        )

    wallet = get_loaded_wallet()

    if not wallet.get("synchronized", False):

        raise HTTPException(
            status_code=409,
            detail="Electrum wallet is not synchronized.",
        )

    session = create_session()

    return {
        "success": True,
        "message": "Bridge session created.",
        **session,
    }


# ==================================================
# REVOKE SESSION
# ==================================================


@app.delete("/api/electrum/session")
def revoke_bridge_session(
    access: dict[str, str] = Depends(require_bridge_access),
):

    if access["type"] != "session":

        raise HTTPException(
            status_code=403,
            detail="A bridge session is required to revoke access.",
        )

    SESSIONS.pop(access["token_hash"], None)

    return {
        "success": True,
        "message": "Bridge session revoked.",
    }


# ==================================================
# ELECTRUM STATUS
# ==================================================


@app.get("/api/electrum/status")
def electrum_status(
    _: dict[str, str] = Depends(require_bridge_access),
):

    info = run_electrum("getinfo")

    wallet = get_loaded_wallet()

    if not isinstance(info, dict):

        raise HTTPException(
            status_code=502,
            detail="Invalid Electrum status response.",
        )

    return {
        "success": True,
        "connected": bool(info.get("connected")),
        "network": info.get("network"),
        "version": info.get("version"),
        "blockchainHeight": info.get("blockchain_height"),
        "serverHeight": info.get("server_height"),
        "walletLoaded": True,
        "walletSynchronized": wallet.get("synchronized", False),
        "walletUnlocked": wallet.get("unlocked", False),
    }


# ==================================================
# ELECTRUM WALLET INFORMATION
# ==================================================


@app.get("/api/electrum/wallet")
def electrum_wallet(
    _: dict[str, str] = Depends(require_bridge_access),
):

    wallet = get_loaded_wallet()

    addresses = run_wallet_command(
        wallet,
        "listaddresses",
        "--receiving",
    )

    balance = run_wallet_command(
        wallet,
        "getbalance",
    )

    if not isinstance(addresses, list):

        raise HTTPException(
            status_code=502,
            detail="Invalid receiving-address response.",
        )

    if not isinstance(balance, dict):

        raise HTTPException(
            status_code=502,
            detail="Invalid wallet balance response.",
        )

    return {
        "success": True,
        "network": "bitcoin",
        "addresses": addresses,
        "addressCount": len(addresses),
        "balance": balance,
        "synchronized": wallet.get("synchronized", False),
    }


# ==================================================
# START BRIDGE
# ==================================================

if __name__ == "__main__":

    print("\n======================================")
    print("       WALLETRA ELECTRUM BRIDGE")
    print("======================================")

    print(f"Address: http://{BRIDGE_HOST}:{BRIDGE_PORT}")
    print(f"Version: {APP_VERSION}")

    print("\nElectrum executable:")

    print(ELECTRUM_CLI if ELECTRUM_CLI else "NOT FOUND")

    print("\nAllowed website origins:")

    for origin in ALLOWED_ORIGINS:
        print(f"  - {origin}")

    print("\nTemporary pairing token:")
    print(PAIRING_TOKEN)

    print("\nSession duration: 12 hours")
    print("Sessions are cleared when the bridge stops.")
    print("Bridge is restricted to this computer.")
    print("Keep your pairing token private.")
    print("Press CTRL+C to stop the bridge.")

    print("======================================\n")

    uvicorn.run(
        app,
        host=BRIDGE_HOST,
        port=BRIDGE_PORT,
        log_level="warning",
        log_config=None,
        access_log=False,
    )
