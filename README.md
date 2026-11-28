# KHO-GO Billing

Invoice generator and dashboard for KHO-GO Sports Wear. Built with Next.js; no database. Every invoice is stored as a row in `data/invoices.xlsx`.

## Features

- Create GST invoices (CGST + SGST, discount in % or ₹) with a live A4 preview, then download the PDF
- Dashboard: billed, collected, outstanding, GST, monthly trend, top customers and items
- Invoice history with search, period and payment-status filters
- Mark invoices paid/unpaid, re-download any invoice PDF
- Export the filtered list as Excel, CSV or a PDF report
- Saved customers with search/auto-fill

## Setup

```bash
npm install
cp config/business.example.json config/business.json   # then fill in real company + bank details
npm run dev
```

Open http://localhost:3000.

Optional files (not committed):

- `public/upi-qr.png` — UPI payment QR shown on invoices
- `public/logo.png` — company logo (committed)

## Data

- `data/invoices.xlsx` is created on the first invoice and has three sheets: **Invoices**, **Items**, **Customers**.
- It contains customer data and is ignored by git — back it up separately.
- Close the file in Excel before generating an invoice; the app can't write while Excel has it open.

## Phase 1 (Vercel) vs phase 2

The app currently runs in **phase 1**: fill in the invoice, generate the PDF, share it on WhatsApp. Nothing is stored on the server,
so it works on Vercel. The invoice number is suggested from a counter kept in the browser (per device) and can be edited.

The dashboard, invoice history, filters, exports, saved customers and `data/invoices.xlsx` storage are **commented out** (they
need a writable disk, which Vercel doesn't have). To bring them back:

```bash
node scripts/phase2.mjs enable      # restore the commented-out pages and API routes
```

Then, in `components/create/CreateInvoice.tsx` and `components/create/InvoiceForm.tsx`, follow the `// PHASE2:` comments
(restore the `customers` prop and the next-number fetch). `node scripts/phase2.mjs disable` switches back to phase 1.

### Deploying to Vercel

Add these Environment Variables (Project → Settings → Environment Variables), then redeploy:

- `BUSINESS_JSON` — the contents of `config/business.json` on one line, e.g.
  `{"company":{"name":"KHO-GO Sports Wear","addressLines":["..."],"gstin":"...","state":"Tamil Nadu","stateCode":"33","jurisdiction":"Tiruchirappalli"},"bank":{"accountName":"...","bankName":"...","accountNo":"...","ifsc":"...","upiId":"..."}}`
- `UPI_QR_BASE64` — optional; the base64 text of `public/upi-qr.png` (`[Convert]::ToBase64String([IO.File]::ReadAllBytes("public\upi-qr.png"))` in PowerShell)

`scripts/prepare-config.mjs` writes these files before each build. Without `BUSINESS_JSON` the build still passes, but invoices show placeholder bank details.
