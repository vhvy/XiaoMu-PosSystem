import { PERMISSION_CODES as codes, PERMISSION_LIST } from "@repo/shared/constants";
import { db } from "./index.ts";
import { permissions } from "./schema/index.ts";
import { sql } from "drizzle-orm";

export async function syncPermissions() {

  if (new Set(codes).size !== codes.length) {
    throw new Error("存在重复的权限标识");
  }

  if (!codes.length) return;

  await db
    .insert(permissions)
    .values(PERMISSION_LIST)
    .onConflictDoUpdate({
      target: permissions.code,
      set: {
        name: sql`excluded.name`,
        accountType: sql`excluded.account_type`,
        module: sql`excluded.module`,
        description: sql`excluded.description`
      }
    });

  console.log(`权限同步完成，共 ${PERMISSION_LIST.length} 项`);
}

if (import.meta.main) {
  try {
    await syncPermissions();
  } finally {
    await db.$client.end();
  }
}
