import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { buildInitialChat, greetingForHour } from "@/features/quotations/chat-script";
import { CustomerChat } from "@/features/quotations/components/customer-chat";
import { getMyCustomerChat } from "@/features/quotations/queries";

export const metadata: Metadata = { title: "My quotations | Silal Sales-to-Cash" };

async function Chat() {
  const { customerName, personName, quotations, orders, messages } = await getMyCustomerChat();
  const firstName = personName.split(" ")[0] ?? personName;

  // Computed on the server (UAE time) so the first paint matches what the browser hydrates.
  const nowDate = new Date();
  const now = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dubai",
  }).format(nowDate);
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Dubai",
    }).format(nowDate),
  );

  const chat = buildInitialChat({
    quotations,
    orders,
    messages,
    firstName,
    customerName,
    now,
    dayLabel: "Today",
    greeting: greetingForHour(hour),
  });

  return (
    <>
      <CustomerChat
        initialItems={chat.items}
        initialQueue={chat.queue}
        initialOpenId={chat.openId}
        quotations={quotations}
        initialOrders={orders}
        initialMessages={messages}
        firstName={firstName}
        customerName={customerName}
      />
      <noscript>
        <p className="text-muted-foreground mt-4 text-center text-sm">
          JavaScript is needed for the chat.{" "}
          <Link href="/customer/quotations" className="text-primary underline">
            Open the quotation list instead
          </Link>
          .
        </p>
      </noscript>
    </>
  );
}

export default function CustomerHomePage() {
  return (
    <Suspense
      fallback={
        <div className="bg-muted mx-auto h-[34rem] w-full max-w-2xl animate-pulse rounded-3xl" />
      }
    >
      <Chat />
    </Suspense>
  );
}
