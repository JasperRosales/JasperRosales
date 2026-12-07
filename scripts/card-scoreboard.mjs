// Scoreboard card: GitHub rating chip, all-time ledger and contribution streaks.
import { C, card, chip, day, num, plural } from "./svg.mjs";

const W = 840;
const H = 214;

function ledger(rows, x0, x1, y0, gap) {
  return rows
    .map(([label, value], i) => {
      const y = y0 + i * gap;
      return `<text class="l" x="${x0}" y="${y}">${label}</text>
<text class="v" x="${x1}" y="${y}" text-anchor="end">${value}</text>
<line x1="${x0}" x2="${x1}" y1="${y + 9.5}" y2="${y + 9.5}" stroke="${C.line}" stroke-dasharray="1 3"/>`;
    })
    .join("\n");
}

const range = (s) => {
  if (!s.length) return "";
  return s.length === 1 ? day(s.end, true) : `${day(s.start)} to ${day(s.end, true)}`;
};

export function scoreboardCard(data, rating, streak) {
  const top = Math.max(1, Math.round(rating.percentile));
  const css = [
    `.h{font-size:13px;fill:${C.ivory3}}`,
    `.l{font-size:14px;fill:${C.ivory2}}`,
    `.v{font-size:15px;font-weight:600;fill:${C.ivory}}`,
    `.big{font-size:50px;fill:${C.goldHi}}`,
    `.unit{font-size:16px;fill:${C.ivory2}}`,
    `.cap{font-size:14px;fill:${C.ivory2}}`,
    `.sm{font-size:13px;fill:${C.ivory3}}`,
  ].join("");

  const since = new Date(data.createdAt).getUTCFullYear();
  const rows = [
    ["Commits", num(data.commits)],
    ["Pull requests", num(data.pullRequests)],
    ["Issues", num(data.issues)],
    ["Stars earned", num(data.stars)],
    ["Contributed to", plural(data.contributedTo, ["repository", "repositories"])],
  ];
  const cur = streak.current;
  const curNote = cur.length ? range(cur) : "Starts with your next contribution";

  const body = `${chip(122, 92, 60, {
    body: C.ink,
    insert: C.gold,
    ring: C.gold,
    text: C.goldHi,
    label: rating.level,
    size: rating.level.length > 1 ? 38 : 44,
  })}
<text class="cap" x="122" y="180" text-anchor="middle">GitHub rating</text>
<text class="sm" x="122" y="198" text-anchor="middle">Top ${top}% by the readme-stats formula</text>
<line x1="246" x2="246" y1="28" y2="${H - 28}" stroke="${C.line}"/>
<text class="h" x="272" y="40">All time, since ${since}</text>
${ledger(rows, 272, 548, 70, 29)}
<line x1="574" x2="574" y1="28" y2="${H - 28}" stroke="${C.line}"/>
<text class="h" x="600" y="40">Current streak</text>
<text x="600" y="96"><tspan class="d big">${num(cur.length)}</tspan><tspan class="unit" dx="8">${cur.length === 1 ? "day" : "days"}</tspan></text>
<text class="sm" x="600" y="120">${curNote}</text>
<text class="l" x="600" y="158">Longest: ${plural(streak.longest.length, ["day", "days"])}</text>
<text class="sm" x="600" y="177">${range(streak.longest)}</text>
<text class="l" x="600" y="200">${num(streak.total)} contributions in all</text>`;

  return card({
    width: W,
    height: H,
    title: `GitHub rating ${rating.level}, ${cur.length}-day streak`,
    desc: `${data.name}: rating ${rating.level} (top ${top}%), ${num(data.commits)} commits, ${num(data.pullRequests)} pull requests, ${num(data.stars)} stars. Current streak ${cur.length} days, longest ${streak.longest.length} days.`,
    css,
    body,
  });
}
