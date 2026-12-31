import { expect, mock, test } from "bun:test";
import { PERMISSIONS } from "@repo/shared/constants";
import type { CreateProductInput, UpdateProductInput } from "@repo/shared/schema";
import { ConflictError, NotFoundError } from "../src/libs/business-error.ts";

mock.module("../src/db/index.ts", () => ({ db: {} }));
const permissions = {
  reader: PERMISSIONS.PRODUCT_READ.code,
  creator: PERMISSIONS.PRODUCT_CREATE.code,
  editor: PERMISSIONS.PRODUCT_UPDATE.code
};
mock.module("../src/modules/auth/service.ts", () => ({
  validateToken: async (token: keyof typeof permissions | "pos") => ({
    user: { accountType: "admin" },
    clientType: token === "pos" ? "pos" : "admin",
    permissions: token === "pos" ? Object.values(permissions) : [permissions[token]]
  })
}));

const service = {
  getProductList: mock(async (query: unknown) => query),
  getProduct: mock(async (id: number) => {
    if (id === 404) throw new NotFoundError("商品不存在");
    return { id, code: 1001, plu: 10000 };
  }),
  createProduct: mock(async (input: CreateProductInput) => {
    if (input.barcode === "00101") throw new ConflictError("商品条码已存在");
    return { ...input, code: 1000, plu: null };
  }),
  updateProduct: mock(async (id: number, input: UpdateProductInput) => ({ ...input, id, code: 1001, plu: 10000 })),
  setProductStatus: mock(async (id: number, enabled: boolean) => ({ id, enabled }))
};
mock.module("../src/modules/product/product.service.ts", () => service);
const { app } = await import("../src/app.ts");

function request(method: string, path: string, token: string, body?: unknown) {
  return app.request("/api/admin/products" + path, {
    method,
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
}

const product = { name: " 苹果 ", unit: " kg ", salePrice: "9.90" };

test("详情、编辑和启停只允许正整数范围内的商品 ID，非法路径不会调用服务", async () => {
  const handlers = [service.getProduct, service.updateProduct, service.setProductStatus];
  for (const handler of handlers) handler.mockClear();
  for (const id of ["0", "-1", "01", "1.5", "1e2", "2147483648"]) {
    expect((await request("GET", "/" + id, "reader")).status).toBe(400);
    expect((await request("PATCH", "/" + id, "editor", product)).status).toBe(400);
    expect((await request("PATCH", "/" + id + "/status", "editor", { enabled: true })).status).toBe(400);
  }
  for (const handler of handlers) expect(handler).not.toHaveBeenCalled();
  expect((await request("GET", "/2147483647", "reader")).status).toBe(200);
  expect(service.getProduct).toHaveBeenCalledWith(2147483647);
});

test("管理端商品路由先校验会话、客户端及各项权限，不提供删除", async () => {
  for (const fn of Object.values(service)) fn.mockClear();
  for (const [method, path, denied] of [
    ["GET", "", "editor"], ["GET", "/1", "creator"], ["POST", "", "editor"],
    ["PATCH", "/1", "creator"], ["PATCH", "/1/status", "reader"]
  ] as const) {
    expect((await request(method, path, "")).status).toBe(401);
    expect((await request(method, path, "pos")).status).toBe(403);
    expect((await request(method, path, denied)).status).toBe(403);
  }
  expect((await request("DELETE", "/1", "editor")).status).toBe(404);
  for (const fn of Object.values(service)) expect(fn).not.toHaveBeenCalled();
});

test("列表校验分页、分类、排序及布尔筛选，详情传递数字 ID 和业务错误", async () => {
  const res = await request("GET", "?category=2&keyword=%20abc&page=2&pageSize=100&isWeighted=false&trackInventory=true&status=disabled&sortBy=stock", "reader");
  expect(await res.json()).toEqual({
    category: 2, keyword: "abc", page: 2, pageSize: 100, isWeighted: false, trackInventory: true,
    status: "disabled", sortBy: "stock", sortOrder: "desc"
  });
  expect(await (await request("GET", "?category=uncategorized", "reader")).json()).toMatchObject({ category: "uncategorized" });
  for (const query of ["page=0", "pageSize=101", "category=0", "category=2147483648", "sortBy=foo", "isWeighted=1", "trackInventory=", "stock=1"]) {
    expect((await request("GET", "?" + query, "reader")).status).toBe(400);
  }
  expect(await (await request("GET", "?keyword=1000&sortBy=code&sortOrder=asc", "reader")).json())
    .toMatchObject({ keyword: "1000", sortBy: "code", sortOrder: "asc" });
  expect(await (await request("GET", "/2", "reader")).json()).toEqual({ id: 2, code: 1001, plu: 10000 });
  expect((await request("GET", "/404", "reader")).status).toBe(404);
  expect((await request("GET", "/0", "reader")).status).toBe(400);
});

test("建档归一空值，编辑保留条码前导零及最大精度，启停仅提交目标状态", async () => {
  const created = await request("POST", "", "creator", { ...product, barcode: "", remark: " ", specification: " " });
  expect(created.status).toBe(201);
  const normalized = {
    name: "苹果", unit: "kg", salePrice: "9.90", barcode: null,
    categoryId: null, specification: null, lastPurchasePrice: null, remark: null,
    isWeighted: false, trackInventory: true, minStock: null
  };
  expect(service.createProduct).toHaveBeenCalledWith(normalized);
  expect(await created.json()).toEqual({ ...normalized, code: 1000, plu: null });
  const conflict = await request("POST", "", "creator", { ...product, barcode: "00101" });
  expect(conflict.status).toBe(409);
  expect(await conflict.json()).toEqual({ message: "商品条码已存在" });
  const input = {
    ...product, name: "苹果", unit: "kg", barcode: "00101", salePrice: "9999999999.99",
    lastPurchasePrice: "0", minStock: "99999999999.999", categoryId: 3, isWeighted: true, trackInventory: false
  };
  const updated = await request("PATCH", "/8", "editor", input);
  expect(updated.status).toBe(200);
  expect(await updated.json()).toMatchObject({ code: 1001, plu: 10000, barcode: "00101" });
  expect(service.updateProduct).toHaveBeenCalledWith(8, { ...input, remark: null, specification: null });
  expect((await request("PATCH", "/8/status", "editor", { enabled: false })).status).toBe(200);
  expect(service.setProductStatus).toHaveBeenCalledWith(8, false);
  for (const body of [{ enabled: "true" }, { enabled: false, stock: "1" }]) {
    expect((await request("PATCH", "/8/status", "editor", body)).status).toBe(400);
  }
});

test("所有写路由都拒绝手填商品编码和 PLU，包括空值和原值", async () => {
  service.createProduct.mockClear();
  service.updateProduct.mockClear();
  service.setProductStatus.mockClear();
  for (const [method, path, token, data] of [
    ["POST", "", "creator", product],
    ["PATCH", "/2", "editor", product],
    ["PATCH", "/2/status", "editor", { enabled: true }]
  ] as const) {
    for (const key of ["code", "plu"]) {
      for (const value of [1001, 10000, "10000", " ", "", null]) {
        const res = await request(method, path, token, { ...data, [key]: value });
        expect(res.status).toBe(400);
        expect(await res.json()).toMatchObject({ message: "商品编码和电子秤 PLU 由系统分配，请勿提交这两个字段" });
      }
    }
  }
  expect(service.createProduct).not.toHaveBeenCalled();
  expect(service.updateProduct).not.toHaveBeenCalled();
  expect(service.setProductStatus).not.toHaveBeenCalled();
});

test("非法数值和库存写入在调用服务前拒绝", async () => {
  service.createProduct.mockClear();
  service.updateProduct.mockClear();
  for (const invalid of [
    { quantity: "0" }, { stock: "1" }, { enabled: true }, { name: " " }, { unit: "" },
    { categoryId: -1 }, { salePrice: 1 }, { salePrice: "01.2" }, { salePrice: "1.234" },
    { salePrice: "10000000000" }, { lastPurchasePrice: "-1" }, { lastPurchasePrice: "" },
    { minStock: "0.0001" }, { minStock: "100000000000" }, { minStock: "-1" }
  ]) {
    const body = { ...product, ...invalid };
    expect((await request("POST", "", "creator", body)).status).toBe(400);
    expect((await request("PATCH", "/1", "editor", body)).status).toBe(400);
  }
  expect(service.createProduct).not.toHaveBeenCalled();
  expect(service.updateProduct).not.toHaveBeenCalled();
});
