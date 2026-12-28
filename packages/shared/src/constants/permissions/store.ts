import type { PermissionDefinition } from "./types";

export const STORE = {
  // 门店管理
  STORE_READ: {
    code: "store:read",
    accountType: "admin",
    name: "查看门店资料",
    module: "store",
    description: "允许查看门店名称、地址及联系电话"
  },

  STORE_UPDATE: {
    code: "store:update",
    accountType: "admin",
    name: "修改门店资料",
    module: "store",
    description: "允许修改门店基本信息"
  },
} as const satisfies Record<string, PermissionDefinition>;
