import { AdminLogin } from "#feat/admin/admin-login.tsx";
import { useAuthStore } from "#src/stores/auth-store.ts";
import { createFileRoute, redirect } from "@tanstack/react-router";

type LoginSearch = {
  redirect?: string
};

export const Route = createFileRoute("/admin/login")({
  beforeLoad() {
    if (useAuthStore.getState().isLoggedIn()) {
      throw redirect({
        to: "/admin",
        replace: true
      });
    }
  },
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    let redirect: string | null = null;
    if (search.redirect && typeof search.redirect === "string") {
      try {
        const url = new URL(search.redirect, location.origin);
        redirect = url.pathname;
      } catch { /* empty */ }
    }
    if (redirect) return {
      redirect
    };

    return {};
  },
  component: AdminLogin,
});

