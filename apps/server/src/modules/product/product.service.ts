import { eqIf, escapedLikeKeyword, isUniqueViolation, nextval, when } from "#src/db/helper.ts";
import { db } from "#src/db/index.ts";
import { productCategory } from "#src/db/schema/product-category.ts";
import { productInventories } from "#src/db/schema/product-inventories.ts";
import { productBarcodeUniqueIndex, productPluSeq, products } from "#src/db/schema/product.ts";
import type { CreateProductInput, PaginationResult, ProductListParams, UpdateProductInput } from "@repo/shared/schema";
import { and, asc, desc, DrizzleQueryError, eq, getColumns, ilike, isNull, or, sql } from "drizzle-orm";
import { getProductCategoryList } from "./product-category.service.ts";
import { ConflictError, InvalidInputError, NotFoundError } from "#src/libs/business-error.ts";
import type { PostgresTransaction } from "drizzle-orm/postgres";
import type { relations } from "#src/db/relations.ts";
import type { PgInsertValue } from "drizzle-orm/pg-core";

export interface ProductDetail extends UpdateProductInput {
  id: number;
  readonly code: number;
  readonly plu: number | null;
  enabled: boolean;
  stock: string;
  category: { id: number; name: string; path: string; enabled: boolean } | null;
  createdAt: Date;
  updatedAt: Date;
}

type ProductRow = Omit<ProductDetail, "category"> & {
  category: Omit<NonNullable<ProductDetail["category"]>, "path"> | null
};

type PGTransaction = PostgresTransaction<typeof relations>;

function keywordFilter(keyword?: string) {
  if (keyword === undefined) return undefined;
  const term = escapedLikeKeyword(keyword);
  const pattern = `%${term}%`;

  return or(
    ilike(sql`${products.code}::text`, pattern),
    ilike(products.barcode, pattern),
    ilike(products.name, pattern),
    ilike(products.specification, pattern),
  );
}

function categoryFilter(
  category: ProductListParams["category"]
) {
  if (category === undefined) return undefined;

  if (category === "uncategorized") return isNull(products.categoryId);

  return sql`${products.categoryId} IN (
    WITH RECURSIVE subtree(id) AS (
      SELECT id
      FROM ${productCategory}
      WHERE id = ${category}

      UNION

      SELECT c.id
      FROM ${productCategory} as c
      JOIN subtree s on c.parent_id = s.id
    )
    SELECT id from subtree
  )`;
}

function productWhere({
  keyword,
  category,
  status,
  trackInventory,
  isWeighted
}: ProductListParams) {
  return and(
    keywordFilter(keyword),
    categoryFilter(category),

    when(status, v => eq(products.enabled, v === "enabled")),
    eqIf(products.trackInventory, trackInventory),
    eqIf(products.isWeighted, isWeighted)
  );
}

type CategoryDetail = Awaited<ReturnType<typeof getProductCategoryList>>[number];

function generateProductCategoryPaths(list: CategoryDetail[]) {
  const categories = new Map(list.map(item => [item.id, item]));
  const paths = new Map<number, string>();
  const visiting = new Set<number>();

  function resolve(id: number): string {
    const cached = paths.get(id);
    if (cached !== undefined) return cached;

    const category = categories.get(id);
    if (!category) return "";

    if (visiting.has(id)) {
      throw new Error("商品分类存在循环引用");
    }

    visiting.add(id);

    const parentPath = category.parentId === null
      ? ""
      : resolve(category.parentId);

    const path = parentPath
      ? `${parentPath}/${category.name}`
      : category.name;

    visiting.delete(id);
    paths.set(id, path);

    return path;
  }

  for (const category of list) {
    resolve(category.id);
  }

  return paths;
}

function toProductDetail(product: ProductRow, catePathMap: ReadonlyMap<number, string>): ProductDetail {
  return {
    ...product,
    category: product.category ? {
      ...product.category,
      path: catePathMap.get(product.category.id) ?? ""
    } : null
  };
}

async function allocatePlu(tx: PGTransaction): Promise<number> {
  try {
    const [row] = await tx.execute<{ plu: number }>(
      sql`SELECT ${nextval(productPluSeq)}::int AS plu`,
      "objects"
    );

    if (!row) throw new Error("PLU 序列没有返回结果");

    return row.plu;
  } catch (error) {
    const cause = error instanceof DrizzleQueryError
      ? error.cause
      : error;

    if (
      cause instanceof Error
      && "code" in cause
      && cause.code === "2200H"
    ) {
      throw new ConflictError("电子秤 PLU 已耗尽，无法分配新编号");
    }

    throw error;
  }
}

const stock = sql<string>`coalesce(${productInventories.quantity}, 0.000)`;

type DBClient = typeof db | PGTransaction;

function productQuery(client: DBClient) {
  return client
    .select({
      ...getColumns(products),
      stock,
      category: {
        id: productCategory.id,
        name: productCategory.name,
        enabled: productCategory.enabled
      }
    })
    .from(products)
    .leftJoin(productCategory, eq(productCategory.id, products.categoryId))
    .leftJoin(productInventories, eq(productInventories.productId, products.id));
}

export async function getProductList(params: ProductListParams): Promise<PaginationResult<ProductDetail>> {
  const where = productWhere(params);
  const {
    sortBy,
    sortOrder,
    page,
    pageSize
  } = params;

  const direction = sortOrder === "asc" ? asc : desc;
  const column = sortBy === "stock" ? stock : products[sortBy];
  const order = sortBy === "id"
    ? [direction(products.id)]
    : [direction(column), direction(products.id)];

  const [
    productList,
    total,
    categories,
  ] = await Promise.all([
    productQuery(db)
      .where(where)
      .orderBy(...order)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.$count(products, where),
    getProductCategoryList()
  ]);

  const categoryPathMap = generateProductCategoryPaths(categories);

  const list = productList.map(product => toProductDetail(product, categoryPathMap));

  return { list, total, page, pageSize };
}

export async function getProduct(id: number, client: DBClient = db): Promise<ProductDetail> {
  const [
    [product],
    categories
  ] = await Promise.all([
    productQuery(client).where(eq(products.id, id)),

    getProductCategoryList(client)
  ]);

  if (!product) throw new NotFoundError("商品不存在");

  const categoryPathMap = generateProductCategoryPaths(categories);

  return toProductDetail(product, categoryPathMap);
}

async function validateCategory(tx: PGTransaction, categoryId: number | null, originalId?: number | null) {
  if (categoryId === null) return;

  const [category] = await tx
    .select({ enabled: productCategory.enabled })
    .from(productCategory)
    .where(eq(productCategory.id, categoryId))
    .for("share");

  if (!category) {
    throw new InvalidInputError("所选分类不存在");
  }

  if (!category.enabled && categoryId !== originalId) {
    throw new InvalidInputError("只能选择启用中的分类");
  }
}

async function withProductTransaction<T>(callback: (tx: PGTransaction) => Promise<T>) {
  try {
    return await db.transaction(callback);
  } catch (error) {
    if (isUniqueViolation(error, productBarcodeUniqueIndex)) {
      throw new ConflictError("商品条码已存在");
    }
    throw error;
  }
}

export async function createProduct(input: CreateProductInput): Promise<ProductDetail> {
  return withProductTransaction(
    async tx => {
      await validateCategory(tx, input.categoryId);

      const payload: PgInsertValue<typeof products> = { ...input };

      if (payload.isWeighted) {
        payload.plu = await allocatePlu(tx);
      }

      const [product] = await tx
        .insert(products)
        .values(payload)
        .returning({
          id: products.id
        });

      if (!product) throw new InvalidInputError("添加商品失败");

      const [inventoryRecord] = await tx
        .insert(productInventories)
        .values({
          productId: product.id,
          quantity: "0.000"
        })
        .returning({
          id: productInventories.productId
        });

      if (!inventoryRecord) throw new InvalidInputError("添加商品失败");

      return getProduct(product.id, tx);
    }
  );
}

async function getProductForUpdate(tx: PGTransaction, id: number) {
  const [product] = await tx
    .select({
      id: products.id,
      enabled: products.enabled,
      categoryId: products.categoryId,
      plu: products.plu,
      minStock: products.minStock
    })
    .from(products)
    .where(eq(products.id, id))
    .for("update");

  if (!product) throw new NotFoundError("商品不存在");

  return product;
}

export async function updateProduct(id: number, input: UpdateProductInput): Promise<ProductDetail> {
  return withProductTransaction(async tx => {
    const product = await getProductForUpdate(tx, id);

    await validateCategory(tx, input.categoryId, product.categoryId);

    const [result] = await tx
      .update(products)
      .set({
        ...input,
        minStock: input.trackInventory ? input.minStock : product.minStock,
        plu: input.isWeighted && product.plu === null ? await allocatePlu(tx) : product.plu
      })
      .where(eq(products.id, id))
      .returning({
        id: products.id
      });

    if (!result) throw new InvalidInputError("更新商品失败");

    return getProduct(id, tx);
  });
}

export async function setProductStatus(id: number, enabled: boolean): Promise<{ id: number; enabled: boolean }> {
  return db.transaction(async tx => {
    const product = await getProductForUpdate(tx, id);
    // 重复提交同一状态时不刷新 updatedAt，避免改变列表顺序。
    if (product.enabled !== enabled) {
      await tx.update(products).set({ enabled }).where(eq(products.id, id));
    }
    return { id, enabled };
  });
}
