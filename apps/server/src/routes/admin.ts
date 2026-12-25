import { requireClient, sessionAuth } from "#src/middleware/auth.ts";
import { Hono } from "hono";


export const adminRoutes = new Hono()
  .use("*", sessionAuth())
  .use("*", requireClient("admin"))
  .get("/", c => {
    return c.json({
      message: "ok"
    });
  });