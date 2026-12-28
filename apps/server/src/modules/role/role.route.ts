import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import z from "zod";
import {
  createRoleSchema,
  roleListSchema,
  rolePermissionsSchema,
  roleStatusSchema,
  updateRoleSchema
} from "@repo/shared/schema";
import { requireSuperAdmin } from "#src/middleware/auth.ts";
import {
  createRole,
  deleteRole,
  getRole,
  getRoleList,
  getRolePermissions,
  setRolePermissions,
  setRoleStatus,
  updateRole
} from "./service.ts";

const param = z.object({
  id: z.string().regex(/^[1-9]\d*$/, "角色 ID 必须为正整数").transform(Number).pipe(z.int32())
});

export const roleRoutes = new Hono()
  .use("*", requireSuperAdmin())
  .get("/", defineHandler({ query: roleListSchema })(async (c, { query }) => {
    return c.json(await getRoleList(query), 200);
  }))
  .get("/:id", defineHandler({ param })(async (c, { param }) => {
    return c.json(await getRole(param.id), 200);
  }))
  .post("/", defineHandler({ json: createRoleSchema })(async (c, { json }) => {
    return c.json(await createRole(json), 201);
  }))
  .patch("/:id", defineHandler({ param, json: updateRoleSchema })(async (c, { param, json }) => {
    return c.json(await updateRole(param.id, json), 200);
  }))
  .patch("/:id/status", defineHandler({ param, json: roleStatusSchema })(async (c, { param, json }) => {
    return c.json(await setRoleStatus(param.id, json.enabled), 200);
  }))
  .delete("/:id", defineHandler({ param })(async (c, { param }) => {
    return c.json(await deleteRole(param.id), 200);
  }))
  .get("/:id/permissions", defineHandler({ param })(async (c, { param }) => {
    return c.json(await getRolePermissions(param.id), 200);
  }))
  .put("/:id/permissions", defineHandler({ param, json: rolePermissionsSchema })(async (c, { param, json }) => {
    return c.json(await setRolePermissions(param.id, json.permissionIds), 200);
  }));
