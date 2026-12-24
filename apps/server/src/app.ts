import { Hono } from "hono";
import { api } from "./routes";
import { errorHandler } from "#libs/error-handle.ts";
import { cors } from "hono/cors";
import { allowedOrigins } from "./config/origins";

export const app = new Hono()
  .onError(errorHandler)
  .use("/api/*", cors({
    origin: allowedOrigins,
    allowMethods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS"
    ],
    allowHeaders: [
      "Content-Type",
      "Authorization",
    ],
    maxAge: 86400
  }))
  .route("/api", api);