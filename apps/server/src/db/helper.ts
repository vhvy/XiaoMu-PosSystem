import { type Column, DrizzleQueryError, eq, type GetColumnData, ilike, sql } from "drizzle-orm";
import type { PgSequence } from "drizzle-orm/pg-core";

export function escapedLikeKeyword(keyword: string) {
  return keyword.replace(/[\\%_]/g, "\\$&");
}

export function isUniqueViolation(error: unknown, index: string) {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  return cause instanceof Error && "code" in cause && cause.code === "23505"
    && "constraint" in cause && cause.constraint === index;
}

export function when<V, T>(value: V | undefined, query: (x: V) => T) {
  if (value === undefined) return undefined;
  return query(value);
}

export function ilikeIf<T extends Column>(column: T, value: GetColumnData<T, "raw"> | undefined) {
  return when(value, (v) => ilike(column, `%${escapedLikeKeyword(v as string)}%`));
}

export function eqIf<T extends Column>(column: T, value: GetColumnData<T, "raw"> | undefined) {
  return when(value, v => eq(column, v));
}

export function nextval(seq: PgSequence) {
  const fullName = seq.schema
    ? `"${seq.schema}"."${seq.seqName}"`
    : `"${seq.seqName}"`;

  return sql.raw(`nextval('${fullName}')`);
}