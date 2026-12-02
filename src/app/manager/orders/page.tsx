import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { ManagerOrdersTable } from "@/features/orders/components/orders-table";
import { listOrdersForReview } from "@/features/orders/queries";

export const metadata: Metadata = { title: "Sales orders | Silal Sales-to-Cash" };

async function OrderLists() {
  const orders = await listOrdersForReview();
  const pending = orders.filter((order) => order.status === "pending_approval");
  const decided = orders.filter((order) => order.status !== "pending_approval");

  return (
    <div className="grid gap-10">
      <section aria-labelledby="pending-orders-heading">
        <h2 id="pending-orders-heading" className="mb-3 text-lg font-semibold">
          Awaiting approval ({pending.length})
        </h2>
        <ManagerOrdersTable orders={pending} empty="No sales orders are waiting for approval." />
      </section>
      <section aria-labelledby="decided-orders-heading">
        <h2 id="decided-orders-heading" className="mb-3 text-lg font-semibold">
          Decided ({decided.length})
        </h2>
        <ManagerOrdersTable orders={decided} empty="No decisions yet." />
      </section>
    </div>
  );
}

export default function ManagerOrdersPage() {
  return (
    <>
      <PageHeader
        title="Sales orders"
        description="Created automatically when a customer accepts a quotation. Check the margin, then approve or reject."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading orders…</p>}>
        <OrderLists />
      </Suspense>
    </>
  );
}
