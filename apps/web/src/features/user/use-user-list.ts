import { createRpcClient } from "#src/libs/rpc.ts";
import { useConfigStore } from "#src/stores/config-store.ts";
import type { UserListParams } from "@repo/shared/schema";
import { useQuery } from "@tanstack/react-query";

export function useUserList(params: UserListParams) {
  const serverUrl = useConfigStore(s => s.serverUrl);

  return useQuery({
    queryKey: [serverUrl, "user", "list", params],
    queryFn: async () => {
      const rpc = createRpcClient();

      const res = await rpc.admin.users.$get({
        query: {
          ...params,
          page: String(params.page),
          pageSize: String(params.pageSize)
        }
      });

      if (res.status !== 200) {
        throw new Error((await res.json()).message);
      }

      return res.json();
    },

    enabled: !!serverUrl
  });
}