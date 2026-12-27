import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import { storeProfileSchema } from "@repo/shared/schema";
import { getStoreProfile, saveStoreProfile } from "./service.ts";

function profileResponse(profile: Awaited<ReturnType<typeof getStoreProfile>>) {
  return {
    name: profile?.name ?? null,
    phone: profile?.phone ?? null,
    address: profile?.address ?? null,
    updatedAt: profile?.updatedAt ?? null
  };
}

export const adminStoreRoutes = new Hono()
  .get("/", async c => {
    return c.json(profileResponse(await getStoreProfile()), 200);
  })
  .put("/", defineHandler({ json: storeProfileSchema })(async (c, { json }) => {
    return c.json(profileResponse(await saveStoreProfile(json)), 200);
  }));
