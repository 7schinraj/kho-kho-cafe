import { Document, Image as PdfImage, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { BANK, COMPANY, FOOTER, TAX } from "../config";
import { formatInvoiceDate, formatRupee } from "../format";
import { addressLines, type InvoiceView } from "../invoiceView";
import { BRAND } from "../theme";
import { PDF_FONT_FAMILY } from "./fonts";

const s = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 9.5,
    color: BRAND.ink,
    paddingTop: 44,
    paddingBottom: 48,
    paddingHorizontal: 58,
    lineHeight: 1.45,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  logo: { width: 108, height: 94, objectFit: "contain" },
  logoFallback: { paddingTop: 14 },
  logoWord: { fontSize: 24, fontWeight: 700, color: BRAND.navy, letterSpacing: -0.4, lineHeight: 1.1 },
  logoSub: { fontSize: 8, fontWeight: 700, color: BRAND.gold, letterSpacing: 1.6, lineHeight: 1.2, marginTop: 2 },
  titleBlock: { alignItems: "flex-end", paddingTop: 10 },
  title: { fontSize: 26, fontWeight: 700, color: BRAND.navy, letterSpacing: 0.2, lineHeight: 1.1 },
  metaRow: { flexDirection: "row", marginTop: 4, fontSize: 9, lineHeight: 1.3 },
  metaLabel: { color: BRAND.muted, marginRight: 5 },
  metaValue: { fontWeight: 700, color: BRAND.navy },
  goldRule: { height: 1, backgroundColor: BRAND.gold, marginTop: 14, marginBottom: 14 },
  parties: { flexDirection: "row" },
  party: { width: "50%", paddingRight: 16 },
  label: { fontSize: 7.5, fontWeight: 700, color: BRAND.gold, letterSpacing: 0.4, marginBottom: 6 },
  partyName: { fontSize: 12, fontWeight: 700, color: BRAND.navy, marginBottom: 4 },
  kv: { flexDirection: "row", alignItems: "flex-end", marginTop: 8, fontSize: 8.5 },
  kvLabel: { color: BRAND.muted, marginRight: 6 },
  kvValue: { fontWeight: 700, color: BRAND.navy, fontSize: 9.5 },
  blankLine: { width: 66, borderBottomWidth: 0.75, borderBottomColor: BRAND.muted, marginBottom: 2 },
  table: { marginTop: 22 },
  tr: { flexDirection: "row", alignItems: "flex-start" },
  th: { fontSize: 7.5, fontWeight: 700, color: BRAND.navy, letterSpacing: 0.3 },
  thead: { paddingBottom: 7, borderBottomWidth: 1.25, borderBottomColor: BRAND.navy },
  row: { paddingVertical: 9, borderBottomWidth: 0.6, borderBottomColor: BRAND.hairline },
  cItem: { width: "44%", paddingRight: 8 },
  cHsn: { width: "12%", textAlign: "center" },
  cQty: { width: "10%", textAlign: "center" },
  cRate: { width: "16%", textAlign: "right" },
  cAmt: { width: "18%", textAlign: "right" },
  itemName: { fontWeight: 600, fontSize: 10 },
  itemDesc: { fontSize: 8, color: BRAND.muted, marginTop: 1 },
  cell: { fontSize: 9.5 },
  summary: { flexDirection: "row", marginTop: 12 },
  words: { width: "50%", paddingRight: 24 },
  wordsText: { fontSize: 9.5, lineHeight: 1.55 },
  totals: { width: "50%" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, paddingLeft: 8 },
  totalLabel: { color: BRAND.muted },
  discountValue: { color: BRAND.discount },
  grand: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: BRAND.navy,
    paddingVertical: 9,
    paddingHorizontal: 10,
    marginTop: 6,
  },
  grandLabel: { color: "#FFFFFF", fontWeight: 700, fontSize: 10 },
  grandValue: { color: BRAND.goldSoft, fontWeight: 700, fontSize: 13 },
  rule: { height: 0.6, backgroundColor: BRAND.hairline, marginTop: 24, marginBottom: 14 },
  payment: { flexDirection: "row", justifyContent: "space-between" },
  payRow: { flexDirection: "row", marginBottom: 5, fontSize: 8.5, alignItems: "flex-end" },
  qrBox: { alignItems: "center" },
  qr: { width: 92, height: 92 },
  qrCaption: { fontSize: 7, color: BRAND.muted, marginTop: 4 },
  footer: { flexDirection: "row", justifyContent: "space-between", marginTop: 26 },
  thanks: { fontSize: 10.5, fontWeight: 700, color: BRAND.navy, marginBottom: 4 },
  terms: { fontSize: 7, color: BRAND.muted, width: 250, lineHeight: 1.5 },
  sign: { alignItems: "flex-end" },
  signFor: { fontSize: 9, fontWeight: 700, color: BRAND.navy },
  signLabel: { fontSize: 8, color: BRAND.muted, marginTop: 30 },
});

function KV({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.kv}>
      <Text style={s.kvLabel}>{label}</Text>
      {value ? <Text style={s.kvValue}>{value}</Text> : <View style={s.blankLine} />}
    </View>
  );
}

type InvoiceDocumentProps = { view: InvoiceView; logo?: Buffer; qr?: Buffer };

export function InvoiceDocument({ view, logo, qr }: InvoiceDocumentProps) {
  const { totals } = view;
  const summaryRows: [label: string, value: string, discount?: boolean][] = [
    ["Subtotal", formatRupee(totals.subtotalPaise)],
    ...(totals.discountPaise > 0
      ? ([
          [totals.discountLabel, `− ${formatRupee(totals.discountPaise)}`, true],
          ["Taxable value", formatRupee(totals.taxablePaise)],
        ] as [string, string, boolean?][])
      : []),
    [`CGST (${TAX.cgstPercent}%)`, formatRupee(totals.cgstPaise)],
    [`SGST (${TAX.sgstPercent}%)`, formatRupee(totals.sgstPaise)],
  ];
  return (
    <Document title={`Invoice ${view.invoiceNo}`} author={COMPANY.name} creator={COMPANY.name}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          {logo ? (
            <PdfImage style={s.logo} src={logo} />
          ) : (
            <View style={s.logoFallback}>
              <Text style={s.logoWord}>KHO-GO</Text>
              <Text style={s.logoSub}>SPORTS WEAR</Text>
            </View>
          )}
          <View style={s.titleBlock}>
            <Text style={s.title}>INVOICE</Text>
            <View style={[s.metaRow, { marginTop: 10 }]}>
              <Text style={s.metaLabel}>No.</Text>
              <Text style={s.metaValue}>{view.invoiceNo}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.metaLabel}>Date</Text>
              <Text style={s.metaValue}>{formatInvoiceDate(view.date)}</Text>
            </View>
          </View>
        </View>

        <View style={s.goldRule} />

        <View style={s.parties}>
          <View style={s.party}>
            <Text style={s.label}>FROM</Text>
            <Text style={s.partyName}>{COMPANY.name}</Text>
            {COMPANY.addressLines.map((line) => (
              <Text key={line}>{line}</Text>
            ))}
            <KV label="GSTIN" value={COMPANY.gstin} />
          </View>
          <View style={s.party}>
            <Text style={s.label}>BILL TO</Text>
            <Text style={s.partyName}>{view.billTo.name}</Text>
            {addressLines(view.billTo.address).map((line, i) => (
              <Text key={i}>{line}</Text>
            ))}
            <KV label="GSTIN" value={view.billTo.gstin} />
            <View style={[s.kv, { marginTop: 4 }]}>
              <Text style={s.kvLabel}>Place of Supply</Text>
              <Text style={s.kvValue}>{view.billTo.placeOfSupply}</Text>
            </View>
          </View>
        </View>

        <View style={s.table}>
          <View style={[s.tr, s.thead]} fixed>
            <Text style={[s.th, s.cItem]}>ITEM</Text>
            <Text style={[s.th, s.cHsn]}>HSN</Text>
            <Text style={[s.th, s.cQty]}>QTY</Text>
            <Text style={[s.th, s.cRate]}>RATE</Text>
            <Text style={[s.th, s.cAmt]}>AMOUNT</Text>
          </View>
          {totals.lines.map((line, i) => (
            <View key={i} style={[s.tr, s.row]} wrap={false}>
              <View style={s.cItem}>
                <Text style={s.itemName}>{line.name}</Text>
                {line.description ? <Text style={s.itemDesc}>{line.description}</Text> : null}
              </View>
              <Text style={[s.cell, s.cHsn]}>{line.hsn}</Text>
              <Text style={[s.cell, s.cQty]}>{line.qty}</Text>
              <Text style={[s.cell, s.cRate]}>{formatRupee(line.ratePaise)}</Text>
              <Text style={[s.cell, s.cAmt]}>{formatRupee(line.amountPaise)}</Text>
            </View>
          ))}
        </View>

        <View style={s.summary} wrap={false}>
          <View style={s.words}>
            <Text style={s.label}>AMOUNT IN WORDS</Text>
            <Text style={s.wordsText}>{totals.amountInWords}</Text>
          </View>
          <View style={s.totals}>
            {summaryRows.map(([label, value, isDiscount]) => (
              <View key={label} style={s.totalRow}>
                <Text style={s.totalLabel}>{label}</Text>
                <Text style={isDiscount ? s.discountValue : undefined}>{value}</Text>
              </View>
            ))}
            <View style={s.grand}>
              <Text style={s.grandLabel}>Total</Text>
              <Text style={s.grandValue}>{formatRupee(totals.totalPaise)}</Text>
            </View>
          </View>
        </View>

        <View wrap={false}>
          <View style={s.rule} />

          <View style={s.payment}>
            <View>
              <Text style={s.label}>PAYMENT DETAILS</Text>
              {[
                ["Account name", BANK.accountName],
                ["Bank", BANK.bankName],
                ["Account no.", BANK.accountNo],
                ["IFSC", BANK.ifsc],
                ["UPI ID", BANK.upiId],
              ].map(([label, value]) => (
                <View key={label} style={s.payRow}>
                  <Text style={s.kvLabel}>{label}</Text>
                  <Text style={s.kvValue}>{value}</Text>
                </View>
              ))}
            </View>
            {qr ? (
              <View style={s.qrBox}>
                <PdfImage style={s.qr} src={qr} />
                <Text style={s.qrCaption}>Scan to pay via UPI</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={s.footer} wrap={false}>
          <View>
            <Text style={s.thanks}>{FOOTER.thanks}</Text>
            <Text style={s.terms}>{FOOTER.terms}</Text>
          </View>
          <View style={s.sign}>
            <Text style={s.signFor}>For {COMPANY.name}</Text>
            <Text style={s.signLabel}>Authorised Signatory</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
