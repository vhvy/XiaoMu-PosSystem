import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";

export class AuthRestoreError extends Error {}

export async function restoreAuth() {
  const auth = useAuthStore.getState();

  if (!auth.isLoggedIn()) {
    if (auth.session) auth.logout();
    return;
  }

  if (auth.user && auth.clientType) return auth.clientType;

  const token = auth.session?.token;
  const rpc = createRpcClient();

  try {
    const res = await rpc.auth.me.$get({}, {
      init: { signal: AbortSignal.timeout(10_000) }
    });

    if (useAuthStore.getState().session?.token !== token) return;

    if (res.status === 401) {
      auth.logout();
      return;
    }

    if (!res.ok) throw new Error(`获取用户信息失败 (HTTP ${res.status})`);

    const data = await res.json();
    if (useAuthStore.getState().session?.token !== token) return;

    auth.setProfile(data.user, data.clientType, data.permissions);
    return data.clientType;
  } catch (cause) {
    if (useAuthStore.getState().session?.token !== token) return;
    throw new AuthRestoreError("暂时无法恢复登录", { cause });
  }
}
