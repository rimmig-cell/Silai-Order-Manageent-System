import { Inbox, type LucideIcon } from "lucide-react";

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-card flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
      <span className="bg-secondary text-secondary-foreground flex size-14 items-center justify-center rounded-2xl">
        <Icon className="size-7" aria-hidden />
      </span>
      <p className="mt-4 font-semibold">{title}</p>
      {description ? (
        <p className="text-muted-foreground mt-1 max-w-sm text-sm">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
