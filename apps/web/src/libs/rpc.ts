import { hc } from "hono/client";
import type { ApiType } from "@repo/server/rpc";

export const createRpcClient = (serverUrl: string) => {
  return hc<ApiType>(`${serverUrl}/api`);
};