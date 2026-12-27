import { hc, type ClientResponse, type InferResponseType } from "hono/client";
import type { ApiType } from "@repo/server/rpc";
import { useConfigStore } from "#stores/config-store.ts";
import { useAuthStore } from "#src/stores/auth-store.ts";
import type { StatusCode } from "hono/utils/http-status";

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

export type RpcClient = ReturnType<typeof createRpcClient>;
export type RpcEndpoint = (...args: never[]) => Promise<ClientResponse<unknown, number, string>>;
export type RpcOkData<T extends RpcEndpoint, S extends StatusCode = 200> = InferResponseType<T, S>;