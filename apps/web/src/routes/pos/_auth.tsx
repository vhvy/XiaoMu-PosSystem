import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/pos/_auth")({
  component: Outlet,
  notFoundComponent: () => <Navigate to="/pos" replace />
});
