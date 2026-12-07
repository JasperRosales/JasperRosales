// Trophy rack: one casino chip per trophy, its colour rising with the tier like chip values do.
import { C, card, chip, emptyChip, num, plural } from "./svg.mjs";
import { TIERS } from "./metrics.mjs";

const W = 840;
const COLS = 4;
const ROW = 92;
const TOP = 26;
const R = 31;

const CHIPS = {
  C: { body: "#ebe2cb", insert: C.goldLo, ring: C.goldLo, text: C.ink },
  B: { body: C.red, insert: "#f7f1e2", ring: "#f7f1e2", text: "#f7f1e2" },
  A: { body: "#1d4f91", insert: "#f7f1e2", ring: "#f7f1e2", text: "#f7f1e2" },
  S: { body: C.ink, insert: C.gold, ring: C.gold, text: C.goldHi },
  SS: { body: "#5a2a82", insert: C.goldHi, ring: C.goldHi, text: "#f7f1e2" },
  SSS: { body: C.gold, insert: C.ink, ring: C.ink, text: C.ink },
};

export function trophiesCard(list) {
  const rows = Math.ceil(list.length / COLS);
  const H = TOP * 2 + rows * ROW - 10;
  const colW = (W - 40) / COLS;
  const css = [
    `.n{font-size:15px;font-weight:600;fill:${C.ivory}}`,
    `.v{font-size:14px;fill:${C.ivory2}}`,
    `.x{font-size:12.5px;fill:${C.ivory3}}`,
  ].join("");

  const body = list
    .map((t, i) => {
      const cx = 20 + (i % COLS) * colW + R + 8;
      const cy = TOP + Math.floor(i / COLS) * ROW + R;
      const tier = TIERS[t.tier];
      const badge = tier ? chip(cx, cy, R, { ...CHIPS[tier], label: tier, size: tier.length > 2 ? 17 : tier.length > 1 ? 21 : 25 }) : emptyChip(cx, cy, R);
      const tx = cx + R + 14;
      const next = t.next == null ? "Top tier" : `Next tier at ${num(t.next)}`;
      return `${badge}
<text class="n" x="${tx}" y="${cy - 12}">${t.name}</text>
<text class="v" x="${tx}" y="${cy + 7}">${plural(t.value, t.unit)}</text>
<text class="x" x="${tx}" y="${cy + 25}">${next}</text>`;
    })
    .join("\n");

  const earned = list.filter((t) => t.tier >= 0);
  return card({
    width: W,
    height: H,
    title: "GitHub trophies",
    desc: earned.map((t) => `${t.name}: tier ${TIERS[t.tier]} (${plural(t.value, t.unit)})`).join(". "),
    css,
    body,
  });
}
