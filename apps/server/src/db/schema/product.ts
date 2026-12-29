import { boolean, check, index, integer, numeric, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { xiaomu } from "./namespace";
import { productCategory } from "./product-category";
import { sql } from "drizzle-orm";

export const products = xiaomu.table("product", {
  id: integer()
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  code: varchar({ length: 32 })
    .notNull()
    .unique(),

  barcode: varchar({ length: 64 })
    .unique(),


  name: varchar({ length: 100 })
    .notNull(),

  categoryId: integer()
    .references(() => productCategory.id, {
      onDelete: "restrict"
    }),

  specification: varchar({ length: 100 }),

  unit: varchar({ length: 20 })
    .notNull(),

  salePrice: numeric({ precision: 12, scale: 2 })
    .notNull(),

  lastPurchasePrice: numeric({ precision: 12, scale: 2 }),

  trackInventory: boolean()
    .notNull()
    .default(true),

  minStock: numeric({ precision: 14, scale: 3 }),

  enabled: boolean()
    .notNull()
    .default(true),

  remark: text(),

  createdAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow(),

  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
}, table => [
  index("product_category_id_idx").on(table.categoryId),

  check(
    "product_sale_price_non_negative",
    sql`${table.salePrice} >= 0`
  ),
  check(
    "product_last_purchase_price_non_negative",
    sql`${table.lastPurchasePrice} >= 0`
  ),
  check(
    "product_min_stock_non_negative",
    sql`${table.minStock} >= 0`
  ),
]);