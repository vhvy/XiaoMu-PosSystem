import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PosLayout } from "#feat/pos/pos-layout.tsx";

export const Route = createFileRoute("/pos")({
  component: PosLayoutRoute,
});

function PosLayoutRoute() {
  return (
    <PosLayout>
      <Outlet />
    </PosLayout>
  );
}
