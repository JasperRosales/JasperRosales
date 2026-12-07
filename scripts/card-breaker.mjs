// The README's Commit Breaker card: a computer-played round on the real contribution graph,
// recorded from the same physics as the playable page and replayed with CSS animation.
import { createWorld, advance, launch, monthLabels, bricksLeft, CELL, MAX_ANGLE } from "../site/world.js";
import { C, LEVEL, FLASH, card, num } from "./svg.mjs";

const W = 840;
const H = 320;
const GRID_TOP = 78;
const PADDLE_Y = 280;
const SERVE = 0.6; // ball waits on the paddle
const PLAY = 42; // seconds of play before the loop starts over
const HOLD = 1.4;
const FADE = 0.8;
const FLASH_FOR = 0.07;
const STEP = 1 / 480;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);

/** Angle from the paddle towards a random brick that is still standing. */
function aim(world, x, random) {
  const standing = world.bricks.filter((c) => c.hp > 0);
  if (!standing.length) return 0;
  const target = standing[Math.floor(random() * standing.length)];
  const top = world.paddle.y - world.paddle.h / 2;
  const a = Math.atan2(target.x + CELL / 2 - x, top - (target.y + CELL / 2));
  return Math.max(-0.9, Math.min(0.9, a / MAX_ANGLE)) * MAX_ANGLE;
}

export function simulate(weeks, seed) {
  const world = createWorld({ weeks, gridTop: GRID_TOP, height: H, paddleY: PADDLE_Y, paddleWidth: 60, speed: 430 });
  const { ball, paddle } = world;
  const random = rng(seed);
  const ballKeys = [];
  const paddleKeys = [[0, paddle.x]];
  const hits = new Map();
  const mark = () => ballKeys.push([world.time, ball.x, ball.y]);

  mark();
  advance(world, SERVE);
  mark();
  launch(world, aim(world, ball.x, random));
  const top = paddle.y - paddle.h / 2;
  while (world.time < SERVE + PLAY && bricksLeft(world) > 0) {
    // About to reach the paddle: slide it so the bounce heads for a standing brick.
    if (ball.vy > 0 && ball.y + ball.r <= top && ball.y + ball.r + ball.vy * STEP >= top) {
      const rel = aim(world, ball.x, random) / MAX_ANGLE;
      const half = paddle.w / 2;
      paddle.x = Math.max(half + 4, Math.min(W - half - 4, ball.x - rel * half));
    }
    const events = advance(world, STEP, STEP);
    for (const e of events) {
      if (e.type === "hit") {
        if (!hits.has(e.cell)) hits.set(e.cell, []);
        hits.get(e.cell).push([e.t, e.cell.hp]);
      } else if (e.type === "paddle") paddleKeys.push([e.t, paddle.x]);
      else if (e.type === "miss") launch(world, aim(world, ball.x, random));
    }
    if (events.length) mark();
  }
  mark();
  return { world, ballKeys, paddleKeys, hits, end: world.time };
}

const r1 = (n) => Math.round(n * 10) / 10;

/** Keyframes with each percentage used once (the later key wins), always ending at 100%. */
function keyframes(name, keys, total, render) {
  const seen = new Map();
  for (const [t, ...v] of keys) seen.set(((t / total) * 100).toFixed(3), render(...v));
  const last = [...seen.values()].at(-1);
  seen.set("100.000", last);
  return `@keyframes ${name}{${[...seen].map(([p, css]) => `${+p}%{${css}}`).join("")}}`;
}

export function breakerCard(data) {
  const { weeks, total } = data.lastYear;
  const sim = simulate(weeks, hash(weeks.at(-1).at(-1)[0]));
  const T = sim.end + HOLD + FADE;
  const pct = (t) => +((t / T) * 100).toFixed(3);

  const css = [
    `.a{animation-duration:${T.toFixed(2)}s;animation-iteration-count:infinite}`,
    `.c{animation-timing-function:step-end}`,
    `.ball{transform:translate(${r1(sim.ballKeys[0][1])}px,${r1(sim.ballKeys[0][2])}px);animation-name:ball;animation-timing-function:linear}`,
    `.paddle{transform:translate(${r1(sim.paddleKeys[0][1])}px,0);animation-name:paddle;animation-timing-function:linear}`,
    `.veil{opacity:0;animation-name:veil;animation-timing-function:linear}`,
    `.m{font-size:11px;fill:${C.ivory3}}`,
    `.t{font-size:23px;fill:${C.goldHi}}`,
    `.s{font-size:13px;fill:${C.ivory2}}`,
    `.f{font-size:12px;fill:${C.ivory3}}`,
    keyframes("ball", sim.ballKeys, T, (x, y) => `transform:translate(${r1(x)}px,${r1(y)}px)`),
    keyframes("paddle", sim.paddleKeys, T, (x) => `transform:translate(${r1(x)}px,0)`),
    `@keyframes veil{0%{opacity:1}${pct(0.45)}%{opacity:0}${pct(sim.end + HOLD)}%{opacity:0}100%{opacity:1}}`,
  ];

  let n = 0;
  const cells = sim.world.cells
    .map((c) => {
      const base = `x="${c.x}" y="${c.y}" width="${CELL}" height="${CELL}" rx="2"`;
      const hits = sim.hits.get(c);
      if (!hits) return `<rect ${base} fill="${LEVEL[c.level]}"/>`;
      const id = `k${(n += 1)}`;
      const steps = [`0%{fill:${LEVEL[c.level]}}`];
      for (const [t, hp] of hits) steps.push(`${pct(t)}%{fill:${FLASH}}`, `${pct(t + FLASH_FOR)}%{fill:${LEVEL[hp]}}`);
      steps.push(`100%{fill:${LEVEL[hits.at(-1)[1]]}}`);
      css.push(`@keyframes ${id}{${steps.join("")}}`);
      return `<rect class="a c" style="animation-name:${id}" ${base} fill="${LEVEL[c.level]}"/>`;
    })
    .join("\n");

  css.push("@media (prefers-reduced-motion:reduce){.a{animation:none!important}}");

  const months = monthLabels(weeks, sim.world.left)
    .map((m) => `<text class="m" x="${m.x}" y="${GRID_TOP - 9}">${m.text}</text>`)
    .join("");
  const half = sim.world.paddle.w / 2;
  const body = `<text class="d t" x="24" y="42">Commit Breaker</text>
<text class="s" x="${W - 42}" y="40" text-anchor="end">Click to play</text>
<path d="M${W - 34} 30.5 L${W - 24} 36 L${W - 34} 41.5 Z" fill="${C.gold}"/>
${months}
${cells}
<rect class="a paddle" x="${-half}" y="${PADDLE_Y - 3.5}" width="${half * 2}" height="7" rx="3.5" fill="${C.ivory}"/>
<circle class="a ball" r="4" fill="${FLASH}"/>
<text class="f" x="24" y="${H - 14}">${num(total)} contributions in the last year, one brick per day</text>
<rect class="a veil" x="1" y="56" width="${W - 2}" height="${H - 57}" fill="${C.table}"/>`;

  return card({
    width: W,
    height: H,
    title: "Commit Breaker",
    desc: `A brick-breaker game playing itself on ${data.name}'s contribution graph: ${num(total)} contributions in the last year. Click to play it.`,
    css: css.join("\n"),
    body,
  });
}
