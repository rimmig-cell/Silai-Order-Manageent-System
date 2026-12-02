import { PortalShell } from "@/components/layout/portal-shell";

export default function CustomerLayout({ children }: LayoutProps<"/customer">) {
  return <PortalShell role="customer">{children}</PortalShell>;
}
