// Commit Breaker, the playable version. Physics live in world.js, shared with the README card.
import { createWorld, advance, launch, hold, monthLabels, bricksLeft, CELL, WIDTH } from "./world.js";

const H = 470;
const GRID_TOP = 46;
const PADDLE_Y = 440;
const START_SPEED = 360;
const MAX_SPEED = 600;
const KEY_SPEED = 640;
const LIVES = 3;
// Empty days are a faint lift of the felt, so they read the same anywhere on the lit table.
const LEVEL = ["rgba(243,236,217,0.07)", "#5f4a1b", "#8f6d27", "#c9a24b", "#f4dd98"];
const FLASH = "#fffaf0";
const BEST_KEY = "commit-breaker-best";

const $ = (id) => document.getElementById(id);
const canvas = $("board");
const ctx = canvas.getContext("2d");
const ui = {
  overlay: $("overlay"),
  message: $("message"),
  action: $("action"),
  broken: $("broken"),
  total: $("total"),
  lives: $("lives"),
  best: $("best"),
};
const fmt = new Intl.NumberFormat("en-US");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let data;
let world;
let months = [];
let state = "loading";
let lives = LIVES;
let broken = 0;
let best = Number(localStorage.getItem(BEST_KEY)) || 0;
let pointerX = null;
let particles = [];
let last = 0;
let felt;
const held = new Set();

/* ---------- state ---------- */

function reset() {
  world = createWorld({ weeks: data.weeks, gridTop: GRID_TOP, height: H, paddleY: PADDLE_Y, paddleWidth: 84, speed: START_SPEED });
  months = monthLabels(data.weeks, world.left);
  lives = LIVES;
  broken = 0;
  particles = [];
  updateHud();
}

function setState(next, message, button) {
  state = next;
  if (message) {
    ui.message.textContent = message;
    ui.action.textContent = button;
    ui.action.hidden = !button;
    ui.overlay.hidden = false;
  } else {
    ui.overlay.hidden = true;
  }
}

function serveBall() {
  if (state === "over" || state === "won") reset();
  launch(world, (Math.random() - 0.5) * 0.7);
  setState("playing");
  canvas.focus({ preventScroll: true });
}

function togglePause() {
  if (state === "playing") setState("paused", "Paused.", "Resume");
  else if (state === "paused") {
    setState("playing");
    canvas.focus({ preventScroll: true });
  }
}

function finish(won) {
  if (broken > best) {
    best = broken;
    localStorage.setItem(BEST_KEY, String(best));
  }
  updateHud();
  const total = fmt.format(data.total);
  if (won) {
    const spare = lives === 1 ? "1 life" : `${lives} lives`;
    setState("won", `You broke all ${total} contributions with ${spare} to spare.`, "Play again");
  } else {
    setState("over", `Game over. You broke ${fmt.format(broken)} of ${total} contributions.`, "Play again");
  }
  ui.action.focus({ preventScroll: true });
}

function onEvent(e) {
  if (e.type === "hit") {
    e.cell.flashUntil = performance.now() + 80;
    if (e.broken) {
      broken += e.cell.count;
      burst(e.cell);
      updateHud();
      if (bricksLeft(world) === 0) finish(true);
    }
  } else if (e.type === "paddle") {
    world.speed = Math.min(MAX_SPEED, world.speed + 5);
  } else if (e.type === "miss") {
    lives -= 1;
    updateHud();
    if (lives === 0) finish(false);
    else setState("serve", `Ball lost. ${lives === 1 ? "1 life" : `${lives} lives`} left.`, "Launch ball");
  }
}

function updateHud() {
  ui.broken.textContent = fmt.format(broken);
  ui.best.textContent = fmt.format(best);
  ui.lives.setAttribute("aria-label", `${lives} ${lives === 1 ? "life" : "lives"} left`);
  ui.lives.replaceChildren(
    ...Array.from({ length: LIVES }, (_, i) => {
      const chip = document.createElement("span");
      if (i >= lives) chip.className = "lost";
      return chip;
    }),
  );
}

/* ---------- input ---------- */

const toWorldX = (clientX) => {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / rect.width) * WIDTH;
};

canvas.addEventListener("pointermove", (e) => {
  pointerX = toWorldX(e.clientX);
});
canvas.addEventListener("pointerdown", (e) => {
  pointerX = toWorldX(e.clientX);
  if (state === "ready" || state === "serve") serveBall();
});
ui.action.addEventListener("click", () => {
  if (state === "paused") togglePause();
  else if (state !== "playing" && state !== "loading") serveBall();
});

const LEFT = new Set(["ArrowLeft", "a", "A"]);
const RIGHT = new Set(["ArrowRight", "d", "D"]);
addEventListener("keydown", (e) => {
  if (state === "loading") return;
  if (LEFT.has(e.key) || RIGHT.has(e.key)) {
    held.add(LEFT.has(e.key) ? "left" : "right");
    pointerX = null;
    e.preventDefault();
  } else if ((e.key === " " || e.key === "Enter") && e.target.tagName !== "BUTTON" && e.target.tagName !== "A") {
    if (state === "ready" || state === "serve") serveBall();
    e.preventDefault();
  } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
    togglePause();
  }
});
addEventListener("keyup", (e) => {
  if (LEFT.has(e.key)) held.delete("left");
  if (RIGHT.has(e.key)) held.delete("right");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "playing") togglePause();
});
addEventListener("blur", () => held.clear());

function movePaddle(dt) {
  const p = world.paddle;
  const dir = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
  if (dir) p.x += dir * KEY_SPEED * dt;
  else if (pointerX != null) p.x = pointerX;
  p.x = Math.max(p.w / 2 + 4, Math.min(WIDTH - p.w / 2 - 4, p.x));
}

/* ---------- drawing ---------- */

function burst(cell) {
  if (reducedMotion.matches) return;
  for (let i = 0; i < 6; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 90;
    particles.push({ x: cell.x + CELL / 2, y: cell.y + CELL / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, color: LEVEL[Math.max(1, cell.level)] });
  }
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(((rect.width * H) / WIDTH) * dpr);
  const s = canvas.width / WIDTH;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  felt = ctx.createRadialGradient(WIDTH / 2, H * 0.6, 40, WIDTH / 2, H * 0.6, WIDTH * 0.7);
  felt.addColorStop(0, "#0d5038");
  felt.addColorStop(1, "#062a1e");
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

function draw(now) {
  ctx.fillStyle = felt;
  ctx.fillRect(0, 0, WIDTH, H);

  ctx.fillStyle = "rgba(243,236,217,0.6)";
  ctx.font = '11px "CB Text", system-ui, sans-serif';
  for (const m of months) ctx.fillText(m.text, m.x, GRID_TOP - 11);

  for (const c of world.cells) {
    ctx.fillStyle = c.flashUntil > now ? FLASH : LEVEL[c.hp];
    roundRect(c.x, c.y, CELL, CELL, 2);
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.45);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;

  const { paddle: p, ball: b } = world;
  ctx.fillStyle = "#f3ecd9";
  roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2);
  ctx.fillStyle = FLASH;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
}

function frame(now) {
  const dt = Math.min(0.033, last ? (now - last) / 1000 : 0);
  last = now;
  if (state === "playing" || state === "ready" || state === "serve") movePaddle(dt);
  if (state === "playing") {
    for (const e of advance(world, dt)) {
      onEvent(e);
      if (state !== "playing") break;
    }
  } else if (state === "ready" || state === "serve") {
    hold(world);
  }
  particles = particles.filter((q) => (q.life -= dt) > 0);
  for (const q of particles) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
  }
  draw(now);
  requestAnimationFrame(frame);
}

/* ---------- start ---------- */

async function start() {
  try {
    const res = await fetch("data.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch {
    setState("loading", "The contribution graph didn’t load. Refresh the page to try again.");
    return;
  }
  $("who").textContent = data.name.split(" ")[0];
  $("back").href = `https://github.com/${data.login}`;
  ui.total.textContent = fmt.format(data.total);
  await document.fonts.load('11px "CB Text"').catch(() => {});
  reset();
  resize();
  new ResizeObserver(resize).observe(canvas);
  setState("ready", "Break a year of commits.", "Start game");
  requestAnimationFrame(frame);
}

start();
