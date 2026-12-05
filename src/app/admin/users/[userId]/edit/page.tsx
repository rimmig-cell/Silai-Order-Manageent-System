import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { UserForm } from "@/features/users/components/user-form";
import { getStaffUser, listSupervisors } from "@/features/users/queries";

export const metadata: Metadata = { title: "Edit user | Silal Sales-to-Cash" };

async function EditUser({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const [user, supervisors] = await Promise.all([getStaffUser(userId), listSupervisors()]);
  if (!user) notFound();

  return (
    <>
      <PageHeader title={`Edit ${user.name}`} description={user.email} />
      <UserForm key={user.id} user={user} {...supervisors} />
    </>
  );
}

export default function EditUserPage(props: PageProps<"/admin/users/[userId]/edit">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <EditUser params={props.params} />
    </Suspense>
  );
}
