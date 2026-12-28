import type { RoleListParams } from "@repo/shared/schema";
import { useQuery } from "@tanstack/react-query";
import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

export function useRoleList(params: RoleListParams) {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);

  return useQuery({
    queryKey: [serverUrl, uid, "role", "list", params],
    queryFn: async ({ signal }) => {
      const res = await createRpcClient().admin.roles.$get({
        query: {
          ...params,
          page: String(params.page),
          pageSize: String(params.pageSize)
        }
      }, { init: { signal } });

      if (res.status !== 200) throw new Error((await res.json()).message);
      return res.json();
    },
    enabled: !!serverUrl && uid !== undefined,
    retry: false
  });
}
