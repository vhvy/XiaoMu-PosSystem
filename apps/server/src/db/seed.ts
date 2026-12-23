import { hashPassword } from "#libs/password.ts";
import { db } from ".";
import { users } from "./schema";

async function seed() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) {
    throw new Error("缺少 SEED_ADMIN_PASSWORD 环境变量");
  }

  const passwordHash = await hashPassword(password);

  const [admin] = await db
    .insert(users)
    .values({
      username: "admin",
      passwordHash,
      roleType: "admin",
      name: "系统管理员"
    })
    .onConflictDoNothing({
      target: users.username
    })
    .returning({
      id: users.id,
      username: users.username
    });

  if (!admin) {
    console.log("admin 账号已存在，跳过创建");
    return;
  }

  console.log("管理员账号创建成功");
}

try {
  await seed();
} finally {
  await db.$client.end();
}