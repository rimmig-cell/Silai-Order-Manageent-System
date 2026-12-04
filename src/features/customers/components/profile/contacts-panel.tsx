import { Pill } from "@/components/ui/pill";
import { AddContactForm } from "@/features/customers/components/profile/add-contact-form";
import { Panel } from "@/features/customers/components/profile/panels";
import { Avatar } from "@/features/customers/components/profile/profile-header";
import type { Contact } from "@/features/customers/contacts";
import type { Customer } from "@/features/customers/types";

/** The main contact from the customer record, then the people added since. */
export function ContactsPanel({ customer, contacts }: { customer: Customer; contacts: Contact[] }) {
  const main: Contact = {
    id: "main",
    name: customer.contactPerson ?? customer.name,
    role: null,
    phone: customer.phone,
    email: customer.email,
    language: null,
  };

  return (
    <Panel id="contacts" title={`Contacts (${contacts.length + 1})`}>
      <ul className="grid gap-4">
        {[main, ...contacts].map((contact) => (
          <li key={contact.id} className="flex gap-3">
            <Avatar name={contact.name} />
            <div className="min-w-0 leading-snug">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {contact.name}
                {contact.id === "main" ? <Pill tone="green">Main</Pill> : null}
              </p>
              <p className="text-muted-foreground text-sm [overflow-wrap:anywhere]">
                {[contact.role, contact.phone, contact.email, contact.language]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <AddContactForm customerId={customer.id} />
    </Panel>
  );
}
