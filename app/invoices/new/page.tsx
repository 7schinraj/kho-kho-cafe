// PHASE2:BEGIN
// import type { Metadata } from "next";
// import { connection } from "next/server";
// import { Suspense } from "react";
// import { CreateInvoice } from "@/components/create/CreateInvoice";
// import { Spinner } from "@/components/ui/Icons";
// import { listCustomers } from "@/lib/excel";
// 
// export const metadata: Metadata = { title: "New invoice" };
// 
// async function CreateWithCustomers() {
//   await connection();
//   const customers = await listCustomers();
//   return <CreateInvoice customers={customers} />;
// }
// 
// export default function NewInvoicePage() {
//   return (
//     <Suspense
//       fallback={
//         <div className="grid h-[60dvh] place-items-center text-muted">
//           <Spinner className="size-6" />
//         </div>
//       }
//     >
//       <CreateWithCustomers />
//     </Suspense>
//   );
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
import { redirect } from "next/navigation";

export default function Page() {
  redirect("/");
}
// PHASE1-STUB:END
