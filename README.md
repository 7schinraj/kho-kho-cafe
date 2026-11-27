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
