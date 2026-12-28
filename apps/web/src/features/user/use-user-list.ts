import { createRpcClient } from "#src/libs/rpc.ts";
import { useConfigStore } from "#src/stores/config-store.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import type { UserListParams } from "@repo/shared/schema";
import { useQuery } from "@tanstack/react-query";

export function useUserList(params: UserListParams) {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);

  return useQuery({
    queryKey: [serverUrl, uid, "user", "list", params],
    queryFn: async ({ signal }) => {
      const rpc = createRpcClient();

      const res = await rpc.admin.users.$get({
        query: {
          ...params,
          page: String(params.page),
          pageSize: String(params.pageSize)
        }
      }, { init: { signal } });

      if (res.status !== 200) {
        throw new Error((await res.json()).message);
      }

      return res.json();
    },

    enabled: !!serverUrl && uid !== undefined,
    retry: false
  });
}
