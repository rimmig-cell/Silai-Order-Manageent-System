import { Pagination } from "@/components/ui/pagination";
import { paginate, parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ChatSidebar } from "@/features/customers/components/profile/chat-sidebar";
import { ReportsLink } from "@/features/customers/components/profile/reports-link";
import { ContactsPanel } from "@/features/customers/components/profile/contacts-panel";
import { listCustomerContacts } from "@/features/customers/contact-queries";
import { Documents, Farms, KpiCards } from "@/features/customers/components/profile/panels";
import {
  PROFILE_TABS,
  ProfileHeader,
  ProfileTabs,
} from "@/features/customers/components/profile/profile-header";
import {
  ActivityPanel,
  DealsPanel,
  OrdersPanel,
} from "@/features/customers/components/profile/tables";
import { customerActivity, customerSummary } from "@/features/customers/insights";
import { getCustomerRecord, listMyReceipts } from "@/features/customers/insights-queries";
import { getActiveCustomerForUser } from "@/features/customers/queries";
import { StaffChat } from "@/features/messages/components/staff-chat";
import { getThreadForUser } from "@/features/messages/queries";
import { todayInDubai } from "@/lib/date";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Customer | Silal Sales-to-Cash" };

type Props = PageProps<"/user/customers/[customerId]">;

async function CustomerProfile({ params, searchParams }: Props) {
  const [{ customerId }, query] = await Promise.all([params, searchParams]);
  const requested = query.tab;
  const user = await requireRole("user");
  const customer = await getActiveCustomerForUser(customerId);
  if (!customer) notFound();

  const tab = PROFILE_TABS.find((candidate) => candidate.id === requested)?.id ?? "overview";
  const [record, messages, contacts, receipts] = await Promise.all([
    getCustomerRecord(customer.id),
    getThreadForUser(customer.id),
    listCustomerContacts(customer.id),
    listMyReceipts(customer.id),
  ]);
  const { deals, orders } = record;
  const today = todayInDubai();
  const paging = { pathname: `/user/customers/${customer.id}`, searchParams: query };
  // The overview shows a shorter list of deals than the Deals tab.
  const dealPage = paginate(deals, parsePage(query.deals), tab === "overview" ? 5 : undefined);
  const orderPage = paginate(orders, parsePage(query.orders));
  const dealFooter = <Pagination {...paging} info={dealPage.info} param="deals" label="Deals" />;

  return (
    <div className="grid gap-4">
      <ProfileTabs customerId={customer.id} active={tab} />
      <ProfileHeader customer={customer} since={record.since} compact={tab === "conversations"} />

      {tab === "overview" ? (
        <>
          <KpiCards summary={customerSummary(deals, orders, today)} />
          {/* Chat sits beside the deals; when stacked it comes before contacts and farm. */}
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:grid-rows-[auto_1fr]">
            <div className="min-w-0">
              <DealsPanel
                customerId={customer.id}
                deals={dealPage.items}
                today={today}
                footer={dealFooter}
              />
            </div>
            <div className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1">
              <StaffChat
                key={customer.id}
                variant="panel"
                customerId={customer.id}
                customerName={customer.name}
                customerCode={customer.code}
                myName={user.fullName}
                initialMessages={messages}
              />
            </div>
            <div className="grid min-w-0 content-start gap-4">
              <div className="grid items-start gap-4 lg:grid-cols-2">
                <ContactsPanel customer={customer} contacts={contacts} />
                <Farms customer={customer} />
              </div>
              <ReportsLink customerId={customer.id} />
            </div>
          </div>
        </>
      ) : null}
      {tab === "deals" ? (
        <DealsPanel
          customerId={customer.id}
          deals={dealPage.items}
          today={today}
          footer={dealFooter}
        />
      ) : null}
      {tab === "orders" ? (
        <OrdersPanel
          orders={orderPage.items}
          footer={<Pagination {...paging} info={orderPage.info} param="orders" label="Orders" />}
        />
      ) : null}
      {tab === "conversations" ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <StaffChat
            key={customer.id}
            variant="tab"
            customerId={customer.id}
            customerName={customer.name}
            customerCode={customer.code}
            myName={user.fullName}
            initialMessages={messages}
          />
          <ChatSidebar
            customer={customer}
            summary={customerSummary(deals, orders, today)}
            deals={deals}
            today={today}
          />
        </div>
      ) : null}
      {tab === "documents" ? (
        <Documents
          items={deals.map((deal) => ({
            id: deal.id,
            number: deal.number,
            date: deal.createdDate,
            receipt: receipts.get(deal.id) ?? null,
          }))}
        />
      ) : null}
      {tab === "activity" ? <ActivityPanel entries={customerActivity(deals, orders)} /> : null}
    </div>
  );
}

export default function UserCustomerPage(props: Props) {
  return (
    <>
      <Link
        href="/user/customers"
        className="text-muted-foreground hover:text-primary mb-4 inline-block text-sm"
      >
        ← All customers
      </Link>
      <Suspense
        fallback={<div className="bg-muted h-96 animate-pulse rounded-2xl" role="status" />}
      >
        <CustomerProfile params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
