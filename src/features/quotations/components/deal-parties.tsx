import type { Route } from "next";
import Link from "next/link";

import { Pill } from "@/components/ui/pill";
import { CUSTOMER_TYPE_LABELS } from "@/features/customers/constants";
import { Panel } from "@/features/customers/components/profile/panels";
import { Avatar } from "@/features/customers/components/profile/profile-header";
import type { DealParties, PersonDetails } from "@/features/quotations/admin-queries";

const link = "text-primary text-sm font-medium underline-offset-4 hover:underline";

function Facts({ rows }: { rows: [string, string | null][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="[overflow-wrap:anywhere]">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function PersonCard({
  id,
  title,
  person,
  missing,
}: {
  id: string;
  title: string;
  person: PersonDetails | null;
  missing: string;
}) {
  return (
    <Panel
      id={id}
      title={title}
      aside={
        person ? (
          <Link href={`/admin/users/${person.id}` as Route} className={link}>
            Open user<span className="sr-only"> {person.name}</span>
          </Link>
        ) : null
      }
    >
      {person ? (
        <>
          <div className="mb-4 flex items-center gap-3">
            <Avatar name={person.name} />
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {person.name}
              <Pill tone={person.isActive ? "green" : "slate"}>
                {person.isActive ? "Active" : "Inactive"}
              </Pill>
            </p>
          </div>
          <Facts
            rows={[
              ["Job title", person.jobTitle],
              ["Phone", person.phone],
              ["Email", person.email],
            ]}
          />
        </>
      ) : (
        <p className="text-muted-foreground text-sm">{missing}</p>
      )}
    </Panel>
  );
}

export function CreatorCard({ parties }: { parties: DealParties }) {
  return (
    <PersonCard id="creator" title="Created by" person={parties.creator} missing="Unknown user." />
  );
}

export function ManagerCard({ parties }: { parties: DealParties }) {
  return (
    <PersonCard
      id="manager"
      title="Manager"
      person={parties.manager}
      missing="No manager is assigned to this user."
    />
  );
}

export function CustomerCard({ customer }: { customer: DealParties["customer"] }) {
  return (
    <Panel
      id="customer"
      title="Customer"
      aside={
        <Link href={`/admin/customers/${customer.id}` as Route} className={link}>
          Open customer<span className="sr-only"> {customer.name}</span>
        </Link>
      }
    >
      <div className="mb-4 flex items-center gap-3">
        <Avatar name={customer.name} />
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {customer.name}
          <Pill tone={customer.isActive ? "green" : "slate"}>
            {customer.isActive ? "Active" : "Inactive"}
          </Pill>
        </p>
      </div>
      <Facts
        rows={[
          ["Code", customer.code],
          ["Type", CUSTOMER_TYPE_LABELS[customer.type]],
          ["Contact person", customer.contactPerson],
          ["Phone", customer.phone],
          ["Email", customer.email],
          ["Sales user", customer.salesUserName],
          ["Farm", customer.farmName],
          ["Emirate", customer.emirate],
          ["Location", customer.location],
          ["Farm size", customer.farmSizeHa ? `${customer.farmSizeHa} ha` : null],
          ["Crops", customer.crops],
        ]}
      />
    </Panel>
  );
}
