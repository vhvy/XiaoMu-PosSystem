

import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "..";
import { productCategory } from "../schema";

type SeedCategory = typeof productCategory.$inferInsert & { children?: SeedCategory[] };

const categoryTree: SeedCategory[] = [
  {
    name: "香烟",
    enabled: true,
    children: [
      { name: "烤烟型" },
      { name: "混合型" },
    ],
  },
  {
    name: "酒水饮料",
    enabled: true,
    children: [
      { name: "白酒" },
      { name: "啤酒" },
      {
        name: "碳酸饮料",
        children: [
          { name: "可乐" },
          { name: "雪碧" },
        ],
      },
    ],
  },
  { name: "日用百货", enabled: true },
  { name: "家居家纺", enabled: true },
];

async function insertLevel(
  nodes: SeedCategory[],
  parentId: number | null
) {
  if (nodes.length === 0) return;

  const values = nodes.map((node => ({
    name: node.name,
    enabled: !!node.enabled,
    parentId,
  })));

  await db
    .insert(productCategory)
    .values(values)
    .onConflictDoNothing({
      target: [productCategory.parentId, productCategory.name]
    });

  const rows = await db
    .select({
      id: productCategory.id,
      name: productCategory.name
    })
    .from(productCategory)
    .where(
      and(
        parentId === null ? isNull(productCategory.parentId) : eq(productCategory.parentId, parentId),
        inArray(productCategory.name, values.map(n => n.name))
      )
    );

  const map = new Map(rows.map(row => [row.name, row.id]));

  for (const node of nodes) {
    if (!node.children?.length) continue;
    const id = map.get(node.name);
    if (id !== undefined) {
      await insertLevel(node.children, id);
    }
  }
}

export async function seedProductCategory() {
  await insertLevel(categoryTree, null);
  console.log("商品分类 Seed 完成");
}