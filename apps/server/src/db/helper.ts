import { DrizzleQueryError } from "drizzle-orm";

export function escapedLikeKeyword(keyword: string | undefined) {
  return keyword?.replace(/[\\%_]/g, "\\$&");
}

export function isUniqueViolation(error: unknown, index: string) {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  return cause instanceof Error && "code" in cause && cause.code === "23505"
    && "constraint" in cause && cause.constraint === index;
}
