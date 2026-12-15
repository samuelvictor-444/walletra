
import threading
import tkinter as tk
from tkinter import messagebox
import urllib.request
import json
import time

import uvicorn
import app as bridge


class WalletraBridgeGUI:

    def __init__(self, root):
        self.root = root
        self.server = None
        self.server_thread = None
        self.running = False

        self.root.title("Walletra Electrum Bridge")
        self.root.geometry("520x430")
        self.root.resizable(False, False)
        self.root.configure(bg="#0b100e")
        self.root.protocol("WM_DELETE_WINDOW", self.close)

        self.build_ui()
        self.start_bridge()

    def build_ui(self):

        tk.Label(
            self.root,
            text="WALLETRA",
            font=("Segoe UI", 23, "bold"),
            fg="#10b981",
            bg="#0b100e"
        ).pack(pady=(25, 2))

        tk.Label(
            self.root,
            text="ELECTRUM BRIDGE",
            font=("Segoe UI", 10, "bold"),
            fg="#ffffff",
            bg="#0b100e"
        ).pack()

        tk.Label(
            self.root,
            text="Connect your Electrum Desktop wallet securely.",
            font=("Segoe UI", 9),
            fg="#9ca3af",
            bg="#0b100e"
        ).pack(pady=(8, 22))

        self.status = tk.Label(
            self.root,
            text="Starting bridge...",
            font=("Segoe UI", 10, "bold"),
            fg="#fbbf24",
            bg="#0b100e"
        )
        self.status.pack(pady=5)

        tk.Label(
            self.root,
            text="YOUR TEMPORARY PAIRING TOKEN",
            font=("Segoe UI", 9, "bold"),
            fg="#9ca3af",
            bg="#0b100e"
        ).pack(pady=(22, 8))

        token_frame = tk.Frame(
            self.root,
            bg="#17221c",
            padx=12,
            pady=12
        )
        token_frame.pack(fill="x", padx=35)

        self.token_entry = tk.Entry(
            token_frame,
            font=("Consolas", 10),
            bg="#17221c",
            fg="#ffffff",
            insertbackground="#ffffff",
            relief="flat",
            bd=0
        )
        self.token_entry.pack(fill="x")
        self.token_entry.insert(0, bridge.PAIRING_TOKEN)
        self.token_entry.configure(state="readonly")

        self.copy_button = tk.Button(
            self.root,
            text="COPY TOKEN",
            command=self.copy_token,
            font=("Segoe UI", 10, "bold"),
            bg="#10b981",
            fg="#07130d",
            activebackground="#059669",
            relief="flat",
            cursor="hand2",
            padx=25,
            pady=11
        )
        self.copy_button.pack(pady=18)

        tk.Label(
            self.root,
            text="1. Make sure Electrum Desktop is running.",
            font=("Segoe UI", 9),
            fg="#d1d5db",
            bg="#0b100e"
        ).pack(pady=2)

        tk.Label(
            self.root,
            text="2. Copy your token and paste it into Walletra.",
            font=("Segoe UI", 9),
            fg="#d1d5db",
            bg="#0b100e"
        ).pack(pady=2)

        tk.Label(
            self.root,
            text="3. Your wallet information is accessed read-only.",
            font=("Segoe UI", 9),
            fg="#d1d5db",
            bg="#0b100e"
        ).pack(pady=2)

        self.stop_button = tk.Button(
            self.root,
            text="STOP BRIDGE",
            command=self.stop_bridge,
            font=("Segoe UI", 9, "bold"),
            bg="#26332c",
            fg="#ffffff",
            activebackground="#37483d",
            relief="flat",
            cursor="hand2",
            padx=20,
            pady=8
        )
        self.stop_button.pack(pady=20)

        tk.Label(
            self.root,
            text="Keep your pairing token private.",
            font=("Segoe UI", 8),
            fg="#6b7280",
            bg="#0b100e"
        ).pack()

    def copy_token(self):
        self.root.clipboard_clear()
        self.root.clipboard_append(bridge.PAIRING_TOKEN)
        self.root.update()

        self.copy_button.configure(text="COPIED!")
        self.root.after(
            1800,
            lambda: self.copy_button.configure(text="COPY TOKEN")
        )

    def start_bridge(self):

        if self.running:
            return

        try:
            config = uvicorn.Config(
            bridge.app,
            host=bridge.BRIDGE_HOST,
            port=bridge.BRIDGE_PORT,
            log_level="warning",
            log_config=None,
            access_log=False
)

            self.server = uvicorn.Server(config)

            self.server_thread = threading.Thread(
                target=self.server.run,
                daemon=True
            )

            self.server_thread.start()

            self.running = True
            self.status.configure(
                text="BRIDGE STARTING...",
                fg="#fbbf24"
            )

            self.check_server()

        except Exception as error:
            self.running = False
            self.status.configure(
                text="BRIDGE FAILED TO START",
                fg="#ef4444"
            )
            messagebox.showerror(
                "Walletra Bridge",
                str(error)
            )

    def check_server(self):

        if not self.running:
            return

        try:
            with urllib.request.urlopen(
                "http://127.0.0.1:8765/health",
                timeout=2
            ) as response:

                data = json.loads(response.read())

                if data.get("success"):
                    self.status.configure(
                        text="BRIDGE RUNNING",
                        fg="#10b981"
                    )
                    return

        except Exception:
            pass

        if self.server_thread and not self.server_thread.is_alive():
            self.running = False
            self.status.configure(
                text="BRIDGE FAILED - CHECK PORT 8765",
                fg="#ef4444"
            )
            return

        self.root.after(1000, self.check_server)

    def stop_bridge(self):

        if self.server:
            self.server.should_exit = True

        self.running = False

        self.status.configure(
            text="BRIDGE STOPPED",
            fg="#ef4444"
        )

        self.stop_button.configure(state="disabled")

    def close(self):

        if self.server:
            self.server.should_exit = True

        self.running = False
        self.root.destroy()


if __name__ == "__main__":

    root = tk.Tk()
    WalletraBridgeGUI(root)
    root.mainloop()
