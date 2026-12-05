import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { MIN_PASSWORD } from "@/features/users/schemas";

const HINT = `At least ${MIN_PASSWORD} characters, with a letter and a number.`;

/** "Password" and "Confirm password", never pre-filled. */
export function PasswordFields({
  errors,
  label = "Password",
}: {
  errors: Record<string, string[] | undefined>;
  label?: string;
}) {
  return (
    <>
      <FormField id="password" label={label} required error={errors.password?.[0]} hint={HINT}>
        <Input
          {...fieldA11y("password", errors.password?.[0], HINT)}
          name="password"
          type="password"
          autoComplete="new-password"
          maxLength={100}
          required
        />
      </FormField>
      <FormField
        id="confirmPassword"
        label={`Confirm ${label.toLowerCase()}`}
        required
        error={errors.confirmPassword?.[0]}
      >
        <Input
          {...fieldA11y("confirmPassword", errors.confirmPassword?.[0])}
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          maxLength={100}
          required
        />
      </FormField>
    </>
  );
}
