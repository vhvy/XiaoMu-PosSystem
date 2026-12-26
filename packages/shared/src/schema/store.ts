import z from "zod";

export const storeProfileSchema = z.object({
  name: z.string()
    .trim()
    .min(1, "请输入门店名称")
    .max(100, "门店名称不能超过100个字符"),

  address: z.string()
    .trim()
    .max(255, "门店地址不能超过255个字符")
    .transform(value => value || null),

  phone: z.string()
    .trim()
    .max(32, "联系电话不能超过32个字符")
    .transform(value => value || null)
});

export type StoreProfileInput = z.input<typeof storeProfileSchema>;

export type StoreProfileData = z.output<typeof storeProfileSchema>;