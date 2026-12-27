import z from "zod";
import { ROLE_TYPES } from "./auth";
import { listQuerySchema } from "./pagination";

export const userListSchema = listQuerySchema.extend({
  sortBy: z.enum(["id", "name", "username", "createdAt"], {
    error: "不支持该排序字段"
  }).default("id"),

  roleType: z.enum(ROLE_TYPES, {
    error: "用户角色不正确"
  }).optional(),

  status: z.enum(["enabled", "disabled"], {
    error: "用户状态不正确"
  }).optional()
});

export type UserListParams = z.output<typeof userListSchema>;