// Shared look for the profile cards: the felt-and-gold palette of the portfolio, embedded fonts, chips.
import { readFileSync } from "node:fs";

export const C = {
  table: "#062a1e",
  felt: "#0b4732",
  line: "#15684a",
  gold: "#d8b45a",
  goldHi: "#f4dd98",
  goldLo: "#8c6a22",
  ivory: "#f3ecd9",
  ivory2: "rgba(243,236,217,0.78)",
  ivory3: "rgba(243,236,217,0.6)",
  ink: "#15110d",
  red: "#b3202a",
};

/** Contribution levels 0–4 as gold on felt: an empty day is a slightly lighter patch of felt. */
export const LEVEL = ["#0e3d2c", "#5f4a1b", "#8f6d27", "#c9a24b", "#f4dd98"];
export const FLASH = "#fffaf0";

const font = (file) => readFileSync(new URL(`../assets/fonts/${file}`, import.meta.url)).toString("base64");

let fontCss;
/** Fonts travel inside each SVG: README images can't load anything else. */
export function fonts() {
  fontCss ??=
    `@font-face{font-family:"CB Display";font-weight:700;src:url(data:font/woff2;base64,${font("cb-display-700.woff2")}) format("woff2")}` +
    `@font-face{font-family:"CB Text";font-weight:300 900;src:url(data:font/woff2;base64,${font("cb-text.woff2")}) format("woff2")}` +
    `text{font-family:"CB Text",system-ui,-apple-system,"Segoe UI",sans-serif;fill:${C.ivory};font-variant-numeric:lining-nums tabular-nums}` +
    `.d{font-family:"CB Display",Georgia,serif;font-weight:700}`;
  return fontCss;
}

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

const numbers = new Intl.NumberFormat("en-US");
export const num = (n) => numbers.format(n);
export const plural = (n, [one, many]) => `${num(n)} ${n === 1 ? one : many}`;

/** "2026-12-01" → "Dec 1", or "Dec 1, 2025" when withYear. */
export function day(iso, withYear = false) {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC", ...(withYear && { year: "numeric" }) });
}

export function card({ width, height, title, desc, css = "", body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>
<style>${fonts()}${css}</style>
<rect width="${width}" height="${height}" rx="12" fill="${C.table}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="11.5" fill="none" stroke="${C.line}" stroke-opacity="0.7"/>
${body}
</svg>
`;
}

const f = (n) => Math.round(n * 100) / 100;

/** A casino chip: body colour, eight edge inserts, a dashed inner ring and a label in the middle. */
export function chip(cx, cy, r, { body, insert, ring, text, label, size }) {
  const inserts = Array.from(
    { length: 8 },
    (_, i) =>
      `<rect x="${f(cx - r * 0.13)}" y="${f(cy - r)}" width="${f(r * 0.26)}" height="${f(r * 0.2)}" rx="1" fill="${insert}" transform="rotate(${i * 45 + 22.5} ${cx} ${cy})"/>`,
  ).join("");
  return `<g>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="${body}"/>${inserts}
<circle cx="${cx}" cy="${cy}" r="${f(r * 0.7)}" fill="${body}" stroke="${ring}" stroke-width="1.25" stroke-dasharray="2.5 2.5"/>
<circle cx="${cx}" cy="${cy}" r="${r - 0.5}" fill="none" stroke="#000" stroke-opacity="0.35"/>
<text class="d" x="${cx}" y="${cy}" dy="0.36em" text-anchor="middle" font-size="${size}" style="fill:${text}">${esc(label)}</text>
</g>`;
}

/** An unearned chip: just a dashed outline. */
export function emptyChip(cx, cy, r) {
  return `<circle cx="${cx}" cy="${cy}" r="${r - 1}" fill="none" stroke="${C.line}" stroke-width="1.5" stroke-dasharray="4 4"/>
<text x="${cx}" y="${cy}" dy="0.36em" text-anchor="middle" font-size="11" style="fill:${C.ivory3}">none yet</text>`;
}
