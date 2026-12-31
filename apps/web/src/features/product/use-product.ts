import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateProductInput, ProductListParams, UpdateProductInput } from "@repo/shared/schema";
import { createRpcClient, type RpcClient, type RpcOkData } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

export type Product = RpcOkData<RpcClient["admin"]["products"][":id"]["$get"]>;
export type ProductChange =
  | { type: "create"; json: CreateProductInput }
  | { type: "edit"; id: number; json: UpdateProductInput }
  | { type: "status"; id: number; enabled: boolean };

function useProductKey() {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);
  return [serverUrl, uid, "product", "catalog"] as const;
}

function flag(value?: boolean) {
  if (value !== undefined) return value ? "true" : "false";
}

function readOptions(signal: AbortSignal) {
  return { init: { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) } };
}

export function useProductList(params: ProductListParams) {
  const key = useProductKey();
  return useQuery({
    queryKey: [...key, "list", params],
    enabled: !!key[0] && key[1] !== undefined,
    networkMode: "always",
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await createRpcClient().admin.products.$get({
        query: {
          ...params,
          page: String(params.page),
          pageSize: String(params.pageSize),
          category: params.category?.toString(),
          trackInventory: flag(params.trackInventory),
          isWeighted: flag(params.isWeighted)
        }
      }, readOptions(signal));
      if (!response.ok) throw new Error((await response.json()).message);
      return response.json();
    }
  });
}

export function useProduct(id: number) {
  const key = useProductKey();
  return useQuery({
    queryKey: [...key, "detail", id],
    networkMode: "always",
    retry: false,
    // 每次打开读取最新详情，编辑期间保持同一份基准值。
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      const response = await createRpcClient().admin.products[":id"].$get({
        param: { id: String(id) }
      }, readOptions(signal));
      if (!response.ok) throw new Error((await response.json()).message);
      return response.json();
    }
  });
}

function sendChange(change: ProductChange) {
  const api = createRpcClient().admin.products;
  const options = { init: { signal: AbortSignal.timeout(15000) } };
  if (change.type === "create") return api.$post({ json: change.json }, options);
  const param = { id: String(change.id) };
  if (change.type === "status") return api[":id"].status.$patch({ param, json: { enabled: change.enabled } }, options);
  return api[":id"].$patch({ param, json: change.json }, options);
}

export function useProductChange() {
  const key = useProductKey();
  const client = useQueryClient();
  return useMutation({
    retry: false,
    networkMode: "always",
    mutationFn: async (change: ProductChange) => {
      const response = await sendChange(change);
      if (!response.ok) throw new Error((await response.json()).message || "商品操作失败，请核对后重试。");
      await response.json();
      await client.invalidateQueries({ queryKey: [...key, "list"] });
    }
  });
}
