import { index, integer, primaryKey } from "drizzle-orm/pg-core";
import { xiaomu } from "./namespace";
import { roles } from "./role";
import { permissions } from "./permission";

export const rolePermission = xiaomu.table("role_permission", {
  roleId: integer()
    .notNull()
    .references(() => roles.id, {
      onDelete: "cascade"
    }),

  permissionId: integer()
    .notNull()
    .references(() => permissions.id, {
      onDelete: "restrict"
    })
}, table => [
  primaryKey({
    columns: [table.roleId, table.permissionId]
  }),
  index("role_permission_permission_id_idx")
    .on(table.permissionId)
]);