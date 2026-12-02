import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { CustomerOrdersTable } from "@/features/orders/components/customer-orders-table";
import { listCustomerOrders } from "@/features/orders/customer-queries";

export const metadata: Metadata = { title: "My orders | Silal Sales-to-Cash" };

async function Orders() {
  const orders = await listCustomerOrders();
  return <CustomerOrdersTable orders={orders} />;
}

export default function CustomerOrdersPage() {
  return (
    <>
      <PageHeader
        title="My orders"
        description="A sales order is created when you accept a quotation. Once it is approved you can pay for it."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading orders…</p>}>
        <Orders />
      </Suspense>
    </>
  );
}
