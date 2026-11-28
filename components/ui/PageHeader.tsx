import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em] text-ink lg:text-[34px]">{title}</h1>
        {subtitle ? <p className="mt-1 text-[15px] text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function PageContainer({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-7xl px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+104px)] sm:px-6 lg:px-8 lg:pt-10 lg:pb-16">{children}</main>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-black/[0.08] bg-white px-6 py-14 text-center">
      <div aria-hidden className="mb-4 grid size-14 place-items-center rounded-lg bg-navy/[0.06] text-2xl">
        🧾
      </div>
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-[14px] text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
