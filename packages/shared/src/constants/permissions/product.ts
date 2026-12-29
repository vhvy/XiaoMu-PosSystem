import type { PermissionDefinition } from "./types";

export const PRODUCT = {
  // 商品管理
  PRODUCT_READ: {
    code: "product:read",
    accountType: "admin",
    name: "查看商品",
    module: "product",
    description: "允许查看商品列表及商品基本信息"
  },

  PRODUCT_CREATE: {
    code: "product:create",
    accountType: "admin",
    name: "新增商品",
    module: "product",
    description: "允许创建商品"
  },

  PRODUCT_UPDATE: {
    code: "product:update",
    accountType: "admin",
    name: "编辑商品",
    module: "product",
    description: "允许修改商品信息"
  },

  PRODUCT_CATEGORY_READ: {
    code: "product_category:read",
    accountType: "admin",
    name: "查看商品分类",
    module: "product",
    description: "允许查看商品分类"
  },

  PRODUCT_CATEGORY_UPDATE: {
    code: "product_category:update",
    accountType: "admin",
    name: "修改商品分类",
    module: "product",
    description: "允许修改商品分类"
  },

  PRODUCT_CATEGORY_CREATE: {
    code: "product_category:create",
    accountType: "admin",
    name: "创建商品分类",
    module: "product",
    description: "允许创建商品分类"
  },

  PRODUCT_CATEGORY_DELETE: {
    code: "product_category:delete",
    accountType: "admin",
    name: "删除商品分类",
    module: "product",
    description: "允许删除商品分类"
  }
} as const satisfies Record<string, PermissionDefinition>;
