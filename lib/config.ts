// Real company and bank details live in config/business.json, which is kept out of git.
// On a fresh clone, copy config/business.example.json to config/business.json and fill it in.
import business from "@/config/business.json";

export const COMPANY = business.company;

export const BANK = business.bank;

export const TAX = {
  cgstPercent: 9,
  sgstPercent: 9,
} as const;

export const INVOICE_PREFIX = "KG";

export const DEFAULT_PLACE_OF_SUPPLY = `${COMPANY.state} (${COMPANY.stateCode})`;

export const FOOTER = {
  thanks: "Thank you for your business.",
  terms: `Goods once sold will not be taken back. Subject to ${COMPANY.jurisdiction} jurisdiction. This is a computer generated invoice.`,
} as const;
