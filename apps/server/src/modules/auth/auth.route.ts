import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import { loginSchema } from "@repo/shared/schema";
import { login } from "./service";
import { sessionAuth } from "#src/middleware/auth.ts";


export const authRoutes = new Hono()
  .post(
    "/login",
    defineHandler({
      json: loginSchema
    })(async (c, { json }) => {
      const result = await login(json);
      if (!result) {
        return c.json({
          message: "用户名或密码错误"
        }, 401);
      }

      return c.json(result, 200);
    })
  )
  .use("*", sessionAuth())
  .get(
    "/me",
    async (c) => {
      const { user, clientType, permissions } = c.var.auth;
      return c.json({
        user,
        permissions,
        clientType
      }, 200);
    }
  );