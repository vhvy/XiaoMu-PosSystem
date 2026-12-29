import { boolean, check, integer, timestamp, unique, varchar, type AnyPgColumn } from "drizzle-orm/pg-core";
import { xiaomu } from "./namespace";
import { sql } from "drizzle-orm";

export const productCategoryUniqueName = "product_category_unique_name";

export const productCategory = xiaomu.table("product_category", {
  id: integer()
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  name: varchar({ length: 50 })
    .notNull(),

  parentId: integer()
    .references((): AnyPgColumn => productCategory.id, {
      onDelete: "restrict"
    }),

  enabled: boolean()
    .notNull()
    .default(true),

  createdAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
}, table => [
  unique(productCategoryUniqueName)
    .on(table.parentId, table.name)
    .nullsNotDistinct(),

  check(
    "product_category_parent_not_self",
    sql`${table.parentId} <> ${table.id}`
  )
]);