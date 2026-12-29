
import { db } from "..";
import { syncPermissions } from "../sync-permission";
import { seedStoreProfile } from "./store";
import { seedUsers } from "./user";
import { seedProductCategory } from "./product-category";

async function seed() {
  await syncPermissions();
  await seedStoreProfile();
  await seedUsers();
  await seedProductCategory();
}

try {
  await seed();
} finally {
  await db.$client.end();
}
