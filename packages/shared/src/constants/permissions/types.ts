import type { AccountType } from "../../schema/auth.ts";

export interface PermissionDefinition {
  code: string;
  accountType: AccountType;
  name: string;
  module: string;
  description: string;
}
