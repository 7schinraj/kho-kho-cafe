export type ShareOutcome = "shared" | "cancelled" | "whatsapp-text";

type ShareInput = { file: File; invoiceNo: string; customer: string; totalText: string };

// Phones: opens the system share sheet with the PDF attached (pick WhatsApp). Where files can't be shared
// (most desktop browsers) it opens WhatsApp with the message ready, and the PDF has to be attached by hand.
export async function shareInvoice({ file, invoiceNo, customer, totalText }: ShareInput): Promise<ShareOutcome> {
  const text = `Invoice ${invoiceNo} from KHO-GO Sports Wear\nCustomer: ${customer}\nTotal: ${totalText}`;

  if (typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `Invoice ${invoiceNo}`, text });
      return "shared";
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") return "cancelled";
    }
  }

  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  return "whatsapp-text";
}
