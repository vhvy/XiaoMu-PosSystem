import { validateToken } from "#auth/service.ts";
import { CLIENT_ALLOWED_ROLES } from "#src/config/auth.ts";
import type { ClientType } from "@repo/shared/schema";
import type { MiddlewareHandler } from "hono";
import { bearerAuth } from "hono/bearer-auth";

type AuthUser = NonNullable<
  Awaited<ReturnType<typeof validateToken>>
>;

type AuthEnv = {
  Variables: {
    auth: AuthUser
  }
};

export function sessionAuth() {
  return bearerAuth<AuthEnv>({
    verifyToken: async (token, c) => {
      const auth = await validateToken(token);

      if (!auth) return false;
      c.set("auth", auth);

      return true;
    },
    noAuthenticationHeader: {
      message: { message: "请先登录" }
    },

    invalidAuthenticationHeader: {
      message: { message: "认证信息格式错误" }
    },

    invalidToken: {
      message: { message: "登录状态已失效，请重新登录" }
    },
  });
}

export function requireClient(expected: ClientType): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const { user, clientType } = c.var.auth;
    if (!c.var.auth || !user) {
      return c.json({
        message: "请先登录"
      }, 401);
    }

    const allowedRoles = CLIENT_ALLOWED_ROLES[expected];

    if (expected !== clientType || !allowedRoles.some(i => i === user.roleType)) {
      return c.json({
        message: "无权访问"
      }, 403);
    }

    await next();
  };
}