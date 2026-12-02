import { connection } from "next/server";

import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/select";
import { customerPickerLoginAction } from "@/features/auth/actions";
import { listCustomersForLogin } from "@/server/auth/customer-login";

const HINT = "Demo mode: choose a customer to open their quotations.";

/** Dropdown of customers: choosing one and pressing the button opens that customer's portal. */
export async function CustomerPicker() {
  await connection();
  const customers = await listCustomersForLogin();

  return (
    <form action={customerPickerLoginAction} className="grid gap-4">
      <FormField id="customerId" label="Customer" required hint={HINT}>
        <NativeSelect {...fieldA11y("customerId", undefined, HINT)} required defaultValue="">
          <option value="" disabled>
            Choose a customer…
          </option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name} ({customer.code})
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <Button type="submit" className="h-11 rounded-full">
        Open my quotations
      </Button>
    </form>
  );
}
