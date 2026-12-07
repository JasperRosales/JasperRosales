// Commit Breaker physics. The README animation (scripts/card-breaker.mjs) and the
// playable page (site/game.js) both run on this module, so they behave the same.

export const WIDTH = 840;
export const PITCH = 15; // cell + gap, like GitHub's graph
export const CELL = 12;
export const MAX_ANGLE = Math.PI / 3; // steepest bounce off the paddle edge, from vertical

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** weeks: [[date, count, level], ...][] laid out like GitHub's graph: one column per week, Sunday on top. */
export function layoutGrid(weeks, top) {
  const left = Math.round((WIDTH - (weeks.length * PITCH - (PITCH - CELL))) / 2);
  const cells = [];
  weeks.forEach((week, col) => {
    for (const [date, count, level] of week) {
      const row = new Date(`${date}T00:00:00Z`).getUTCDay();
      cells.push({ date, count, level, hp: level, col, row, x: left + col * PITCH, y: top + row * PITCH });
    }
  });
  return { left, cells };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Month names over the first week of each month, dropping any that would collide. */
export function monthLabels(weeks, left) {
  const labels = [];
  let last = -1;
  weeks.forEach((week, col) => {
    const month = Number(week[0][0].slice(5, 7)) - 1;
    if (month !== last) {
      labels.push({ col, x: left + col * PITCH, text: MONTHS[month] });
      last = month;
    }
  });
  return labels.filter((l, i) => {
    const next = labels[i + 1];
    return (!next || next.col - l.col >= 3) && l.col <= weeks.length - 3;
  });
}

export function createWorld({ weeks, gridTop, height, paddleY, paddleWidth = 64, speed = 380, ballRadius = 4 }) {
  const { left, cells } = layoutGrid(weeks, gridTop);
  const world = {
    width: WIDTH,
    height,
    top: gridTop - 3,
    wallL: 4,
    wallR: WIDTH - 4,
    left,
    cells,
    bricks: cells.filter((c) => c.level > 0),
    paddle: { x: WIDTH / 2, y: paddleY, w: paddleWidth, h: 7 },
    ball: { x: WIDTH / 2, y: 0, vx: 0, vy: 0, r: ballRadius, held: true },
    speed,
    time: 0,
  };
  hold(world);
  return world;
}

/** Puts the ball back on the paddle. */
export function hold(world) {
  const { ball, paddle } = world;
  ball.held = true;
  ball.x = paddle.x;
  ball.y = paddle.y - paddle.h / 2 - ball.r - 0.5;
}

/** Fires the ball; angle is measured from straight up, positive to the right. */
export function launch(world, angle) {
  const a = clamp(angle, -MAX_ANGLE, MAX_ANGLE);
  world.ball.held = false;
  world.ball.vx = world.speed * Math.sin(a);
  world.ball.vy = -world.speed * Math.cos(a);
}

export const bricksLeft = (world) => world.bricks.reduce((n, c) => n + (c.hp > 0 ? 1 : 0), 0);

/** Advances by dt seconds in small sub-steps. Returns what happened, each event stamped with its time. */
export function advance(world, dt, maxStep = 1 / 480) {
  const events = [];
  let left = dt;
  while (left > 1e-9) {
    const h = Math.min(maxStep, left);
    left -= h;
    step(world, h, events);
  }
  return events;
}

function step(world, dt, events) {
  const { ball: b, paddle: p } = world;
  world.time += dt;
  if (b.held) {
    hold(world);
    return;
  }
  const px = b.x;
  const py = b.y;
  b.x += b.vx * dt;
  b.y += b.vy * dt;

  if (b.x - b.r < world.wallL) {
    b.x = world.wallL + b.r;
    b.vx = Math.abs(b.vx);
    events.push({ type: "wall", t: world.time });
  } else if (b.x + b.r > world.wallR) {
    b.x = world.wallR - b.r;
    b.vx = -Math.abs(b.vx);
    events.push({ type: "wall", t: world.time });
  }
  if (b.y - b.r < world.top) {
    b.y = world.top + b.r;
    b.vy = Math.abs(b.vy);
    events.push({ type: "wall", t: world.time });
  }

  for (const c of world.bricks) {
    if (c.hp <= 0) continue;
    const nx = clamp(b.x, c.x, c.x + CELL);
    const ny = clamp(b.y, c.y, c.y + CELL);
    if ((b.x - nx) ** 2 + (b.y - ny) ** 2 > b.r * b.r) continue;
    // Bounce off whichever face the ball is least deep into, away from the brick's centre.
    const overlapX = Math.min(b.x + b.r - c.x, c.x + CELL - (b.x - b.r));
    const overlapY = Math.min(b.y + b.r - c.y, c.y + CELL - (b.y - b.r));
    if (overlapX < overlapY) b.vx = b.x < c.x + CELL / 2 ? -Math.abs(b.vx) : Math.abs(b.vx);
    else b.vy = b.y < c.y + CELL / 2 ? -Math.abs(b.vy) : Math.abs(b.vy);
    b.x = px;
    b.y = py;
    c.hp -= 1;
    events.push({ type: "hit", t: world.time, cell: c, broken: c.hp === 0 });
    break;
  }

  const top = p.y - p.h / 2;
  if (b.vy > 0 && py + b.r <= top + 0.01 && b.y + b.r >= top && Math.abs(b.x - p.x) <= p.w / 2 + b.r) {
    const rel = clamp((b.x - p.x) / (p.w / 2), -1, 1);
    const a = rel * MAX_ANGLE;
    b.vx = world.speed * Math.sin(a);
    b.vy = -world.speed * Math.cos(a);
    b.y = top - b.r;
    events.push({ type: "paddle", t: world.time, rel });
  }

  if (b.y - b.r > world.height) {
    events.push({ type: "miss", t: world.time });
    hold(world);
  }
}
