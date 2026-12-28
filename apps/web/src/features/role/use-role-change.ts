import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateRoleInput, UpdateRoleInput } from "@repo/shared/schema";
import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

export type RoleChange =
  | { type: "create"; json: CreateRoleInput }
  | { type: "edit"; id: number; json: UpdateRoleInput }
  | { type: "status"; id: number; enabled: boolean }
  | { type: "delete"; id: number }
  | { type: "permissions"; id: number; permissionIds: number[] };

function sendChange(change: RoleChange) {
  const roles = createRpcClient().admin.roles;
  const options = { init: { signal: AbortSignal.timeout(15000) } };
  if (change.type === "create") return roles.$post({ json: change.json }, options);

  const param = { id: String(change.id) };
  const role = roles[":id"];
  switch (change.type) {
    case "edit":
      return role.$patch({ param, json: change.json }, options);
    case "delete":
      return role.$delete({ param }, options);
    case "status":
      return role.status.$patch({ param, json: { enabled: change.enabled } }, options);
    case "permissions":
      return role.permissions.$put({ param, json: { permissionIds: change.permissionIds } }, options);
  }
}

export function useRoleChange() {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);
  const client = useQueryClient();
  const listKey = [serverUrl, uid, "role", "list"];

  return useMutation({
    retry: false,
    networkMode: "always",
    mutationFn: async (change: RoleChange) => {
      const response = await sendChange(change);
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.message || "操作失败，请检查角色信息。");
      }
    },
    onSuccess: (_, change) => {
      if (change.type !== "permissions") {
        return client.invalidateQueries({ queryKey: listKey });
      }
    }
  });
}
