import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { UserForm } from "@/features/users/components/user-form";
import { listManagers } from "@/features/users/queries";

export const metadata: Metadata = { title: "Add user | Silal Sales-to-Cash" };

async function NewUser() {
  return <UserForm managers={await listManagers()} />;
}

export default function NewUserPage() {
  return (
    <>
      <PageHeader
        title="Add new user"
        description="Creates a sales user who signs in on the User portal with this email and password."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
        <NewUser />
      </Suspense>
    </>
  );
}
