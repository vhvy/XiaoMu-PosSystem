import type { Product } from "./use-product.ts";

export const productTime = new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "medium", hour12: false });

export function formatPrice(value: string | null) {
  if (value === null) return "—";
  const [whole, fraction = ""] = value.split(".");
  return whole + "." + fraction.padEnd(2, "0");
}

export function isLowStock(item: Pick<Product, "stock" | "minStock" | "trackInventory">) {
  // 库存最多 11 位整数和 3 位小数，在此范围内相邻千分位可区分。
  return item.trackInventory && item.minStock !== null && Number(item.stock) < Number(item.minStock);
}
