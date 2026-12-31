import z from "zod";
import { listQuerySchema } from "./pagination.ts";

const categoryId = z.int32().positive("分类 ID 必须为正整数");
const flag = z.enum(["true", "false"]).transform(value => value === "true");

export const productListSchema = z.strictObject({
  ...listQuerySchema.shape,
  category: z.union([
    z.literal("uncategorized"),
    z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(categoryId)
  ]).optional(),
  status: z.enum(["enabled", "disabled"]).optional(),
  trackInventory: flag.optional(),
  isWeighted: flag.optional(),
  sortBy: z.enum(["id", "code", "name", "salePrice", "stock", "createdAt", "updatedAt"]).default("id")
});

const optionalText = (schema: z.ZodString) => schema.nullish().transform(value => value || null);
const money = z.string().regex(/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/, "请输入非负金额，最多 10 位整数和 2 位小数");

const writeError: z.core.$ZodErrorMap = issue => {
  if (issue.code === "unrecognized_keys" && issue.keys.some(key => key === "code" || key === "plu")) {
    return "商品编码和电子秤 PLU 由系统分配，请勿提交这两个字段";
  }
};

export const createProductSchema = z.strictObject({
  name: z.string().trim().min(1, "请输入商品名称").max(100, "商品名称不能超过 100 个字符"),
  barcode: optionalText(z.string().trim().max(64, "条码不能超过 64 个字符")),
  categoryId: categoryId.nullable().default(null),
  specification: optionalText(z.string().trim().max(100, "规格不能超过 100 个字符")),
  unit: z.string().trim().min(1, "请输入计量单位").max(20, "计量单位不能超过 20 个字符"),
  salePrice: money,
  lastPurchasePrice: money.nullable().default(null),
  isWeighted: z.boolean().default(false),
  trackInventory: z.boolean().default(true),
  minStock: z.string().regex(/^(0|[1-9]\d{0,10})(\.\d{1,3})?$/, "请输入非负数量，最多 11 位整数和 3 位小数").nullable().default(null),
  remark: optionalText(z.string().trim())
}, { error: writeError });

export const updateProductSchema = createProductSchema;
export const productStatusSchema = z.strictObject({ enabled: z.boolean() }, { error: writeError });

export type ProductListParams = z.output<typeof productListSchema>;
export type CreateProductInput = z.output<typeof createProductSchema>;
export type UpdateProductInput = z.output<typeof updateProductSchema>;
export type ProductStatusInput = z.output<typeof productStatusSchema>;
