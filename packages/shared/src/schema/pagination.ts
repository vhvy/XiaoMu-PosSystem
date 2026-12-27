import z from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number({ error: "页码必须是数字" })
    .int("页码必须是整数")
    .min(1, "页码不能小于 1")
    .default(1),

  pageSize: z.coerce.number({ error: "每页条数必须是数字" })
    .int("每页条数必须是整数")
    .min(1, "每页条数不能小于 1")
    .max(100, "每页条数不能超过 100")
    .default(20)
});

export type PaginationParams = z.output<
  typeof paginationSchema
>;

export interface PaginationResult<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const listQuerySchema = paginationSchema.extend({
  keyword: z.string()
    .trim()
    .max(100, "搜索关键词不能超过 100 个字符")
    .optional(),

  sortOrder: z.enum(["asc", "desc"], {
    error: "排序方式不正确"
  }).default("desc")
});

export type ListQueryParams = z.output<typeof listQuerySchema>;