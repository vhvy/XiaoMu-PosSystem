import type { PermissionDefinition } from "./types.ts";

export const ORDER = {
  POS_ORDER_REFUND: {
    code: "pos:order:refund",
    accountType: "cashier",
    name: "退单",
    module: "order",
    description: "允许收银员在收银端执行退单操作"
  }
} as const satisfies Record<string, PermissionDefinition>;
