import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { CustomerDetails } from "@/features/customers/components/customer-details";
import { getActiveCustomerForUser } from "@/features/customers/queries";
import { CustomerOrderHistory } from "@/features/orders/components/customer-order-history";
import { listOrdersForCustomer } from "@/features/orders/queries";
import { QuotationsTable } from "@/features/quotations/components/quotations-table";
import { listMyQuotationsForCustomer } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "Customer | Silal Sales-to-Cash" };

async function CustomerHistory({ customerId }: { customerId: string }) {
  const [quotations, orders] = await Promise.all([
    listMyQuotationsForCustomer(customerId),
    listOrdersForCustomer(customerId),
  ]);

  return (
    <>
      <section aria-labelledby="quotations-heading" className="mt-10">
        <h2 id="quotations-heading" className="mb-1 text-xl font-semibold">
          Quotations
        </h2>
        <p className="text-muted-foreground mb-4 text-sm">
          Quotations you prepared for this customer.
        </p>
        <QuotationsTable quotations={quotations} />
      </section>

      <section aria-labelledby="orders-heading" className="mt-10">
        <h2 id="orders-heading" className="mb-1 text-xl font-semibold">
          Order history
        </h2>
        <p className="text-muted-foreground mb-4 text-sm">
          Sales orders raised when this customer accepted a quotation.
        </p>
        <CustomerOrderHistory orders={orders} />
      </section>
    </>
  );
}

async function CustomerPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const customer = await getActiveCustomerForUser(customerId);
  if (!customer) notFound();

  return (
    <>
      <PageHeader
        title={customer.name}
        description={`${customer.code} · ${customer.emirate}`}
        action={
          <Link
            href={`/user/customers/${customer.id}/chat`}
            className={buttonVariants({ size: "lg" })}
          >
            <MessageCircle aria-hidden /> Chat with customer
          </Link>
        }
      />
      <CustomerDetails customer={customer} />
      <Suspense
        fallback={<div className="bg-muted mt-10 h-40 animate-pulse rounded-2xl" role="status" />}
      >
        <CustomerHistory customerId={customer.id} />
      </Suspense>
    </>
  );
}

export default function UserCustomerPage(props: PageProps<"/user/customers/[customerId]">) {
  return (
    <>
      <Link
        href="/user/customers"
        className="text-muted-foreground hover:text-primary mb-4 inline-block text-sm"
      >
        ← All customers
      </Link>
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading customer…</p>}>
        <CustomerPage params={props.params} />
      </Suspense>
    </>
  );
}
