import { expect, test } from "bun:test";
import {
  buildCascaderColumns,
  findCascaderOptionPath,
  resolveActiveEntryKey
} from "../src/components/ui/cascader-utils.ts";
import {
  buildCategoryCascaderOptions,
  buildCategoryRows,
  buildParentCategoryCascaderOptions
} from "../src/features/product/category-tree.ts";
import { initialValues, parseDraft } from "../src/features/product/product-draft.ts";
import { formatPrice, isLowStock } from "../src/features/product/product-values.ts";
import type { Product } from "../src/features/product/use-product.ts";

const product: Product = {
  id: 5, name: "苹果", unit: "斤", isWeighted: true, code: 1001, plu: 10000, barcode: "00123",
  categoryId: 3, category: { id: 3, name: "水果", path: "果蔬 / 水果", enabled: false },
  salePrice: "5.00", lastPurchasePrice: "3.00", trackInventory: true, stock: "5.000",
  minStock: "10.000", specification: null, enabled: true, remark: null,
  createdAt: "2026-12-30T00:00:00Z", updatedAt: "2026-12-31T00:00:00Z"
};

test("新增预选分类并归一可空字段，必填和精度错误阻止提交", () => {
  const empty = initialValues(undefined, 2);
  expect(parseDraft(empty).error?.issues[0]?.path).toEqual(["name"]);
  const draft = { ...empty, name: " 茶叶 ", unit: "kg", salePrice: "0", isWeighted: true };
  expect(parseDraft(draft).change).toMatchObject({
    type: "create", json: { name: "茶叶", categoryId: 2, barcode: null, isWeighted: true, lastPurchasePrice: null, minStock: null }
  });
  expect(parseDraft({ ...draft, salePrice: "1.001" }).change).toBeUndefined();
  expect(parseDraft({ ...draft, minStock: "-1" }).change).toBeUndefined();
});

test("编辑保留停用分类与前导零，关闭跟踪保留原预警，库存与状态均不写入", () => {
  const draft = initialValues(product, null);
  const changed = { ...draft, minStock: "15", isWeighted: false, lastPurchasePrice: "" };
  const { change } = parseDraft({ ...changed, trackInventory: false }, product);
  expect(change).toMatchObject({
    type: "edit", id: 5, json: { categoryId: 3, barcode: "00123", minStock: "10.000", lastPurchasePrice: null, isWeighted: false }
  });
  expect(change?.json).not.toHaveProperty("stock");
  expect(change?.json).not.toHaveProperty("enabled");
  expect(parseDraft(changed, product).change?.json.minStock).toBe("15");
});

test("新增、首次称重、转回计件和再次称重的草稿及写请求均不含编号", () => {
  for (const existing of [
    undefined, { ...product, isWeighted: false, plu: null }, product, { ...product, isWeighted: false }
  ]) {
    const draft = initialValues(existing, null);
    const changed = { ...draft, name: "苹果", unit: "斤", salePrice: "2.50", isWeighted: !draft.isWeighted };
    const { change } = parseDraft(changed, existing);
    expect(change?.json.isWeighted).toBe(changed.isWeighted);
    for (const key of ["code", "plu"]) {
      expect(draft).not.toHaveProperty(key);
      expect(change?.json).not.toHaveProperty(key);
      expect(parseDraft({ ...changed, [key]: null }, existing).change).toBeUndefined();
    }
  }
});

test("金额补齐两位，只有跟踪中且低于预警值才提示低库存", () => {
  expect(formatPrice(null)).toBe("—");
  expect(formatPrice("0")).toBe("0.00");
  expect(formatPrice("9999999999.9")).toBe("9999999999.90");
  expect(isLowStock(product)).toBe(true);
  expect(isLowStock({ ...product, minStock: null })).toBe(false);
  expect(isLowStock({ ...product, minStock: "5" })).toBe(false);
  expect(isLowStock({ ...product, trackInventory: false })).toBe(false);
  expect(isLowStock({ stock: "99999999999.998", minStock: "99999999999.999", trackInventory: true })).toBe(true);
});

test("级联分类树隐藏无可选后代的停用分支，保留启用后代的停用上级和商品原停用分类", () => {
  const rows = buildCategoryRows([
    { id: 1, name: "饮料", parentId: null, enabled: true, createdAt: "", updatedAt: "" },
    { id: 2, name: "碳酸饮料", parentId: 1, enabled: true, createdAt: "", updatedAt: "" },
    { id: 3, name: "可乐", parentId: 2, enabled: true, createdAt: "", updatedAt: "" },
    { id: 4, name: "已停用大类", parentId: null, enabled: false, createdAt: "", updatedAt: "" },
    { id: 5, name: "启用子类", parentId: 4, enabled: true, createdAt: "", updatedAt: "" },
    { id: 6, name: "全停用大类", parentId: null, enabled: false, createdAt: "", updatedAt: "" },
    { id: 7, name: "全停用子类", parentId: 6, enabled: false, createdAt: "", updatedAt: "" }
  ]);

  const createOptions = buildCategoryCascaderOptions(rows, null);
  expect(createOptions.map(node => [node.value, node.selectable, node.badge])).toEqual([
    [1, true, undefined],
    [4, false, "停用"]
  ]);
  expect(createOptions[1]?.children?.map(node => [node.value, node.selectable])).toEqual([[5, true]]);
  expect(findCascaderOptionPath(createOptions, 3).map(node => node.value)).toEqual([1, 2, 3]);
  expect(findCascaderOptionPath(createOptions, 7)).toEqual([]);
  expect(findCascaderOptionPath(createOptions, null)).toEqual([]);

  const editOptions = buildCategoryCascaderOptions(rows, 7);
  expect(editOptions.map(node => [node.value, node.selectable])).toEqual([
    [1, true],
    [4, false],
    [6, false]
  ]);
  expect(editOptions[2]?.children?.map(node => [node.value, node.selectable, node.pathLabel])).toEqual([
    [7, true, "全停用大类 / 全停用子类（已停用）"]
  ]);
  expect(findCascaderOptionPath(editOptions, 7).map(node => node.value)).toEqual([6, 7]);

  const cols2 = buildCascaderColumns(createOptions, [1]);
  expect(cols2.map(col => col.map(node => node.value))).toEqual([[1, 4], [2]]);
  expect(resolveActiveEntryKey(cols2, "1:2", "0:__empty__", "未分类")).toBe("1:2");
  const cols1 = buildCascaderColumns(createOptions, []);
  expect(resolveActiveEntryKey(cols1, "1:2", "0:__empty__", "未分类")).toBe("0:__empty__");

  const parentForCreate = buildParentCategoryCascaderOptions(rows);
  expect(parentForCreate.map(node => node.value)).toEqual([1, 4, 6]);
  expect(parentForCreate[2]?.badge).toBe("停用");
  const parentForEdit = buildParentCategoryCascaderOptions(rows, 2);
  expect(parentForEdit[0]?.children).toBeUndefined();
  expect(findCascaderOptionPath(parentForEdit, 3)).toEqual([]);
  expect(findCascaderOptionPath(parentForEdit, 5).map(node => node.value)).toEqual([4, 5]);
});
