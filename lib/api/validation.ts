import { z } from "zod";
import { ValidationError } from "@/lib/services/errors";

/**
 * Parse and validate a JSON request body against a Zod schema.
 * Throws ValidationError on malformed JSON or failed validation so route
 * handlers can surface it through the standard error contract.
 */
export async function parseBody<T extends z.ZodType>(
  schema: T,
  request: Request,
): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) =>
        issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message,
      )
      .join("; ");
    throw new ValidationError(details);
  }

  return result.data;
}
