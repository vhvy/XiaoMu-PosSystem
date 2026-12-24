import { WebSocketClient } from "#src/libs/websocket.ts";
import { useConnectionStore } from "#src/stores/connection-store.ts";
import { useConfigStore } from "#stores/config-store.ts";
import { useEffect } from "react";


export function useServerConnection() {
  const serverUrl = useConfigStore(s => s.serverUrl);
  const setStatus = useConnectionStore(s => s.setStatus);

  useEffect(() => {
    if (!serverUrl) return;
    const client = new WebSocketClient({
      serverUrl,
      onStatusChange(status) {
        setStatus(status);
      }
    });

    client.connect();

    return () => {
      client.disconnect();
    };
  }, [serverUrl, setStatus]);
}