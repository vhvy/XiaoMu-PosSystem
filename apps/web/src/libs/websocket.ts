export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected";

interface WebSocketOptions {
  serverUrl: string;
  onStatusChange: (status: ConnectionStatus) => void;
}

const HEARTBEAT_INTERVAL = 5_000;
const HEARTBEAT_TIMEOUT = 15_000;
const MAX_RECONNECT_DELAY = 15_000;

export class WebSocketClient {
  #url: URL;
  #onStatusChange: (status: ConnectionStatus) => void;
  #socket: WebSocket | null = null;

  #heartbeatTimer: number | undefined;
  #timeoutTimer: number | undefined;
  #reconnectTimer: number | undefined;

  #reconnectAttempts = 0;
  #stopped = true;

  constructor({
    serverUrl,
    onStatusChange
  }: WebSocketOptions) {
    const url = new URL("/ws", serverUrl);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    this.#url = url;
    this.#onStatusChange = onStatusChange;
  }

  connect() {
    if (this.#socket) return;
    this.#stopped = false;

    window.clearTimeout(this.#reconnectTimer);

    this.#onStatusChange(this.#reconnectAttempts > 0 ? "reconnecting" : "connecting");

    const ws = new WebSocket(this.#url);
    this.#socket = ws;

    this.#resetTimeout(ws);

    ws.onopen = () => {
      if (this.#socket != ws) return;
      this.#startHeartbeat(ws);
    };

    ws.onmessage = event => {
      if (this.#socket != ws) return;

      if (event.data === "pong") {
        this.#reconnectAttempts = 0;
        this.#resetTimeout(ws);
        this.#onStatusChange("connected");
      }
    };

    ws.onclose = () => {
      this.#handleDisconnect(ws);
    };
  }

  disconnect() {
    this.#stopped = true;
    this.#clearHeartbeat();
    window.clearTimeout(this.#reconnectTimer);

    const ws = this.#socket;

    this.#socket = null;

    ws?.close();

    this.#reconnectAttempts = 0;

    this.#onStatusChange("disconnected");
  }

  #startHeartbeat(ws: WebSocket) {
    this.#clearHeartbeat();
    this.#resetTimeout(ws);

    this.#socket?.send("ping");

    this.#heartbeatTimer = window.setInterval(() => {
      if (this.#socket?.readyState === WebSocket.OPEN) {
        this.#socket?.send("ping");
      }
    }, HEARTBEAT_INTERVAL);
  }

  #clearHeartbeat() {
    window.clearInterval(this.#heartbeatTimer);
    window.clearTimeout(this.#timeoutTimer);
  }

  #resetTimeout(ws: WebSocket) {
    window.clearTimeout(this.#timeoutTimer);

    this.#timeoutTimer = window.setTimeout(() => {
      if (ws !== this.#socket) return;
      this.#handleDisconnect(ws);
    }, HEARTBEAT_TIMEOUT);
  }

  #handleDisconnect(ws: WebSocket) {
    if (this.#stopped || ws !== this.#socket) return;

    this.#socket = null;

    this.#clearHeartbeat();
    ws.close();

    this.#onStatusChange("reconnecting");

    const delay = Math.min(
      1_000 * 2 ** this.#reconnectAttempts,
      MAX_RECONNECT_DELAY
    );

    this.#reconnectAttempts++;

    this.#reconnectTimer = window.setTimeout(() => {
      this.connect();
    }, delay);
  }
}