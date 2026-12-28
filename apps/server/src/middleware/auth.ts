import { validateToken } from "#auth/service.ts";
import { CLIENT_ALLOWED_ACCOUNT_TYPES } from "#src/config/auth.ts";
import type { PermissionCode } from "@repo/shared/constants";
import type { ClientType } from "@repo/shared/schema";
import type { MiddlewareHandler } from "hono";
import { bearerAuth } from "hono/bearer-auth";

type AuthContext = NonNullable<
  Awaited<ReturnType<typeof validateToken>>
>;

type AuthEnv = {
  Variables: {
    auth: AuthContext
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
    const auth = c.var.auth;
    if (!auth || !auth.user) {
      return c.json({
        message: "请先登录"
      }, 401);
    }
    const { user, clientType } = c.var.auth;

    const allowedAccountTypes = CLIENT_ALLOWED_ACCOUNT_TYPES[expected];

    if (expected !== clientType || !allowedAccountTypes.some(i => i === user.accountType)) {
      return c.json({
        message: "无权访问"
      }, 403);
    }

    await next();
  };
}

export function requirePermission(permission: PermissionCode): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const auth = c.var.auth;
    if (!auth || !auth.user) {
      return c.json({
        message: "请先登录"
      }, 401);
    }

    if (!auth.permissions.includes(permission)) {
      return c.json({
        message: "没有该操作的权限"
      }, 403);
    }

    await next();
  };
}

export function requireSuperAdmin(): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const auth = c.var.auth;
    if (!auth || !auth.user) {
      return c.json({
        message: "请先登录"
      }, 401);
    }

    if (!auth.user.isSuperAdmin) {
      return c.json({
        message: "仅超级管理员可以执行该操作"
      }, 403);
    }

    await next();
  };
}