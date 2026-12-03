import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getActiveCustomerForUser } from "@/features/customers/queries";
import { StaffChat } from "@/features/messages/components/staff-chat";
import { getThreadForUser } from "@/features/messages/queries";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Customer chat | Silal Sales-to-Cash" };

async function Chat({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const user = await requireRole("user");
  const customer = await getActiveCustomerForUser(customerId);
  if (!customer) notFound();
  const messages = await getThreadForUser(customer.id);

  return (
    <StaffChat
      customerId={customer.id}
      customerName={customer.name}
      customerCode={customer.code}
      myName={user.fullName}
      initialMessages={messages}
    />
  );
}

export default function UserCustomerChatPage(
  props: PageProps<"/user/customers/[customerId]/chat">,
) {
  return (
    <Suspense
      fallback={
        <div
          className="bg-muted mx-auto h-[30rem] w-full max-w-2xl animate-pulse rounded-3xl"
          role="status"
          aria-label="Loading chat"
        />
      }
    >
      <Chat params={props.params} />
    </Suspense>
  );
}
