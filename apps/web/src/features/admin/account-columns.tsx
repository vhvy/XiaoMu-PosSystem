import { CircleCheck, CircleMinus, ShieldCheck, UserRound } from "lucide-react";
import type { AccountType } from "@repo/shared/schema";
import type { DataTableColumn } from "#comp/data-table/features.ts";

export function accountTypeColumn<T extends { accountType: AccountType; isSuperAdmin?: boolean }>(): DataTableColumn<T> {
  return {
    accessorKey: "accountType",
    header: "账号类型",
    size: 118,
    enableSorting: false,
    cell: ({ row }) => (
      <span className="flex items-center gap-1.5">
        {row.original.accountType === "admin" ? (
          <><ShieldCheck className="size-4 text-primary" />{row.original.isSuperAdmin ? "超级管理员" : "管理员"}</>
        ) : (
          <><UserRound className="size-4 text-muted-foreground" />收银员</>
        )}
      </span>
    )
  };
}

export function accountColumns<T extends { accountType: AccountType; enabled: boolean }>(): DataTableColumn<T>[] {
  return [
    accountTypeColumn<T>(),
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
}
