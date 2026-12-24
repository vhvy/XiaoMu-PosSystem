import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import { loginSchema } from "@repo/shared/schema";
import { verifyCredentials } from "./service";


export const authRoutes = new Hono()
  .post(
    "/login",
    defineHandler({
      json: loginSchema
    })(async (c, { json }) => {
      const user = await verifyCredentials(json);
      if (!user) {
        return c.json({
          message: "用户名或密码名错误"
        }, 401);
      }

      return c.json({
        user
      }, 200);
    })
  );