import { requireLogin } from "#feat/auth/login-route.ts";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/_auth")({
  beforeLoad: ({ location }) => requireLogin("admin", location.href),
  component: Outlet
});
