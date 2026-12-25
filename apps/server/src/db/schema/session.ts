import {
  integer,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { xiaomu } from "./namespace";
import { users } from "./user";
import { CLIENT_TYPES } from "@repo/shared/schema";

export const clientTypeEnum = xiaomu.enum("client_type", CLIENT_TYPES);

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
});