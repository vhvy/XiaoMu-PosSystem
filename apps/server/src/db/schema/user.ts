import {
  integer,
  varchar,
  text,
  boolean,
  timestamp,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

import { xiaomu } from "./namespace";
import { sql } from "drizzle-orm";
import { accountTypeEnum } from "./enum";

export const usernameConstraint = "users_username_key";

export const users = xiaomu.table("users", {
  id: integer()
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  username: varchar({ length: 50 })
    .notNull()
    .unique(usernameConstraint),

  passwordHash: text()
    .notNull(),

  name: varchar({ length: 50 })
    .notNull(),

  accountType: accountTypeEnum()
    .notNull(),

  isSuperAdmin: boolean()
    .notNull()
    .default(false),

  enabled: boolean()
    .notNull()
    .default(true),

  createdAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow(),
}, table => [
  uniqueIndex("unique_super_admin_idx")
    .on(table.isSuperAdmin)
    .where(
      sql`${table.isSuperAdmin} = true`
    ),

  check(
    "super_admin_must_be_admin_check",
    sql`NOT ${table.isSuperAdmin} OR ${table.accountType} = 'admin'`
  ),

  check(
    "super_admin_must_be_enabled_check",
    sql`NOT ${table.isSuperAdmin} OR ${table.enabled} = true`
  )
]);
