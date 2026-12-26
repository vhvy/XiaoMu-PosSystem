import { hc } from "hono/client";
import type { ApiType } from "@repo/server/rpc";
import { useConfigStore } from "#stores/config-store.ts";
import { useAuthStore } from "#src/stores/auth-store.ts";

export const createRpcClient = () => {
  const serverUrl = useConfigStore.getState().serverUrl;
  return hc<ApiType>(`${serverUrl}/api`, {
    headers() {
      const headers = new Headers();
      const authState = useAuthStore.getState();
      if (authState.isLoggedIn() && authState.session?.token) {
        headers.set("Authorization", "Bearer " + authState.session.token);
      }

      return Object.fromEntries(headers);
    },
  });
};