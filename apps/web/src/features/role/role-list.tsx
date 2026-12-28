import { useRef, useState } from "react";
import { CircleCheck, CircleMinus, KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { roleListSchema } from "@repo/shared/schema";
import { useDataTable } from "#comp/data-table/use-data-table.ts";
import { Button } from "#comp/ui/button.tsx";
import { AccountFilterForm } from "#feat/admin/account-filters.tsx";
import { AdminList } from "#feat/admin/admin-list.tsx";
import { useListState } from "#feat/admin/workbench/list-state.ts";
import { roleColumns, type RoleRow } from "./role-column.tsx";
import { RoleDialog } from "./role-dialog.tsx";
import { RoleForm } from "./role-form.tsx";
import { RolePermissions } from "./role-permissions.tsx";
import { useRoleList } from "./use-role-list.ts";

type Action = { type: "create" } | { type: "edit" | "delete" | "status" | "permissions"; role: RoleRow };

export function RoleList() {
  const [action, setAction] = useState<Action>();
  const addButton = useRef<HTMLButtonElement>(null);
  const state = useListState("roles", roleListSchema);
  const { params, setParams } = state;
  const query = useRoleList(params);
  const current = query.data?.list.find(role => String(role.id) === state.currentId);
  const unavailable = !current || query.isFetching || !!query.error;
  const statusText = current?.enabled ? "停用" : "启用";
  const table = useDataTable({
    columns: roleColumns,
    data: query.data,
    params,
    setParams,
    sortBySchema: roleListSchema.shape.sortBy,
    getRowId: row => String(row.id)
  });

  // 删除或停用可能使当前筛选结果的最后一页消失。
  if (query.data && !query.isFetching && !query.error) {
    const lastPage = Math.max(1, Math.ceil(query.data.total / params.pageSize));
    if (params.page > lastPage) setParams({ ...params, page: lastPage });
  }

  function close(saved: boolean) {
    setAction(undefined);
    if (saved && (action?.type === "delete" || (action?.type === "status" && params.status))) {
      state.setCurrentId(undefined);
      requestAnimationFrame(() => addButton.current?.focus());
    }
  }

  const actions = (
    <div className="flex items-center gap-1 border-r pr-1 max-xl:[&>button]:px-1.5">
      <Button variant="toolbar" ref={addButton} onClick={() => setAction({ type: "create" })}>
        <Plus />新增
      </Button>
      <Button variant="toolbar" disabled={unavailable} onClick={() => current && setAction({ type: "edit", role: current })}>
        <Pencil />编辑
      </Button>
      <Button variant="toolbar" disabled={unavailable} onClick={() => current && setAction({ type: "permissions", role: current })}>
        <KeyRound />分配权限
      </Button>
      <Button variant="toolbar" disabled={unavailable} onClick={() => current && setAction({ type: "status", role: current })}>
        {current?.enabled ? <CircleMinus /> : <CircleCheck />}{statusText}
      </Button>
      <Button
        variant="toolbar"
        className="text-destructive"
        disabled={unavailable}
        onClick={() => current && setAction({ type: "delete", role: current })}
      >
        <Trash2 />删除
      </Button>
    </div>
  );

  return (
    <>
      <AdminList
        entity="角色" copyLabel="角色名称" copyValue={role => role.name}
        state={state} table={table} query={query}
        actions={actions}
        onEdit={query.isFetching || query.error ? undefined : role => setAction({ type: "edit", role })}
        filterCount={[params.keyword, params.accountType, params.status].filter(Boolean).length}
      >
        <AccountFilterForm
          placeholder="角色名称或描述"
          filters={params}
          onSearch={filters => state.applyFilters(filters, () => !query.isFetching && query.refetch())}
        />
      </AdminList>
      {(action?.type === "create" || action?.type === "edit") && (
        <RoleForm
          role={action.type === "edit" ? action.role : undefined}
          defaultAccountType={params.accountType}
          onClose={close}
        />
      )}
      {action?.type === "permissions" && <RolePermissions role={action.role} onClose={close} />}
      {action?.type === "delete" && (
        <RoleDialog
          title="删除角色"
          submitText="删除角色"
          successText="角色已删除"
          destructive
          getChange={() => ({ type: "delete", id: action.role.id })}
          onClose={close}
        >
          <p className="break-all">删除{action.role.accountType === "admin" ? "管理员" : "收银员"}角色「{action.role.name}」后，其权限配置也会被删除，此操作无法撤销。</p>
        </RoleDialog>
      )}
      {action?.type === "status" && (
        <RoleDialog
          title={action.role.enabled ? "停用角色" : "启用角色"}
          submitText={action.role.enabled ? "停用角色" : "启用角色"}
          successText={action.role.enabled ? "角色已停用" : "角色已启用"}
          destructive={action.role.enabled}
          getChange={() => ({ type: "status", id: action.role.id, enabled: !action.role.enabled })}
          onClose={close}
        >
          <p className="break-all">
            {action.role.accountType === "admin" ? "管理员" : "收银员"}角色「{action.role.name}」
            {action.role.enabled
              ? "停用后，关联用户将不再通过该角色获得权限。已有权限配置会保留。"
              : "启用后，关联用户将获得此角色已分配的权限。"}
          </p>
        </RoleDialog>
      )}
    </>
  );
}
