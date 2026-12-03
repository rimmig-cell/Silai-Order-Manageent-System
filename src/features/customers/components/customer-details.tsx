import { CUSTOMER_TYPE_LABELS } from "@/features/customers/constants";
import type { Customer } from "@/features/customers/types";

/** Read-only profile of one customer. */
export function CustomerDetails({ customer }: { customer: Customer }) {
  const rows: [string, string][] = [
    ["Code", customer.code],
    ["Type", CUSTOMER_TYPE_LABELS[customer.customerType]],
    ["Contact person", customer.contactPerson ?? "—"],
    ["Phone", customer.phone],
    ["Email", customer.email ?? "—"],
    ["Farm", customer.farmName ?? "—"],
    ["Emirate", customer.emirate],
    ["Location", customer.location ?? "—"],
    ["Farm size", customer.farmSizeHa ? `${customer.farmSizeHa} ha` : "—"],
    ["Crops", customer.crops ?? "—"],
  ];

  return (
    <dl className="bg-card shadow-soft grid gap-x-8 gap-y-5 rounded-2xl border p-6 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {label}
          </dt>
          <dd className="mt-1 text-sm font-medium [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
