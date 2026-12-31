import { boolean, check, index, integer, numeric, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { xiaomu } from "./namespace.ts";
import { productCategory } from "./product-category.ts";
import { sql } from "drizzle-orm";

const pluMinVal = 10000;
const pluMaxVal = 99999;

export const productPluSeq = xiaomu.sequence("product_plu_seq", {
  startWith: pluMinVal,
  increment: 1,
  minValue: pluMinVal,
  maxValue: pluMaxVal,
  cycle: false
});

export const productBarcodeUniqueIndex = "product_barcode_key";

export const products = xiaomu.table("product", {
  id: integer()
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  code: integer()
    .generatedAlwaysAsIdentity({
      startWith: 1000,
      increment: 1,
      minValue: 1000
    })
    .unique(),

  barcode: varchar({ length: 64 })
    .unique(productBarcodeUniqueIndex),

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

  isWeighted: boolean()
    .notNull()
    .default(false),

  plu: integer()
    .unique(),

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
  check(
    "product_plu_range",
    sql`${table.plu} BETWEEN ${pluMinVal} AND ${pluMaxVal}`
  ),
  check(
    "product_weighted_requires_plu",
    sql`NOT ${table.isWeighted} OR ${table.plu} IS NOT NULL`
  )
]);
