import { createRpcClient } from "#libs/rpc.ts";
import { useConfigStore } from "#stores/config-store.ts";
import { useQuery } from "@tanstack/react-query";

export function useStoreInfo() {
  const serverUrl = useConfigStore(s => s.serverUrl);

  return useQuery({
    queryKey: [serverUrl, "store", "info"],

    queryFn: async () => {
      const rpc = createRpcClient();
      const res = await rpc.store.$get();

      if (res.status !== 200) {
        throw new Error("获取门店信息失败");
      }

      return res.json();
    },

    enabled: !!serverUrl,
    staleTime: 5 * 60 * 1000
  });
}
