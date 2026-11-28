// Runs before `next dev` / `next build` (see package.json "predev" / "prebuild").
//
// config/business.json (company + bank/UPI details) and public/upi-qr.png are kept out of git, so on a fresh
// checkout such as Vercel they don't exist. This creates them from environment variables:
//
//   BUSINESS_JSON   the contents of config/business.json, as JSON
//   UPI_QR_BASE64   the UPI QR image (PNG) as a base64 string (optional)
//
// Values pasted into Vercel's form often carry the quotes from a .env file ('{"company":...}'), or arrive as
// JSON escaped inside a string. Both are accepted. Without BUSINESS_JSON it falls back to the placeholder
// example so the build still passes, and warns loudly because invoices would then show placeholder bank details.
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

const isQuoted = (v) => v.length >= 2 && ((v.startsWith("'") && v.endsWith("'")) || (v.startsWith('"') && v.endsWith('"')));
const unquote = (v) => (isQuoted(v) ? v.slice(1, -1).trim() : v);

function tryJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function parseBusinessJson(raw) {
  const text = raw.trim().replace(/^﻿/, "");
  const candidates = [text, unquote(text), unquote(text).replace(/\\"/g, '"')];
  for (const candidate of candidates) {
    let value = tryJson(candidate);
    if (typeof value === "string") value = tryJson(value); // JSON that was itself stored as a JSON string
    if (value && typeof value === "object") return value;
  }
  return undefined;
}

// Never print the value itself (it holds bank details): only its shape.
function describe(raw) {
  const text = raw.trim();
  return `length ${text.length}, starts with ${JSON.stringify(text.slice(0, 1))}, ends with ${JSON.stringify(text.slice(-1))}`;
}

if (await exists(CONFIG)) {
  console.log("[prepare-config] config/business.json found");
} else if (process.env.BUSINESS_JSON) {
  const parsed = parseBusinessJson(process.env.BUSINESS_JSON);
  if (!parsed) {
    console.error(`[prepare-config] BUSINESS_JSON is not valid JSON (${describe(process.env.BUSINESS_JSON)}).`);
    console.error('[prepare-config] It must start with { and end with }. Paste the value without extra quotes, e.g. {"company":{...},"bank":{...}}');
    process.exit(1);
  }
  if (!parsed.company?.name || !parsed.company?.gstin || !parsed.bank?.upiId) {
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
  const base64 = unquote(process.env.UPI_QR_BASE64.trim())
    .replace(/^data:image\/\w+;base64,/, "")
    .replace(/\s+/g, "");
  const image = Buffer.from(base64, "base64");
  const isPng = image.length > 8 && image.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  if (isPng) {
    await fs.writeFile(QR, image);
    console.log("[prepare-config] wrote public/upi-qr.png from UPI_QR_BASE64");
  } else {
    console.warn(`[prepare-config] WARNING: UPI_QR_BASE64 is not a PNG image (${describe(process.env.UPI_QR_BASE64)}) — invoices will have no QR code.`);
  }
}
