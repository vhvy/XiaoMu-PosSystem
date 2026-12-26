import type { ClientType, RoleType } from "@repo/shared/schema";

export const CLIENT_ALLOWED_ROLES = {
  admin: ["admin"],
  pos: ["cashier"]
} satisfies Record<ClientType, RoleType[]>;