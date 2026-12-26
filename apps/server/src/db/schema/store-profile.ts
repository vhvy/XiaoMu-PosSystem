import {
  integer,
  varchar,
  timestamp,
  check,
} from "drizzle-orm/pg-core";

import { xiaomu } from "./namespace";
import { sql } from "drizzle-orm";

export const storeProfile = xiaomu.table("store_profile", {
  id: integer()
    .primaryKey()
    .default(1),

  name: varchar({ length: 100 })
    .notNull(),

  address: varchar({ length: 255 }),

  phone: varchar({ length: 32 }),

  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
}, table => [
  check("store_profile_singleton", sql`${table.id} = 1`),
  check("store_profile_name_not_blank", sql`btrim(${table.name}) <> ''`)
]);