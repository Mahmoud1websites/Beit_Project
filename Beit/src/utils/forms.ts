import type { z } from "zod";

export type FieldErrors = Record<string, string>;

type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: FieldErrors };

// Checks form values with a Zod schema.
// On failure it returns { field: "first message" } for every field.
export function validate<S extends z.ZodType>(
  schema: S,
  values: unknown
): ValidationResult<z.output<S>> {
  const result = schema.safeParse(values);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path.map(String).join(".") || "form";
    if (!(field in errors)) {
      errors[field] = issue.message;
    }
  }
  return { success: false, errors };
}
