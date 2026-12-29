import { integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { xiaomu } from "./namespace";
import { products } from "./product";

export const productInventories = xiaomu.table("product_inventories", {
  productId: integer()
    .primaryKey()
    .references(() => products.id, {
      onDelete: "cascade"
    }),

  quantity: numeric({ precision: 14, scale: 3 })
    .notNull()
    .default("0.000"),

  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
});