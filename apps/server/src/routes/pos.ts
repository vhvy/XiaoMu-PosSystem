import { Hono } from "hono";
import { requireClient, sessionAuth } from "#src/middleware/auth.ts";

export const posRoutes = new Hono()
  .use("*", sessionAuth())
  .use("*", requireClient("pos"));
