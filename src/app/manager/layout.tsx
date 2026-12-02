import { PortalShell } from "@/components/layout/portal-shell";

export default function ManagerLayout({ children }: LayoutProps<"/manager">) {
  return <PortalShell role="manager">{children}</PortalShell>;
}
