// PHASE2:BEGIN
// "use client";
// 
// import Image from "next/image";
// import Link from "next/link";
// import { usePathname } from "next/navigation";
// import { buttonClass } from "../ui/Button";
// import { HomeIcon, ListIcon, PlusIcon } from "../ui/Icons";
// 
// type Section = "dashboard" | "invoices" | "new" | null;
// 
// function sectionFor(pathname: string | null): Section {
//   if (!pathname) return null;
//   if (pathname === "/") return "dashboard";
//   if (pathname.startsWith("/invoices/new")) return "new";
//   if (pathname.startsWith("/invoices")) return "invoices";
//   return null;
// }
// 
// const LINKS = [
//   { href: "/", label: "Dashboard", section: "dashboard", Icon: HomeIcon },
//   { href: "/invoices", label: "Invoices", section: "invoices", Icon: ListIcon },
// ] as const;
// 
// // On phones this is a slim logo bar (navigation lives in the bottom tab bar);
// // the create screen has its own header there, so the bar only shows from lg up.
// export function TopNavView({ active }: { active: Section }) {
//   return (
//     <header
//       className={`glass-bar sticky top-0 z-40 border-b border-black/[0.06] pt-[env(safe-area-inset-top)] ${
//         active === "new" ? "hidden lg:block" : ""
//       }`}
//     >
//       <div className="flex h-14 items-center gap-8 px-4 sm:h-16 sm:px-6 lg:h-[72px] lg:px-8">
//         <Link href="/" className="shrink-0" aria-label="KHO-GO Sports Wear, go to dashboard">
//           <Image
//             src="/logo-wide.png"
//             alt="KHO-GO Sports Wear"
//             width={728}
//             height={160}
//             priority
//             className="h-7 w-auto sm:h-9 lg:h-11"
//           />
//         </Link>
//         <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
//           {LINKS.map(({ href, label, section }) => {
//             const isActive = active === section;
//             return (
//               <Link
//                 key={href}
//                 href={href}
//                 aria-current={isActive ? "page" : undefined}
//                 className={`rounded-lg px-4 py-2 text-[15px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gold/60 ${
//                   isActive ? "bg-navy/[0.07] text-navy" : "text-muted hover:text-ink"
//                 }`}
//               >
//                 {label}
//               </Link>
//             );
//           })}
//         </nav>
//         <div className="ml-auto hidden lg:block">
//           {active === "new" ? null : (
//             <Link href="/invoices/new" className={buttonClass("primary", "md")}>
//               <PlusIcon /> New invoice
//             </Link>
//           )}
//         </div>
//       </div>
//     </header>
//   );
// }
// 
// export function TopNav() {
//   return <TopNavView active={sectionFor(usePathname())} />;
// }
// 
// export function TabBarView({ active }: { active: Section }) {
//   if (active === "new") return null;
//   return (
//     <nav
//       aria-label="Main"
//       className="glass-bar fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] pb-safe lg:hidden"
//     >
//       <div className="mx-auto grid h-16 max-w-md grid-cols-3">
//         {LINKS.map(({ href, label, section, Icon }) => {
//           const isActive = active === section;
//           return (
//             <Link
//               key={href}
//               href={href}
//               aria-current={isActive ? "page" : undefined}
//               className={`relative flex flex-col items-center justify-center gap-0.5 text-[11.5px] transition-colors ${
//                 isActive ? "font-semibold text-navy" : "font-medium text-muted"
//               }`}
//             >
//               {isActive ? <span aria-hidden className="absolute top-0 h-[3px] w-9 rounded-b-full bg-navy" /> : null}
//               <Icon className="size-6" />
//               {label}
//             </Link>
//           );
//         })}
//         <Link
//           href="/invoices/new"
//           className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-navy"
//         >
//           <span className="grid size-7 place-items-center rounded-full bg-navy text-white">
//             <PlusIcon className="size-4" />
//           </span>
//           New
//         </Link>
//       </div>
//     </nav>
//   );
// }
// 
// export function TabBar() {
//   return <TabBarView active={sectionFor(usePathname())} />;
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
import Image from "next/image";
import Link from "next/link";

// Phase 1: just the logo bar, on laptops. On phones the invoice screen has its own navbar with the logo,
// the Details/Preview tabs and Clear. Navigation (dashboard / invoices / tab bar) returns in phase 2.
export function TopNavView() {
  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-black/[0.06] pt-[env(safe-area-inset-top)] max-lg:hidden">
      <div className="flex h-[72px] items-center px-8">
        <Link href="/" className="shrink-0" aria-label="KHO-GO Sports Wear">
          <Image
            src="/logo-wide.png"
            alt="KHO-GO Sports Wear"
            width={728}
            height={160}
            priority
            className="h-8 w-auto sm:h-9 lg:h-11"
          />
        </Link>
      </div>
    </header>
  );
}

export function TopNav() {
  return <TopNavView />;
}
// PHASE1-STUB:END
