import { requireClient, sessionAuth } from "#src/middleware/auth.ts";
import { userRoutes } from "#src/modules/user/user.route.ts";
import { roleRoutes } from "#src/modules/role/role.route.ts";
import { permissionRoutes } from "#src/modules/permission/permission.route.ts";
import { adminStoreRoutes } from "#store/admin.route.ts";
import { Hono } from "hono";
import { productCategoryRoutes } from "#src/modules/product/product-category.route.ts";
import { adminProductRoutes } from "#src/modules/product/admin.route.ts";


export const adminRoutes = new Hono()
  .use("*", sessionAuth())
  .use("*", requireClient("admin"))
  .route("/store", adminStoreRoutes)
  .route("/users", userRoutes)
  .route("/roles", roleRoutes)
  .route("/permissions", permissionRoutes)
  .route("/products", adminProductRoutes)
  .route("/product-categories", productCategoryRoutes);
