// Reads public profile numbers and contribution calendars from GitHub's GraphQL API.

const API = "https://api.github.com/graphql";
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

async function gql(token, query, variables) {
  const res = await fetch(API, {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-cards" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub API answered ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
  return json.data;
}

const PROFILE = `query($login: String!, $cursor: String) {
  user(login: $login) {
    login name createdAt
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    repositoriesContributedTo(contributionTypes: [COMMIT, PULL_REQUEST, ISSUE, PULL_REQUEST_REVIEW]) { totalCount }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100, after: $cursor) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes { stargazerCount primaryLanguage { name } }
    }
    contributionsCollection { contributionYears }
  }
}`;

const CALENDAR = `contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } }`;

const YEAR = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions restrictedContributionsCount totalPullRequestReviewContributions
      ${CALENDAR}
    }
  }
}`;

const LAST_YEAR = `query($login: String!) { user(login: $login) { contributionsCollection { ${CALENDAR} } } }`;

/** Everything the cards and the game need, in one plain object. */
export async function fetchProfile(token, login) {
  let user;
  let cursor = null;
  const repos = [];
  do {
    const data = await gql(token, PROFILE, { login, cursor });
    if (!data.user) throw new Error(`No GitHub user called ${login}`);
    user ??= data.user;
    const page = data.user.repositories;
    repos.push(...page.nodes);
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);

  const now = new Date();
  const days = new Map();
  let commits = 0;
  let reviews = 0;
  for (const year of user.contributionsCollection.contributionYears) {
    const end = new Date(`${year}-12-31T23:59:59Z`);
    const { contributionsCollection: c } = (
      await gql(token, YEAR, { login, from: `${year}-01-01T00:00:00Z`, to: (end > now ? now : end).toISOString() })
    ).user;
    commits += c.totalCommitContributions + c.restrictedContributionsCount;
    reviews += c.totalPullRequestReviewContributions;
    for (const w of c.contributionCalendar.weeks) {
      for (const d of w.contributionDays) days.set(d.date, d.contributionCount);
    }
  }

  const last = (await gql(token, LAST_YEAR, { login })).user.contributionsCollection.contributionCalendar;
  const weeks = last.weeks.map((w) =>
    w.contributionDays.map((d) => [d.date, d.contributionCount, LEVELS[d.contributionLevel] ?? 0]),
  );
  const today = weeks.at(-1).at(-1)[0];

  return {
    login: user.login,
    name: user.name || user.login,
    createdAt: user.createdAt,
    generatedAt: now.toISOString(),
    followers: user.followers.totalCount,
    pullRequests: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    contributedTo: user.repositoriesContributedTo.totalCount,
    repositories: repos.length,
    stars: repos.reduce((n, r) => n + r.stargazerCount, 0),
    languages: new Set(repos.map((r) => r.primaryLanguage?.name).filter(Boolean)).size,
    commits,
    reviews,
    days: [...days].filter(([d]) => d <= today).sort(([a], [b]) => (a < b ? -1 : 1)),
    lastYear: { total: last.totalContributions, weeks },
  };
}
