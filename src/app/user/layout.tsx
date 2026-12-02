import { PortalShell } from "@/components/layout/portal-shell";

export default function UserLayout({ children }: LayoutProps<"/user">) {
  return <PortalShell role="user">{children}</PortalShell>;
}
