// Shared look for the profile cards: black, white and orange, with Figtree embedded.
import { readFileSync } from "node:fs";

export const C = {
  bg: "#000000",
  line: "#2a2a2a",
  track: "#1f1f1f",
  white: "#ffffff",
  white2: "rgba(255,255,255,0.74)",
  white3: "rgba(255,255,255,0.56)",
  orange: "#ff7a1a",
};

/** Contribution levels 0–4: an empty day is dark grey, busier days burn brighter orange. */
export const LEVEL = ["#1a1a1a", "#4a2309", "#8f420c", "#e0650f", "#ff9a45"];
export const FLASH = "#ffffff";

let fontCss;
/** The font travels inside each SVG: README images can't load anything else. */
export function fonts() {
  if (fontCss) return fontCss;
  const figtree = readFileSync(new URL("../assets/fonts/figtree.woff2", import.meta.url)).toString("base64");
  fontCss =
    `@font-face{font-family:"Figtree";font-weight:300 900;src:url(data:font/woff2;base64,${figtree}) format("woff2")}` +
    `text{font-family:"Figtree",system-ui,-apple-system,"Segoe UI",sans-serif;fill:${C.white};font-variant-numeric:tabular-nums}` +
    `.b{font-weight:800}`;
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
<rect width="${width}" height="${height}" rx="12" fill="${C.bg}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="11.5" fill="none" stroke="${C.line}"/>
${body}
</svg>
`;
}

const f = (n) => Math.round(n * 100) / 100;

/** A ring that fills clockwise from the top by fraction (0–1), with a label in the middle. */
export function gauge(cx, cy, r, fraction, label, size) {
  const len = 2 * Math.PI * r;
  const on = Math.max(0.001, Math.min(1, fraction)) * len;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.track}" stroke-width="9"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.orange}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${f(on)} ${f(len)}" transform="rotate(-90 ${cx} ${cy})"/>
<text class="b" x="${cx}" y="${cy}" dy="0.35em" text-anchor="middle" font-size="${size}">${esc(label)}</text>`;
}

/** A big contribution-graph cell: filled when earned, a dashed outline when not. */
export function tile(x, y, size, style, label) {
  if (!style) {
    return `<rect x="${x + 0.75}" y="${y + 0.75}" width="${size - 1.5}" height="${size - 1.5}" rx="10" fill="none" stroke="#3a3a3a" stroke-width="1.5" stroke-dasharray="4 4"/>
<text x="${x + size / 2}" y="${y + size / 2}" dy="0.35em" text-anchor="middle" font-size="11" style="fill:${C.white3}">none yet</text>`;
  }
  const fs = label.length > 2 ? 18 : label.length > 1 ? 21 : 25;
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="10" fill="${style.fill}"/>
<text class="b" x="${x + size / 2}" y="${y + size / 2}" dy="0.35em" text-anchor="middle" font-size="${fs}" style="fill:${style.text}">${esc(label)}</text>`;
}
