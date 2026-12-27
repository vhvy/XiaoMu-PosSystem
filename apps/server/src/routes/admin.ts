import { requireClient, sessionAuth } from "#src/middleware/auth.ts";
import { userRoutes } from "#src/modules/user/user.route.ts";
import { adminStoreRoutes } from "#store/admin.route.ts";
import { Hono } from "hono";


export const adminRoutes = new Hono()
  .use("*", sessionAuth())
  .use("*", requireClient("admin"))
  .route("/store", adminStoreRoutes)
  .route("/users", userRoutes)
  .get("/", c => {
    return c.json({
      message: "ok"
    });
  });
