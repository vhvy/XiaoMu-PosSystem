import z from "zod";
import { ACCOUNT_TYPES, loginSchema } from "./auth.ts";
import { listQuerySchema } from "./pagination";

export const userListSchema = listQuerySchema.extend({
  sortBy: z.enum(["id", "name", "username", "createdAt"], {
    error: "不支持该排序字段"
  }).default("id"),

  accountType: z.enum(ACCOUNT_TYPES, {
    error: "账号类型不正确"
  }).optional(),

  status: z.enum(["enabled", "disabled"], {
    error: "用户状态不正确"
  }).optional()
});

export type UserListParams = z.output<typeof userListSchema>;

const enabled = z.boolean({ error: "启用状态必须为布尔值" });
const password = loginSchema.shape.password.refine(value => !!value.trim(), "密码不能全为空格");
const roleIds = z.array(z.int32().positive("角色 ID 必须为正整数"))
  .refine(ids => new Set(ids).size === ids.length, "角色 ID 不能重复");

export const createUserSchema = z.strictObject({
  username: loginSchema.shape.username,
  name: z.string().trim().min(1, "请输入姓名").max(50, "姓名不能超过 50 个字符"),
  password,
  accountType: userListSchema.shape.accountType.unwrap(),
  enabled: enabled.default(true),
  roleIds: roleIds.default([])
});

export const updateUserSchema = createUserSchema.pick({ username: true, name: true, password: true })
  .extend({ roleIds })
  .partial()
  .refine(value => Object.values(value).some(item => item !== undefined), "请提供要修改的用户信息");

export const userStatusSchema = z.strictObject({ enabled });

export type CreateUserInput = z.output<typeof createUserSchema>;
export type UpdateUserInput = z.output<typeof updateUserSchema>;
