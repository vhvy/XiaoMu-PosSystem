import {
  index,
  integer,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { xiaomu } from "./namespace";
import { users } from "./user";
import { clientTypeEnum } from "./enum";

export const sessions = xiaomu.table("sessions", {
  id: integer()
    .primaryKey()
    .generatedAlwaysAsIdentity(),

  userId: integer()
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade"
    }),

  tokenHash: text()
    .notNull()
    .unique(),

  clientType: clientTypeEnum()
    .notNull(),

  createdAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow(),

  expiresAt: timestamp({ withTimezone: true })
    .notNull()
}, table => [
  index("sessions_user_id_idx")
    .on(table.userId)
]);