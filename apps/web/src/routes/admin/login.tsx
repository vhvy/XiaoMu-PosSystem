import { AdminLogin } from "#feat/admin/admin-login.tsx";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/login")({
  component: AdminLogin,
});

