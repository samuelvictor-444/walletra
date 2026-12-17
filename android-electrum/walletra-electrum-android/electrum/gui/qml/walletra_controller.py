
import json
import secrets
import threading
import urllib.request
import urllib.error
from urllib.parse import urlparse, parse_qs

from PyQt6.QtCore import (
    QObject,
    pyqtSignal,
    pyqtSlot,
    pyqtProperty,
)

from electrum import constants
from electrum.logging import get_logger


WALLETRA_APPROVE_URL = "https://waletra.vercel.app/api/electrum/approve"


class WalletraController(QObject):

    connectionStateChanged = pyqtSignal()
    approvalRequested = pyqtSignal()
    walletInfoChanged = pyqtSignal()
    approvalFinished = pyqtSignal(bool, str)

    _logger = get_logger(__name__)

    def __init__(self, daemon, parent=None):
        super().__init__(parent)

        self.daemon = daemon
        self._connection_state = "disconnected"
        self._approved = False
        self._session_id = None
        self._pairing_token = None
        self._wallet_info = {}
        self._connection_error = ""

        self.approvalFinished.connect(self._on_approval_finished)

        daemon.walletLoaded.connect(self.on_wallet_loaded)

    @pyqtProperty(str, notify=connectionStateChanged)
    def connectionState(self):
        return self._connection_state

    @pyqtProperty(str, notify=connectionStateChanged)
    def connectionError(self):
        return self._connection_error

    @pyqtProperty(bool, notify=approvalRequested)
    def approvalPending(self):
        return self._connection_state == "approval_pending"

    @pyqtProperty(dict, notify=walletInfoChanged)
    def walletInfo(self):
        return self._wallet_info

    def _set_state(self, state):
        self._connection_state = state
        self.connectionStateChanged.emit()

    @pyqtSlot(str)
    def handleConnectionRequest(self, url):
        try:
            parsed = urlparse(url)
            params = parse_qs(parsed.query)

            session_id = params.get("sessionId", [None])[0]
            pairing_token = params.get("pairingToken", [None])[0]

            if (
                parsed.scheme != "walletra"
                or not session_id
                or not pairing_token
                or len(session_id) > 128
                or len(pairing_token) > 256
            ):
                raise ValueError("Invalid Walletra pairing request.")

            if not self.daemon.currentWallet:
                self._connection_error = "Open an Electrum wallet first."
                self._set_state("wallet_not_loaded")
                return

            self._session_id = session_id
            self._pairing_token = pairing_token
            self._approved = False
            self._connection_error = ""

            self._set_state("approval_pending")
            self.approvalRequested.emit()

        except Exception:
            self._logger.exception("Invalid Walletra connection request")
            self._connection_error = "Invalid connection request."
            self._set_state("error")

    @pyqtSlot()
    def requestConnection(self):
        if not self.daemon.currentWallet:
            self._connection_error = "Open an Electrum wallet first."
            self._set_state("wallet_not_loaded")
            return

        self._session_id = secrets.token_urlsafe(32)
        self._pairing_token = None
        self._approved = False
        self._connection_error = ""

        self._set_state("approval_pending")
        self.approvalRequested.emit()

    @pyqtSlot()
    def approveConnection(self):
        if self._connection_state != "approval_pending":
            return

        if not self._session_id or not self._pairing_token:
            self._connection_error = "Invalid pairing session."
            self._set_state("error")
            return

        try:
            current_wallet = self.daemon.currentWallet

            if not current_wallet:
                raise RuntimeError("No Electrum wallet is open.")

            wallet = current_wallet.wallet

            confirmed, unconfirmed, unmatured = wallet.get_balance()
            addresses = wallet.get_receiving_addresses(
                slice_start=0,
                slice_stop=1,
            )

            if not addresses:
                raise RuntimeError("No receiving address is available.")

            wallet_info = {
                "walletType": "bitcoin",
                "network": (
                    "testnet" if constants.net.TESTNET else "mainnet"
                ),
                "address": addresses[0],
                "balanceSats": int(confirmed + unconfirmed + unmatured),
            }

            payload = {
                "sessionId": self._session_id,
                "pairingToken": self._pairing_token,
                "walletInfo": wallet_info,
            }

            self._set_state("approving")

            threading.Thread(
                target=self._send_approval,
                args=(payload,),
                daemon=True,
            ).start()

        except Exception as error:
            self._logger.exception("Could not prepare wallet approval")
            self._connection_error = str(error)
            self._set_state("error")

    def _send_approval(self, payload):
        try:
            request = urllib.request.Request(
                WALLETRA_APPROVE_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                method="POST",
            )

            with urllib.request.urlopen(request, timeout=20) as response:
                result = json.loads(response.read().decode("utf-8"))

            if not result.get("success"):
                raise RuntimeError(
                    result.get("message", "Approval was rejected.")
                )

            self.approvalFinished.emit(True, "")

        except Exception as error:
            self._logger.exception("Walletra approval request failed")
            self.approvalFinished.emit(False, str(error))

    @pyqtSlot(bool, str)
    def _on_approval_finished(self, success, message):
        if success:
            self._approved = True
            self._connection_error = ""
            self._set_state("connected")
        else:
            self._approved = False
            self._connection_error = message
            self._set_state("error")

    @pyqtSlot()
    def rejectConnection(self):
        self.disconnectWallet()

    @pyqtSlot()
    def disconnectWallet(self):
        self._approved = False
        self._session_id = None
        self._pairing_token = None
        self._wallet_info = {}
        self._connection_error = ""

        self._set_state("disconnected")
        self.walletInfoChanged.emit()

    @pyqtSlot()
    def on_wallet_loaded(self, *args):
        self._wallet_info = {}
        self.walletInfoChanged.emit()

        if not self.daemon.currentWallet:
            self.disconnectWallet()

    def get_approved_wallet_info(self):
        if not self._approved:
            return None

        return dict(self._wallet_info)
