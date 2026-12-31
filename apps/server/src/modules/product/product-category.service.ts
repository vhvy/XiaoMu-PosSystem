import { isUniqueViolation } from "#src/db/helper.ts";
import { db } from "#src/db/index.ts";
import type { relations } from "#src/db/relations.ts";
import { productCategory, productCategoryUniqueName } from "#src/db/schema/product-category.ts";
import { ConflictError, InvalidInputError, NotFoundError } from "#src/libs/business-error.ts";
import type { CreateProductCategoryOutput, UpdateProductCategoryOutput } from "@repo/shared/schema";
import { eq } from "drizzle-orm";
import type { PostgresTransaction } from "drizzle-orm/postgres";

type Transaction = PostgresTransaction<typeof relations>;

export function getProductCategoryList(client: Transaction | typeof db = db) {
  return client.query.productCategory.findMany({
    orderBy: {
      id: "desc"
    }
  });
}

export function requireCategory<T>(category: T | undefined, errorMessage: string): T {
  if (category === undefined) throw new NotFoundError(errorMessage);
  return category;
}

export async function getCategoryForUpdate(tx: Transaction, id: number, errorMessage: string) {
  return requireCategory(
    (await tx.select().from(productCategory).where(eq(productCategory.id, id)).for("update"))[0],
    errorMessage
  );
}

export async function createProductCategory(input: CreateProductCategoryOutput) {
  return db.transaction(async tx => {
    if (input.parentId !== null) {
      await getCategoryForUpdate(tx, input.parentId, "父分类不存在");
    }

    const [row] = await tx
      .insert(productCategory)
      .values(input)
      .onConflictDoNothing({
        target: [
          productCategory.parentId,
          productCategory.name
        ]
      })
      .returning();

    if (!row) throw new ConflictError("同级分类名称已存在");

    return row;
  });
}

async function ensureNoCategoryCycle(
  tx: Transaction,
  id: number,
  parentId: number
) {
  const list = await tx
    .select({
      id: productCategory.id,
      parentId: productCategory.parentId
    })
    .from(productCategory);

  const parents = new Map(
    list.map(item => [item.id, item.parentId])
  );

  const visited = new Set<number>();

  let currentId: number | null = parentId;

  while (currentId !== null) {
    if (currentId === id) throw new InvalidInputError("不能将分类移动到自身或其子分类下");
    if (visited.has(currentId)) throw new InvalidInputError("分类层级存在循环引用");
    visited.add(currentId);

    currentId = parents.get(currentId) ?? null;
  }
}

export async function updateProductCategory(id: number, input: UpdateProductCategoryOutput) {
  try {
    return await db.transaction(async tx => {
      const selfCategory = await getCategoryForUpdate(tx, id, "该分类不存在");

      if (input.parentId !== null && input.parentId !== selfCategory.parentId) {
        await getCategoryForUpdate(tx, input.parentId, "父分类不存在");
        await ensureNoCategoryCycle(tx, id, input.parentId);
      }

      const [row] = await tx
        .update(productCategory)
        .set(input)
        .where(eq(productCategory.id, id))
        .returning();

      return requireCategory(row, "该分类不存在");
    });
  } catch (error) {
    if (isUniqueViolation(error, productCategoryUniqueName)) {
      throw new ConflictError("同级分类名称已存在");
    }

    throw error;
  }
}

export async function setProductCategoryStatus(id: number, enabled: boolean) {
  const [row] = await db.update(productCategory)
    .set({ enabled })
    .where(eq(productCategory.id, id))
    .returning();
  return requireCategory(row, "该分类不存在");
}

export async function deleteProductCategory(id: number) {
  return db.transaction(async tx => {
    await getCategoryForUpdate(tx, id, "该分类不存在");

    const child = await tx.query.productCategory.findFirst({
      columns: { id: true },
      where: {
        parentId: id
      }
    });

    if (child) throw new ConflictError("该分类下存在子分类，无法删除");

    const product = await tx.query.products.findFirst({
      columns: { id: true },
      where: {
        categoryId: id
      }
    });

    if (product) throw new ConflictError("该分类下存在商品，无法删除");

    await tx.delete(productCategory).where(eq(productCategory.id, id));
    return { id };
  });
}
