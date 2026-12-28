import { afterAll, beforeAll, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres/pglite";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api-postgres";
import { PERMISSIONS } from "@repo/shared/constants";
import { relations } from "../src/db/relations.ts";
import * as schema from "../src/db/schema/index.ts";
import * as password from "../src/libs/password.ts";

const { permissions, rolePermission, roles, sessions, userRole, users } = schema;
const pg = new PGlite();
const db = drizzle({ connection: pg, relations });
mock.module("../src/db/index.ts", () => ({ db }));
const { app } = await import("../src/app.ts");
const { syncPermissions } = await import("../src/db/sync-permission.ts");

const input = { name: "前台", username: "1001", password: "initial", accountType: "cashier" };
let rootId: number;
let adminId: number;
let managerRole: number;
let cashierRole: number;
let disabledRole: number;

function request(path: string, method = "GET", body?: object, token = "root") {
  return app.request(`/api/admin/users${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      "Content-Type": "application/json"
    },
    body: body && JSON.stringify(body)
  });
}

function login(value: string) {
  return app.request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: input.username, password: value, clientType: "pos" })
  });
}

async function createCashier(token = "root") {
  const response = await request("", "POST", { ...input, roleIds: token === "root" ? [cashierRole] : [] }, token);
  expect(response.status).toBe(201);
  const { id } = await response.json();
  return id as number;
}

async function assigned(userId: number) {
  const rows = await db.select().from(userRole).where(eq(userRole.userId, userId)).orderBy(userRole.roleId);
  return rows.map(row => row.roleId);
}

beforeAll(async () => {
  const ddl = await generateMigration(await generateDrizzleJson({}), await generateDrizzleJson(schema));
  await pg.exec(ddl.join("\n"));
  await syncPermissions();
  const [manager, cashier, disabled] = await db.insert(roles).values([
    { name: "人员管理", accountType: "admin" },
    { name: "收银", accountType: "cashier" },
    { name: "已停用", accountType: "cashier", enabled: false }
  ]).returning();
  managerRole = manager!.id;
  cashierRole = cashier!.id;
  disabledRole = disabled!.id;
  const grants = await db.select().from(permissions).where(inArray(permissions.code, [
    PERMISSIONS.USER_READ.code, PERMISSIONS.USER_CREATE.code,
    PERMISSIONS.USER_UPDATE.code, PERMISSIONS.USER_DELETE.code
  ]));
  await db.insert(rolePermission).values(grants.map(p => ({ roleId: managerRole, permissionId: p.id })));
}, 20_000);

beforeEach(async () => {
  await db.delete(users);
  const accounts = await db.insert(users).values(["root", "admin", "other"].map(username => ({
    username, name: username, passwordHash: "unused", accountType: "admin" as const, isSuperAdmin: username === "root"
  }))).returning();
  rootId = accounts[0]!.id;
  adminId = accounts[1]!.id;
  await db.insert(userRole).values({ userId: adminId, roleId: managerRole });
  await db.insert(sessions).values(accounts.map(user => ({
    userId: user.id, clientType: "admin" as const, tokenHash: password.hashToken(user.username),
    expiresAt: new Date(Date.now() + 60_000)
  })));
});

afterAll(async () => {
  await db.$client.end();
  await pg.close();
});

test("普通管理员有用户操作权限时也只能管理收银员，不能分配或清空角色", async () => {
  expect((await request("", "GET", undefined, "")).status).toBe(401);
  expect((await request("", "GET", undefined, "other")).status).toBe(403);
  expect((await request("", "POST", { ...input, accountType: "admin" }, "admin")).status).toBe(403);
  expect((await request("", "POST", { ...input, roleIds: [cashierRole] }, "admin")).status).toBe(403);
  const path = "/" + await createCashier("admin");
  expect((await request(path + "/roles", "GET", undefined, "admin")).status).toBe(403);
  for (const roleIds of [[], [cashierRole]]) {
    expect((await request(path, "PATCH", { roleIds }, "admin")).status).toBe(403);
  }
  expect((await request(path, "PATCH", { name: "收银员" }, "admin")).status).toBe(200);
  expect((await request(path + "/status", "PATCH", { enabled: false }, "admin")).status).toBe(200);
  expect((await request(path, "DELETE", undefined, "admin")).status).toBe(200);
});

test("本人、超级管理员和其他管理员账号的写入限制由服务端执行", async () => {
  const other = await db.query.users.findFirst({ where: { username: "other" } });
  for (const [token, id] of [["root", rootId], ["admin", rootId], ["admin", adminId], ["admin", other!.id]] as const) {
    const path = "/" + id;
    expect((await request(path, "PATCH", { name: "修改" }, token)).status).toBe(403);
    expect((await request(path + "/status", "PATCH", { enabled: false }, token)).status).toBe(403);
    expect((await request(path, "DELETE", undefined, token)).status).toBe(403);
  }
  expect((await request("/" + adminId, "PATCH", { name: "主管" })).status).toBe(200);
});

test("账号全局唯一，跨类型新增和改名冲突均返回 409", async () => {
  const id = await createCashier();
  expect((await request("", "POST", { ...input, accountType: "admin" })).status).toBe(409);
  const conflict = await request("/" + id, "PATCH", { username: "admin", roleIds: [] });
  expect(conflict.status).toBe(409);
  expect(await conflict.json()).toEqual({ message: "已存在同名的账号" });
  expect(await assigned(id)).toEqual([cashierRole]);
});

test("创建和编辑均校验角色，任一角色不合法时回滚账号、密码、会话和角色", async () => {
  const invalid = [[managerRole], [disabledRole], [cashierRole, 999999], [cashierRole, cashierRole]];
  for (const roleIds of invalid) {
    expect((await request("", "POST", { ...input, roleIds })).status).toBe(400);
  }
  const id = await createCashier();
  expect((await login(input.password)).status).toBe(200);
  for (const roleIds of invalid) {
    const response = await request("/" + id, "PATCH", { name: "改名", password: "new", roleIds });
    expect(response.status).toBe(400);
  }
  expect(await assigned(id)).toEqual([cashierRole]);
  expect(await db.$count(sessions, eq(sessions.userId, id))).toBe(1);
  expect((await db.query.users.findFirst({ where: { id } }))?.name).toBe(input.name);
  expect((await login(input.password)).status).toBe(200);
});

test("编辑时只列出同类型角色，已分配的停用角色可保留或移除，移除后不能重新分配", async () => {
  const id = await createCashier();
  const path = "/" + id;
  await db.insert(userRole).values({ userId: id, roleId: disabledRole });
  expect(await (await request(path + "/roles")).json()).toEqual({ list: [
    { id: cashierRole, name: "收银", enabled: true, assigned: true },
    { id: disabledRole, name: "已停用", enabled: false, assigned: true }
  ] });
  expect((await request(path, "PATCH", { name: "改名" })).status).toBe(200);
  expect(await assigned(id)).toEqual([cashierRole, disabledRole]);
  expect((await request(path, "PATCH", { roleIds: [disabledRole] })).status).toBe(200);
  expect(await assigned(id)).toEqual([disabledRole]);
  expect((await request(path, "PATCH", { username: "1002", roleIds: [cashierRole] })).status).toBe(200);
  expect(await assigned(id)).toEqual([cashierRole]);
  expect((await request(path, "PATCH", { roleIds: [disabledRole] })).status).toBe(400);
  expect((await request(path, "PATCH", { roleIds: [] })).status).toBe(200);
  expect(await assigned(id)).toEqual([]);
});

test("改密、停用后旧会话永久失效，删除用户级联清理会话和角色", async () => {
  const id = await createCashier();
  const path = "/" + id;
  const me = (token: string) => app.request("/api/auth/me", { headers: { Authorization: "Bearer " + token } });
  const first = await (await login(input.password)).json();
  expect((await me(first.session.token)).status).toBe(200);
  expect((await request(path, "PATCH", { password: "changed" })).status).toBe(200);
  expect((await me(first.session.token)).status).toBe(401);
  expect((await login(input.password)).status).toBe(401);
  const second = await (await login("changed")).json();
  expect((await request(path + "/status", "PATCH", { enabled: false })).status).toBe(200);
  expect((await login("changed")).status).toBe(401);
  expect((await request(path + "/status", "PATCH", { enabled: true })).status).toBe(200);
  expect((await me(second.session.token)).status).toBe(401);
  expect(await assigned(id)).toEqual([cashierRole]);
  expect((await login("changed")).status).toBe(200);
  expect((await request(path, "DELETE")).status).toBe(200);
  expect(await db.$count(sessions, eq(sessions.userId, id))).toBe(0);
  expect(await assigned(id)).toEqual([]);
  expect((await request(path + "/roles")).status).toBe(404);
  expect((await request(path, "DELETE")).status).toBe(404);
});

test("登录验证期间发生改密，不能用已过期的验证结果签发会话", async () => {
  const id = await createCashier();
  const verify = password.verifyPassword;
  const check = spyOn(password, "verifyPassword").mockImplementationOnce(async (value, hash) => {
    const valid = await verify(value, hash);
    const response = await request("/" + id, "PATCH", { password: "changed" });
    expect(response.status).toBe(200);
    return valid;
  });
  try {
    expect((await login(input.password)).status).toBe(401);
    expect(await db.$count(sessions, eq(sessions.userId, id))).toBe(0);
  } finally {
    check.mockRestore();
  }
});
