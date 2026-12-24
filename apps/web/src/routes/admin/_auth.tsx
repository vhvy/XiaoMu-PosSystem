import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/_auth")({
  component: Outlet,
  notFoundComponent: () => <Navigate to="/admin" replace />
});
