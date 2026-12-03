import { Pagination } from "@/components/ui/pagination";
import { parsePage, type SearchParams } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { CustomersTable } from "@/features/customers/components/customers-table";
import { listCustomers } from "@/features/customers/queries";

export const metadata: Metadata = { title: "Customers | Silal Sales-to-Cash" };

async function CustomersList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const { items, info } = await listCustomers(parsePage(query.page));
  return (
    <>
      <CustomersTable customers={items} manageable />
      <Pagination info={info} pathname="/admin/customers" searchParams={query} label="Customers" />
    </>
  );
}

export default function AdminCustomersPage(props: PageProps<"/admin/customers">) {
  return (
    <>
      <PageHeader
        title="Customers"
        description="Farmers and cash customers, with contact and farm details."
        action={
          <Link href="/admin/customers/new" className={buttonVariants()}>
            Add customer
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading customers…</p>}>
        <CustomersList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
