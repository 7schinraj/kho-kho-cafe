import path from "node:path";
import { Font } from "@react-pdf/renderer";

const FONT_DIR = path.join(process.cwd(), "assets", "fonts");
const WEIGHTS = [400, 500, 600, 700] as const;

// Inter's "latin" file lacks ₹, so "latin-ext" is registered as a fallback family.
Font.register({
  family: "Inter",
  fonts: WEIGHTS.map((w) => ({ src: path.join(FONT_DIR, `inter-latin-${w}-normal.woff`), fontWeight: w })),
});
Font.register({
  family: "InterExt",
  fonts: WEIGHTS.map((w) => ({ src: path.join(FONT_DIR, `inter-latin-ext-${w}-normal.woff`), fontWeight: w })),
});
Font.registerHyphenationCallback((word) => [word]);

export const PDF_FONT_FAMILY = ["Inter", "InterExt"];
