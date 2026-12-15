import {
  ClientOnly,
  createFileRoute,
} from "@tanstack/react-router";

import { lazy, Suspense } from "react";
import { LoaderCircle } from "lucide-react";

const ElectrumConnectPage = lazy(() =>
  import("@/components/electrum-connect-page.client").then(
    (module) => ({
      default: module.ElectrumConnectPage,
    }),
  ),
);

function LoadingSpinner() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <LoaderCircle
        size={32}
        className="animate-spin text-primary"
        aria-label="Loading"
      />
    </main>
  );
}

function ElectrumConnectRoute() {
  return (
    <ClientOnly fallback={<LoadingSpinner />}>
      <Suspense fallback={<LoadingSpinner />}>
        <ElectrumConnectPage />
      </Suspense>
    </ClientOnly>
  );
}

export const Route = createFileRoute("/electrum-connect")({
  head: () => ({
    meta: [
      { title: "Connect Electrum | Walletra" },
      {
        name: "description",
        content:
          "Connect your Electrum Bitcoin wallet securely with Walletra.",
      },
    ],
  }),

  component: ElectrumConnectRoute,
});