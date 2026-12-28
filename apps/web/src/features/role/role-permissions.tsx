import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "#comp/ui/button.tsx";
import { Checkbox } from "#comp/ui/checkbox.tsx";
import { moduleName } from "#feat/permission/permission-column.tsx";
import { fetchPermissionList } from "#feat/permission/use-permission-list.ts";
import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";
import type { RoleRow } from "./role-column.tsx";
import { RoleDialog } from "./role-dialog.tsx";

function useRolePermissions({ id, accountType }: RoleRow) {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);

  // 全量覆盖授权，打开时同时读取两份数据，编辑期间不让后台刷新替换勾选基准。
  return useQuery({
    queryKey: [serverUrl, uid, "role", id, "permissions", accountType],
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ signal }) => {
      const [{ list }, res] = await Promise.all([
        fetchPermissionList(signal, accountType),
        createRpcClient().admin.roles[":id"].permissions.$get({
          param: { id: String(id) }
        }, { init: { signal } })
      ]);
      if (res.status !== 200) throw new Error((await res.json()).message);
      const { permissionIds } = await res.json();
      const ids = new Set(list.map(item => item.id));
      if (permissionIds.some(value => !ids.has(value))) {
        throw new Error("权限目录已变更，请重新加载。");
      }
      return { groups: Map.groupBy(list, item => item.module), total: list.length, permissionIds };
    }
  });
}

interface RolePermissionsProps {
  role: RoleRow;
  onClose: (saved: boolean) => void;
}

export function RolePermissions({ role, onClose }: RolePermissionsProps) {
  const { data, error, refetch, isFetching } = useRolePermissions(role);
  const [draft, setDraft] = useState<Set<number>>();
  const selected = draft ?? new Set(data?.permissionIds);
  const dirty = !!data && (selected.size !== data.permissionIds.length
    || data.permissionIds.some(id => !selected.has(id)));

  function toggle(ids: number[], checked: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    setDraft(next);
  }

  return (
    <RoleDialog
      wide
      title={`分配权限 · ${role.name}（${role.accountType === "admin" ? "管理员" : "收银员"}）`}
      dirty={dirty}
      confirmOnClose={false}
      disabled={!dirty || isFetching || !!error}
      submitText="保存权限"
      successText="角色权限已更新"
      onClose={onClose}
      getChange={() => ({ type: "permissions", id: role.id, permissionIds: [...selected] })}
    >
      {error ? (
        <div className="flex items-center gap-3">
          <p role="alert" className="text-destructive">加载权限失败。{error.message}</p>
          <Button type="button" variant="outline" onClick={() => refetch()} disabled={isFetching}>重试</Button>
        </div>
      ) : !data ? (
        <p role="status">正在读取角色权限…</p>
      ) : !data.total ? (
        <p role="status">暂无可分配的权限</p>
      ) : (
        <>
          <div className="sticky -top-4 z-10 -mt-4 flex items-center justify-between gap-2 bg-popover py-3 text-[13px]">
            <span className={dirty && !selected.size ? "text-destructive" : "text-muted-foreground"}>
              {dirty && !selected.size ? "保存后将移除此角色的全部权限。" : "勾选模块可选择该模块下的所有权限。"}
            </span>
            <span aria-live="polite" className="shrink-0 font-medium tabular-nums">
              已选 {selected.size} / {data.total}
            </span>
          </div>
          <div className="divide-y border">
            {Array.from(data.groups, ([module, items]) => {
              const ids = items.map(item => item.id);
              const count = ids.filter(id => selected.has(id)).length;
              return (
                <section key={module}>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 bg-muted px-3 font-medium">
                    <Checkbox
                      aria-label={`全选${moduleName(module)}`}
                      checked={count === ids.length}
                      indeterminate={count > 0 && count < ids.length}
                      onCheckedChange={checked => toggle(ids, checked)}
                    />
                    {moduleName(module)}
                    <span className="text-xs font-normal text-muted-foreground">{count} / {ids.length}</span>
                  </label>
                  {items.map(item => (
                    <label key={item.id} className="flex min-h-10 cursor-pointer items-center gap-3 py-2 pr-3 pl-7 hover:bg-accent">
                      <Checkbox
                        aria-label={item.name}
                        checked={selected.has(item.id)}
                        onCheckedChange={checked => toggle([item.id], checked)}
                      />
                      <span className="w-28 shrink-0 break-all">{item.name}</span>
                      <code className="w-36 shrink-0 text-xs break-all text-primary">{item.code}</code>
                      <span className="text-[13px] break-all text-muted-foreground">{item.description}</span>
                    </label>
                  ))}
                </section>
              );
            })}
          </div>
        </>
      )}
    </RoleDialog>
  );
}
