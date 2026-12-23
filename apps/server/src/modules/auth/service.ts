import { users } from "#db/user.ts";
import { db } from "#src/db/index.ts";
import { and, eq } from "drizzle-orm";
import type { LoginType } from "./schema";
import { hashPassword, verifyPassword } from "#libs/password.ts";

const dummpHash = hashPassword(crypto.randomUUID());

export async function verifyCredentials({ username, password, clientType }: LoginType) {
  const [user] = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.username, username),
        eq(users.roleType, clientType === "admin" ? "admin" : "cashier")
      )
    )
    .limit(1);

  const passwordHash = user?.passwordHash || await dummpHash;

  const valid = await verifyPassword(password, passwordHash);

  if (!user || !valid || !user.enabled) return null;

  return {
    uid: user.id,
    username: user.username,
    name: user.name
  };
}