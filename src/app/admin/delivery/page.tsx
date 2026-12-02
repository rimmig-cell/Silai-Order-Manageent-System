import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { DeliveryChargeForm } from "@/features/delivery/components/delivery-charge-form";
import { listDeliveryMethods } from "@/features/delivery/queries";

export const metadata: Metadata = { title: "Delivery | Silal Sales-to-Cash" };

async function DeliveryMethods() {
  const methods = await listDeliveryMethods();
  return (
    <div className="grid max-w-2xl gap-4">
      {methods.map((method) => (
        <Card key={method.code}>
          <CardHeader>
            <CardTitle>{method.name}</CardTitle>
            <CardDescription>{method.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <DeliveryChargeForm code={method.code} chargeFils={method.chargeFils} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function AdminDeliveryPage() {
  return (
    <>
      <PageHeader
        title="Delivery options"
        description="Flat charge added to a quotation for each delivery method."
      />
      <Suspense fallback={<p className="text-muted-foreground text-sm">Loading…</p>}>
        <DeliveryMethods />
      </Suspense>
    </>
  );
}
