// Runs before `next dev` / `next build` (see package.json "predev" / "prebuild").
//
// config/business.json (company + bank/UPI details) and public/upi-qr.png are kept out of git, so on a fresh
// checkout such as Vercel they don't exist. This creates them from environment variables:
//
//   BUSINESS_JSON   the contents of config/business.json, as one line of JSON
//   UPI_QR_BASE64   the UPI QR image (PNG) as a base64 string (optional)
//
// Without BUSINESS_JSON it falls back to the placeholder example so the build still passes,
// and warns loudly because the invoices would then show placeholder bank details.
import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CONFIG = path.join(ROOT, "config", "business.json");
const EXAMPLE = path.join(ROOT, "config", "business.example.json");
const QR = path.join(ROOT, "public", "upi-qr.png");

const exists = (file) =>
  fs.access(file).then(
    () => true,
    () => false,
  );

if (await exists(CONFIG)) {
  console.log("[prepare-config] config/business.json found");
} else if (process.env.BUSINESS_JSON) {
  let parsed;
  try {
    parsed = JSON.parse(process.env.BUSINESS_JSON);
  } catch {
    console.error("[prepare-config] BUSINESS_JSON is not valid JSON");
    process.exit(1);
  }
  if (!parsed?.company?.name || !parsed?.company?.gstin || !parsed?.bank?.upiId) {
    console.error("[prepare-config] BUSINESS_JSON needs company.name, company.gstin and bank.upiId");
    process.exit(1);
  }
  await fs.writeFile(CONFIG, `${JSON.stringify(parsed, null, 2)}\n`);
  console.log("[prepare-config] wrote config/business.json from BUSINESS_JSON");
} else {
  await fs.copyFile(EXAMPLE, CONFIG);
  console.warn(
    "[prepare-config] WARNING: no config/business.json and no BUSINESS_JSON env var — using PLACEHOLDER company and bank details.",
  );
}

if (!(await exists(QR)) && process.env.UPI_QR_BASE64) {
  await fs.writeFile(QR, Buffer.from(process.env.UPI_QR_BASE64, "base64"));
  console.log("[prepare-config] wrote public/upi-qr.png from UPI_QR_BASE64");
}
