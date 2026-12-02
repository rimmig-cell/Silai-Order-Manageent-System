export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-6">
      <div>
        <span aria-hidden className="bg-leaf mb-3 block h-1 w-10 rounded-full" />
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {description ? (
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm sm:text-base">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
