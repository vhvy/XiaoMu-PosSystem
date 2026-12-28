import type { AccountType } from "../../schema/auth.ts";
import { ORDER } from "./order.ts";
import { PRODUCT } from "./product";
import { STORE } from "./store";
import { USER } from "./user";

export const PERMISSIONS = {
  ...USER,
  ...STORE,
  ...PRODUCT,
  ...ORDER
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

export type Permission = (typeof PERMISSIONS)[PermissionKey];

export type PermissionCode = Permission["code"];

export type PermissionModule = Permission["module"];

export const PERMISSION_LIST = Object.values(PERMISSIONS);

export const PERMISSION_CODES = PERMISSION_LIST.map(p => p.code);

export function permissionCodesFor(accountType: AccountType) {
  return PERMISSION_LIST.filter(p => p.accountType === accountType).map(p => p.code);
}
