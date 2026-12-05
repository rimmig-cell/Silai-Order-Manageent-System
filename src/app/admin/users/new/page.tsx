import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { UserForm } from "@/features/users/components/user-form";
import { listSupervisors } from "@/features/users/queries";

export const metadata: Metadata = { title: "Add user | Silal Sales-to-Cash" };

async function NewUser() {
  return <UserForm {...await listSupervisors()} />;
}

export default function NewUserPage() {
  return (
    <>
      <PageHeader
        title="Add new user"
        description="Creates a sales user or a manager, who signs in on their portal with this email and password."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
        <NewUser />
      </Suspense>
    </>
  );
}
