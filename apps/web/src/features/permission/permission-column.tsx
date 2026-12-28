import type { DataTableColumn } from "#comp/data-table/features.ts";
import { accountTypeColumn } from "#feat/admin/account-columns.tsx";
import type { RpcClient, RpcOkData } from "#libs/rpc.ts";

export type PermissionRow = RpcOkData<RpcClient["admin"]["permissions"]["$get"]>["list"][number];

const moduleNames = new Map([
  ["order", "订单管理"],
  ["product", "商品管理"],
  ["user", "用户管理"],
  ["store", "门店管理"]
]);

export function moduleName(id: string) {
  return moduleNames.get(id) ?? id;
}

export const permissionColumns: DataTableColumn<PermissionRow>[] = [
  {
    accessorKey: "id",
    header: "ID",
    size: 62,
    cell: ({ row }) => <span className="text-muted-foreground tabular-nums">{row.original.id}</span>
  },
  accountTypeColumn<PermissionRow>(),
  {
    accessorKey: "module",
    header: "所属模块",
    size: 106,
    cell: ({ row }) => moduleName(row.original.module)
  },
  {
    accessorKey: "name",
    header: "权限名称",
    size: 108,
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>
  },
  {
    accessorKey: "code",
    header: "权限标识",
    size: 168,
    cell: ({ row }) => <code className="text-primary">{row.original.code}</code>
  },
  {
    accessorKey: "description",
    header: "描述",
    size: 156,
    enableSorting: false,
    cell: ({ row }) => row.original.description || "—"
  }
];
