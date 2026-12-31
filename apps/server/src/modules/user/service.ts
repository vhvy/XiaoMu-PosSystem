import { and, asc, desc, eq, getColumns, ilike, inArray, notInArray, or, sql } from "drizzle-orm";
import type { PostgresTransaction } from "drizzle-orm/postgres";
import type { AccountType, CreateUserInput, PaginationResult, UpdateUserInput, UserListParams } from "@repo/shared/schema";
import { db } from "#src/db/index.ts";
import type { relations } from "#src/db/relations.ts";
import { escapedLikeKeyword, isUniqueViolation, when } from "#src/db/helper.ts";
import { usernameConstraint, users } from "#db/user.ts";
import { roles } from "#db/role.ts";
import { userRole } from "#db/user-role.ts";
import { sessions } from "#db/session.ts";
import { hashPassword } from "#libs/password.ts";
import { ConflictError, ForbiddenError, InvalidInputError, NotFoundError } from "#libs/business-error.ts";

type Operator = { uid: number; isSuperAdmin: boolean };
type Transaction = PostgresTransaction<typeof relations>;

const { id, name, username, accountType, enabled, isSuperAdmin, createdAt } = getColumns(users);
const duplicateUsername = "已存在同名的账号";

async function lockTarget(tx: Transaction, operator: Operator, userId: number) {
  const [user] = await tx.select({ accountType, enabled, isSuperAdmin })
    .from(users).where(eq(users.id, userId)).for("update");

  if (!user) throw new NotFoundError("目标账号不存在");
  if (userId === operator.uid) throw new ForbiddenError("不能在用户列表中操作本人账号");
  if (user.isSuperAdmin) throw new ForbiddenError("不能修改超级管理员账号");
  if (!operator.isSuperAdmin && user.accountType === "admin") {
    throw new ForbiddenError("仅超级管理员可以管理管理员账号");
  }
  return user;
}

function roleAssignment(userId: number) {
  return and(eq(userRole.userId, userId), eq(userRole.roleId, roles.id));
}

async function saveUserRoles(tx: Transaction, userId: number, accountType: AccountType, roleIds: number[]) {
  // 调用方已锁定或新建用户。按固定顺序锁定角色，避免校验后角色被停用或删除。
  const selected = await tx.select({ id: roles.id, enabled: roles.enabled, assignedId: userRole.roleId })
    .from(roles)
    .leftJoin(userRole, roleAssignment(userId))
    .where(and(inArray(roles.id, roleIds), eq(roles.accountType, accountType)))
    .orderBy(roles.id)
    .for("share", { of: roles });

  if (selected.length !== roleIds.length) {
    throw new InvalidInputError("包含不存在或与账号类型不匹配的角色");
  }
  const added = selected.filter(role => role.assignedId === null);
  if (added.some(role => !role.enabled)) throw new InvalidInputError("不能分配已停用的角色");

  await tx.delete(userRole).where(and(eq(userRole.userId, userId), notInArray(userRole.roleId, roleIds)));
  if (added.length) {
    await tx.insert(userRole).values(added.map(role => ({ userId, roleId: role.id })));
  }
}

export async function getUserList(params: UserListParams) {
  const { page, pageSize, keyword, sortBy, sortOrder, status } = params;

  const escapedKeyword = when(keyword, escapedLikeKeyword);

  const where = and(
    escapedKeyword ? or(
      ilike(users.name, `%${escapedKeyword}%`),
      ilike(users.username, `%${escapedKeyword}%`),
    ) : undefined,

    status ? eq(enabled, status === "enabled")
      : undefined,

    params.accountType ? eq(accountType, params.accountType)
      : undefined
  );

  const direction = sortOrder === "asc" ? asc : desc;

  const orderBy = sortBy === "id"
    ? [direction(id)]
    : [direction(users[sortBy]), direction(id)];

  const [list, total] = await Promise.all([
    db
      .select({
        id, name, username, accountType, enabled, isSuperAdmin, createdAt
      })
      .from(users)
      .where(where)
      .orderBy(...orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),

    db.$count(users, where)
  ]);

  return { list, total, page, pageSize } satisfies PaginationResult<typeof list[number]>;
}

export async function createUser(operator: Operator, input: CreateUserInput) {
  const { roleIds, password, ...values } = input;
  if (!operator.isSuperAdmin && values.accountType === "admin") {
    throw new ForbiddenError("仅超级管理员可以创建管理员账号");
  }
  if (!operator.isSuperAdmin && roleIds.length) throw new ForbiddenError("仅超级管理员可以分配角色");

  const passwordHash = await hashPassword(password);
  return db.transaction(async tx => {
    const [user] = await tx.insert(users).values({ ...values, passwordHash })
      .onConflictDoNothing({ target: users.username })
      .returning({ id: users.id });
    if (!user) throw new ConflictError(duplicateUsername);

    if (roleIds.length) await saveUserRoles(tx, user.id, values.accountType, roleIds);
    return user;
  });
}

export async function updateUser(operator: Operator, userId: number, changes: UpdateUserInput) {
  const { name, username, password, roleIds } = changes;
  if (!operator.isSuperAdmin && roleIds !== undefined) throw new ForbiddenError("仅超级管理员可以分配角色");

  const passwordHash = password !== undefined ? await hashPassword(password) : undefined;
  return db.transaction(async tx => {
    const user = await lockTarget(tx, operator, userId);

    if (name !== undefined || username !== undefined || passwordHash !== undefined) {
      try {
        await tx.update(users).set({ name, username, passwordHash }).where(eq(users.id, userId));
      } catch (error) {
        if (isUniqueViolation(error, usernameConstraint)) throw new ConflictError(duplicateUsername);
        throw error;
      }
    }

    if (passwordHash !== undefined) await tx.delete(sessions).where(eq(sessions.userId, userId));
    if (roleIds !== undefined) await saveUserRoles(tx, userId, user.accountType, roleIds);
    return { id: userId };
  });
}

export function setUserStatus(operator: Operator, userId: number, enabled: boolean) {
  return db.transaction(async tx => {
    const user = await lockTarget(tx, operator, userId);
    if (user.enabled !== enabled) {
      await tx.update(users).set({ enabled }).where(eq(users.id, userId));
    }
    if (!enabled) await tx.delete(sessions).where(eq(sessions.userId, userId));
    return { id: userId };
  });
}

export function deleteUser(operator: Operator, userId: number) {
  return db.transaction(async tx => {
    await lockTarget(tx, operator, userId);
    await tx.delete(users).where(eq(users.id, userId));
    return { id: userId };
  });
}

export async function getUserRoles(userId: number) {
  const [user] = await db.select({ accountType }).from(users).where(eq(users.id, userId));
  if (!user) throw new NotFoundError("目标账号不存在");

  const list = await db.select({
    id: roles.id,
    name: roles.name,
    enabled: roles.enabled,
    assigned: sql<boolean>`${userRole.roleId} is not null`
  }).from(roles)
    .leftJoin(userRole, roleAssignment(userId))
    .where(eq(roles.accountType, user.accountType))
    .orderBy(roles.id);

  return { list };
}
