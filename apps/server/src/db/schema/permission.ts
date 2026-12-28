import { integer, text, varchar } from "drizzle-orm/pg-core";
import { accountTypeEnum } from "./enum.ts";
import { xiaomu } from "./namespace.ts";

export const permissions = xiaomu.table("permissions", {
  id: integer()
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  name: varchar({ length: 50 })
    .notNull(),

  code: varchar({ length: 50 })
    .notNull()
    .unique(),

  accountType: accountTypeEnum().notNull(),

  module: varchar({ length: 50 })
    .notNull(),

  description: text()
    .notNull()
});
