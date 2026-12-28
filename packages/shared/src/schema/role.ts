import z from "zod";
import { ACCOUNT_TYPES } from "./auth.ts";
import { listQuerySchema } from "./pagination.ts";
import { PERMISSION_CODES } from "../constants/index.ts";

const accountType = z.enum(ACCOUNT_TYPES, { error: "账号类型不正确" });
const name = z.string().trim().min(1, "请输入角色名称").max(50, "角色名称不能超过 50 个字符");
const description = z.string().trim().nullable().transform(value => value || null);
const enabled = z.boolean({ error: "启用状态必须为布尔值" });

export const roleListSchema = listQuerySchema.extend({
  sortBy: z.enum(["id", "name", "createdAt"], { error: "不支持该排序字段" }).default("id"),
  accountType: accountType.optional(),
  status: z.enum(["enabled", "disabled"], { error: "角色状态不正确" }).optional()
});

export const createRoleSchema = z.strictObject({
  name,
  accountType,
  description: description.optional(),
  enabled: enabled.default(true)
});

export const updateRoleSchema = z.strictObject({
  name: name.optional(),
  description: description.optional()
}).refine(value => value.name !== undefined || value.description !== undefined, {
  message: "请提供要修改的角色信息"
});

export const roleStatusSchema = z.strictObject({ enabled });

export const rolePermissionsSchema = z.strictObject({
  permissionIds: z.array(z.int32().positive("权限 ID 必须为正整数"))
    .max(PERMISSION_CODES.length, "权限数量超过可分配范围")
    .refine(ids => new Set(ids).size === ids.length, "权限 ID 不能重复")
});

export type RoleListParams = z.output<typeof roleListSchema>;
export type CreateRoleInput = z.output<typeof createRoleSchema>;
export type UpdateRoleInput = z.output<typeof updateRoleSchema>;
