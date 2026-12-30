import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dailyCalendar,
  githubActivity,
  githubProfileCalendar,
  leetcodeActivity,
} from '../server/activity.mjs';
import { githubCalendarCells, heatmap } from '../public/js/features/activity.js';

test('activity calendars aggregate UTC dates, bound the window and reject invalid counts', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const calendar = dailyCalendar(
    [
      ['2026-09-01', 50],
      ['2026-12-19T02:00:00Z', 2],
      ['2026-12-19T15:00:00Z', 1],
      ['2026-12-20', 5],
      ['invalid', 9],
      ['2026-12-19', -1],
      ['2026-12-18', 1.5],
    ],
    now,
  );
  assert.equal(calendar.length, 84);
  assert.deepEqual(calendar.at(-2), { date: '2026-12-19', count: 3 });
  assert.deepEqual(calendar.at(-1), { date: '2026-12-20', count: 5 });
  assert.deepEqual(dailyCalendar([], now), []);
});

test('GitHub preserves verified profile counts when optional endpoints fail', async () => {
  const result = await githubActivity('example', async (url, options, timeout) => {
    assert.ok(options.headers['User-Agent']);
    assert.ok(timeout <= 8000);
    if (url.endsWith('/example')) return { public_repos: 12, followers: 3, public_gists: 0 };
    throw Error('Rate limited');
  });
  assert.equal(result.available, true);
  assert.equal(result.metrics[0].value, 12);
  assert.deepEqual(result.languages, []);
  assert.deepEqual(result.calendar, []);
  assert.deepEqual(result.recentActivity, []);
});

test('GitHub uses actual repositories and events, excluding forks and private activity', async () => {
  const result = await githubActivity('example', async (url) => {
    if (url.includes('/repos?'))
      return [
        { name: 'api', language: 'Python' },
        { name: 'web', language: 'JavaScript' },
        { name: 'fork', language: 'Rust', fork: true },
      ];
    if (url.includes('/events/'))
      return [
        {
          type: 'PushEvent',
          public: true,
          repo: { name: 'example/api' },
          created_at: new Date().toISOString(),
        },
        {
          type: 'PushEvent',
          public: false,
          repo: { name: 'example/secret' },
          created_at: new Date().toISOString(),
        },
      ];
    return { public_repos: 3, followers: 1, public_gists: 0 };
  });
  assert.equal(result.repositories.length, 2);
  assert.equal(result.recentActivity.length, 1);
  assert.equal(result.calendar.at(-1).count, 1);
  assert.equal(result.calendarKind, 'public-events');
  assert.deepEqual(
    result.languages.map((x) => x.name),
    ['Python', 'JavaScript'],
  );
});

test('LeetCode retries counts-only when the optional calendar is unsupported', async () => {
  let requests = 0;
  const result = await leetcodeActivity('example', async (_url, options, timeout) => {
    requests++;
    assert.ok(timeout <= 5000);
    const query = JSON.parse(options.body).query;
    if (query.includes('submissionCalendar')) return { errors: [{ message: 'Unsupported field' }] };
    return {
      data: {
        matchedUser: {
          submitStatsGlobal: {
            acSubmissionNum: [
              { difficulty: 'All', count: 17 },
              { difficulty: 'Easy', count: 10 },
              { difficulty: 'Medium', count: 7 },
              { difficulty: 'Hard', count: 0 },
              { difficulty: 'Bad', count: 999 },
            ],
          },
        },
      },
    };
  });
  assert.equal(requests, 2);
  assert.equal(result.metrics.length, 4);
  assert.equal(result.metrics[0].value, 17);
  assert.deepEqual(result.calendar, []);
  assert.equal(result.currentStreak, undefined);
});

test('missing upstream profiles reject rather than manufacturing statistics', async () => {
  await assert.rejects(
    githubActivity('example', async () => ({})),
    /No public profile/,
  );
  await assert.rejects(
    leetcodeActivity('example', async () => ({ data: { matchedUser: null } })),
    /No public statistics/,
  );
});

test('LeetCode counts survive malformed calendar data and never infer a streak', async () => {
  const result = await leetcodeActivity('example', async () => ({
    data: {
      matchedUser: {
        submissionCalendar: 'invalid-json',
        submitStatsGlobal: { acSubmissionNum: [{ difficulty: 'All', count: 4 }] },
      },
    },
  }));
  assert.equal(result.metrics[0].value, 4);
  assert.deepEqual(result.calendar, []);
  assert.equal(result.currentStreak, undefined);
});

function profileCalendarFixture(end = Date.parse('2026-12-30'), count = 84) {
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(end - (count - i - 1) * 86400000).toISOString().slice(0, 10);
    const id = `contribution-day-component-${i % 7}-${Math.floor(i / 7)}`;
    const value =
      i === count - 1 ? '1,234 contributions' : i % 2 ? '1 contribution' : 'No contributions';
    return `<td data-date="${date}" id="${id}" class="ContributionCalendar-day"></td><tool-tip for="${id}">${value} on December 30th.</tool-tip>`;
  }).join('');
}

test('GitHub profile calendar reads exact counts and preserves genuine zero days', () => {
  const now = Date.parse('2026-12-30T12:00:00Z');
  const html = profileCalendarFixture();
  const calendar = githubProfileCalendar(html, now);
  assert.equal(calendar.length, 84);
  assert.deepEqual(calendar[0], { date: '2026-10-08', count: 0 });
  assert.deepEqual(calendar[1], { date: '2026-10-09', count: 1 });
  assert.deepEqual(calendar.at(-1), { date: '2026-12-30', count: 1234 });
  assert.deepEqual(
    githubProfileCalendar(profileCalendarFixture(Date.parse('2026-12-29')), now).at(-1),
    { date: '2026-12-29', count: 1234 },
  );
  assert.deepEqual(githubProfileCalendar(html.replace('No contributions', 'Unknown'), now), []);
  assert.deepEqual(
    githubProfileCalendar(profileCalendarFixture(Date.parse('2026-12-28')), now),
    [],
  );
  assert.deepEqual(
    githubProfileCalendar(profileCalendarFixture(Date.parse('2026-12-30'), 25), now),
    [],
  );
  assert.deepEqual(githubProfileCalendar('<p>Unavailable</p>', now), []);
});

test('GitHub prefers verified profile contributions and falls back to the public event sample', async () => {
  const fetchJson = async (url) =>
    url.includes('/events/')
      ? [
          {
            type: 'PushEvent',
            public: true,
            repo: { name: 'example/demo' },
            created_at: new Date().toISOString(),
          },
        ]
      : url.includes('/repos?')
        ? []
        : { public_repos: 1, followers: 0, public_gists: 0 };
  const full = await githubActivity('example', fetchJson, async (url, options, timeout) => {
    assert.equal(url, 'https://github.com/users/example/contributions');
    assert.equal(options.headers['Accept-Language'], 'en');
    assert.ok(timeout <= 8000);
    return profileCalendarFixture(Math.floor(Date.now() / 86400000) * 86400000);
  });
  assert.equal(full.calendarKind, 'public-contributions');
  assert.equal(full.calendar.length, 84);
  assert.equal(full.calendar.at(-1).count, 1234);
  assert.equal(full.recentActivity.length, 1);
  const fallback = await githubActivity('example', fetchJson, async () => {
    throw Error('Unavailable');
  });
  assert.equal(fallback.calendarKind, 'public-events');
  assert.equal(fallback.calendar.length, 1);
  assert.equal(fallback.calendar[0].count, 1);
  const invalid = await githubActivity(
    'example',
    fetchJson,
    async () => '<p>Unexpected markup</p>',
  );
  assert.equal(invalid.calendarKind, 'public-events');
});

test('short GitHub history remains compact and aligned by UTC weekday without invented zeros', () => {
  const now = Date.parse('2026-12-30T12:00:00Z');
  const days = dailyCalendar(
    [
      ['2026-12-06', 1],
      ['2026-12-30', 5],
    ],
    now,
  );
  const cells = githubCalendarCells(days);
  const find = (date) => cells.find((day) => day.date === date);
  assert.equal(cells.length, 84);
  assert.equal(cells.filter((day) => day.count === null).length, 59);
  assert.equal(find('2026-12-05').count, null);
  assert.equal(find('2026-12-07').count, 0);
  assert.equal(find('2026-12-06').row, 1);
  assert.equal(find('2026-12-07').row, 2);
  assert.equal(find('2026-12-06').column, find('2026-12-07').column);
  assert.equal(find('2026-12-13').column, find('2026-12-06').column + 1);
  assert.equal(find('2026-12-30').row, 4);
  assert.ok(cells.every((day) => day.column >= 1 && day.column <= 13));
  const markup = heatmap(days, 'public GitHub events', true);
  assert.match(markup, /2026-12-05: Activity history not returned/);
  assert.match(markup, /2026-12-07: 0 public GitHub events/);
  assert.match(markup, /2026-12-06 — 2026-12-30/);
  assert.match(markup, /heatmap--github/);
  assert.doesNotMatch(
    heatmap(days, 'LeetCode submissions'),
    /heatmap--github|heat-cell--unavailable/,
  );
});
