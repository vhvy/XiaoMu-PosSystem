import { defineRelations } from "drizzle-orm";
import * as schema from "./schema/index.ts";

export const relations = defineRelations(schema, r => ({
  users: {
    sessions: r.many.sessions(),

    roles: r.many.roles({
      from: r.users.id.through(r.userRole.userId),
      to: r.roles.id.through(r.userRole.roleId)
    })
  },

  sessions: {
    user: r.one.users({
      from: r.sessions.userId,
      to: r.users.id,
      optional: false
    })
  },

  roles: {
    users: r.many.users(),

    permissions: r.many.permissions({
      from: r.roles.id.through(r.rolePermission.roleId),
      to: r.permissions.id.through(r.rolePermission.permissionId)
    })
  },

  permissions: {
    roles: r.many.roles()
  }
}));