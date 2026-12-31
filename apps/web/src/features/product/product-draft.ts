import { createProductSchema, updateProductSchema } from "@repo/shared/schema";
import type { Product } from "./use-product.ts";

export function initialValues(product: Product | undefined, categoryId: number | null) {
  return {
    name: product?.name ?? "",
    barcode: product?.barcode ?? "",
    categoryId: product ? product.categoryId : categoryId,
    specification: product?.specification ?? "",
    unit: product?.unit ?? "",
    salePrice: product?.salePrice ?? "",
    lastPurchasePrice: product?.lastPurchasePrice ?? "",
    isWeighted: product?.isWeighted ?? false,
    trackInventory: product?.trackInventory ?? true,
    minStock: product?.minStock ?? "",
    remark: product?.remark ?? ""
  };
}

export function parseDraft(draft: ReturnType<typeof initialValues>, product?: Product) {
  const input = {
    ...draft,
    lastPurchasePrice: draft.lastPurchasePrice || null,
    // 临时关闭跟踪时不提交刚改过的预警值，重新勾选仍可继续编辑。
    minStock: draft.trackInventory ? draft.minStock || null : product?.minStock ?? null
  };
  if (product) {
    const parsed = updateProductSchema.safeParse(input);
    if (!parsed.success) return { error: parsed.error };
    return { change: { type: "edit" as const, id: product.id, json: parsed.data } };
  }
  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error };
  return { change: { type: "create" as const, json: parsed.data } };
}
