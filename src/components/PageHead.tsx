interface PageHeadProps {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}

export function PageHead({ title, children, action }: PageHeadProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="min-w-0">
        <h1 className="display break-words text-3xl sm:text-4xl">{title}</h1>
        {children && (
          <div className="mt-2.5 max-w-[60ch] text-muted">{children}</div>
        )}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rise rounded-lg bg-panel px-6 py-14 text-center">
      <p className="display text-xl">{title}</p>
      {children && (
        <p className="mx-auto mt-3 max-w-[46ch] text-muted">{children}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
