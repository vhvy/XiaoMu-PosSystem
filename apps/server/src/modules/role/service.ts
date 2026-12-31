import { and, asc, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { permissionCodesFor } from "@repo/shared/constants";
import type { CreateRoleInput, PaginationResult, RoleListParams, UpdateRoleInput } from "@repo/shared/schema";
import { db } from "#src/db/index.ts";
import { eqIf, escapedLikeKeyword, isUniqueViolation, when } from "#src/db/helper.ts";
import { ConflictError, InvalidInputError, NotFoundError } from "#libs/business-error.ts";
import { roleNameIndex, roles } from "#db/role.ts";
import { userRole } from "#db/user-role.ts";
import { permissions } from "#db/permission.ts";
import { rolePermission } from "#db/role-permission.ts";

const duplicateName = "该账号类型下已存在同名角色";

function requireRole<T>(role: T | undefined): T {
  if (role === undefined) throw new NotFoundError("角色不存在");
  return role;
}

export async function getRoleList(params: RoleListParams) {
  const { page, pageSize, accountType, status, sortBy, sortOrder } = params;
  const where = and(
    eqIf(roles.accountType, accountType),
    when(status, v => eq(roles.enabled, v === "enabled")),
    when(
      params.keyword, value => {
        value = escapedLikeKeyword(value);
        return or(
          ilike(roles.name, `%${value}%`),
          ilike(roles.description, `%${value}%`)
        );
      }
    )
  );
  const direction = sortOrder === "asc" ? asc : desc;
  const order = sortBy === "id"
    ? [direction(roles.id)]
    : [direction(roles[sortBy]), direction(roles.id)];

  const [list, total] = await Promise.all([
    db.select().from(roles).where(where).orderBy(...order)
      .limit(pageSize).offset((page - 1) * pageSize),
    db.$count(roles, where)
  ]);

  return { list, total, page, pageSize } satisfies PaginationResult<typeof list[number]>;
}

export async function getRole(id: number) {
  return requireRole(await db.query.roles.findFirst({ where: { id } }));
}

export async function createRole(input: CreateRoleInput) {
  const [role] = await db.insert(roles).values(input)
    .onConflictDoNothing({ target: [roles.accountType, roles.name] })
    .returning();
  if (!role) throw new ConflictError(duplicateName);
  return role;
}

export async function updateRole(id: number, changes: UpdateRoleInput) {
  try {
    const [role] = await db.update(roles).set(changes).where(eq(roles.id, id)).returning();
    return requireRole(role);
  } catch (error) {
    if (isUniqueViolation(error, roleNameIndex)) throw new ConflictError(duplicateName);
    throw error;
  }
}

export async function setRoleStatus(id: number, enabled: boolean) {
  const [role] = await db.update(roles).set({ enabled }).where(eq(roles.id, id)).returning();
  return requireRole(role);
}

export function deleteRole(id: number) {
  return db.transaction(async tx => {
    // 先锁定角色行，阻止并发分配在检查关联后通过外键校验。
    const [role] = await tx.select({ id: roles.id }).from(roles)
      .where(eq(roles.id, id)).for("update");
    requireRole(role);

    const [assignment] = await tx.select({ userId: userRole.userId }).from(userRole)
      .where(eq(userRole.roleId, id)).limit(1);
    if (assignment) throw new ConflictError("该角色已分配给用户，请先解除关联");

    const [deleted] = await tx.delete(roles).where(eq(roles.id, id)).returning({ id: roles.id });
    return requireRole(deleted);
  });
}

export async function getRolePermissions(id: number) {
  const role = requireRole(await db.query.roles.findFirst({
    where: { id },
    columns: { accountType: true },
    with: {
      permissions: {
        columns: { id: true, code: true, accountType: true },
        orderBy: { id: "asc" }
      }
    }
  }));
  const codes = new Set<string>(permissionCodesFor(role.accountType));
  const permissionIds = role.permissions
    .filter(p => p.accountType === role.accountType && codes.has(p.code))
    .map(p => p.id);
  return { permissionIds };
}

export function setRolePermissions(roleId: number, permissionIds: number[]) {
  return db.transaction(async tx => {
    // 锁定角色，避免两个全量替换请求交错写入。
    const [role] = await tx.select({ accountType: roles.accountType }).from(roles)
      .where(eq(roles.id, roleId)).for("update");
    const { accountType } = requireRole(role);

    const selected = await tx.select({ id: permissions.id }).from(permissions)
      .where(and(
        inArray(permissions.id, permissionIds),
        eq(permissions.accountType, accountType),
        inArray(permissions.code, permissionCodesFor(accountType))
      )).orderBy(permissions.id).for("share");
    if (selected.length !== permissionIds.length) {
      throw new InvalidInputError("包含不存在、已停用或与角色账号类型不匹配的权限");
    }

    await tx.delete(rolePermission).where(eq(rolePermission.roleId, roleId));
    if (selected.length) {
      await tx.insert(rolePermission).values(selected.map(({ id }) => ({ roleId, permissionId: id })));
    }
    return { permissionIds: selected.map(({ id }) => id) };
  });
}
