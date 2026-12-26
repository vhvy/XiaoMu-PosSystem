import { users } from "#db/user.ts";
import { db } from "#src/db/index.ts";
import { and, eq, gt, inArray } from "drizzle-orm";
import { generateToken, hashPassword, hashToken, verifyPassword } from "#libs/password.ts";
import type { ClientType, LoginType } from "@repo/shared/schema";
import { sessions } from "#db/session.ts";
import { SESSION_TTL_MS } from "#config/session.ts";
import { CLIENT_ALLOWED_ROLES } from "#config/auth.ts";

const dummpHash = hashPassword(crypto.randomUUID());

async function verifyCredentials({ username, password, clientType }: LoginType) {
  const [user] = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.username, username),
        inArray(users.roleType, CLIENT_ALLOWED_ROLES[clientType])
      )
    )
    .limit(1);

  const passwordHash = user?.passwordHash || await dummpHash;

  const valid = await verifyPassword(password, passwordHash);

  if (!user || !valid || !user.enabled) return null;

  return {
    uid: user.id,
    username: user.username,
    name: user.name,
    roleType: user.roleType
  };
}

async function createToken(userId: number, clientType: ClientType) {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;

  await db
    .insert(sessions)
    .values({
      userId,
      tokenHash,
      clientType,
      expiresAt: new Date(expiresAt)
    });

  return {
    token,
    expiresAt
  };
}

export async function login(loginPayload: LoginType) {
  const user = await verifyCredentials(loginPayload);
  if (!user) return null;

  const session = await createToken(user.uid, loginPayload.clientType);

  return {
    user,
    session
  };
}

export async function getUserInfo(uid: number) {
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username
    })
    .from(users)
    .where(
      eq(users.id, uid)
    )
    .limit(1);

  return user;
}

export async function validateToken(token: string) {
  const [auth] = await db
    .select({
      user: {
        uid: users.id,
        name: users.name,
        username: users.username,
        roleType: users.roleType
      },
      clientType: sessions.clientType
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

  return auth ?? null;
}