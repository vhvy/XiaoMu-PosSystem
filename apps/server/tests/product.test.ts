import { afterAll, beforeAll, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres/pglite";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api-postgres";
import { PERMISSIONS } from "@repo/shared/constants";
import type { CreateProductInput, PaginationResult } from "@repo/shared/schema";
import { relations } from "../src/db/relations.ts";
import * as schema from "../src/db/schema/index.ts";
import { hashToken } from "../src/libs/password.ts";
import type { ProductDetail } from "../src/modules/product/product.service.ts";

const pg = new PGlite();
const db = drizzle({ connection: pg, relations });
mock.module("../src/db/index.ts", () => ({ db }));
const { app } = await import("../src/app.ts");
const { products, productCategory, productInventories } = schema;

beforeAll(async () => {
  const ddl = await generateMigration(await generateDrizzleJson({}), await generateDrizzleJson(schema));
  await pg.exec(ddl.join("\n"));

  // 只替换数据库连接，使用真实会话、权限查询和商品服务。商品管理员也没有分类读取权限。
  const permissions = await db.insert(schema.permissions).values([
    PERMISSIONS.PRODUCT_READ, PERMISSIONS.PRODUCT_CREATE, PERMISSIONS.PRODUCT_UPDATE
  ]).returning();
  for (const username of ["pos", "denied", "reader", "manager"]) {
    const [user] = await db.insert(schema.users).values({
      username, name: username, passwordHash: "unused", accountType: username === "pos" ? "cashier" : "admin"
    }).returning();
    if (!user) throw new Error("创建测试用户失败");
    await db.insert(schema.sessions).values({
      userId: user.id, tokenHash: hashToken(username), clientType: username === "pos" ? "pos" : "admin",
      expiresAt: new Date(Date.now() + 3_600_000)
    });
    if (username !== "reader" && username !== "manager") continue;
    const [role] = await db.insert(schema.roles).values({ name: username, accountType: "admin" }).returning();
    if (!role) throw new Error("创建测试角色失败");
    await db.insert(schema.userRole).values({ userId: user.id, roleId: role.id });
    await db.insert(schema.rolePermission).values(permissions
      .filter(p => username === "manager" || p.code === PERMISSIONS.PRODUCT_READ.code)
      .map(p => ({ roleId: role.id, permissionId: p.id })));
  }
}, 20_000);

beforeEach(async () => {
  // 独立 PLU 序列不随 Identity 重置。所有序列操作只在上面的内存库执行。
  await pg.exec(`
    TRUNCATE xiaomupos.product_inventories, xiaomupos.product, xiaomupos.product_category RESTART IDENTITY;
    ALTER SEQUENCE xiaomupos.product_plu_seq RESTART;
  `);
});

afterAll(async () => {
  await db.$client.end();
  await pg.close();
});

type Product = Omit<ProductDetail, "createdAt" | "updatedAt"> & { createdAt: string; updatedAt: string };
const item = { name: "苹果", unit: "kg", salePrice: "9.90" };

function request(method: string, path: string, body?: object, token = "manager") {
  return app.request("/api/admin/products" + path, {
    method,
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
}

async function create(values: Partial<CreateProductInput> = {}): Promise<Product> {
  const res = await request("POST", "", { ...item, ...values });
  expect(res.status).toBe(201);
  return await res.json() as Product;
}

async function list(query: string): Promise<PaginationResult<Product>> {
  const res = await request("GET", "?" + query, undefined, "reader");
  expect(res.status).toBe(200);
  return await res.json() as PaginationResult<Product>;
}

async function snapshot() {
  return {
    products: await db.select().from(products).orderBy(products.id),
    inventories: await db.select().from(productInventories).orderBy(productInventories.productId)
  };
}

test("未登录、跨端和无权限请求均被拒绝，只读管理员不能写入", async () => {
  const { id } = await create();
  const before = await snapshot();
  for (const [method, path, body] of [
    ["GET", "", undefined], ["GET", "/" + id, undefined],
    ["POST", "", item], ["PATCH", "/" + id, { ...item, name: "修改" }],
    ["PATCH", "/" + id + "/status", { enabled: false }]
  ] as const) {
    for (const token of ["", "pos", "denied", "reader"]) {
      const res = await request(method, path, body, token);
      const allowed = token === "reader" && method === "GET";
      expect(res.status).toBe(!token ? 401 : allowed ? 200 : 403);
    }
  }
  expect(await snapshot()).toEqual(before);
});

test("交替建档独立分配编码和 PLU，跟踪与不跟踪的商品均写入零库存", async () => {
  const a = await create({ barcode: "  " });
  const b = await create({ isWeighted: true, barcode: "00123", lastPurchasePrice: "3.5" });
  const c = await create({ trackInventory: false });
  const d = await create({ isWeighted: true });
  expect(a).toMatchObject({ barcode: null, isWeighted: false, trackInventory: true });
  expect(b).toMatchObject({ barcode: "00123", lastPurchasePrice: "3.50", isWeighted: true });
  expect(c).toMatchObject({ barcode: null, trackInventory: false });
  const rows = [a, b, c, d];
  expect(rows.map(p => [p.code, p.plu])).toEqual([[1000, null], [1001, 10000], [1002, null], [1003, 10001]]);
  const persisted = await snapshot();
  expect(persisted.inventories.map(row => [row.productId, row.quantity])).toEqual(rows.map(p => [p.id, "0.000"]));
  expect(persisted.products.map(p => [p.code, p.plu])).toEqual(rows.map(p => [p.code, p.plu]));
});

test("库存插入失败时，事务回滚刚写入的商品", async () => {
  const before = await snapshot();
  await pg.exec("ALTER TABLE xiaomupos.product_inventories ADD CONSTRAINT reject_zero CHECK (quantity <> 0)");
  const log = spyOn(console, "error").mockImplementation(() => {});
  try {
    const res = await request("POST", "", item);
    expect(res.status).toBe(500);
    expect(log.mock.calls[0]?.[0]).toMatchObject({ cause: { constraint: "reject_zero" } });
    expect(await snapshot()).toEqual(before);
  } finally {
    log.mockRestore();
    await pg.exec("ALTER TABLE xiaomupos.product_inventories DROP CONSTRAINT reject_zero");
  }
});

test("父分类递归包含本级和多级子分类，未分类与不存在分类单独筛选", async () => {
  await db.insert(productCategory).values([
    { name: "食品" }, { name: "水果", parentId: 1 }, { name: "鲜果", parentId: 2 }, { name: "日用" }
  ]);
  const root = await create({ categoryId: 1 });
  const mid = await create({ categoryId: 2 });
  const leaf = await create({ categoryId: 3, isWeighted: true, specification: "大果", remark: "冷藏" });
  const other = await create();
  await create({ categoryId: 4 });
  await db.update(productInventories).set({ quantity: "5.125" }).where(eq(productInventories.productId, leaf.id));

  const result = await list("category=1&sortOrder=asc");
  expect(result.total).toBe(3);
  expect(result.list.map(p => p.id)).toEqual([root.id, mid.id, leaf.id]);
  expect((await list("category=2")).list.map(p => p.id)).toEqual([leaf.id, mid.id]);
  expect((await list("category=uncategorized")).list).toEqual([other]);
  expect(await list("category=999")).toMatchObject({ list: [], total: 0 });
  const detail = await request("GET", "/" + leaf.id, undefined, "reader");
  expect(detail.status).toBe(200);
  const expected = {
    ...leaf, code: 1002, plu: 10000, isWeighted: true, specification: "大果", remark: "冷藏", stock: "5.125",
    category: { id: 3, name: "鲜果", path: "食品/水果/鲜果", enabled: true }
  };
  expect(await detail.json()).toEqual(expected);
  expect(result.list[2]).toEqual(expected);
  const plain = await request("GET", "/" + other.id, undefined, "reader");
  expect(plain.status).toBe(200);
  expect(await plain.json()).toMatchObject({ code: other.code, plu: null, category: null, isWeighted: false });
  expect((await request("GET", "/999")).status).toBe(404);
});

test("编码按数字排序，关键词匹配编码、条码、名称、规格，组合筛选保留 false", async () => {
  await pg.exec("ALTER TABLE xiaomupos.product ALTER COLUMN code RESTART WITH 9999");
  const a = await create({ name: "Fuji%_苹果", barcode: "00678", specification: "礼盒", trackInventory: false });
  const b = await create({ name: "Fuji大苹果", isWeighted: true });
  const c = await create({ name: "Fuji小苹果", trackInventory: false });
  expect((await request("PATCH", "/" + a.id + "/status", { enabled: false })).status).toBe(200);
  const byCode = await list("sortBy=code&sortOrder=asc");
  expect(byCode.list.map(p => p.code)).toEqual([9999, 10000, 10001]);
  for (const keyword of ["9999", "00678", "礼盒", "%", "_"]) {
    const result = await list("keyword=" + encodeURIComponent(keyword));
    expect(result.list.map(p => p.id)).toEqual([a.id]);
  }
  const result = await list("keyword=fuji&trackInventory=false&isWeighted=false&status=disabled");
  expect(result.list.map(p => p.id)).toEqual([a.id]);
  expect((await list("isWeighted=true")).list.map(p => p.id)).toEqual([b.id]);
  expect((await list("isWeighted=false")).list.map(p => p.id)).toEqual([c.id, a.id]);
  expect((await list("trackInventory=false")).list.map(p => p.id)).toEqual([c.id, a.id]);
  expect((await list("status=enabled&trackInventory=true")).list.map(p => p.id)).toEqual([b.id]);
});

test("库存同值时按 ID 稳定翻页，缺少库存记录按零排序", async () => {
  const a = await create({ name: "C", salePrice: "10" });
  const b = await create({ name: "A", salePrice: "5" });
  const c = await create({ name: "B", salePrice: "2" });
  await db.update(productInventories).set({ quantity: "3.000" });
  await db.delete(productInventories).where(eq(productInventories.productId, c.id));
  const first = await list("sortBy=stock&sortOrder=asc&pageSize=2");
  const second = await list("sortBy=stock&sortOrder=asc&pageSize=2&page=2");
  expect(first).toMatchObject({ total: 3, page: 1, pageSize: 2 });
  expect(first.list.map(p => [p.id, p.stock])).toEqual([[c.id, "0.000"], [a.id, "3.000"]]);
  expect(second).toMatchObject({ total: 3, page: 2, pageSize: 2 });
  expect(second.list.map(p => p.id)).toEqual([b.id]);
  expect((await list("sortBy=stock&sortOrder=desc")).list.map(p => p.id)).toEqual([b.id, a.id, c.id]);
  expect((await list("sortBy=salePrice&sortOrder=asc")).list.map(p => p.id)).toEqual([c.id, b.id, a.id]);
  expect((await list("sortBy=name&sortOrder=asc")).list.map(p => p.id)).toEqual([b.id, c.id, a.id]);
});

test("创建时间和更新时间独立排序，不依赖插入顺序或计时精度", async () => {
  const a = await create();
  const b = await create();
  const c = await create();
  for (const [id, created, updated] of [[a.id, 2, 6], [b.id, 3, 4], [c.id, 1, 5]] as const) {
    await db.update(products).set({
      createdAt: new Date(Date.UTC(2026, 0, created)),
      updatedAt: new Date(Date.UTC(2026, 0, updated))
    }).where(eq(products.id, id));
  }
  expect((await list("sortBy=createdAt&sortOrder=asc")).list.map(p => p.id)).toEqual([c.id, a.id, b.id]);
  expect((await list("sortBy=updatedAt&sortOrder=asc")).list.map(p => p.id)).toEqual([b.id, c.id, a.id]);
});

test("停用分类可以原样保留，禁止新选停用或不存在的分类", async () => {
  await db.insert(productCategory).values([{ name: "原分类" }, { name: "已停用", enabled: false }]);
  const product = await create({ categoryId: 1 });
  await db.update(productCategory).set({ enabled: false }).where(eq(productCategory.id, 1));
  const path = "/" + product.id;
  const res = await request("PATCH", path, { ...item, categoryId: 1, salePrice: "12" });
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ categoryId: 1, category: { enabled: false }, salePrice: "12.00" });
  const before = await snapshot();
  for (const categoryId of [2, 999]) {
    const body = { ...item, categoryId };
    expect((await request("POST", "", body)).status).toBe(400);
    expect((await request("PATCH", path, body)).status).toBe(400);
  }
  expect(await snapshot()).toEqual(before);
  const clear = await request("PATCH", path, { ...item, categoryId: null });
  expect(clear.status).toBe(200);
  expect(await clear.json()).toMatchObject({ categoryId: null, category: null });
});

test("条码重复返回 409，非法字段和伪造编号返回 400，商品与库存保持原样", async () => {
  await create({ barcode: "001" });
  const p = await create({ barcode: "002", isWeighted: true });
  const before = await snapshot();
  for (const [method, path] of [["POST", ""], ["PATCH", "/" + p.id]] as const) {
    const conflict = await request(method, path, { ...item, barcode: " 001 " });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ message: expect.stringContaining("条码") });
    for (const invalid of [
      { name: " " }, { unit: "" }, { salePrice: "-1" }, { lastPurchasePrice: "1.234" }, { minStock: "0.0001" },
      { code: p.code }, { plu: p.plu }, { quantity: "1" }, { stock: "1" }
    ]) {
      expect((await request(method, path, { ...item, ...invalid })).status).toBe(400);
    }
  }
  for (const field of [{ code: p.code }, { plu: null }]) {
    expect((await request("PATCH", "/" + p.id + "/status", { enabled: false, ...field })).status).toBe(400);
  }
  expect(await snapshot()).toEqual(before);
});

test("首次转称重只分配一次 PLU，修改价格、关闭跟踪保留库存与原预警值", async () => {
  const p = await create({ minStock: "10" });
  await db.update(productInventories).set({ quantity: "5.000" }).where(eq(productInventories.productId, p.id));
  const path = "/" + p.id;
  for (const isWeighted of [true, false, true]) {
    const res = await request("PATCH", path, {
      ...item, barcode: "0123", salePrice: "12", lastPurchasePrice: "7.5",
      trackInventory: false, minStock: null, isWeighted
    });
    expect(res.status).toBe(200);
    const updated = await res.json();
    expect(updated).toMatchObject({
      id: p.id, code: p.code, plu: 10000, isWeighted, barcode: "0123", salePrice: "12.00",
      lastPurchasePrice: "7.50", trackInventory: false, minStock: "10.000", stock: "5.000"
    });
    expect(await (await request("GET", path)).json()).toEqual(updated);
  }
  expect((await create({ isWeighted: true })).plu).toBe(10001);
});

test("重复停用幂等，重新启用及拒绝删除均保留原编号、分类和库存", async () => {
  await db.insert(productCategory).values({ name: "水果" });
  const p = await create({ categoryId: 1, isWeighted: true });
  const path = "/" + p.id;
  await db.update(productInventories).set({ quantity: "5.000" }).where(eq(productInventories.productId, p.id));
  let disabledAt: Date | undefined;
  for (const enabled of [false, false, true]) {
    const res = await request("PATCH", path + "/status", { enabled });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: p.id, enabled });
    if (!enabled) {
      const [row] = await db.select({ updatedAt: products.updatedAt }).from(products).where(eq(products.id, p.id));
      if (!row) throw new Error("商品不存在");
      if (disabledAt) expect(row.updatedAt).toEqual(disabledAt);
      disabledAt = row.updatedAt;
    }
    expect(await (await request("GET", path)).json()).toMatchObject({
      enabled, code: p.code, plu: p.plu, category: { id: 1, enabled: true }, stock: "5.000"
    });
  }
  const before = await snapshot();
  expect((await request("DELETE", path)).status).toBe(404);
  expect((await request("PATCH", "/999", item)).status).toBe(404);
  expect(await snapshot()).toEqual(before);
});

test("商品编码和 PLU 可以同值，商品编码跨越五位后仍递增", async () => {
  await pg.exec("ALTER TABLE xiaomupos.product ALTER COLUMN code RESTART WITH 10000");
  expect(await create({ isWeighted: true })).toMatchObject({ code: 10000, plu: 10000 });
  await pg.exec("ALTER TABLE xiaomupos.product ALTER COLUMN code RESTART WITH 99999");
  expect(await create()).toMatchObject({ code: 99999, plu: null });
  expect(await create({ isWeighted: true })).toMatchObject({ code: 100000, plu: 10001 });
  expect((await list("keyword=10001")).list).toEqual([]);
});

test("启停不存在的商品返回 404", async () => {
  await create();
  const before = await snapshot();
  const res = await request("PATCH", "/999/status", { enabled: false });
  expect(await snapshot()).toEqual(before);
  expect(res.status).toBe(404);
});

test("两个请求同时将同一商品首次转为称重，只消耗一个 PLU", async () => {
  const p = await create();
  const path = "/" + p.id;
  const body = { ...item, isWeighted: true };
  // 并发发起 HTTP 请求。单实例 PGlite 串行执行事务，多连接行锁竞争需在 PostgreSQL 另验。
  const responses = await Promise.all([request("PATCH", path, body), request("PATCH", path, body)]);
  for (const res of responses) {
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: p.id, code: p.code, isWeighted: true, plu: 10000 });
  }
  expect(await db.query.products.findFirst({ where: { id: p.id } })).toMatchObject({ plu: 10000 });
  expect((await create({ isWeighted: true })).plu).toBe(10001);
});

async function useLastPlu() {
  const p = await create();
  await pg.exec("ALTER SEQUENCE xiaomupos.product_plu_seq RESTART WITH 99999");
  const res = await request("PATCH", "/" + p.id, { ...item, isWeighted: true });
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ code: p.code, plu: 99999, isWeighted: true });
  return p;
}

test("PLU 到达上限后，普通建档、沿用原号和启停仍可用", async () => {
  const p = await useLastPlu();
  expect(await create()).toMatchObject({ plu: null, isWeighted: false });
  const path = "/" + p.id;
  const counted = await request("PATCH", path, { ...item, isWeighted: false });
  expect(counted.status).toBe(200);
  expect(await counted.json()).toMatchObject({ code: p.code, plu: 99999, isWeighted: false });
  for (const enabled of [false, true]) {
    expect((await request("PATCH", path + "/status", { enabled })).status).toBe(200);
  }
  const weighted = await request("PATCH", path, { ...item, isWeighted: true });
  expect(weighted.status).toBe(200);
  expect(await weighted.json()).toMatchObject({ code: p.code, plu: 99999, isWeighted: true });
});

for (const operation of ["新建称重商品", "普通商品首次转称重"]) {
  test("PLU 耗尽时" + operation + "返回明确业务错误并回滚", async () => {
    const ordinary = await create();
    await useLastPlu();
    const before = await snapshot();
    const body = { ...item, name: "不应写入", isWeighted: true };
    const res = operation === "新建称重商品"
      ? await request("POST", "", body)
      : await request("PATCH", "/" + ordinary.id, body);
    expect(await snapshot()).toEqual(before);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
    expect(await res.json()).toMatchObject({ message: expect.stringMatching(/PLU.*(耗尽|用完|上限|不足)/i) });
  });
}
