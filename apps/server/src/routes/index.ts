import { Hono } from "hono";
import { adminRoutes } from "./admin";
import { posRoutes } from "./pos";
import { authRoutes } from "#auth/auth.route.ts";
import { storeRoutes } from "#store/store.route.ts";


export const api = new Hono()
  .route("/auth", authRoutes)
  .route("/store", storeRoutes)
  .route("/admin", adminRoutes)
  .route("/pos", posRoutes);