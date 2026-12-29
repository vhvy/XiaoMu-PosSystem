import { afterAll, beforeAll, expect, mock, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/postgres/pglite";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api-postgres";
import { PERMISSIONS } from "@repo/shared/constants";
import { relations } from "../src/db/relations.ts";
import * as schema from "../src/db/schema/index.ts";

const pg = new PGlite();
const db = drizzle({ connection: pg, relations });
mock.module("../src/db/index.ts", () => ({ db }));
mock.module("../src/modules/auth/service.ts", () => ({
  validateToken: async (token: string) => ({
    user: { accountType: "admin" },
    clientType: "admin",
    permissions: [token === "editor" ? PERMISSIONS.PRODUCT_CATEGORY_UPDATE.code : PERMISSIONS.PRODUCT_CATEGORY_READ.code]
  })
}));
const { app } = await import("../src/app.ts");

beforeAll(async () => {
  const ddl = await generateMigration(await generateDrizzleJson({}), await generateDrizzleJson(schema));
  await pg.exec(ddl.join("\n"));
}, 20_000);

afterAll(async () => {
  await db.$client.end();
  await pg.close();
});

function setStatus(id: number, body: unknown, token = "editor") {
  return app.request(`/api/admin/product-categories/${id}/status`, {
    method: "PATCH",
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
}

test("分类启停要求修改权限，且只接受布尔状态和合法的分类 ID", async () => {
  expect((await setStatus(1, { enabled: false }, "")).status).toBe(401);
  expect((await setStatus(1, { enabled: false }, "reader")).status).toBe(403);
  for (const data of [{}, { enabled: "false" }, { enabled: false, name: "改名" }]) {
    expect((await setStatus(1, data)).status).toBe(400);
  }
  expect((await setStatus(0, { enabled: true })).status).toBe(400);
  expect((await setStatus(9999, { enabled: true })).status).toBe(404);
});

test("重复停用不反转状态，启停只影响目标分类", async () => {
  const [parent] = await db.insert(schema.productCategory).values({ name: "饮料" }).returning();
  if (!parent) throw new Error("测试分类创建失败");
  await db.insert(schema.productCategory).values({ name: "茶", parentId: parent.id });
  await db.insert(schema.products).values({
    name: "矿泉水", categoryId: parent.id, code: "001", salePrice: "2.00", unit: "瓶"
  });

  for (const enabled of [false, false, true]) {
    const response = await setStatus(parent.id, { enabled });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: parent.id, name: "饮料", parentId: null, enabled });
    expect(await db.query.productCategory.findFirst({ where: { id: parent.id } })).toMatchObject({ enabled });
    expect(await db.query.productCategory.findFirst({ where: { parentId: parent.id } })).toMatchObject({ enabled: true });
    expect(await db.query.products.findFirst()).toMatchObject({ categoryId: parent.id, enabled: true });
  }
});
