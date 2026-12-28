import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import z from "zod";
import { ConflictError, ForbiddenError, InvalidInputError, NotFoundError } from "./business-error.ts";

const validationCause = z.object({
  issues: z.array(z.object({
    slot: z.enum(["json", "query", "param"]),
    issues: z.array(z.object({
      path: z.array(z.union([
        z.string(),
        z.number(),
      ])).optional(),
      message: z.string(),
    })),
  }))
});

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof InvalidInputError) return c.json({ message: err.message }, 400);
  if (err instanceof ForbiddenError) return c.json({ message: err.message }, 403);
  if (err instanceof NotFoundError) return c.json({ message: err.message }, 404);
  if (err instanceof ConflictError) return c.json({ message: err.message }, 409);

  if (!(err instanceof HTTPException)) {
    console.error(err);

    return c.json({
      message: "服务器内部错误"
    }, 500);
  }

  if (err.status !== 400) {
    return err.getResponse();
  }

  const result = validationCause.safeParse(err.cause);

  if (!result.success) {
    return err.getResponse();
  }

  const issues = result.data.issues.flatMap(group => group.issues);

  const fields = new Map<string, string>();
  for (const issue of issues) {
    const key = issue.path?.join(".");

    if (key && !fields.has(key)) {
      fields.set(key, issue.message);
    }
  }

  return c.json({
    message: issues[0]?.message ?? "请求参数错误",
    fields: Object.fromEntries(fields)
  }, 400);
};
