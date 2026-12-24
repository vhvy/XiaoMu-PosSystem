export const websocket: Bun.WebSocketHandler<undefined> = {
  open(ws) {
    console.log("客户端已经连接", ws.remoteAddress);
  },

  message(ws, message) {
    if (message === "ping") {
      ws.send("pong");
    }
  },

  close(ws, code) {
    console.log("客户端已断开", ws.remoteAddress, code);
  }
};
