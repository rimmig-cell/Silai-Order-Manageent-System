import { KeyRound, Pencil } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pill } from "@/components/ui/pill";
import { getStaffUser } from "@/features/users/queries";
import { STAFF_ROLE_LABELS } from "@/features/users/schemas";

export const metadata: Metadata = { title: "User | Silal Sales-to-Cash" };

async function UserDetails({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const user = await getStaffUser(userId);
  if (!user) notFound();

  const rows: [string, string][] = [
    ["Role", STAFF_ROLE_LABELS[user.role]],
    [user.role === "manager" ? "Manager (Admin)" : "Manager", user.managerName ?? "—"],
    ["Email", user.email],
    ["Phone", user.phone ?? "—"],
    ["Job title", user.jobTitle ?? "—"],
    ...(user.role === "user"
      ? ([
          ["Customers", String(user.customers)],
          ["Deals", String(user.deals)],
        ] as [string, string][])
      : []),
  ];

  return (
    <>
      <PageHeader
        title={user.name}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Pill tone={user.isActive ? "green" : "slate"}>
              {user.isActive ? "Active" : "Inactive"}
            </Pill>
            <Link href={`/admin/users/${user.id}/edit` as Route} className={buttonVariants()}>
              <Pencil aria-hidden /> Edit
            </Link>
            <Link
              href={`/admin/users/${user.id}/password` as Route}
              className={buttonVariants({ variant: "outline" })}
            >
              <KeyRound aria-hidden /> Change password
            </Link>
          </div>
        }
      />
      <dl className="bg-card shadow-soft grid gap-x-8 gap-y-5 rounded-2xl border p-6 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              {label}
            </dt>
            <dd className="mt-1 text-sm font-medium [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export default function UserDetailsPage(props: PageProps<"/admin/users/[userId]">) {
  return (
    <>
      <Link
        href="/admin/users"
        className="text-muted-foreground hover:text-primary mb-4 inline-block text-sm"
      >
        ← All users
      </Link>
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
        <UserDetails params={props.params} />
      </Suspense>
    </>
  );
}
