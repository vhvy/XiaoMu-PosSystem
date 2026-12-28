import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateUserInput, UpdateUserInput } from "@repo/shared/schema";
import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

export type UserChange =
  | { type: "create"; json: CreateUserInput }
  | { type: "edit"; id: number; json: UpdateUserInput }
  | { type: "status"; id: number; enabled: boolean }
  | { type: "delete"; id: number };

function sendChange(change: UserChange) {
  const users = createRpcClient().admin.users;
  const options = { init: { signal: AbortSignal.timeout(15000) } };
  if (change.type === "create") return users.$post({ json: change.json }, options);

  const param = { id: String(change.id) };
  const user = users[":id"];
  switch (change.type) {
    case "edit":
      return user.$patch({ param, json: change.json }, options);
    case "delete":
      return user.$delete({ param }, options);
    case "status":
      return user.status.$patch({ param, json: { enabled: change.enabled } }, options);
  }
}

export function useUserChange() {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const uid = useAuthStore(s => s.user?.uid);
  const client = useQueryClient();

  return useMutation({
    retry: false,
    networkMode: "always",
    gcTime: 0,
    mutationFn: async (change: UserChange) => {
      const response = await sendChange(change);
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.message || "操作失败，请检查用户信息。");
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: [serverUrl, uid, "user", "list"] })
  });
}
