/** PostgreSQL unique_violation (e.g. duplicate SKU). */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
