import { useMemo, useState } from "react";
import { ACCOUNT_TYPES, listQuerySchema, type AccountType } from "@repo/shared/schema";
import z from "zod";
import { DataTableFilterForm } from "#comp/data-table/data-table-filter.tsx";
import { useDataTable } from "#comp/data-table/use-data-table.ts";
import { Input } from "#comp/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";
import { AdminList } from "#feat/admin/admin-list.tsx";
import { useListState } from "#feat/admin/workbench/list-state.ts";
import { moduleName, permissionColumns, type PermissionRow } from "./permission-column.tsx";
import { usePermissionList } from "./use-permission-list.ts";

const permissionListSchema = listQuerySchema.extend({
  accountType: z.enum(ACCOUNT_TYPES).optional(),
  module: z.string().optional(),
  sortBy: z.enum(["id", "module", "name", "code"]).default("module"),
  sortOrder: z.enum(["asc", "desc"]).default("asc")
});

const accountOptions = [
  { value: "", label: "全部" },
  { value: "admin", label: "管理员" },
  { value: "cashier", label: "收银员" }
] as const;

const collator = new Intl.Collator("zh-CN", { numeric: true });

// 接口返回完整权限目录，筛选和排序只操作副本，避免修改查询缓存。
function paginatePermissions(rows: PermissionRow[], params: z.output<typeof permissionListSchema>) {
  const { page, pageSize, sortBy, sortOrder } = params;
  const keyword = params.keyword?.toLowerCase();
  const filtered = rows.filter(row => {
    if (params.accountType && row.accountType !== params.accountType) return false;
    if (params.module && row.module !== params.module) return false;
    return !keyword || [row.name, row.code, row.description, row.module, moduleName(row.module)]
      .some(text => text?.toLowerCase().includes(keyword));
  });
  filtered.sort((a, b) => {
    const result = sortBy === "module"
      ? collator.compare(moduleName(a.module), moduleName(b.module))
      : collator.compare(String(a[sortBy]), String(b[sortBy]));
    return (sortOrder === "asc" ? result : -result) || collator.compare(a.code, b.code);
  });
  const start = (page - 1) * pageSize;
  return { list: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize };
}

export function PermissionList() {
  const state = useListState("permissions", permissionListSchema);
  const { params, setParams } = state;
  const [keyword, setKeyword] = useState(params.keyword ?? "");
  const query = usePermissionList();
  const rows = query.data?.list;
  const modules = useMemo(() => {
    const ids = new Set(rows?.map(row => row.module));
    const items = Array.from(ids, value => ({ value, label: moduleName(value) }));
    items.sort((a, b) => collator.compare(a.label, b.label));
    return [{ value: "", label: "全部" }, ...items];
  }, [rows]);

  const data = useMemo(() => rows && paginatePermissions(rows, params), [rows, params]);
  const table = useDataTable({
    columns: permissionColumns,
    data,
    params,
    setParams,
    sortBySchema: permissionListSchema.shape.sortBy,
    getRowId: row => String(row.id)
  });

  function search(text: string, module?: string, accountType?: AccountType) {
    state.applyFilters({ keyword: text.trim() || undefined, module, accountType }, () => !query.isFetching && query.refetch());
  }

  return (
    <AdminList
      entity="权限" copyLabel="权限标识" copyValue={permission => permission.code}
      state={state} table={table} query={query}
      filterCount={[params.keyword, params.module, params.accountType].filter(Boolean).length}
    >
      <DataTableFilterForm
        onSearch={() => search(keyword, params.module, params.accountType)}
        onReset={() => {
          setKeyword("");
          search("");
        }}
      >
        <label className="flex items-center gap-2">
          关键词
          <Input
            type="search"
            placeholder="权限名称、标识或描述"
            maxLength={100}
            className="w-40 xl:w-60"
            value={keyword}
            onChange={event => setKeyword(event.target.value)}
          />
        </label>
        <div className="flex items-center gap-2">
          <label htmlFor="permission-module">所属模块</label>
          <Select
            items={modules}
            value={params.module ?? ""}
            onValueChange={value => search(keyword, value || undefined, params.accountType)}
          >
            <SelectTrigger id="permission-module" className="w-26">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {modules.map(item => (
                <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="permission-account">账号类型</label>
          <Select<AccountType | "">
            items={accountOptions}
            value={params.accountType ?? ""}
            onValueChange={value => search(keyword, params.module, value || undefined)}
          >
            <SelectTrigger id="permission-account" className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              {accountOptions.map(item => (
                <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </DataTableFilterForm>
    </AdminList>
  );
}
