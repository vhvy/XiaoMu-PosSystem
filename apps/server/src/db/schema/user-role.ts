import { index, integer, primaryKey } from "drizzle-orm/pg-core";
import { xiaomu } from "./namespace";
import { users } from "./user";
import { roles } from "./role";

export const userRole = xiaomu.table("user_role", {
  userId: integer()
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade"
    }),

  roleId: integer()
    .notNull()
    .references(() => roles.id, {
      onDelete: "restrict"
    }),
}, table => [
  primaryKey({
    columns: [table.userId, table.roleId]
  }),
  index("user_role_role_id_idx")
    .on(table.roleId)
]);