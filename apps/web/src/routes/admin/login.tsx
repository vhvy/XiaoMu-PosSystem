import { AdminLogin } from "#feat/admin/admin-login.tsx";
import { loginRouteOptions } from "#feat/auth/login-route.ts";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/login")({
  ...loginRouteOptions("admin"),
  component: AdminLogin,
});

