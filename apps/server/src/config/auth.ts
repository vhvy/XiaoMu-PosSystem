import type { ClientType, AccountType } from "@repo/shared/schema";

export const CLIENT_ALLOWED_ACCOUNT_TYPES = {
  admin: ["admin"],
  pos: ["cashier"]
} satisfies Record<ClientType, AccountType[]>;