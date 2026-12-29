import { db } from "..";
import { users } from "../schema";
import { hashPassword } from "#libs/password.ts";

export async function seedUsers() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error("缺少 SEED_ADMIN_PASSWORD 环境变量");
  }

  const created = await db
    .insert(users)
    .values([
      {
        username: "admin",
        passwordHash: await hashPassword(adminPassword),
        accountType: "admin",
        isSuperAdmin: true,
        name: "超级管理员"
      },
      {
        username: "1001",
        passwordHash: await hashPassword("1001"),
        accountType: "cashier",
        name: "收银员"
      }
    ])
    .onConflictDoNothing({
      target: users.username
    })
    .returning({
      name: users.name,
      username: users.username
    });

  if (!created.length) {
    console.log("默认账号已存在，跳过创建");
  }
  for (const user of created) {
    console.log(`${user.name}账号 ${user.username} 创建成功`);
  }
}