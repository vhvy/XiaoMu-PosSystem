import type { ReactNode } from "react";
import type { RowData } from "@tanstack/react-table";
import { Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "#comp/data-table/data-table.tsx";
import { DataTableControls, DataTableLayout } from "#comp/data-table/data-table-layout.tsx";
import { DataTablePagination } from "#comp/data-table/data-table-pagination.tsx";
import { DataTableFilter } from "#comp/data-table/data-table-filter.tsx";
import { DataTableToolbar } from "#comp/data-table/data-table-toolbar.tsx";
import type { DataTableInstance } from "#comp/data-table/features.ts";
import { Button } from "#comp/ui/button.tsx";
import type { useListState } from "./workbench/list-state.ts";
import type { UseQueryResult } from "@tanstack/react-query";

interface AdminListProps<T extends RowData> {
  entity: string;
  copyLabel: string;
  copyValue: (row: T) => string;
  table: DataTableInstance<T>;
  state: Pick<ReturnType<typeof useListState>, "currentId" | "setCurrentId" | "scroll" | "onScroll">;
  query: Pick<UseQueryResult<{ list: T[] }>, "data" | "isFetching" | "error" | "refetch">;
  filterCount: number;
  actions?: ReactNode;
  tableSidebar?: ReactNode;
  onEdit?: (row: T) => void;
  children: ReactNode;
}

export function AdminList<T extends RowData>({
  entity, copyLabel, copyValue, table, state, query, filterCount, actions, tableSidebar, onEdit, children
}: AdminListProps<T>) {
  const { data, isFetching, error, refetch } = query;
  const current = table.getRowModel().rows.find(row => row.id === state.currentId)?.original;

  async function copySelected() {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(copyValue(current));
      toast.success(`已复制${copyLabel}`);
    } catch {
      toast.error(`无法访问剪贴板，请手动复制${copyLabel}`);
    }
  }

  return (
    <DataTableLayout>
      <DataTableControls>
        <DataTableToolbar>
          {actions}
          <Button variant="toolbar" onClick={copySelected} disabled={!current} className={actions ? "max-xl:px-1.5" : undefined}>
            <Copy /><span>复制<span className={actions ? "max-xl:sr-only" : undefined}>{copyLabel}</span></span>
          </Button>
          <Button variant="toolbar" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? "animate-spin" : undefined} />
            {isFetching ? "正在更新…" : "刷新"}
          </Button>
          {!current && (
            <span className="ml-1 border-l pl-2 text-xs text-muted-foreground @max-4xl/list:sr-only">
              {actions ? `请先选择${entity}` : `选择一行可复制${copyLabel}`}
            </span>
          )}
        </DataTableToolbar>
        <DataTableFilter activeCount={filterCount}>
          {children}
        </DataTableFilter>
      </DataTableControls>

      {error && (
        <div role="alert" className="flex items-center gap-3 border-b bg-background px-3 py-2 text-sm text-destructive">
          {data ? "更新失败，当前显示上次结果。" : `${entity}列表加载失败。`}{error.message}
          <Button variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>重试</Button>
        </div>
      )}

      <div className={tableSidebar ? "flex min-h-0 flex-1" : "contents"}>
        {tableSidebar}
        {(!error || data) && (
          <DataTable
            table={table}
            loading={isFetching}
            currentId={state.currentId}
            onCurrentChange={state.setCurrentId}
            onRowDoubleClick={onEdit}
            initialScroll={state.scroll}
            onScroll={state.onScroll}
            emptyText={filterCount ? `没有匹配的${entity}，请调整筛选条件` : `暂无${entity}`}
          />
        )}
      </div>
      {(!error || data) && <DataTablePagination table={table} pending={!data} />}
    </DataTableLayout>
  );
}
