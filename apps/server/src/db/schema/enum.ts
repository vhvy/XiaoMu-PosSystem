import {
  ACCOUNT_TYPES,
  CLIENT_TYPES
} from "@repo/shared/schema";

import { xiaomu } from "./namespace.ts";

export const accountTypeEnum = xiaomu.enum(
  "account_type",
  ACCOUNT_TYPES
);

export const clientTypeEnum = xiaomu.enum(
  "client_type",
  CLIENT_TYPES
);