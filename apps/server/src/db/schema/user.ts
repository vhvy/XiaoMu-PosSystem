import {
  integer,
  varchar,
  text,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

import { xiaomu } from "./namespace";

export const roleTypeEnum = xiaomu.enum("role_type", [
  "admin",
  "cashier",
]);

export type RoleType = typeof roleTypeEnum.enumValues[number];

export const users = xiaomu.table("users", {
  id: integer("id")
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  username: varchar({ length: 50 })
    .notNull()
    .unique(),

  passwordHash: text()
    .notNull(),

  name: varchar({ length: 50 })
    .notNull(),

  roleType: roleTypeEnum()
    .notNull(),

  enabled: boolean()
    .notNull()
    .default(true),

  createdAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow(),
});