// Trophy rack: each trophy is a big contribution-graph cell that heats up with its tier,
// from dark orange (C) to white-hot (SSS).
import { C, LEVEL, card, tile, num, plural } from "./svg.mjs";
import { TIERS } from "./metrics.mjs";

const W = 840;
const COLS = 4;
const ROW = 92;
const TOP = 24;
const SIZE = 60;

const HEAT = {
  C: { fill: LEVEL[1], text: "#ffb27a" },
  B: { fill: LEVEL[2], text: C.white },
  A: { fill: LEVEL[3], text: C.white },
  S: { fill: LEVEL[4], text: "#000" },
  SS: { fill: "#ffc999", text: "#000" },
  SSS: { fill: C.white, text: "#000" },
};

export function trophiesCard(list) {
  const rows = Math.ceil(list.length / COLS);
  const H = TOP * 2 + rows * ROW - (ROW - SIZE);
  const colW = (W - 40) / COLS;
  const css = [
    `.n{font-size:15px;font-weight:700}`,
    `.v{font-size:14px;fill:${C.white2}}`,
    `.x{font-size:12.5px;fill:${C.white3}}`,
  ].join("");

  const body = list
    .map((t, i) => {
      const x = 20 + (i % COLS) * colW + 8;
      const y = TOP + Math.floor(i / COLS) * ROW;
      const tier = TIERS[t.tier];
      const tx = x + SIZE + 14;
      const cy = y + SIZE / 2;
      const next = t.next == null ? "Top tier" : `Next tier at ${num(t.next)}`;
      return `${tile(x, y, SIZE, tier && HEAT[tier], tier)}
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
