import { useAuthStore } from "#src/stores/auth-store.ts";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/_auth")({
  beforeLoad(ctx) {
    if (!useAuthStore.getState().isLoggedIn()) {
      throw redirect({
        to: "/admin/login",
        search: {
          redirect: ctx.location.href
        }
      });
    }
  },
  component: Outlet
});
