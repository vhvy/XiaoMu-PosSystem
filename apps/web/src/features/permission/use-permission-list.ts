import { useQuery } from "@tanstack/react-query";
import type { AccountType } from "@repo/shared/schema";
import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

export async function fetchPermissionList(signal: AbortSignal, accountType?: AccountType) {
  const res = await createRpcClient().admin.permissions.$get({ query: { accountType } }, { init: { signal } });
  if (res.status !== 200) throw new Error((await res.json()).message);
  return res.json();
}

export function usePermissionList() {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);

  return useQuery({
    queryKey: [serverUrl, uid, "permission", "list"],
    queryFn: ({ signal }) => fetchPermissionList(signal),
    enabled: !!serverUrl && uid !== undefined,
    retry: false
  });
}
