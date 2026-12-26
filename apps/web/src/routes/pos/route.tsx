import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";
import { PosLayout } from "#feat/pos/pos-layout.tsx";

export const Route = createFileRoute("/pos")({
  component: PosLayoutRoute,
  notFoundComponent: () => <Navigate to="/pos" replace />
});

function PosLayoutRoute() {
  return (
    <PosLayout>
      <Outlet />
    </PosLayout>
  );
}
