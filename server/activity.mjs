const DAY = 86400000;
const nonnegative = (x) => Number.isSafeInteger(x) && x >= 0;

export function dailyCalendar(entries, now = Date.now()) {
  const pairs = entries.filter(
    ([date, count]) => Number.isFinite(Date.parse(date)) && nonnegative(count),
  );
  if (!pairs.length) return [];
  const today = Math.floor(now / DAY) * DAY;
  const first = Math.max(
    today - 83 * DAY,
    Math.min(...pairs.map(([date]) => Math.floor(Date.parse(date) / DAY) * DAY)),
  );
  const map = new Map();
  for (const [date, count] of pairs) {
    const key = new Date(date).toISOString().slice(0, 10);
    map.set(key, (map.get(key) || 0) + count);
  }
  const days = [];
  for (let time = first; time <= today; time += DAY) {
    const date = new Date(time).toISOString().slice(0, 10);
    days.push({ date, count: map.get(date) || 0 });
  }
  return days;
}

export async function githubActivity(username, fetchJson) {
  const base = 'https://api.github.com/users/' + encodeURIComponent(username);
  const options = {
    headers: { 'User-Agent': 'Gowtham-Portfolio', Accept: 'application/vnd.github+json' },
  };
  const [user, repositories, events] = await Promise.allSettled([
    fetchJson(base, options, 8000),
    fetchJson(base + '/repos?per_page=100&sort=updated&type=owner', options, 8000),
    fetchJson(base + '/events/public?per_page=100', options, 8000),
  ]);
  if (user.status !== 'fulfilled' || !nonnegative(user.value.public_repos))
    throw Error('No public profile data');
  const repos =
    repositories.status === 'fulfilled' && Array.isArray(repositories.value)
      ? repositories.value.filter((r) => !r.fork && typeof r.name === 'string')
      : [];
  const activity =
    events.status === 'fulfilled' && Array.isArray(events.value)
      ? events.value.filter(
          (x) =>
            x.public !== false &&
            typeof x.repo?.name === 'string' &&
            x.repo.name.split('/').length === 2 &&
            Number.isFinite(Date.parse(x.created_at)),
        )
      : [];
  const languages = new Map();
  for (const repo of repos)
    if (typeof repo.language === 'string')
      languages.set(repo.language, (languages.get(repo.language) || 0) + 1);
  const verbs = {
    PushEvent: 'Pushed to',
    CreateEvent: 'Created in',
    PullRequestEvent: 'Pull request in',
    IssuesEvent: 'Issue activity in',
    ReleaseEvent: 'Released in',
    ForkEvent: 'Forked',
    WatchEvent: 'Starred',
  };
  return {
    available: true,
    fetchedAt: new Date().toISOString(),
    metrics: [
      { label: 'Public repositories', value: user.value.public_repos },
      { label: 'Followers', value: user.value.followers },
      { label: 'Public gists', value: user.value.public_gists },
    ].filter((x) => nonnegative(x.value)),
    languages: [...languages]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count })),
    repositories: repos.slice(0, 3).map((r) => ({
      name: r.name,
      url: 'https://github.com/' + encodeURIComponent(username) + '/' + encodeURIComponent(r.name),
    })),
    recentActivity: activity.slice(0, 3).map((event) => ({
      label: verbs[event.type] || 'Public activity in',
      repo: event.repo.name,
      url: 'https://github.com/' + event.repo.name.split('/').map(encodeURIComponent).join('/'),
      date: event.created_at,
    })),
    calendar: dailyCalendar(activity.map((x) => [x.created_at, 1])),
    calendarKind: 'public-events',
    languageScope: 'Up to 100 recently updated, non-fork public repositories',
  };
}

export async function leetcodeActivity(username, fetchJson) {
  const request = (calendar) =>
    fetchJson(
      'https://leetcode.com/graphql',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Gowtham-Portfolio' },
        body: JSON.stringify({
          query: `query Profile($username: String!) { matchedUser(username: $username) { submitStatsGlobal { acSubmissionNum { difficulty count } } ${calendar ? 'submissionCalendar' : ''} } }`,
          variables: { username },
        }),
      },
      5000,
    );
  let result = await request(true);
  if (result.errors) result = await request(false);
  const user = result.data?.matchedUser;
  const counts = user?.submitStatsGlobal?.acSubmissionNum;
  if (!Array.isArray(counts) || !counts.some((x) => x.difficulty === 'All' && nonnegative(x.count)))
    throw Error('No public statistics');
  let calendar = [];
  try {
    const raw = JSON.parse(user.submissionCalendar || '{}');
    calendar = dailyCalendar(
      Object.entries(raw)
        .filter(([time, count]) => Number.isFinite(Number(time)) && nonnegative(count))
        .map(([time, count]) => [new Date(Number(time) * 1000).toISOString(), count]),
    );
  } catch {
    /* Counts remain useful if the optional calendar is absent. */
  }
  return {
    available: true,
    fetchedAt: new Date().toISOString(),
    metrics: counts
      .filter(
        (c) => ['All', 'Easy', 'Medium', 'Hard'].includes(c.difficulty) && nonnegative(c.count),
      )
      .map((c) => ({
        label: c.difficulty === 'All' ? 'Total solved' : c.difficulty,
        value: c.count,
      })),
    calendar,
  };
}
