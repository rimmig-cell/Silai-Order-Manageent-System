export type ActionState =
  | { status: "idle" }
  | { status: "saved" }
  | {
      status: "error";
      message?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      /** Submitted values, so the form can keep what the user typed after an error. */
      values?: Record<string, string>;
    };

export const initialActionState: ActionState = { status: "idle" };

/** Turns FormData into plain string values (drops files and framework-internal fields). */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) values[key] = value;
  }
  return values;
}
