
import { createFileRoute } from "@tanstack/react-router";
import {
  getPairingSession,
  hashToken,
  savePairingSession,
} from "@/lib/electrum/pairing-store";

export const Route = createFileRoute("/api/electrum/approve")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();

          const { sessionId, pairingToken, walletInfo } = body;

          if (
            typeof sessionId !== "string" ||
            typeof pairingToken !== "string" ||
            !walletInfo ||
            walletInfo.walletType !== "bitcoin" ||
            typeof walletInfo.network !== "string" ||
            !["mainnet", "testnet"].includes(walletInfo.network) ||
            typeof walletInfo.address !== "string" ||
            walletInfo.address.length > 128 ||
            typeof walletInfo.balanceSats !== "number" ||
            !Number.isSafeInteger(walletInfo.balanceSats) ||
            walletInfo.balanceSats < 0
          ) {
            return Response.json(
              { success: false, message: "Invalid approval request." },
              { status: 400 },
            );
          }

          const session = await getPairingSession(sessionId);

          if (
            !session ||
            session.status !== "waiting" ||
            session.expiresAt <= Date.now() ||
            session.pairingTokenHash !== hashToken(pairingToken)
          ) {
            return Response.json(
              { success: false, message: "Pairing request is invalid or expired." },
              { status: 401 },
            );
          }

          session.walletInfo = {
            walletType: "bitcoin",
            network: walletInfo.network,
            address: walletInfo.address,
            balanceSats: walletInfo.balanceSats,
          };

          session.status = "approved";

          await savePairingSession(session);

          return Response.json({ success: true });
        } catch (error) {
          console.error("Electrum approval failed:", error);

          return Response.json(
            { success: false, message: "Could not approve pairing." },
            { status: 500 },
          );
        }
      },
    },
  },
});
