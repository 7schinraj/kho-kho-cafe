import { Document, Image as PdfImage, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { COMPANY } from "../config";
import { shortDate } from "../dates";
import { formatRupee } from "../format";
import type { InvoiceRecord } from "../records";
import type { Summary } from "../stats";
import { BRAND } from "../theme";
import { PDF_FONT_FAMILY } from "./fonts";

const s = StyleSheet.create({
  page: { fontFamily: PDF_FONT_FAMILY, fontSize: 8.5, color: BRAND.ink, padding: 40, paddingBottom: 52, lineHeight: 1.35 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logo: { width: 64, height: 56, objectFit: "contain" },
  titleBlock: { alignItems: "flex-end" },
  title: { fontSize: 18, fontWeight: 700, color: BRAND.navy, lineHeight: 1.2 },
  sub: { fontSize: 9, color: BRAND.muted, marginTop: 4, lineHeight: 1.3 },
  rule: { height: 1, backgroundColor: BRAND.gold, marginVertical: 14 },
  kpis: { flexDirection: "row", marginBottom: 16 },
  kpi: { flex: 1, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: "#F5F5F7", marginRight: 6, borderRadius: 4 },
  kpiLast: { marginRight: 0 },
  kpiLabel: { fontSize: 7.5, color: BRAND.muted },
  kpiValue: { fontSize: 11, fontWeight: 700, color: BRAND.navy, marginTop: 2 },
  th: { fontSize: 7, fontWeight: 700, color: BRAND.navy, letterSpacing: 0.3 },
  thead: { flexDirection: "row", paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: BRAND.navy },
  tr: { flexDirection: "row", paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: BRAND.hairline },
  totalRow: { flexDirection: "row", paddingVertical: 8, borderTopWidth: 1, borderTopColor: BRAND.navy, fontWeight: 700 },
  cNo: { width: "15%" },
  cDate: { width: "11%" },
  cCustomer: { width: "28%", paddingRight: 6 },
  cTaxable: { width: "13%", textAlign: "right" },
  cGst: { width: "11%", textAlign: "right" },
  cTotal: { width: "13%", textAlign: "right" },
  cStatus: { width: "9%", textAlign: "right" },
  paid: { color: BRAND.discount },
  unpaid: { color: "#9A6A0C" },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: BRAND.muted },
});

type ReportProps = {
  title: string;
  filtersNote: string;
  records: InvoiceRecord[];
  summary: Summary;
  logo?: Buffer;
  generatedOn: string;
};

export function ReportDocument({ title, filtersNote, records, summary, logo, generatedOn }: ReportProps) {
  const kpis = [
    ["Invoices", String(summary.count)],
    ["Billed", formatRupee(summary.billedPaise)],
    ["GST (CGST+SGST)", formatRupee(summary.gstPaise)],
    ["Collected", formatRupee(summary.collectedPaise)],
    ["Outstanding", formatRupee(summary.outstandingPaise)],
  ];
  return (
    <Document title={`Invoice report — ${title}`} author={COMPANY.name}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          {logo ? <PdfImage style={s.logo} src={logo} /> : <Text style={s.title}>{COMPANY.name}</Text>}
          <View style={s.titleBlock}>
            <Text style={s.title}>Invoice report</Text>
            <Text style={s.sub}>{title}</Text>
            {filtersNote ? <Text style={s.sub}>{filtersNote}</Text> : null}
          </View>
        </View>
        <View style={s.rule} />

        <View style={s.kpis}>
          {kpis.map(([label, value], i) => (
            <View key={label} style={i === kpis.length - 1 ? [s.kpi, s.kpiLast] : s.kpi}>
              <Text style={s.kpiLabel}>{label}</Text>
              <Text style={s.kpiValue}>{value}</Text>
            </View>
          ))}
        </View>

        <View style={s.thead} fixed>
          <Text style={[s.th, s.cNo]}>INVOICE</Text>
          <Text style={[s.th, s.cDate]}>DATE</Text>
          <Text style={[s.th, s.cCustomer]}>CUSTOMER</Text>
          <Text style={[s.th, s.cTaxable]}>TAXABLE</Text>
          <Text style={[s.th, s.cGst]}>GST</Text>
          <Text style={[s.th, s.cTotal]}>TOTAL</Text>
          <Text style={[s.th, s.cStatus]}>STATUS</Text>
        </View>
        {records.map((r) => (
          <View key={r.invoiceNo} style={s.tr} wrap={false}>
            <Text style={s.cNo}>{r.invoiceNo}</Text>
            <Text style={s.cDate}>{shortDate(r.date)}</Text>
            <Text style={s.cCustomer}>{r.billTo.name}</Text>
            <Text style={s.cTaxable}>{formatRupee(r.totals.taxablePaise)}</Text>
            <Text style={s.cGst}>{formatRupee(r.totals.cgstPaise + r.totals.sgstPaise)}</Text>
            <Text style={s.cTotal}>{formatRupee(r.totals.totalPaise)}</Text>
            <Text style={[s.cStatus, r.status === "paid" ? s.paid : s.unpaid]}>{r.status === "paid" ? "Paid" : "Unpaid"}</Text>
          </View>
        ))}
        <View style={s.totalRow} wrap={false}>
          <Text style={[s.cNo, { width: "54%" }]}>Total · {summary.count} invoices</Text>
          <Text style={s.cTaxable}>{formatRupee(summary.taxablePaise)}</Text>
          <Text style={s.cGst}>{formatRupee(summary.gstPaise)}</Text>
          <Text style={s.cTotal}>{formatRupee(summary.billedPaise)}</Text>
          <Text style={s.cStatus} />
        </View>

        <View style={s.footer} fixed>
          <Text>
            {COMPANY.name} · GSTIN {COMPANY.gstin} · Generated {generatedOn}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
