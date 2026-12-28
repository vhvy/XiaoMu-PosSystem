import type { PermissionDefinition } from "./types";

export const USER = {
  USER_READ: {
    code: "user:read",
    accountType: "admin",
    name: "查看用户",
    module: "user",
    description: "允许查看用户列表及用户基本信息"
  },

  USER_CREATE: {
    code: "user:create",
    accountType: "admin",
    name: "新增用户",
    module: "user",
    description: "允许创建授权范围内的用户"
  },

  USER_UPDATE: {
    code: "user:update",
    accountType: "admin",
    name: "编辑用户",
    module: "user",
    description: "允许修改授权范围内的用户信息"
  },

  USER_DELETE: {
    code: "user:delete",
    accountType: "admin",
    name: "删除用户",
    module: "user",
    description: "允许删除授权范围内的用户"
  },
} as const satisfies Record<string, PermissionDefinition>;
