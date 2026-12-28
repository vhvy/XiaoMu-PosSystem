import { users } from "#db/user.ts";
import { db } from "#src/db/index.ts";
import { and, eq, gt, sql } from "drizzle-orm";
import { generateToken, hashPassword, hashToken, verifyPassword } from "#libs/password.ts";
import type { LoginType } from "@repo/shared/schema";
import { sessions } from "#db/session.ts";
import { SESSION_TTL_MS } from "#config/session.ts";
import { CLIENT_ALLOWED_ACCOUNT_TYPES } from "#config/auth.ts";
import { permissions } from "#src/db/schema/permission.ts";
import { userRole } from "#src/db/schema/user-role.ts";
import { roles } from "#src/db/schema/role.ts";
import { rolePermission } from "#src/db/schema/role-permission.ts";
import { permissionCodesFor } from "@repo/shared/constants";

const dummyHash = hashPassword(crypto.randomUUID());

async function verifyCredentials({ username, password, clientType }: LoginType) {

  const user = await db.query.users.findFirst({
    where: {
      username,
      accountType: {
        in: CLIENT_ALLOWED_ACCOUNT_TYPES[clientType]
      }
    }
  });

  const passwordHash = user?.passwordHash ?? await dummyHash;

  const valid = await verifyPassword(password, passwordHash);

  if (!user || !valid || !user.enabled) return null;

  return user;
}

export async function login(loginPayload: LoginType) {
  const verified = await verifyCredentials(loginPayload);
  if (!verified) return null;

  return db.transaction(async tx => {
    // 密码验证放在事务外。签发会话前锁定并复核账号，避免并发改密或停用后留下旧会话。
    const [user] = await tx.select({
      uid: users.id,
      username: users.username,
      name: users.name,
      accountType: users.accountType
    }).from(users).where(and(
      eq(users.id, verified.id),
      eq(users.enabled, true),
      eq(users.username, verified.username),
      eq(users.accountType, verified.accountType),
      eq(users.passwordHash, verified.passwordHash)
    )).for("share");
    if (!user) return null;

    const token = generateToken();
    const expiresAt = Date.now() + SESSION_TTL_MS;
    await tx.insert(sessions).values({
      userId: user.uid,
      tokenHash: hashToken(token),
      clientType: loginPayload.clientType,
      expiresAt: new Date(expiresAt)
    });

    return { user, session: { token, expiresAt } };
  });
}

export async function getUserInfo(uid: number) {
  const user = await db.query.users.findFirst({
    where: {
      id: uid
    },
    columns: {
      id: true,
      name: true,
      username: true
    }
  });

  return user;
}

export async function validateToken(token: string) {
  const permissionQuery = db
    .selectDistinct({
      code: permissions.code
    })
    .from(userRole)
    .innerJoin(roles, eq(userRole.roleId, roles.id))
    .innerJoin(rolePermission, eq(rolePermission.roleId, roles.id))
    .innerJoin(permissions, eq(permissions.id, rolePermission.permissionId))
    .where(
      and(
        eq(userRole.userId, users.id),
        eq(roles.accountType, users.accountType),
        eq(permissions.accountType, roles.accountType),
        eq(roles.enabled, true)
      )
    );

  const [auth] = await db
    .select({
      user: {
        uid: users.id,
        name: users.name,
        username: users.username,
        accountType: users.accountType,
        isSuperAdmin: users.isSuperAdmin
      },
      clientType: sessions.clientType,
      permissions: sql<string[]>`ARRAY${permissionQuery}`
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(users.enabled, true)
      )
    )
    .limit(1);

  if (!auth) return null;

  const allowed = permissionCodesFor(auth.user.accountType);
  return {
    ...auth,
    permissions: auth.user.isSuperAdmin
      ? allowed
      : allowed.filter(code => auth.permissions.includes(code))
  };
}
