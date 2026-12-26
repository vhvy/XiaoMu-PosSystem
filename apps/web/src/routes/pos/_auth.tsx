import { requireLogin } from "#feat/auth/login-route.ts";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/pos/_auth")({
  beforeLoad: ({ location }) => requireLogin("pos", location.href),
  component: Outlet
});
