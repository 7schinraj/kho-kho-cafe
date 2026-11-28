// Switches the app between the lean "phase 1" build (invoice form + PDF + WhatsApp share only)
// and the full "phase 2" build (dashboard, history, filters, exports, Excel storage).
//
//   node scripts/phase2.mjs disable   -> comment out phase-2 files, leave the small phase-1 replacement
//   node scripts/phase2.mjs enable    -> restore the commented-out phase-2 code, drop the replacement
//
// Each file is wrapped like this, so the original code is never lost:
//   // PHASE2:BEGIN ... every original line prefixed with "// " ... // PHASE2:END
//   // PHASE1-STUB:BEGIN ... replacement code ... // PHASE1-STUB:END
import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const BEGIN = "// PHASE2:BEGIN";
const END = "// PHASE2:END";
const STUB_BEGIN = "// PHASE1-STUB:BEGIN";
const STUB_END = "// PHASE1-STUB:END";

const notFoundPage = `import { notFound } from "next/navigation";

export default function Page() {
  notFound();
}
`;

const apiStub = (method) => `export function ${method}() {
  return Response.json({ error: "Not available in phase 1" }, { status: 404 });
}
`;

const FILES = {
  "app/layout.tsx": `import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { TopNav, TopNavView } from "@/components/nav/AppNav";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: "KHO-GO Invoice", template: "%s · KHO-GO Invoice" },
  description: "Create GST invoices for KHO-GO Sports Wear and share them on WhatsApp",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f5f7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={\`\${inter.variable} h-full antialiased\`}>
      <body className="min-h-full font-sans">
        <Suspense fallback={<TopNavView />}>
          <TopNav />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
`,
  "components/nav/AppNav.tsx": `import Image from "next/image";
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
            className="h-7 w-auto sm:h-9 lg:h-11"
          />
        </Link>
      </div>
    </header>
  );
}

export function TopNav() {
  return <TopNavView />;
}
`,
  "app/page.tsx": `import type { Metadata } from "next";
import { Suspense } from "react";
import { CreateInvoice } from "@/components/create/CreateInvoice";
import { Spinner } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "New invoice" };

// The form generates random ids while rendering, which Next doesn't allow during prerender; Suspense lets it render per visit.
export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="grid h-[60dvh] place-items-center text-muted">
          <Spinner className="size-6" />
        </div>
      }
    >
      <CreateInvoice />
    </Suspense>
  );
}
`,
  "app/invoices/page.tsx": notFoundPage,
  "app/invoices/[slug]/page.tsx": notFoundPage,
  "app/invoices/new/page.tsx": `import { redirect } from "next/navigation";

export default function Page() {
  redirect("/");
}
`,
  "app/api/invoice/next-number/route.ts": apiStub("GET"),
  "app/api/invoices/[slug]/route.ts": apiStub("PATCH"),
  "app/api/invoices/[slug]/pdf/route.ts": apiStub("GET"),
  "app/api/invoices/export/route.tsx": apiStub("GET"),
  // Phase 1: the invoice number comes from the form and nothing is written to disk.
  "app/api/invoice/route.ts": `import { connection } from "next/server";
import { computeTotals } from "@/lib/computeTotals";
import { invoiceFileName } from "@/lib/format";
import { renderInvoicePdf } from "@/lib/pdf/render";
import { invoiceSchema } from "@/lib/schema";

// Warm-up ping from the form: loads this function (and the PDF library) before the user presses Generate.
export async function GET() {
  await connection();
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = invoiceSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return Response.json({ error: first?.message ?? "Invalid invoice data" }, { status: 400 });
  }
  const input = parsed.data;
  const totals = computeTotals(input.items, input.discount);

  try {
    const pdf = await renderInvoicePdf({
      invoiceNo: input.invoiceNo,
      date: input.date,
      billTo: input.billTo,
      totals,
    });
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": \`attachment; filename="\${invoiceFileName(input.invoiceNo)}"\`,
        "X-Invoice-No": encodeURIComponent(input.invoiceNo),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Invoice generation failed", err);
    return Response.json({ error: "Could not generate the invoice. Please try again." }, { status: 500 });
  }
}
`,
};

const mode = process.argv[2];
if (mode !== "disable" && mode !== "enable") {
  console.error("Usage: node scripts/phase2.mjs <disable|enable>");
  process.exit(1);
}

for (const [file, stub] of Object.entries(FILES)) {
  const full = path.join(ROOT, file);
  const text = (await fs.readFile(full, "utf8")).replace(/\r\n/g, "\n");
  const isDisabled = text.includes(BEGIN);

  if (mode === "disable") {
    if (isDisabled) {
      console.log(`skip     ${file} (already disabled)`);
      continue;
    }
    const commented = text
      .replace(/\n$/, "")
      .split("\n")
      .map((line) => `// ${line}`)
      .join("\n");
    const out = `${BEGIN}\n${commented}\n${END}\n\n${STUB_BEGIN}\n${stub}${STUB_END}\n`;
    await fs.writeFile(full, out);
    console.log(`disabled ${file}`);
  } else {
    if (!isDisabled) {
      console.log(`skip     ${file} (already enabled)`);
      continue;
    }
    const start = text.indexOf(BEGIN) + BEGIN.length + 1;
    const stop = text.indexOf(END);
    const original = text
      .slice(start, stop)
      .replace(/\n$/, "")
      .split("\n")
      .map((line) => (line.startsWith("// ") ? line.slice(3) : line.replace(/^\/\/$/, "")))
      .join("\n");
    await fs.writeFile(full, `${original}\n`);
    console.log(`enabled  ${file}`);
  }
}
