import { afterEach, beforeEach, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";

// 单独执行版本库里的 SQL，避免仅从最新模型建库而漏掉升级过程中的错误。
const baseline = await Bun.file(new URL("../drizzle/20261229061328_equal_xavin/migration.sql", import.meta.url)).text();
const catalog = await Bun.file(new URL("../drizzle/20261231101139_product_catalog/migration.sql", import.meta.url)).text();
let pg: PGlite;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(baseline);
}, 20_000);

afterEach(async () => {
  await pg.close();
});

function migrate() {
  return pg.transaction(async tx => {
    for (const statement of catalog.split("--> statement-breakpoint")) {
      await tx.exec(statement);
    }
  });
}

test("空库升级后自动分配两个独立编号，数据库拒绝手填编码、重复条码和非法 PLU", async () => {
  await migrate();
  const insert = "INSERT INTO xiaomupos.product (name, unit, sale_price, barcode, is_weighted, plu)";
  const { rows } = await pg.query(`${insert} VALUES
    ('普通', '件', 1, '001', false, NULL),
    ('称重', 'kg', 2, NULL, true, nextval('xiaomupos.product_plu_seq'))
    RETURNING code, plu`);
  expect(rows).toEqual([{ code: 1000, plu: null }, { code: 1001, plu: 10000 }]);
  await expect(pg.exec(`INSERT INTO xiaomupos.product (name, unit, sale_price, code)
    VALUES ('手填', '件', 1, 2000)`)).rejects.toMatchObject({ code: "428C9" });
  for (const [barcode, weighted, plu, constraint] of [
    ["001", false, null, "product_barcode_key"],
    [null, false, 10000, "product_plu_key"],
    [null, true, 9999, "product_plu_range"],
    [null, true, 100000, "product_plu_range"],
    [null, true, null, "product_weighted_requires_plu"]
  ] as const) {
    await expect(pg.query(`${insert} VALUES ('测试', '件', 1, $1, $2, $3)`, [barcode, weighted, plu]))
      .rejects.toMatchObject({ constraint });
  }
});

test("旧档案保留主键、条码、分类和库存，新增编码从历史最大值续号", async () => {
  await pg.exec(`
    INSERT INTO xiaomupos.product_category (name) VALUES ('分类');
    INSERT INTO xiaomupos.product (code, barcode, name, category_id, unit, sale_price)
    VALUES ('010001', '000123', '商品', 1, '件', 1), ('9999', NULL, '其他', NULL, '件', 2);
    INSERT INTO xiaomupos.product_inventories (product_id, quantity) VALUES (1, 5.125);
  `);
  await migrate();
  const { rows } = await pg.query(`
    SELECT p.id, p.code, p.barcode, p.category_id, p.is_weighted, p.plu, i.quantity::text AS stock
    FROM xiaomupos.product p JOIN xiaomupos.product_inventories i ON p.id = i.product_id
  `);
  expect(rows).toEqual([{
    id: 1, code: 10001, barcode: "000123", category_id: 1, is_weighted: false, plu: null, stock: "5.125"
  }]);
  const next = await pg.query(`
    INSERT INTO xiaomupos.product (name, unit, sale_price, is_weighted, plu)
    VALUES ('称重', 'kg', 1, true, nextval('xiaomupos.product_plu_seq')) RETURNING id, code, plu
  `);
  expect(next.rows).toEqual([{ id: 3, code: 10002, plu: 10000 }]);
});

test("无法安全转换的历史编码阻止迁移，保留原档案，修正后可重试", async () => {
  await pg.exec(`
    INSERT INTO xiaomupos.product (code, name, unit, sale_price)
    VALUES ('1000', '商品', '件', 1), ('1001', '待核对', '件', 2)
  `);
  for (const [code, message] of [
    ["", "非数字"], ["A001", "非数字"], [" 1001", "非数字"], ["999", "超出"],
    ["99999999999999999999999", "超出"], ["01000", "重复"], ["2147483647", "上限"]
  ] as const) {
    await pg.query("UPDATE xiaomupos.product SET code = $1 WHERE id = 2", [code]);
    await expect(migrate()).rejects.toThrow(message);
    expect((await pg.query("SELECT code FROM xiaomupos.product ORDER BY id")).rows)
      .toEqual([{ code: "1000" }, { code }]);
  }
  await pg.exec("UPDATE xiaomupos.product SET code = '1001' WHERE id = 2");
  await migrate();
  expect((await pg.query("SELECT code FROM xiaomupos.product ORDER BY id")).rows).toEqual([{ code: 1000 }, { code: 1001 }]);
});
