import { boolean, integer, text, timestamp, varchar, uniqueIndex } from "drizzle-orm/pg-core";
import { xiaomu } from "./namespace";
import { accountTypeEnum } from "./enum";

export const roleNameIndex = "unique_role_account_type_name_idx";

export const roles = xiaomu.table("roles", {
  id: integer()
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  name: varchar({ length: 50 })
    .notNull(),

  accountType: accountTypeEnum()
    .notNull(),

  description: text(),

  enabled: boolean()
    .notNull()
    .default(true),

  createdAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow(),
}, table => [
  uniqueIndex(roleNameIndex)
    .on(table.accountType, table.name)
]);
