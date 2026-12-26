import { Hono } from "hono";
import { getStoreProfile } from "./service";

export const storeRoutes = new Hono()
  .get(
    "/",
    async (c) => {
      const profile = await getStoreProfile();

      return c.json({
        name: profile?.name || null
      }, 200);
    }
  );