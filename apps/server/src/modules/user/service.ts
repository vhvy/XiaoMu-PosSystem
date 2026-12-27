import { db } from "#src/db/index.ts";
import { users } from "#db/user.ts";
import { and, asc, desc, eq, getColumns, ilike, or } from "drizzle-orm";
import type { PaginationResult, UserListParams } from "@repo/shared/schema";
import { escapedLikeKeyword } from "#src/db/helper.ts";

const { id, name, username, roleType, enabled } = getColumns(users);

export async function getUserList(params: UserListParams) {
  const { page, pageSize, keyword, sortBy, sortOrder, status } = params;

  const escapedKeyword = escapedLikeKeyword(keyword);

  const where = and(
    escapedKeyword ? or(
      ilike(users.name, `%${escapedKeyword}%`),
      ilike(users.username, `%${escapedKeyword}%`),
    ) : undefined,

    status ? eq(enabled, status === "enabled")
      : undefined,

    params.roleType ? eq(roleType, params.roleType)
      : undefined
  );

  const direction = sortOrder === "asc" ? asc : desc;

  const orderBy = sortBy === "id"
    ? [direction(id)]
    : [direction(users[sortBy]), direction(id)];

  const [list, total] = await Promise.all([
    db
      .select({
        id, name, username, roleType, enabled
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
