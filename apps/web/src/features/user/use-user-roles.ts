import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AccountType } from "@repo/shared/schema";
import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

async function fetchAvailableRoles(accountType: AccountType, signal: AbortSignal) {
  const roles = createRpcClient().admin.roles;
  const options: { id: number; name: string; enabled: boolean; assigned: boolean }[] = [];
  // 角色接口分页返回，下拉框需要覆盖所有可分配角色。
  for (let page = 1; ; page++) {
    const response = await roles.$get({
      query: { accountType, status: "enabled", page: String(page), pageSize: "100", sortBy: "id", sortOrder: "asc" }
    }, { init: { signal } });
    if (response.status !== 200) throw new Error((await response.json()).message);
    const { list, total, pageSize } = await response.json();
    for (const role of list) {
      if (role.enabled && role.accountType === accountType) {
        options.push({ id: role.id, name: role.name, enabled: true, assigned: false });
      }
    }
    if (!list.length || page * pageSize >= total) return options;
  }
}

export function useUserRoles(accountType: AccountType, userId: number | undefined, enabled: boolean) {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);
  const [draft, setDraft] = useState<number[]>();
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: [serverUrl, uid, "user", userId, "roles", accountType],
    enabled,
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ signal }) => {
      if (userId === undefined) return fetchAvailableRoles(accountType, signal);

      const response = await createRpcClient().admin.users[":id"].roles.$get({
        param: { id: String(userId) }
      }, { init: { signal } });
      if (response.status !== 200) throw new Error((await response.json()).message);
      const { list } = await response.json();
      return list.filter(role => role.enabled || role.assigned);
    }
  });

  const assigned = data?.filter(role => role.assigned).map(role => role.id) ?? [];
  const selected = draft ?? assigned;
  const dirty = selected.length !== assigned.length || assigned.some(id => !selected.includes(id));

  return { list: data, error, isFetching, refetch, selected, dirty, setSelected: setDraft };
}
