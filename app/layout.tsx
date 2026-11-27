import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { TabBar, TabBarView, TopNav, TopNavView } from "@/components/nav/AppNav";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: "KHO-GO Billing", template: "%s · KHO-GO Billing" },
  description: "Invoices, payments and reports for KHO-GO Sports Wear",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f5f7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Suspense fallback={<TopNavView active={null} />}>
          <TopNav />
        </Suspense>
        {children}
        <Suspense fallback={<TabBarView active={null} />}>
          <TabBar />
        </Suspense>
      </body>
    </html>
  );
}
