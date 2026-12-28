import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import z from "zod";
import { ACCOUNT_TYPES } from "@repo/shared/schema";
import { requireSuperAdmin } from "#src/middleware/auth.ts";
import { getPermissionList } from "./service.ts";

const query = z.object({ accountType: z.enum(ACCOUNT_TYPES).optional() });

export const permissionRoutes = new Hono()
  .get("/", requireSuperAdmin(), defineHandler({ query })(async (c, { query }) => {
    return c.json({ list: await getPermissionList(query.accountType) }, 200);
  }));
