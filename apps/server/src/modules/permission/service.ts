import { permissionCodesFor } from "@repo/shared/constants";
import { ACCOUNT_TYPES, type AccountType } from "@repo/shared/schema";
import { and, asc, eq, inArray, or } from "drizzle-orm";
import { db } from "#src/db/index.ts";
import { permissions } from "#db/permission.ts";

export function getPermissionList(accountType?: AccountType) {
  const types = accountType ? [accountType] : ACCOUNT_TYPES;
  return db.select()
    .from(permissions)
    .where(or(...types.map(type => and(
      eq(permissions.accountType, type),
      inArray(permissions.code, permissionCodesFor(type))
    ))))
    .orderBy(asc(permissions.accountType), asc(permissions.module), asc(permissions.code));
}
