import z from "zod";

export const createProductCategorySchema = z.strictObject({
  name: z.string().trim().min(1, "请输入分类名称").max(50, "分类名称不能超过 50 个字符"),
  parentId: z.int32().positive().nullable(),
  enabled: z.boolean({ error: "状态必须为布尔值" })
});

export const updateProductCategorySchema = createProductCategorySchema;
export const productCategoryStatusSchema = createProductCategorySchema.pick({ enabled: true });

export type CreateProductCategoryOutput = z.output<typeof createProductCategorySchema>;
export type UpdateProductCategoryOutput = z.output<typeof updateProductCategorySchema>;
