import type { DataTableColumn } from "#comp/data-table/features.ts";
import { accountColumns } from "#feat/admin/account-columns.tsx";
import type { RpcClient, RpcOkData } from "#libs/rpc.ts";

export type RoleRow = RpcOkData<RpcClient["admin"]["roles"]["$get"]>["list"][number];

const dateTime = new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "medium", hour12: false });

export const roleColumns: DataTableColumn<RoleRow>[] = [
  {
    accessorKey: "id",
    header: "ID",
    size: 64,
    cell: ({ row }) => <span className="text-muted-foreground tabular-nums">{row.original.id}</span>
  },
  {
    accessorKey: "name",
    header: "角色名称",
    size: 128,
    cell: ({ row }) => <span className="font-medium">{row.original.name}</span>
  },
  ...accountColumns<RoleRow>(),
  {
    accessorKey: "description",
    header: "描述",
    size: 144,
    enableSorting: false,
    cell: ({ row }) => row.original.description || "—"
  },
  {
    accessorKey: "createdAt",
    header: "创建时间",
    size: 164,
    cell: ({ row }) => <span className="tabular-nums">{dateTime.format(new Date(row.original.createdAt))}</span>
  }
];
