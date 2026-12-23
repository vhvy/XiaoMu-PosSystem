import { Hono } from "hono";
import { api } from "./routes";
import { errorHandler } from "#libs/error-handle.ts";

export const app = new Hono()
  .onError(errorHandler)
  .route("/api", api);