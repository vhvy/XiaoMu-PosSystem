import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import z from "zod";
import { PERMISSIONS } from "@repo/shared/constants";
import { createProductSchema, productListSchema, productStatusSchema, updateProductSchema } from "@repo/shared/schema";
import { requirePermission } from "#src/middleware/auth.ts";
import { getProduct, getProductList, updateProduct, createProduct, setProductStatus } from "./product.service.ts";

const param = z.object({
  id: z.string().regex(/^[1-9]\d*$/, "商品 ID 必须为正整数").transform(Number).pipe(z.int32())
});

export const adminProductRoutes = new Hono()
  .get("/", requirePermission(PERMISSIONS.PRODUCT_READ.code),
    defineHandler({ query: productListSchema })(async (c, { query }) =>
      c.json(await getProductList(query), 200)
    )
  )
  .get("/:id", requirePermission(PERMISSIONS.PRODUCT_READ.code),
    defineHandler({ param })(async (c, { param }) =>
      c.json(await getProduct(param.id), 200)
    )
  )
  .post("/", requirePermission(PERMISSIONS.PRODUCT_CREATE.code),
    defineHandler({ json: createProductSchema })(async (c, { json }) =>
      c.json(await createProduct(json), 201)
    )
  )
  .patch("/:id", requirePermission(PERMISSIONS.PRODUCT_UPDATE.code),
    defineHandler({ param, json: updateProductSchema })(async (c, { param, json }) =>
      c.json(await updateProduct(param.id, json), 200)
    )
  )
  .patch("/:id/status", requirePermission(PERMISSIONS.PRODUCT_UPDATE.code),
    defineHandler({ param, json: productStatusSchema })(async (c, { param, json }) =>
      c.json(await setProductStatus(param.id, json.enabled), 200)
    )
  );
