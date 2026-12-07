// Rating, streaks and trophy tiers, worked out from the numbers github.mjs fetched.

const expCdf = (x) => 1 - 2 ** -x;
const logNormCdf = (x) => x / (1 + x);

const RATING_LEVELS = [
  [1, "S"], [12.5, "A+"], [25, "A"], [37.5, "A-"], [50, "B+"], [62.5, "B"], [75, "B-"], [87.5, "C+"], [100, "C"],
];

/**
 * The weighting github-readme-stats publishes for its rank (medians and weights per stat),
 * counting all-time commits. percentile is "top N%": lower is better.
 */
export function rating({ commits, pullRequests, issues, reviews, stars, followers }) {
  const parts = [
    [2, expCdf(commits / 1000)],
    [3, expCdf(pullRequests / 50)],
    [1, expCdf(issues / 25)],
    [1, expCdf(reviews / 2)],
    [4, logNormCdf(stars / 50)],
    [1, logNormCdf(followers / 10)],
  ];
  const weight = parts.reduce((n, [w]) => n + w, 0);
  const score = parts.reduce((n, [w, v]) => n + w * v, 0) / weight;
  const percentile = (1 - score) * 100;
  const level = RATING_LEVELS.find(([top]) => percentile <= top)[1];
  return { level, percentile };
}

/** days: [[date, count]] sorted and gap-free. Today may still be empty without breaking the streak. */
export function streaks(days) {
  let longest = { length: 0 };
  let run = null;
  for (const [date, count] of days) {
    if (count > 0) {
      run = run ? { start: run.start, end: date, length: run.length + 1 } : { start: date, end: date, length: 1 };
      if (run.length > longest.length) longest = run;
    } else run = null;
  }
  let i = days.length - 1;
  if (i >= 0 && days[i][1] === 0) i -= 1;
  const current = { length: 0, end: days[i]?.[0] };
  while (i >= 0 && days[i][1] > 0) {
    current.length += 1;
    current.start = days[i][0];
    i -= 1;
  }
  const total = days.reduce((n, [, c]) => n + c, 0);
  return { current, longest, total, since: days[0]?.[0] };
}

export const TIERS = ["C", "B", "A", "S", "SS", "SSS"];

const TROPHIES = [
  { key: "commits", name: "Commits", unit: ["commit", "commits"], at: [10, 100, 500, 1000, 5000, 10000] },
  { key: "pullRequests", name: "Pull requests", unit: ["pull request", "pull requests"], at: [1, 10, 50, 100, 500, 1000] },
  { key: "issues", name: "Issues", unit: ["issue", "issues"], at: [1, 5, 10, 25, 100, 250] },
  { key: "stars", name: "Stars", unit: ["star", "stars"], at: [1, 10, 25, 100, 500, 1000] },
  { key: "followers", name: "Followers", unit: ["follower", "followers"], at: [1, 5, 10, 50, 100, 500] },
  { key: "repositories", name: "Repositories", unit: ["repository", "repositories"], at: [1, 10, 25, 50, 100, 200] },
  { key: "longestStreak", name: "Longest streak", unit: ["day", "days"], at: [3, 7, 14, 30, 100, 365] },
  { key: "languages", name: "Languages", unit: ["language", "languages"], at: [1, 3, 5, 8, 12, 16] },
];

/** One entry per trophy: tier is -1 until the first threshold is reached. */
export function trophies(values) {
  return TROPHIES.map((t) => {
    const value = values[t.key];
    const tier = t.at.filter((n) => value >= n).length - 1;
    return { ...t, value, tier, next: t.at[tier + 1] ?? null };
  });
}
