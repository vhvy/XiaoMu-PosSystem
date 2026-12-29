import { requirePermission } from "#src/middleware/auth.ts";
import { PERMISSIONS } from "@repo/shared/constants";
import { Hono } from "hono";
import {
  getProductCategoryList, createProductCategory, updateProductCategory,
  setProductCategoryStatus, deleteProductCategory
} from "./product-category.service.ts";
import { defineHandler } from "hono/handler";
import { createProductCategorySchema, productCategoryStatusSchema, updateProductCategorySchema } from "@repo/shared/schema";
import z from "zod";

export const param = z.object({
  id: z.string().regex(/^[1-9]\d*$/, "分类 ID 必须为正整数").transform(Number).pipe(z.int32())
});

export const productCategoryRoutes = new Hono()
  .get(
    "/",
    requirePermission(PERMISSIONS.PRODUCT_CATEGORY_READ.code),
    async (c) => {
      return c.json(await getProductCategoryList(), 200);
    }
  )
  .post(
    "/",
    requirePermission(PERMISSIONS.PRODUCT_CATEGORY_CREATE.code),
    defineHandler({ json: createProductCategorySchema })(async (c, { json }) => {
      return c.json(await createProductCategory(json), 200);
    })
  )
  .patch(
    "/:id",
    requirePermission(PERMISSIONS.PRODUCT_CATEGORY_UPDATE.code),
    defineHandler({ json: updateProductCategorySchema, param })(async (c, { json, param }) => {
      return c.json(await updateProductCategory(param.id, json), 200);
    })
  )
  .patch(
    "/:id/status",
    requirePermission(PERMISSIONS.PRODUCT_CATEGORY_UPDATE.code),
    defineHandler({ json: productCategoryStatusSchema, param })(async (c, { json, param }) => {
      return c.json(await setProductCategoryStatus(param.id, json.enabled), 200);
    })
  )
  .delete(
    "/:id",
    requirePermission(PERMISSIONS.PRODUCT_CATEGORY_DELETE.code),
    defineHandler({ param })(async (c, { param }) => {
      return c.json(await deleteProductCategory(param.id), 200);
    })
  );
