import { accountColumns } from "#feat/admin/account-columns.tsx";
import type { DataTableColumn } from "#comp/data-table/features.ts";
import type { RpcClient, RpcOkData } from "#src/libs/rpc.ts";

export type UserRow = RpcOkData<RpcClient["admin"]["users"]["$get"]>["list"][number];

const dateTime = new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "medium", hour12: false });

export const userColumns: DataTableColumn<UserRow>[] = [
  {
    accessorKey: "id",
    header: "ID",
    size: 64,
    cell: ({ row }) => <span className="text-muted-foreground tabular-nums">{row.original.id}</span>
  },
  {
    accessorKey: "username",
    header: "用户账号",
    size: 144,
    cell: ({ row }) => <span className="font-medium">{row.original.username}</span>
  },
  {
    accessorKey: "name",
    header: "姓名",
    size: 128
  },
  ...accountColumns<UserRow>(),
  {
    accessorKey: "createdAt",
    header: "创建时间",
    size: 164,
    cell: ({ row }) => <span className="tabular-nums">{dateTime.format(new Date(row.original.createdAt))}</span>
  }
];
