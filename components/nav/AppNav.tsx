"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClass } from "../ui/Button";
import { HomeIcon, ListIcon, PlusIcon } from "../ui/Icons";

type Section = "dashboard" | "invoices" | "new" | null;

function sectionFor(pathname: string | null): Section {
  if (!pathname) return null;
  if (pathname === "/") return "dashboard";
  if (pathname.startsWith("/invoices/new")) return "new";
  if (pathname.startsWith("/invoices")) return "invoices";
  return null;
}

const LINKS = [
  { href: "/", label: "Dashboard", section: "dashboard", Icon: HomeIcon },
  { href: "/invoices", label: "Invoices", section: "invoices", Icon: ListIcon },
] as const;

export function TopNavView({ active }: { active: Section }) {
  return (
    <header className="glass-bar sticky top-0 z-40 hidden border-b border-black/[0.06] lg:block">
      <div className="flex h-14 items-center gap-8 px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="KHO-GO home">
          <Image src="/logo.png" alt="" width={36} height={31} className="h-8 w-auto" priority />
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-navy">KHO-GO</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          {LINKS.map(({ href, label, section }) => {
            const isActive = active === section;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-colors ${
                  isActive ? "bg-navy/[0.07] text-navy" : "text-muted hover:text-ink"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto">
          {active === "new" ? null : (
            <Link href="/invoices/new" className={buttonClass("primary", "md")}>
              <PlusIcon /> New invoice
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function TopNav() {
  return <TopNavView active={sectionFor(usePathname())} />;
}

export function TabBarView({ active }: { active: Section }) {
  if (active === "new") return null;
  return (
    <nav
      aria-label="Main"
      className="glass-bar fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] pb-safe lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-3">
        {LINKS.map(({ href, label, section, Icon }) => {
          const isActive = active === section;
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? "text-navy" : "text-faint"
              }`}
            >
              <Icon className="size-6" />
              {label}
            </Link>
          );
        })}
        <Link
          href="/invoices/new"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-navy"
        >
          <span className="grid size-7 place-items-center rounded-full bg-navy text-white">
            <PlusIcon className="size-4" />
          </span>
          New
        </Link>
      </div>
    </nav>
  );
}

export function TabBar() {
  return <TabBarView active={sectionFor(usePathname())} />;
}
