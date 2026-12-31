import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CircleCheck, CircleMinus, Eye, FolderTree, Pencil, Plus } from "lucide-react";
import z from "zod";
import { PERMISSIONS } from "@repo/shared/constants";
import { productListSchema, type ProductListParams } from "@repo/shared/schema";
import { useDataTable } from "#comp/data-table/use-data-table.ts";
import { Button } from "#comp/ui/button.tsx";
import { Dialog, DialogContent, DialogTitle } from "#comp/ui/dialog.tsx";
import { AdminDialog } from "#feat/admin/admin-dialog.tsx";
import { AdminList } from "#feat/admin/admin-list.tsx";
import { useListState } from "#feat/admin/workbench/list-state.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { buildCategoryRows } from "./category-tree.ts";
import { useCategory } from "./use-category.ts";
import { useProductChange, useProductList, type Product, type ProductChange } from "./use-product.ts";
import { ProductCategoryPanel } from "./product-category-panel.tsx";
import { productColumns } from "./product-columns.tsx";
import { ProductFilters } from "./product-filters.tsx";
import { ProductDetailDrawer } from "./product-detail-drawer.tsx";
import { ProductFormDrawer } from "./product-form-drawer.tsx";

// 标签快照中存的是解析后的布尔值和数字，不是 URL 参数。
const viewSchema = productListSchema.extend({
  category: z.union([z.literal("uncategorized"), z.int32().positive()]).optional(),
  trackInventory: z.boolean().optional(),
  isWeighted: z.boolean().optional(),
  categoryCollapsed: z.array(z.number()).default([]),
  categoryKeyword: z.string().default(""),
  treeOpen: z.boolean().default(true)
});

type Action =
  | { type: "create"; categoryId: number | null }
  | { type: "detail" | "edit" | "status"; product: Product };

const narrow = window.matchMedia("(max-width: 1023px)");
function subscribe(listener: () => void) {
  narrow.addEventListener("change", listener);
  return () => narrow.removeEventListener("change", listener);
}

export function Products() {
  const permissions = useAuthStore(s => s.permissions);
  const canReadTree = permissions.includes(PERMISSIONS.PRODUCT_CATEGORY_READ.code);
  const canCreate = permissions.includes(PERMISSIONS.PRODUCT_CREATE.code);
  const canUpdate = permissions.includes(PERMISSIONS.PRODUCT_UPDATE.code);
  const state = useListState("products", viewSchema);
  const { params, setParams } = state;
  const { treeOpen, categoryCollapsed, categoryKeyword, ...filters } = params;
  const categories = useCategory(canReadTree);
  const rows = useMemo(() => canReadTree ? buildCategoryRows(categories.data ?? []) : [], [categories.data, canReadTree]);
  const selected = rows.find(row => row.id === params.category);
  const categoryName = params.category === "uncategorized" ? "未分类" : selected?.name;
  const query = useProductList(filters);
  const mutation = useProductChange();
  const [action, setAction] = useState<Action>();
  const [floating, setFloating] = useState(false);
  const compact = useSyncExternalStore(subscribe, () => narrow.matches);
  const workspace = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const current = query.data?.list.find(item => String(item.id) === state.currentId);
  const unavailable = !current || query.isFetching || !!query.error;
  const table = useDataTable({
    columns: productColumns,
    data: query.data,
    params,
    setParams,
    sortBySchema: productListSchema.shape.sortBy,
    getRowId: row => String(row.id)
  });

  if (!compact && floating) setFloating(false);
  if (query.data && !query.isFetching && !query.error) {
    const lastPage = Math.max(1, Math.ceil(query.data.total / params.pageSize));
    if (params.page > lastPage) setParams({ ...params, page: lastPage });
    if (state.currentId && !current) state.setCurrentId(undefined);
  }

  function open(next: Action) {
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    mutation.reset();
    setAction(next);
  }

  function close() {
    setAction(undefined);
    requestAnimationFrame(() => {
      if (!workspace.current) return;
      const target = trigger.current;
      if (target?.isConnected && !target.matches(":disabled")) target.focus({ preventScroll: true });
      else (workspace.current.querySelector<HTMLElement>("tr[aria-selected=true]") ?? workspace.current).focus();
    });
  }

  function apply(change: Partial<ProductListParams>) {
    state.applyFilters(change, () => { if (!query.isFetching) void query.refetch(); });
  }

  const panel = (
    <ProductCategoryPanel
      rows={rows} allowed={canReadTree} loading={categories.isFetching} error={categories.error}
      retry={() => { if (canReadTree) void categories.refetch(); }}
      selected={params.category}
      select={category => {
        apply({ category });
        if (compact) {
          setFloating(false);
          requestAnimationFrame(() => workspace.current?.focus());
        }
      }}
      collapsed={categoryCollapsed}
      toggle={id => setParams({
        ...params, categoryCollapsed: categoryCollapsed.includes(id)
          ? categoryCollapsed.filter(value => value !== id) : [...categoryCollapsed, id]
      })}
      keyword={categoryKeyword}
      search={categoryKeyword => setParams({ ...params, categoryKeyword })}
      expanded={compact || treeOpen}
      selectedName={categoryName}
      togglePanel={compact ? undefined : () => setParams({ ...params, treeOpen: !treeOpen })}
    />
  );

  const actions = (
    <div className="flex flex-wrap items-center gap-1 border-r pr-1 max-xl:[&>button]:px-1.5">
      {compact && (
        <Button variant="toolbar" aria-expanded={floating} onClick={() => setFloating(true)}>
          <FolderTree />
          <span className="max-w-24 truncate">{categoryName ?? "分类"}</span>
        </Button>
      )}
      {canCreate && (
        <Button variant="toolbar" onClick={() => open({ type: "create", categoryId: selected?.enabled ? selected.id : null })}>
          <Plus />新增商品
        </Button>
      )}
      <Button variant="toolbar" disabled={unavailable} onClick={() => current && open({ type: "detail", product: current })}>
        <Eye />查看详情
      </Button>
      {canUpdate && (
        <>
          <Button variant="toolbar" disabled={unavailable} onClick={() => current && open({ type: "edit", product: current })}>
            <Pencil />编辑
          </Button>
          <Button variant="toolbar" disabled={unavailable} onClick={() => current && open({ type: "status", product: current })}>
            {current?.enabled ? <><CircleMinus />停用</> : <><CircleCheck />启用</>}
          </Button>
        </>
      )}
    </div>
  );
  const drawerProps = { rows, canReadTree, categoryError: categories.error, onClose: close };
  const statusText = action?.type === "status" && action.product.enabled ? "停用" : "启用";

  return (
    <div className="flex h-full min-w-0">
      {compact && floating && (
        <Dialog open onOpenChange={setFloating}>
          <DialogContent className="top-16 bottom-8 left-12 flex w-60 translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden pb-0 shadow-md">
            <DialogTitle>商品分类</DialogTitle>
            <div className="-mx-4 flex min-h-0 flex-1">{panel}</div>
          </DialogContent>
        </Dialog>
      )}
      <div ref={workspace} tabIndex={-1} className="@container/list min-w-0 flex-1 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset">
        <AdminList
          entity="商品" copyLabel="商品编码" copyValue={row => String(row.code)}
          table={table} state={state} query={query} actions={actions}
          tableSidebar={!compact && <div className={`flex shrink-0 border-r ${treeOpen ? "w-40" : "w-8"}`}>{panel}</div>}
          filterCount={[params.keyword, params.category, params.status, params.trackInventory, params.isWeighted].filter(v => v !== undefined).length}
          onEdit={query.isFetching || query.error ? undefined : product => open({ type: canUpdate ? "edit" : "detail", product })}
        >
          <ProductFilters
            filters={filters} onSearch={apply}
            onReset={() => apply({ keyword: undefined, category: undefined, status: undefined, isWeighted: undefined, trackInventory: undefined })}
          />
        </AdminList>
      </div>
      {action?.type === "create" && <ProductFormDrawer {...drawerProps} categoryId={action.categoryId} />}
      {(action?.type === "detail" || action?.type === "edit") && (
        <ProductDetailDrawer
          {...drawerProps} id={action.product.id} editing={action.type === "edit"}
          onEdit={canUpdate ? () => setAction({ ...action, type: "edit" }) : undefined}
        />
      )}
      {action?.type === "status" && (
        <AdminDialog<ProductChange>
          title={statusText + "商品"} submitText={statusText + "商品"} successText={"商品已" + statusText}
          mutation={mutation} onClose={close} destructive={action.product.enabled}
          getChange={() => ({ type: "status", id: action.product.id, enabled: !action.product.enabled })}
        >
          <p className="break-all">确认{statusText}商品「{action.product.name}」（{action.product.code}）？</p>
          <p className="mt-2 text-muted-foreground">
            {action.product.enabled ? "停用后商品将不可售。" : "启用后商品将恢复销售。"}库存数量和分类状态保持不变。
          </p>
        </AdminDialog>
      )}
    </div>
  );
}
