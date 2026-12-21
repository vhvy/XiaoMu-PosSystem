import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/_auth")({
  component: RouteComponent,
  notFoundComponent: () => <Navigate to="/admin" replace />
});

function RouteComponent() {
  return <Outlet />;
}
