import { hashPassword } from "#libs/password.ts";
import { db } from ".";
import { storeProfile, users } from "./schema";
import { syncPermissions } from "./sync-permission";

async function seedUsers() {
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

async function seedStoreProfile() {
  const [profile] = await db
    .insert(storeProfile)
    .values({
      id: 1,
      name: "欢欢便利店",
      address: "陕西省西安市雁塔区幸福路128号",
      phone: "010-12345678"
    })
    .onConflictDoNothing({
      target: storeProfile.id
    })
    .returning({
      id: storeProfile.id
    });

  if (!profile) {
    console.log("门店信息已存在，跳过创建");
    return;
  }

  console.log("门店信息创建成功");
}

async function seed() {
  await syncPermissions();
  await seedUsers();
  await seedStoreProfile();
}

try {
  await seed();
} finally {
  await db.$client.end();
}
