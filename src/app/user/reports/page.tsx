import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { NativeSelect } from "@/components/ui/select";
import { KpiCards, ProductMix, SpendChart } from "@/features/customers/components/profile/panels";
import { DealStages, TopCustomers } from "@/features/customers/components/report-panels";
import {
  customerSummary,
  dealsByStage,
  productMix,
  spendByQuarter,
} from "@/features/customers/insights";
import { getSalesReport, listTopCustomers } from "@/features/customers/insights-queries";
import { listActiveCustomers } from "@/features/customers/queries";
import { todayInDubai } from "@/lib/date";
import { parsePage, type SearchParams } from "@/lib/pagination";

export const metadata: Metadata = { title: "Reports & dashboard | Silal Sales-to-Cash" };

async function Report({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const customers = await listActiveCustomers();
  const selected = customers.find((customer) => customer.id === query.customer);
  const [record, top] = await Promise.all([
    getSalesReport(selected?.id ?? null),
    listTopCustomers(parsePage(query.page)),
  ]);
  const today = todayInDubai();

  return (
    <div className="grid gap-4">
      <form
        action="/user/reports"
        className="bg-card shadow-soft flex flex-wrap items-end gap-3 rounded-2xl border p-4"
      >
        <div className="grid min-w-60 flex-1 gap-1.5 sm:max-w-sm">
          <label htmlFor="customer" className="text-sm font-medium">
            Customer
          </label>
          <NativeSelect
            key={selected?.id ?? ""}
            id="customer"
            name="customer"
            defaultValue={selected?.id ?? ""}
          >
            <option value="">All customers</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit">Show report</Button>
        {selected ? (
          <Link
            href={`/user/customers/${selected.id}`}
            className="text-primary self-center text-sm font-medium hover:underline"
          >
            Open {selected.name}
          </Link>
        ) : null}
      </form>

      <KpiCards summary={customerSummary(record.deals, record.orders, today)} />

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <SpendChart quarters={spendByQuarter(record.orders, today)} />
        <DealStages rows={dealsByStage(record.deals, today)} />
        <ProductMix rows={productMix(record.productValues)} />
        {selected ? null : (
          <div className="min-w-0">
            <TopCustomers customers={top.items} />
            <Pagination
              info={top.info}
              pathname="/user/reports"
              searchParams={query}
              label="Top customers"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function UserReportsPage(props: PageProps<"/user/reports">) {
  return (
    <>
      <PageHeader
        title="Reports & dashboard"
        description="Sales figures and charts for all customers, or one at a time. Deals and win rate cover your own deals."
      />
      <Suspense
        fallback={<div className="bg-muted h-96 animate-pulse rounded-2xl" role="status" />}
      >
        <Report searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
