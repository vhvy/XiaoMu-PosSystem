import { db } from "#src/db/index.ts";
import { storeProfile } from "#db/store-profile.ts";
import { eq } from "drizzle-orm";
import type { StoreProfileData } from "@repo/shared/schema";

export async function getStoreProfile() {
  const [profile] = await db
    .select()
    .from(storeProfile)
    .where(eq(storeProfile.id, 1));

  return profile ?? null;
}

export async function saveStoreProfile(input: StoreProfileData) {
  const [profile] = await db
    .insert(storeProfile)
    .values({
      ...input,
      id: 1
    })
    .onConflictDoUpdate({
      target: storeProfile.id,
      set: {
        ...input,
        updatedAt: new Date()
      }
    })
    .returning();

  if (!profile) {
    throw new Error("门店信息保存失败");
  }

  return profile;
}