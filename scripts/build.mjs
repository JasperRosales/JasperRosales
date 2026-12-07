// Builds the GitHub Pages site: the three README cards, the game page and its data.
// Run: GITHUB_TOKEN=... node scripts/build.mjs          (fetch fresh numbers)
//      node scripts/build.mjs --data .cache/profile.json  (reuse the last fetch)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fetchProfile } from "./github.mjs";
import { rating, streaks, trophies } from "./metrics.mjs";
import { breakerCard } from "./card-breaker.mjs";
import { scoreboardCard } from "./card-scoreboard.mjs";
import { trophiesCard } from "./card-trophies.mjs";

const root = new URL("../", import.meta.url);
const out = new URL("_site/", root);
const cache = new URL(".cache/profile.json", root);
const login = process.env.PROFILE_LOGIN || "JasperRosales";

const flag = process.argv.indexOf("--data");
let data;
if (flag > 0) {
  data = JSON.parse(readFileSync(process.argv[flag + 1], "utf8"));
} else {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("Set GITHUB_TOKEN, or pass --data <profile.json> to reuse a saved fetch.");
  data = await fetchProfile(token, login);
  mkdirSync(new URL(".cache/", root), { recursive: true });
  writeFileSync(cache, JSON.stringify(data));
}

const rate = rating(data);
const streak = streaks(data.days);
const rack = trophies({ ...data, longestStreak: streak.longest.length });

rmSync(out, { recursive: true, force: true });
cpSync(new URL("site/", root), out, { recursive: true });
cpSync(new URL("assets/fonts/", root), new URL("fonts/", out), { recursive: true });
mkdirSync(new URL("cards/", out), { recursive: true });

const write = (name, text) => {
  writeFileSync(new URL(name, out), text);
  console.log(`${name.padEnd(22)} ${(Buffer.byteLength(text) / 1024).toFixed(1)} KB`);
};
write("cards/breaker.svg", breakerCard(data));
write("cards/scoreboard.svg", scoreboardCard(data, rate, streak));
write("cards/trophies.svg", trophiesCard(rack));
write(
  "data.json",
  JSON.stringify({ login: data.login, name: data.name, generatedAt: data.generatedAt, ...data.lastYear }),
);

console.log(
  `rating ${rate.level} (top ${rate.percentile.toFixed(1)}%), streak ${streak.current.length} / longest ${streak.longest.length}, ` +
    rack.map((t) => `${t.key}=${t.value}:${t.tier}`).join(" "),
);
