import { hc } from "hono/client";
import type { ApiType } from "@repo/server/rpc";
import { useConfigStore } from "#stores/config-store.ts";

export const createRpcClient = () => {
  const serverUrl = useConfigStore.getState().serverUrl;
  return hc<ApiType>(`${serverUrl}/api`);
};