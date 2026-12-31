import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateProductCategoryOutput, UpdateProductCategoryOutput } from "@repo/shared/schema";
import { createRpcClient, type RpcClient, type RpcOkData } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

export type Category = RpcOkData<RpcClient["admin"]["product-categories"]["$get"]>[number];
export type CategoryChange =
  | { type: "create"; json: CreateProductCategoryOutput }
  | { type: "edit"; id: number; json: UpdateProductCategoryOutput }
  | { type: "status"; id: number; enabled: boolean }
  | { type: "delete"; id: number };

function useCategoryKey() {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);
  return [serverUrl, uid, "product", "category"] as const;
}

export function useCategory(enabled = true) {
  const queryKey = useCategoryKey();
  return useQuery({
    queryKey,
    // 门店局域网可独立运行，断网时也让手动刷新返回明确结果。
    networkMode: "always",
    queryFn: async ({ signal }) => {
      const res = await createRpcClient().admin["product-categories"].$get({}, {
        init: { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) }
      });

      if (res.status !== 200) throw new Error((await res.json()).message);
      return res.json();
    },
    enabled: enabled && !!queryKey[0] && queryKey[1] !== undefined,
    retry: false
  });
}

function sendChange(change: CategoryChange) {
  const api = createRpcClient().admin["product-categories"];
  const options = { init: { signal: AbortSignal.timeout(15000) } };
  if (change.type === "create") return api.$post({ json: change.json }, options);
  const param = { id: String(change.id) };
  if (change.type === "status") return api[":id"].status.$patch({ param, json: { enabled: change.enabled } }, options);
  return change.type === "edit"
    ? api[":id"].$patch({ param, json: change.json }, options)
    : api[":id"].$delete({ param }, options);
}

export function useCategoryChange(onSaved: (id: number) => void) {
  const queryKey = useCategoryKey();
  const client = useQueryClient();
  return useMutation({
    retry: false,
    networkMode: "always",
    mutationFn: async (change: CategoryChange) => {
      const response = await sendChange(change);
      if (!response.ok) throw new Error((await response.json()).message || "操作失败，请检查分类信息。");
      const { id } = await response.json();
      await client.invalidateQueries({ queryKey });
      onSaved(id);
    }
  });
}
