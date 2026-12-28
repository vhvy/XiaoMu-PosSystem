import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import z from "zod";
import { PERMISSIONS } from "@repo/shared/constants";
import {
  createUserSchema, updateUserSchema, userListSchema, userStatusSchema
} from "@repo/shared/schema";
import { requirePermission, requireSuperAdmin } from "#src/middleware/auth.ts";
import {
  createUser, deleteUser, getUserList, getUserRoles, setUserStatus, updateUser
} from "./service.ts";

const param = z.object({
  id: z.string().regex(/^[1-9]\d*$/, "用户 ID 必须为正整数").transform(Number).pipe(z.int32())
});

export const userRoutes = new Hono()
  .get("/", defineHandler({ query: userListSchema })(
    requirePermission(PERMISSIONS.USER_READ.code),
    async (c, { query }) => {
      return c.json(await getUserList(query), 200);
    }
  ))
  .post("/", defineHandler({ json: createUserSchema })(
    requirePermission(PERMISSIONS.USER_CREATE.code),
    async (c, { json }) => {
      return c.json(await createUser(c.var.auth.user, json), 201);
    }
  ))
  .patch("/:id", defineHandler({ param, json: updateUserSchema })(
    requirePermission(PERMISSIONS.USER_UPDATE.code),
    async (c, { param, json }) => {
      return c.json(await updateUser(c.var.auth.user, param.id, json), 200);
    }
  ))
  .patch("/:id/status", defineHandler({ param, json: userStatusSchema })(
    requirePermission(PERMISSIONS.USER_UPDATE.code),
    async (c, { param, json }) => {
      return c.json(await setUserStatus(c.var.auth.user, param.id, json.enabled), 200);
    }
  ))
  .delete("/:id", defineHandler({ param })(
    requirePermission(PERMISSIONS.USER_DELETE.code),
    async (c, { param }) => {
      return c.json(await deleteUser(c.var.auth.user, param.id), 200);
    }
  ))
  .get("/:id/roles", defineHandler({ param })(
    requireSuperAdmin(),
    async (c, { param }) => {
      return c.json(await getUserRoles(param.id), 200);
    }
  ));
