import { createFileRoute } from "@tanstack/react-router";
import { createPairingSession } from "@/lib/electrum/pairing-store";

export const Route = createFileRoute("/api/electrum/pair")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const session = await createPairingSession();

          return Response.json(
            {
              success: true,
              sessionId: session.id,
              browserToken: session.browserToken,
              pairingToken: session.pairingToken,
              expiresIn: session.expiresIn,
            },
            {
              headers: { "Cache-Control": "no-store" },
            },
          );
        } catch (error) {
          console.error("Electrum pairing creation failed:", error);

          return Response.json(
            { success: false, message: "Could not create pairing session." },
            { status: 500 },
          );
        }
      },
    },
  },
});