import type { ApplyGlobalResponse } from "hono/client";
import type { api } from "./routes/index.ts";
import type { ErrorResponse } from "./types/response.ts";

export type ApiType = ApplyGlobalResponse<
  typeof api,
  {
    400: { json: ErrorResponse };
    401: { json: ErrorResponse };
    403: { json: ErrorResponse };
    404: { json: ErrorResponse };
    409: { json: ErrorResponse };
    500: { json: ErrorResponse };
  }
>;
