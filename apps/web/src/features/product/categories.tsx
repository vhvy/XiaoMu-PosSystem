import { useMemo, useRef, useState } from "react";
import {
  ChevronsDownUp, ChevronsUpDown, CircleCheck, CircleMinus, FolderPlus, LoaderCircle,
  Pencil, Plus, RefreshCw, Search, SearchX, Trash2
} from "lucide-react";
import z from "zod";
import { PERMISSIONS } from "@repo/shared/constants";
import { DataTableLayout } from "#comp/data-table/data-table-layout.tsx";
import { DataTableToolbar } from "#comp/data-table/data-table-toolbar.tsx";
import { Button } from "#comp/ui/button.tsx";
import { Input } from "#comp/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";
import { useListState } from "#feat/admin/workbench/list-state.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { CategoryDialog, type CategoryAction } from "./category-dialog.tsx";
import { CategoryTable } from "./category-table.tsx";
import { buildCategoryRows, filterCategories } from "./category-tree.ts";
import { useCategory } from "./use-category.ts";

const viewSchema = z.object({
  page: z.literal(1).default(1),
  keyword: z.string().default(""),
  status: z.enum(["all", "enabled", "disabled"]).default("all"),
  collapsed: z.array(z.number()).default([])
});

const statuses = [
  { value: "all", label: "全部状态" },
  { value: "enabled", label: "启用" },
  { value: "disabled", label: "停用" }
] as const;

export function Categories() {
  const permissions = useAuthStore(s => s.permissions);
  const query = useCategory();
  const state = useListState("categories", viewSchema);
  const { params, setParams, setCurrentId } = state;
  const [action, setAction] = useState<CategoryAction>();
  const workspace = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const rows = useMemo(() => buildCategoryRows(query.data ?? []), [query.data]);
  const { visible, matches } = useMemo(
    () => filterCategories(rows, params.keyword, params.status, params.collapsed),
    [rows, params]
  );
  const current = visible.find(row => String(row.id) === state.currentId);
  const branches = rows.filter(row => row.childCount > 0);
  const allOpen = branches.every(row => !params.collapsed.includes(row.id));
  const ready = !!query.data && !query.error && !query.isFetching;
  const create = permissions.includes(PERMISSIONS.PRODUCT_CATEGORY_CREATE.code);
  const edit = permissions.includes(PERMISSIONS.PRODUCT_CATEGORY_UPDATE.code);
  const remove = permissions.includes(PERMISSIONS.PRODUCT_CATEGORY_DELETE.code);
  const blocked = !!current?.childCount && remove;

  function filter(keyword: string, status: typeof params.status) {
    setCurrentId(undefined);
    setParams({ ...params, keyword, status });
  }

  function clearFilters() {
    filter("", "all");
    search.current?.focus();
  }

  function toggle(id: number) {
    const collapsed = params.collapsed.includes(id)
      ? params.collapsed.filter(value => value !== id)
      : [...params.collapsed, id];
    setParams({ ...params, collapsed });
    if (current?.ancestors.includes(id)) setCurrentId(undefined);
  }

  function saved(id: number, parentId: number | null) {
    let nextId: number | undefined = id;
    if (action?.type === "delete") {
      const index = visible.findIndex(row => row.id === id);
      nextId = visible[index + 1]?.id ?? visible[index - 1]?.id;
    } else if (action?.type === "status") {
      // 切换状态时保留筛选和折叠位置，移出筛选结果后清除选择。
      if (params.status !== "all" && action.row.enabled === (params.status === "enabled")) nextId = undefined;
    } else {
      // 展开目标路径，确保新增或移动的分类不会被原来的筛选和折叠状态隐藏。
      const parent = rows.find(row => row.id === parentId);
      const collapsed = params.collapsed.filter(key => key !== parentId && !parent?.ancestors.includes(key));
      setParams({ ...params, collapsed, keyword: "", status: "all" });
    }
    setCurrentId(nextId === undefined ? undefined : String(nextId));
    requestAnimationFrame(() => {
      const row = workspace.current?.querySelector<HTMLElement>(`[data-category="${nextId}"]`);
      if (row) row.focus();
      else search.current?.focus();
    });
  }

  return (
    <div ref={workspace} className="h-full">
      <DataTableLayout>
        <DataTableToolbar>
          {create && (
            <>
              <Button disabled={!ready} onClick={() => setAction({ type: "create", parentId: null })}>
                <Plus />新增分类
              </Button>
              <Button
                variant="toolbar"
                disabled={!ready || !current}
                onClick={() => current && setAction({ type: "create", parentId: current.id })}
              >
                <FolderPlus />新增子分类
              </Button>
            </>
          )}
          {edit && (
            <>
              <Button variant="toolbar" disabled={!ready || !current} onClick={() => current && setAction({ type: "edit", row: current })}>
                <Pencil />编辑
              </Button>
              <Button variant="toolbar" disabled={!ready || !current} onClick={() => current && setAction({ type: "status", row: current })}>
                {current?.enabled ? <><CircleMinus />停用</> : <><CircleCheck />启用</>}
              </Button>
            </>
          )}
          {remove && (
            <Button
              variant="toolbar"
              className="text-destructive"
              disabled={!ready || !current || blocked}
              onClick={() => current && setAction({ type: "delete", row: current })}
            >
              <Trash2 />删除
            </Button>
          )}
          {(create || edit || remove) && <span className="mx-1 h-5 border-l" />}
          <Button variant="toolbar" onClick={() => query.refetch()} disabled={query.isFetching}>
            <RefreshCw className={query.isFetching ? "animate-spin" : undefined} />
            {query.isFetching ? "正在更新…" : "刷新"}
          </Button>
          <Button
            variant="toolbar"
            className="ml-auto"
            disabled={!branches.length || !!matches}
            onClick={() => {
              setParams({ ...params, collapsed: allOpen ? branches.map(row => row.id) : [] });
              if (allOpen && current?.parentId != null) setCurrentId(undefined);
            }}
          >
            {allOpen ? <><ChevronsDownUp />全部折叠</> : <><ChevronsUpDown />全部展开</>}
          </Button>
        </DataTableToolbar>
        <div className="flex shrink-0 items-center gap-2 border-b bg-background px-3 py-2">
          <label className="relative w-64">
            <Search aria-hidden className="absolute top-2 left-2.5 size-4 text-muted-foreground" />
            <Input
              ref={search}
              type="search"
              aria-label="搜索分类名称"
              placeholder="搜索分类名称"
              className="pl-8"
              value={params.keyword}
              onChange={event => filter(event.target.value, params.status)}
            />
          </label>
          <Select
            items={statuses}
            value={params.status}
            onValueChange={status => { if (status) filter(params.keyword, status); }}
          >
            <SelectTrigger aria-label="分类状态" className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {statuses.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="sm" disabled={!params.keyword && params.status === "all"} onClick={clearFilters}>
            重置
          </Button>
          {matches && <span role="status" className="ml-auto text-xs text-muted-foreground">匹配 {matches.size} 项，保留上级路径</span>}
        </div>
        {query.error && (
          <div role="alert" className="flex items-center gap-3 border-b px-3 py-2 text-sm text-destructive">
            {query.data ? "更新失败，当前显示上次结果。" : "分类加载失败。"}
            {query.error instanceof TypeError || query.error instanceof DOMException
              ? "请检查服务器连接后重试。" : query.error.message}
            <Button variant="outline" size="sm" disabled={query.isFetching} onClick={() => query.refetch()}>重试</Button>
          </div>
        )}
        {visible.length ? (
          <CategoryTable
            rows={visible}
            currentId={current && String(current.id)}
            collapsed={params.collapsed}
            matches={matches}
            initialScroll={state.scroll}
            onScroll={state.onScroll}
            onSelect={setCurrentId}
            onToggle={toggle}
            onAction={setAction}
            canCreate={ready && create}
            canEdit={ready && edit}
            canDelete={ready && remove}
          />
        ) : (
          <div role="status" className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            {query.isPending ? <><LoaderCircle className="size-6 animate-spin" />正在加载分类…</> : query.data && (
              <>
                <SearchX className="size-6" />
                {matches ? "没有匹配的分类" : "尚无商品分类"}
                {matches
                  ? <Button variant="outline" onClick={clearFilters}>清除筛选</Button>
                  : create && <Button disabled={!ready} onClick={() => setAction({ type: "create", parentId: null })}>新增分类</Button>}
              </>
            )}
          </div>
        )}
        {query.data && (
          <div className="flex h-9 shrink-0 items-center gap-3 border-t bg-muted px-3 text-[13px]">
            <span className="shrink-0 tabular-nums">共 {rows.length} 个分类</span>
            <span className="truncate border-l pl-3 text-muted-foreground" title={current?.path}>
              {current?.path ?? (create || edit || remove ? "请选择分类后操作" : "只读")}
            </span>
            {blocked && <span className="ml-auto shrink-0 text-xs text-muted-foreground">含子分类，无法删除</span>}
          </div>
        )}
      </DataTableLayout>
      {action && <CategoryDialog action={action} rows={rows} onClose={() => setAction(undefined)} onSaved={saved} />}
    </div>
  );
}
