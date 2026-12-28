import { afterAll, beforeAll, beforeEach, expect, mock, spyOn, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/postgres/pglite";
import { migrate } from "drizzle-orm/postgres/migrator";
import { globSync } from "node:fs";
import { join } from "node:path";
import { PERMISSION_CODES, PERMISSIONS, permissionCodesFor } from "@repo/shared/constants";
import { relations } from "../src/db/relations.ts";
import * as schema from "../src/db/schema/index.ts";
import { ConflictError, InvalidInputError, NotFoundError } from "../src/libs/business-error.ts";
import { hashToken } from "../src/libs/password.ts";

const { permissions, rolePermission, roles, sessions, userRole, users } = schema;
const pg = new PGlite();
const db = drizzle({ connection: pg, relations });
mock.module("../src/db/index.ts", () => ({ db }));
const { app } = await import("../src/app.ts");
const { deleteRole, setRolePermissions, updateRole } = await import("../src/modules/role/service.ts");
const { syncPermissions } = await import("../src/db/sync-permission.ts");

function request(path: string, method = "GET", body?: object, token = "root") {
  return app.request(`/api/admin/${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      "Content-Type": "application/json"
    },
    body: body && JSON.stringify(body)
  });
}

let adminId: number;
let cashierId: number;
let refundId: number;
let readId: number;
let updateId: number;
let obsoleteId: number;

beforeAll(async () => {
  const migrationsFolder = join(import.meta.dir, "../drizzle");
  if (globSync("*/migration.sql", { cwd: migrationsFolder }).length) {
    await migrate(db, { migrationsFolder });
  } else {
    // 未生成本地迁移时，仅在内存测试库中按当前表结构建表。
    const { generateDrizzleJson, generateMigration } = await import("drizzle-kit/api-postgres");
    const ddl = await generateMigration(await generateDrizzleJson({}), await generateDrizzleJson(schema));
    await pg.exec(ddl.join("\n"));
  }
  const accounts = await db.insert(users).values(["root", "admin", "pos"].map(username => ({
    name: username, username, passwordHash: "unused", isSuperAdmin: username === "root",
    accountType: username === "pos" ? "cashier" as const : "admin" as const
  }))).returning();
  adminId = accounts.find(user => user.username === "admin")!.id;
  cashierId = accounts.find(user => user.username === "pos")!.id;
  await db.insert(sessions).values(accounts.map(user => ({
    userId: user.id,
    clientType: user.accountType === "admin" ? "admin" as const : "pos" as const,
    tokenHash: hashToken(user.username),
    expiresAt: new Date(Date.now() + 60_000)
  })));
  await db.insert(permissions).values({
    code: "old:read", name: "旧权限", module: "old", description: "", accountType: "admin"
  });
  await syncPermissions();
  const catalog = await db.select().from(permissions);
  refundId = catalog.find(p => p.code === PERMISSIONS.POS_ORDER_REFUND.code)!.id;
  readId = catalog.find(p => p.code === "store:read")!.id;
  updateId = catalog.find(p => p.code === "store:update")!.id;
  obsoleteId = catalog.find(p => p.code === "old:read")!.id;
}, 20_000);

beforeEach(async () => {
  await db.delete(userRole);
  await db.delete(roles);
});

afterAll(async () => {
  await db.$client.end();
  await pg.close();
});

test("所有管理接口均要求超级管理员，权限目录只读并排除废弃权限", async () => {
  for (const [path, method] of [
    ["permissions", "GET"], ["roles", "GET"], ["roles", "POST"], ["roles/1", "GET"],
    ["roles/1", "PATCH"], ["roles/1", "DELETE"], ["roles/1/status", "PATCH"],
    ["roles/1/permissions", "GET"], ["roles/1/permissions", "PUT"]
  ] as const) {
    for (const token of ["", "admin", "pos"]) {
      expect((await request(path, method, undefined, token)).status).toBe(token ? 403 : 401);
    }
  }
  const { list } = await (await request("permissions")).json();
  expect(list.map((p: { code: string }) => p.code).sort()).toEqual([...PERMISSION_CODES].sort());
  expect((await request("permissions", "POST", {})).status).toBe(404);
});

test("按账号类型查询权限，重复同步修正账号类型并保留权限 ID", async () => {
  await pg.query("UPDATE xiaomupos.permissions SET account_type = 'admin' WHERE id = $1", [refundId]);
  await syncPermissions();
  for (const type of ["admin", "cashier"] as const) {
    const { list } = await (await request(`permissions?accountType=${type}`)).json();
    expect(list.map((p: { code: string }) => p.code).sort()).toEqual(permissionCodesFor(type).sort());
    expect(list.every((p: { accountType: string }) => p.accountType === type)).toBe(true);
    if (type === "cashier") {
      expect(list).toEqual([expect.objectContaining({
        id: refundId, code: "pos:order:refund", name: "退单", module: "order"
      })]);
    }
  }
  expect((await request("permissions?accountType=pos")).status).toBe(400);
});

test("跨账号类型授权整批拒绝，错配的权限不会出现在角色详情或会话中", async () => {
  const [cashier, admin] = await db.insert(roles).values([
    { name: "前台", accountType: "cashier" }, { name: "后台", accountType: "admin" }
  ]).returning();
  await db.insert(userRole).values([
    { userId: cashierId, roleId: cashier!.id }, { userId: adminId, roleId: admin!.id }
  ]);
  const path = `roles/${cashier!.id}/permissions`;
  expect((await request(path, "PUT", { permissionIds: [refundId] })).status).toBe(200);
  expect((await request(path, "PUT", { permissionIds: [refundId, readId] })).status).toBe(400);
  expect((await request(`roles/${admin!.id}/permissions`, "PUT", { permissionIds: [refundId] })).status).toBe(400);
  await db.insert(rolePermission).values([
    { roleId: cashier!.id, permissionId: readId }, { roleId: admin!.id, permissionId: refundId }
  ]);
  expect(await (await request(path)).json()).toEqual({ permissionIds: [refundId] });
  const me = async (token: string) => (await app.request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` }
  })).json();
  expect((await me("pos")).permissions).toEqual([PERMISSIONS.POS_ORDER_REFUND.code]);
  expect((await me("admin")).permissions).toEqual([]);
  expect((await me("root")).permissions).toEqual(permissionCodesFor("admin"));
});

test("角色增改查、分页筛选、同类型重名冲突及参数校验", async () => {
  const input = { name: "  主管  ", accountType: "admin" };
  const created = await request("roles", "POST", input);
  expect(created.status).toBe(201);
  const role = await created.json();
  expect(role).toMatchObject({ name: "主管", accountType: "admin", enabled: true });
  const path = `roles/${role.id}`;
  expect(await (await request(path)).json()).toEqual(role);
  expect((await request("roles", "POST", input)).status).toBe(409);
  expect((await request("roles", "POST", { ...input, accountType: "cashier" })).status).toBe(201);
  await request("roles", "POST", { ...input, name: "店长" });
  expect((await request(path, "PATCH", { name: "店长" })).status).toBe(409);
  expect((await request(path, "PATCH", { description: "  门店管理  " })).status).toBe(200);
  expect((await request(path + "/status", "PATCH", { enabled: false })).status).toBe(200);
  const result = await request("roles?accountType=admin&keyword=门店&status=disabled&pageSize=1");
  expect(await result.json()).toMatchObject({
    list: [{ id: role.id, enabled: false, description: "门店管理" }], page: 1, pageSize: 1, total: 1
  });
  for (const body of [{}, { name: " " }, { accountType: "cashier" }, { enabled: true }]) {
    expect((await request(path, "PATCH", body)).status).toBe(400);
  }
  expect((await request("roles/0")).status).toBe(400);
  expect((await request("roles/abc")).status).toBe(400);
  expect((await request("roles/99999")).status).toBe(404);
  expect((await request("roles/99999/permissions", "PUT", { permissionIds: [] })).status).toBe(404);
});

test("角色业务异常由全局处理器返回对应状态和消息", async () => {
  const [role] = await db.insert(roles).values([
    { name: "值班", accountType: "admin" }, { name: "主管", accountType: "admin" }
  ]).returning();
  const id = role!.id;
  const path = `roles/${id}`;
  await expect(updateRole(id, { name: "主管" })).rejects.toBeInstanceOf(ConflictError);
  await expect(setRolePermissions(id, [refundId])).rejects.toBeInstanceOf(InvalidInputError);
  const duplicate = await request(path, "PATCH", { name: "主管" });
  expect(duplicate.status).toBe(409);
  expect(await duplicate.json()).toEqual({ message: "该账号类型下已存在同名角色" });
  const invalid = await request(path + "/permissions", "PUT", { permissionIds: [refundId] });
  expect(invalid.status).toBe(400);
  expect(await invalid.json()).toEqual({ message: "包含不存在、已停用或与角色账号类型不匹配的权限" });

  await db.insert(userRole).values({ userId: adminId, roleId: id });
  await expect(deleteRole(id)).rejects.toBeInstanceOf(ConflictError);
  const used = await request(path, "DELETE");
  expect(used.status).toBe(409);
  expect(await used.json()).toEqual({ message: "该角色已分配给用户，请先解除关联" });
  expect((await request(path)).status).toBe(200);
  await db.delete(userRole);
  expect(await deleteRole(id)).toEqual({ id });
  await expect(deleteRole(id)).rejects.toBeInstanceOf(NotFoundError);
  for (const [suffix, method, body] of [
    ["", "GET"], ["", "PATCH", { name: "新名称" }], ["", "DELETE"],
    ["/status", "PATCH", { enabled: false }], ["/permissions", "GET"], ["/permissions", "PUT", { permissionIds: [] }]
  ] as const) {
    const response = await request(path + suffix, method, body);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ message: "角色不存在" });
  }
});

test("其他唯一索引冲突不会误报为角色重名或暴露数据库信息", async () => {
  const [role] = await db.insert(roles).values([
    { name: "值班", accountType: "admin", description: "甲" },
    { name: "主管", accountType: "admin", description: "乙" }
  ]).returning();
  await pg.exec("CREATE UNIQUE INDEX test_role_description ON xiaomupos.roles (description)");
  const log = spyOn(console, "error").mockImplementation(() => {});
  try {
    const response = await request(`roles/${role!.id}`, "PATCH", { description: "乙" });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ message: "服务器内部错误" });
    expect(log).toHaveBeenCalledTimes(1);
  } finally {
    log.mockRestore();
    await pg.exec("DROP INDEX xiaomupos.test_role_description");
  }
});

test("权限全量替换、清空、禁用和删除限制在下一次鉴权时生效", async () => {
  const [role] = await db.insert(roles).values({ name: "经理", accountType: "admin" }).returning();
  const path = `roles/${role!.id}`;
  const put = (permissionIds: number[]) => request(path + "/permissions", "PUT", { permissionIds });
  const me = async () => (await app.request("/api/auth/me", {
    headers: { Authorization: "Bearer admin" }
  })).json();
  await db.insert(userRole).values({ userId: adminId, roleId: role!.id });
  expect((await put([readId, updateId])).status).toBe(200);
  expect((await me()).permissions.sort()).toEqual(["store:read", "store:update"]);
  for (const ids of [[readId, readId], [obsoleteId], [readId, 99999], [-1]]) {
    expect((await put(ids)).status).toBe(400);
  }
  expect(await (await request(path + "/permissions")).json()).toEqual({ permissionIds: [readId, updateId] });
  expect((await put([readId])).status).toBe(200);
  expect((await me()).permissions).toEqual(["store:read"]);
  await request(path + "/status", "PATCH", { enabled: false });
  expect((await me()).permissions).toEqual([]);
  expect((await request(path, "DELETE")).status).toBe(409);
  expect((await put([])).status).toBe(200);
  expect(await (await request(path + "/permissions")).json()).toEqual({ permissionIds: [] });
  await db.delete(userRole);
  expect((await request(path, "DELETE")).status).toBe(200);
  expect((await request(path + "/permissions")).status).toBe(404);
});

test("替换授权时若写入失败，事务回滚并保留原有权限", async () => {
  const [role] = await db.insert(roles).values({ name: "仓管", accountType: "admin" }).returning();
  const id = role!.id;
  await setRolePermissions(id, [readId]);
  // 仅在测试库中模拟删除旧授权后，写入新授权时的数据库异常。
  await pg.exec(`ALTER TABLE xiaomupos.role_permission
    ADD CONSTRAINT test_reject_update CHECK (permission_id <> ${updateId})`);
  try {
    await expect(setRolePermissions(id, [updateId])).rejects.toThrow();
    const response = await request(`roles/${id}/permissions`);
    expect(await response.json()).toEqual({ permissionIds: [readId] });
  } finally {
    await pg.exec("ALTER TABLE xiaomupos.role_permission DROP CONSTRAINT test_reject_update");
  }
});
