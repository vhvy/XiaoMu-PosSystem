import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/pos/_auth")({
  component: RouteComponent,
  notFoundComponent: () => <Navigate to="/pos" replace />
});

function RouteComponent() {
  return <Outlet />;
}
