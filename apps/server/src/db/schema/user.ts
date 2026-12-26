import {
  integer,
  varchar,
  text,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

import { xiaomu } from "./namespace";
import { ROLE_TYPES } from "@repo/shared/schema";

export const roleTypeEnum = xiaomu.enum("role_type", ROLE_TYPES);

export const users = xiaomu.table("users", {
  id: integer()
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