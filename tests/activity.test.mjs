import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyCalendar, githubActivity, leetcodeActivity } from '../server/activity.mjs';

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
