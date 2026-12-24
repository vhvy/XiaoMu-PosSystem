import { app } from "./app.ts";
import { websocket } from "./infrastructure/websocket.ts";

export default {
  port: 3000,
  websocket,
  fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/ws") {
      if (server.upgrade(req)) {
        return;
      }

      return new Response("WebSocket upgrade failed", {
        status: 400,
      });
    }

    return app.fetch(req);
  }
} satisfies Bun.Serve.Options<undefined>;