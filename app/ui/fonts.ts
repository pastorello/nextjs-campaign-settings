import { Cinzel, EB_Garamond } from "next/font/google";

/**
 * SPEC-035 §5.2. Cinzel is the display face (headings, buttons, table
 * headers); EB Garamond is the text face. Each also sets a CSS variable so
 * `global.css`'s `@theme` can expose them as `font-display` / `font-text`.
 */
export const displayFont = Cinzel({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-cinzel",
});

export const textFont = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
});
