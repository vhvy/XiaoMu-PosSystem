import { db } from "..";
import { storeProfile } from "../schema";

export async function seedStoreProfile() {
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