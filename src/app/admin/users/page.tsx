import { UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { UsersTable } from "@/features/users/components/users-table";
import { listStaffUsers } from "@/features/users/queries";
import { parsePage, type SearchParams } from "@/lib/pagination";

export const metadata: Metadata = { title: "Users | Silal Sales-to-Cash" };

async function UsersList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const { items, info } = await listStaffUsers(parsePage(query.page));
  return (
    <>
      <UsersTable users={items} />
      <Pagination info={info} pathname="/admin/users" searchParams={query} label="Users" />
    </>
  );
}

export default function AdminUsersPage(props: PageProps<"/admin/users">) {
  return (
    <>
      <PageHeader
        title="Users"
        description="Managers and sales users. Click a name to edit them or change their password."
        action={
          <Link href="/admin/users/new" className={buttonVariants({ size: "lg" })}>
            <UserPlus aria-hidden /> Add new user
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading users…</p>}>
        <UsersList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
