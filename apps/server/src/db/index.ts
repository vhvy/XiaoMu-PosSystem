import { drizzle } from "drizzle-orm/postgres";
import { relations } from "./relations";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("缺少环境变量 DATABASE_URL");
}

export const db = drizzle(databaseUrl, {
  relations
});