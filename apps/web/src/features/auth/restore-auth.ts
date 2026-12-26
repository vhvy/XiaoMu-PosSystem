import { createRpcClient } from "#libs/rpc.ts";
import { useAuthStore } from "#stores/auth-store.ts";

export async function restoreAuth() {
  const auth = useAuthStore.getState();

  if (!auth.isLoggedIn()) {
    if (auth.session) auth.logout();
    return;
  }

  if (auth.user && auth.clientType) return auth.clientType;

  const token = auth.session?.token;
  const rpc = createRpcClient();

  const res = await rpc.auth.me.$get();

  if (useAuthStore.getState().session?.token !== token) return;

  if (res.status === 401) {
    auth.logout();
    return;
  }

  if (!res.ok) {
    throw new Error("获取用户信息失败");
  }

  const data = await res.json();

  if (useAuthStore.getState().session?.token !== token) return;

  auth.setProfile(data.user, data.clientType, []);

  return data.clientType;
}
