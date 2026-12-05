import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { PasswordForm } from "@/features/users/components/password-form";
import { getStaffUser } from "@/features/users/queries";

export const metadata: Metadata = { title: "Change password | Silal Sales-to-Cash" };

async function ChangePassword({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const user = await getStaffUser(userId);
  if (!user) notFound();

  return (
    <>
      <PageHeader title="Change password" description={`${user.name} · ${user.email}`} />
      <PasswordForm key={user.id} userId={user.id} />
    </>
  );
}

export default function ChangePasswordPage(props: PageProps<"/admin/users/[userId]/password">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
      <ChangePassword params={props.params} />
    </Suspense>
  );
}
