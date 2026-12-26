import type { ClientType } from "@repo/shared/schema";
import { redirect } from "@tanstack/react-router";
import { useAuthStore } from "#stores/auth-store.ts";

interface LoginSearch {
  redirect?: string;
}

export function requireLogin(clientType: ClientType, href: string) {
  const auth = useAuthStore.getState();
  if (auth.isLoggedIn() && auth.clientType === clientType) return;

  throw redirect({
    to: `/${clientType}/login`,
    search: { redirect: href },
    replace: true
  });
}

export function loginRouteOptions(clientType: ClientType) {
  const home = `/${clientType}` as const;

  return {
    beforeLoad() {
      const auth = useAuthStore.getState();
      if (auth.isLoggedIn() && auth.clientType) {
        throw redirect({ to: `/${auth.clientType}`, replace: true });
      }
    },
    validateSearch(search: Record<string, unknown>): LoginSearch {
      const target = search.redirect;
      if (typeof target !== "string" || !target.startsWith("/")) return {};

      const url = URL.parse(target, location.origin);
      if (!url || url.origin !== location.origin) return {};
      if (url.pathname !== home && !url.pathname.startsWith(`${home}/`)) return {};
      if (url.pathname === `${home}/login`) return {};

      return { redirect: url.pathname + url.search + url.hash };
    }
  };
}
