import type { ConnectionStatus } from "#libs/websocket.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";
import { useConnectionStore } from "#stores/connection-store.ts";
import { ServerConfigDialog } from "./server-config-dialog.tsx";

const indicators = {
  disconnected: { text: "服务器未连接", color: "bg-red-400" },
  connecting: { text: "正在连接服务器", color: "bg-amber-300" },
  connected: { text: "服务器已连接", color: "bg-emerald-400" },
  reconnecting: { text: "服务器断开，正在重连", color: "bg-red-400" },
} satisfies Record<ConnectionStatus, { text: string; color: string }>;

export function ServerStatus() {
  const status = useConnectionStore(s => s.status);
  const serverUrl = useConfigStore(s => s.serverUrl);
  const isLoggedIn = useAuthStore(s => s.isLoggedIn());
  const indicator = serverUrl
    ? indicators[status]
    : { text: "未配置服务器", color: "bg-slate-300" };

  return (
    <>
      <span role="status" title={serverUrl || undefined} className="flex items-center gap-2">
        <span
          aria-hidden
          className={`size-2 rounded-full ring-2 ring-white/15 ${indicator.color}`}
        />
        {indicator.text}
      </span>
      {!isLoggedIn && <ServerConfigDialog />}
    </>
  );
}
