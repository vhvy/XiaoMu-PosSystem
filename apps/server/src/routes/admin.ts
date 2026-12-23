import { Hono } from "hono";


export const adminRoutes = new Hono()
  .get("/", c => {
    return c.json({
      message: "ok"
    });
  });