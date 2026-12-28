import { useRef, useState } from "react";
import { CircleCheck, CircleMinus, Pencil, Plus, Trash2 } from "lucide-react";
import { PERMISSIONS } from "@repo/shared/constants";
import { userListSchema } from "@repo/shared/schema";
import { useDataTable } from "#comp/data-table/use-data-table.ts";
import { Button } from "#comp/ui/button.tsx";
import { AccountFilterForm } from "#feat/admin/account-filters.tsx";
import { AdminList } from "#feat/admin/admin-list.tsx";
import { useListState } from "#feat/admin/workbench/list-state.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useUserList } from "./use-user-list.ts";
import { userColumns, type UserRow } from "./user-column.tsx";
import { UserDialog } from "./user-dialog.tsx";
import { UserForm } from "./user-form.tsx";

type Action = { type: "create" } | { type: "edit" | "delete" | "status"; user: UserRow };

export function UserList() {
  const [action, setAction] = useState<Action>();
  const firstAction = useRef<HTMLDivElement>(null);
  const operator = useAuthStore(s => s.user);
  const permissions = useAuthStore(s => s.permissions);
  const superAdmin = operator?.isSuperAdmin === true;
  const canCreate = permissions.includes(PERMISSIONS.USER_CREATE.code);
  const canUpdate = permissions.includes(PERMISSIONS.USER_UPDATE.code);
  const canDelete = permissions.includes(PERMISSIONS.USER_DELETE.code);

  const state = useListState("users", userListSchema);
  const { params, setParams } = state;
  const query = useUserList(params);
  const current = query.data?.list.find(user => String(user.id) === state.currentId);
  const table = useDataTable({
    columns: userColumns,
    data: query.data,
    params,
    setParams,
    sortBySchema: userListSchema.shape.sortBy,
    getRowId: row => String(row.id)
  });

  function canManage(user: UserRow) {
    return !user.isSuperAdmin && user.id !== operator?.uid && (superAdmin || user.accountType === "cashier");
  }

  const unavailable = !current || !canManage(current) || query.isFetching || !!query.error;
  const statusText = current?.enabled ? "停用" : "启用";

  if (query.data && !query.isFetching && !query.error) {
    const lastPage = Math.max(1, Math.ceil(query.data.total / params.pageSize));
    if (params.page > lastPage) setParams({ ...params, page: lastPage });
    if (state.currentId && !current) state.setCurrentId(undefined);
  }

  function close(saved: boolean) {
    setAction(undefined);
    if (saved && (action?.type === "delete" || (action?.type === "status" && params.status))) {
      state.setCurrentId(undefined);
      requestAnimationFrame(() => {
        const group = firstAction.current;
        if (group) (group.querySelector<HTMLButtonElement>("button:enabled") ?? group).focus();
      });
    }
  }

  const actions = (canCreate || canUpdate || canDelete) && (
    <div ref={firstAction} tabIndex={-1} className="flex items-center gap-1 border-r pr-1 max-xl:[&>button]:px-1.5">
      {canCreate && (
        <Button variant="toolbar" onClick={() => setAction({ type: "create" })}>
          <Plus />新增
        </Button>
      )}
      {canUpdate && (
        <Button variant="toolbar" disabled={unavailable} onClick={() => current && setAction({ type: "edit", user: current })}>
          <Pencil />编辑
        </Button>
      )}
      {canUpdate && (
        <Button variant="toolbar" disabled={unavailable} onClick={() => current && setAction({ type: "status", user: current })}>
          {current?.enabled ? <CircleMinus /> : <CircleCheck />}{statusText}
        </Button>
      )}
      {canDelete && (
        <Button
          variant="toolbar"
          className="text-destructive"
          disabled={unavailable}
          onClick={() => current && setAction({ type: "delete", user: current })}
        >
          <Trash2 />删除
        </Button>
      )}
      {current && !canManage(current) && (canUpdate || canDelete) && (
        <span className="px-1 text-xs text-muted-foreground">
          {current.id === operator?.uid ? "本人账号只读" : "管理员账号只读"}
        </span>
      )}
    </div>
  );

  return (
    <>
      <AdminList
        entity="用户" copyLabel="账号" copyValue={user => user.username}
        state={state} table={table} query={query}
        actions={actions}
        onEdit={!canUpdate || query.isFetching || query.error ? undefined : user => {
          if (canManage(user)) setAction({ type: "edit", user });
        }}
        filterCount={[params.keyword, params.accountType, params.status].filter(Boolean).length}
      >
        <AccountFilterForm
          placeholder="姓名或账号"
          filters={params}
          onSearch={filters => state.applyFilters(filters, () => !query.isFetching && query.refetch())}
        />
      </AdminList>
      {(action?.type === "create" || action?.type === "edit") && (
        <UserForm
          user={action.type === "edit" ? action.user : undefined}
          defaultAccountType={params.accountType}
          canManageAdmins={superAdmin}
          onClose={close}
        />
      )}
      {action?.type === "delete" && (
        <UserDialog
          title="删除用户"
          submitText="删除用户"
          successText="用户已删除"
          destructive
          getChange={() => ({ type: "delete", id: action.user.id })}
          onClose={close}
        >
          <p className="break-all">
            删除用户「{action.user.name}」（{action.user.username}）后，其登录会话和角色关联也会被删除。此操作无法撤销。
          </p>
        </UserDialog>
      )}
      {action?.type === "status" && (
        <UserDialog
          title={action.user.enabled ? "停用用户" : "启用用户"}
          submitText={action.user.enabled ? "停用用户" : "启用用户"}
          successText={action.user.enabled ? "用户已停用" : "用户已启用"}
          destructive={action.user.enabled}
          getChange={() => ({ type: "status", id: action.user.id, enabled: !action.user.enabled })}
          onClose={close}
        >
          <p className="break-all">
            用户「{action.user.name}」（{action.user.username}）
            {action.user.enabled
              ? "停用后将无法登录，已有会话将失效。已分配的角色会保留。"
              : "启用后可重新登录，并获得已启用角色的权限。"}
          </p>
        </UserDialog>
      )}
    </>
  );
}
