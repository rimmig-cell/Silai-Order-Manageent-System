import type { ZodError } from "zod";

/** Flattens issues into { "items.0.quantity": ["..."] } so nested/array fields can show errors. */
export function fieldErrorsFromIssues(error: ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}
