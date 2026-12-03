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
      <div className="flex gap-4">
        <span aria-hidden className="bg-primary mt-1 hidden w-1 rounded-full sm:block" />
        <div>
          <h1 className="text-navy dark:text-foreground text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm sm:text-base">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {action}
    </div>
  );
}
