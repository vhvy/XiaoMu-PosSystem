import { beforeEach, expect, mock, test } from "bun:test";
import { drizzle } from "drizzle-orm/pg-proxy";

// 保留真实的 Hono 中间件、校验和 Service，只替换会话查询与 SQL 执行。
const updatedAt = new Date("2026-01-02T03:04:05Z");
let rows: unknown[][] = [];
const db = drizzle(async (sql, params) => {
  expect(params[0]).toBe(1);
  if (sql.startsWith("insert")) {
    expect(sql).toContain('on conflict ("id") do update');
    rows = [[...params.slice(0, 4), updatedAt]];
  }
  return { rows };
});

mock.module("../src/db/index.ts", () => ({ db }));
mock.module("../src/modules/auth/service.ts", () => ({
  validateToken: async (token: string) => {
    if (token === "expired") return null;
    return {
      user: { accountType: token === "admin" ? "admin" : "cashier" },
      clientType: token === "pos" ? "pos" : "admin"
    };
  }
}));

const { app } = await import("../src/app.ts");
const profile = { name: "  小牧便利店  ", phone: " 010-12345678 ", address: " 中山路 8 号 " };

function request(token: string, data?: object) {
  return app.request("/api/admin/store", {
    method: data ? "PUT" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` })
    },
    body: data && JSON.stringify(data)
  });
}

beforeEach(() => { rows = []; });

test("读取和保存都要求有效的管理端会话及账号类型", async () => {
  for (const data of [undefined, profile]) {
    expect((await request("", data)).status).toBe(401);
    expect((await request("expired", data)).status).toBe(401);
    expect((await request("pos", data)).status).toBe(403);
    expect((await request("wrong-account-type", data)).status).toBe(403);
  }
  expect(rows).toHaveLength(0);
});

test("首次设置与更新固定为当前门店，公开接口只返回名称", async () => {
  expect(await (await request("admin")).json()).toEqual({
    name: null, phone: null, address: null, updatedAt: null
  });
  const saved = await request("admin", { ...profile, id: 99 });
  expect(saved.status).toBe(200);
  const expected = {
    name: "小牧便利店", phone: "010-12345678", address: "中山路 8 号", updatedAt: updatedAt.toISOString()
  };
  expect(await saved.json()).toEqual(expected);
  expect(await (await request("admin")).json()).toEqual(expected);
  expect(await (await app.request("/api/store")).json()).toEqual({ name: expected.name });
  const cleared = await request("admin", { ...profile, phone: "", address: "  " });
  expect(await cleared.json()).toEqual({ ...expected, address: null, phone: null });
});

test("无法保存空名称或超长字段，返回具体字段错误", async () => {
  for (const [field, value] of [
    ["name", "  "], ["name", "长".repeat(101)], ["phone", "1".repeat(33)], ["address", "长".repeat(256)]
  ] as const) {
    const response = await request("admin", { ...profile, [field]: value });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ fields: { [field]: expect.any(String) } });
  }
  expect(rows).toHaveLength(0);
});
