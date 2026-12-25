import type { ClientType } from "@repo/shared/schema";
import type { RoleType } from "#db/index.ts";

export const CLIENT_ALLOWED_ROLES = {
  admin: ["admin"],
  pos: ["cashier"]
} satisfies Record<ClientType, RoleType[]>;