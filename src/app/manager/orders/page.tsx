import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { ManagerOrdersTable } from "@/features/orders/components/orders-table";
import { listOrdersForReview } from "@/features/orders/queries";

export const metadata: Metadata = { title: "Sales orders | Silal Sales-to-Cash" };

async function OrderLists({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const [pending, decided] = await Promise.all([
    listOrdersForReview("pending", parsePage(query.pending)),
    listOrdersForReview("decided", parsePage(query.decided)),
  ]);

  return (
    <div className="grid gap-10">
      <section aria-labelledby="pending-orders-heading">
        <h2 id="pending-orders-heading" className="mb-3 text-lg font-semibold">
          Awaiting approval ({pending.info.total})
        </h2>
        <ManagerOrdersTable
          orders={pending.items}
          empty="No sales orders are waiting for approval."
        />
        <Pagination
          info={pending.info}
          pathname="/manager/orders"
          searchParams={query}
          param="pending"
          label="Orders awaiting approval"
        />
      </section>
      <section aria-labelledby="decided-orders-heading">
        <h2 id="decided-orders-heading" className="mb-3 text-lg font-semibold">
          Decided ({decided.info.total})
        </h2>
        <ManagerOrdersTable orders={decided.items} empty="No decisions yet." />
        <Pagination
          info={decided.info}
          pathname="/manager/orders"
          searchParams={query}
          param="decided"
          label="Decided orders"
        />
      </section>
    </div>
  );
}

export default function ManagerOrdersPage(props: PageProps<"/manager/orders">) {
  return (
    <>
      <PageHeader
        title="Sales orders"
        description="Created automatically when a customer accepts a quotation. Check the margin, then approve or reject."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading orders…</p>}>
        <OrderLists searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
