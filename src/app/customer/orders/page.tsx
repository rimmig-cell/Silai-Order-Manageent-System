import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { CustomerOrdersTable } from "@/features/orders/components/customer-orders-table";
import { listCustomerOrders } from "@/features/orders/customer-queries";

export const metadata: Metadata = { title: "My orders | Silal Sales-to-Cash" };

async function Orders({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const { items, info } = await listCustomerOrders(parsePage(query.page));
  return (
    <>
      <CustomerOrdersTable orders={items} />
      <Pagination info={info} pathname="/customer/orders" searchParams={query} label="Orders" />
    </>
  );
}

export default function CustomerOrdersPage(props: PageProps<"/customer/orders">) {
  return (
    <>
      <PageHeader
        title="My orders"
        description="A sales order is created when you accept a quotation. Once it is approved you can pay for it."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading orders…</p>}>
        <Orders searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
