import { useState } from "react";
import { Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { userListSchema } from "@repo/shared/schema";
import { DataTable } from "#comp/data-table/data-table.tsx";
import { DataTableControls, DataTableLayout } from "#comp/data-table/data-table-layout.tsx";
import { DataTablePagination } from "#comp/data-table/data-table-pagination.tsx";
import { DataTableFilter } from "#comp/data-table/data-table-filter.tsx";
import { DataTableToolbar } from "#comp/data-table/data-table-toolbar.tsx";
import { useDataTable } from "#comp/data-table/use-data-table.ts";
import { Button } from "#comp/ui/button.tsx";
import { useUserList } from "./use-user-list.ts";
import { userColumns } from "./user-column.tsx";
import { UserFilterForm, type UserFilters } from "./user-filters.tsx";

export function UserList() {
  const [params, setParams] = useState(
    () => userListSchema.parse({})
  );
  const [currentId, setCurrentId] = useState<string>();
  const { data, isFetching, error, refetch } = useUserList(params);
  const current = data?.list.find(user => String(user.id) === currentId);
  const filterCount = [params.keyword, params.roleType, params.status].filter(Boolean).length;

  const table = useDataTable({
    columns: userColumns,
    data,
    params,
    setParams,
    sortBySchema: userListSchema.shape.sortBy,
    getRowId: row => String(row.id)
  });

  function applyFilters(filters: UserFilters) {
    if (params.page === 1 && params.keyword === filters.keyword
      && params.roleType === filters.roleType && params.status === filters.status) {
      if (!isFetching) void refetch();
      return;
    }
    setCurrentId(undefined);
    setParams(prev => ({ ...prev, ...filters, page: 1 }));
  }

  async function copyUsername() {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current.username);
      toast.success("已复制用户账号");
    } catch {
      toast.error("无法访问剪贴板，请手动复制账号");
    }
  }

  return (
    <DataTableLayout>
      <DataTableControls>
        <DataTableToolbar>
          <Button variant="toolbar" onClick={copyUsername} disabled={!current}>
            <Copy />复制账号
          </Button>
          <Button variant="toolbar" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? "animate-spin" : undefined} />
            {isFetching ? "正在更新…" : "刷新"}
          </Button>
          {!current && (
            <span className="ml-2 border-l pl-3 text-xs text-muted-foreground">
              选择一行可复制账号
            </span>
          )}
        </DataTableToolbar>
        <DataTableFilter activeCount={filterCount}>
          <UserFilterForm onSearch={applyFilters} />
        </DataTableFilter>
      </DataTableControls>

      {error && (
        <div role="alert" className="flex items-center gap-3 border-b bg-background px-3 py-2 text-sm text-destructive">
          {data ? "更新失败，当前显示上次结果。" : "用户列表加载失败。"}{error.message}
          <Button variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>重试</Button>
        </div>
      )}

      {(!error || data) && (
        <>
          <DataTable
            table={table}
            loading={isFetching}
            currentId={currentId}
            onCurrentChange={setCurrentId}
            emptyText={filterCount ? "没有匹配的用户，请调整筛选条件" : "暂无用户"}
          />
          <DataTablePagination table={table} pending={!data} />
        </>
      )}
    </DataTableLayout>
  );
}
