import type { ReactNode } from "react";

type SectionProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Section({ title, description, action, className = "", children }: SectionProps) {
  return (
    <section className={`glass rounded-[22px] p-4 sm:p-6 ${className}`}>
      <header className="mb-4 flex items-center justify-between gap-3 sm:mb-5 sm:items-start sm:gap-4">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
          {description ? <p className="mt-0.5 hidden text-[13px] text-muted sm:block">{description}</p> : null}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
