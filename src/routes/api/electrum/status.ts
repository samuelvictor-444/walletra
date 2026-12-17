import { createFileRoute } from "@tanstack/react-router";
import {
  getPairingSession,
  hashToken,
}  from "@/lib/electrum/pairing-store";

export const Route = createFileRoute("/api/electrum/status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const sessionId = url.searchParams.get("sessionId");
          const browserToken = request.headers.get("Authorization")?.replace(
            /^Bearer\s+/i,
            "",
          );

          if (!sessionId || !browserToken) {
            return Response.json(
              { success: false, message: "Missing credentials." },
              { status: 400 },
            );
          }

          const session = await getPairingSession(sessionId);

          if (
            !session ||
            session.expiresAt <= Date.now() ||
            session.browserTokenHash !== hashToken(browserToken)
          ) {
            return Response.json(
              { success: false, message: "Session expired or invalid." },
              { status: 401 },
            );
          }

          return Response.json(
            {
              success: true,
              status: session.status,
              walletInfo:
                session.status === "approved" ? session.walletInfo : null,
              expiresAt: session.expiresAt,
            },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch (error) {
          console.error("Electrum status check failed:", error);

          return Response.json(
            { success: false, message: "Could not check pairing status." },
            { status: 500 },
          );
        }
      },
    },
  },
});