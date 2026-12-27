import { userListSchema } from "@repo/shared/schema";
import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import { getUserList } from "./service.ts";

export const userRoutes = new Hono()
  .get(
    "/",
    defineHandler({
      query: userListSchema
    })(async (c, { query }) => {
      return c.json(await getUserList(query), 200);
    })
  );
