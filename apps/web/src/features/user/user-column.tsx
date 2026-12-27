import { CircleCheck, CircleMinus, ShieldCheck, UserRound } from "lucide-react";
import type { DataTableColumn } from "#comp/data-table/features.ts";
import type { RpcClient, RpcOkData } from "#src/libs/rpc.ts";

export type UserRow = RpcOkData<RpcClient["admin"]["users"]["$get"]>["list"][number];

export const userColumns: DataTableColumn<UserRow>[] = [
  {
    accessorKey: "id",
    header: "ID",
    size: 76,
    cell: ({ row }) => <span className="text-muted-foreground tabular-nums">{row.original.id}</span>
  },
  {
    accessorKey: "username",
    header: "用户账号",
    size: 190,
    cell: ({ row }) => <span className="font-medium">{row.original.username}</span>
  },
  {
    accessorKey: "name",
    header: "姓名",
    size: 160
  },
  {
    accessorKey: "roleType",
    header: "角色",
    size: 118,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex items-center gap-1.5">
        {row.original.roleType === "admin" ? (
          <><ShieldCheck className="size-4 text-primary" />管理员</>
        ) : (
          <><UserRound className="size-4 text-muted-foreground" />收银员</>
        )}
      </span>
    )
  },
  {
    accessorKey: "enabled",
    header: "状态",
    size: 100,
    enableSorting: false,
    cell: ({ row }) => row.original.enabled ? (
      <span className="flex items-center gap-1.5 text-amount"><CircleCheck className="size-4" />启用</span>
    ) : (
      <span className="flex items-center gap-1.5 text-muted-foreground"><CircleMinus className="size-4" />停用</span>
    )
  }
];
