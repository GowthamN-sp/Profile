import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  safeUrl,
  binarySteps,
  matchSkills,
  localAnswer,
  terminalCommand,
} from '../public/js/core.js';
import { profile, ask, status, stats, takeQuota } from '../server/service.mjs';
const d = await profile();
test('single content source has unique project ids and valid skill references', () => {
  assert.equal(new Set(d.projects.map((p) => p.id)).size, d.projects.length);
  assert.ok(d.education.length >= 4);
  for (const s of d.skills)
    for (const p of s.projects) assert.ok(d.projects.some((x) => x.id === p));
  assert.equal(d.life.published, false);
});
test('escape unsafe markup and URL schemes', () => {
  assert.equal(escapeHtml('<script>'), '&lt;script&gt;');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('//evil.com'), 'https://evil.com/');
  assert.equal(safeUrl('/assets/resume.pdf'), '/assets/resume.pdf');
});
test('binary search finds and rejects correctly', () => {
  assert.equal(binarySteps([1, 3, 5, 7], 5).at(-1).mid, 2);
  assert.equal(binarySteps([1, 3, 5], 2).at(-1).mid, -1);
  assert.equal(binarySteps([], 2).at(-1).found, false);
});
test('skill matcher avoids partial word matches', () => {
  assert.deepEqual(
    matchSkills('Python and React', d).map((x) => x.name),
    ['Python', 'React'],
  );
  assert.equal(matchSkills('reactive', d).length, 0);
});
test('profile answers link to verified content', () => {
  assert.equal(localAnswer('What is your education?', d).route, '#/education');
  assert.match(localAnswer('DevPilot', d).answer, /DevPilot/);
  assert.match(localAnswer('life story', d).answer, /not been published/);
  assert.equal(localAnswer('What is your bank PIN?', d).answer, d.assistant.unknown);
});
test('terminal never runs shell commands', () => {
  assert.match(terminalCommand('whoami', d), /Gowtham/);
  assert.match(terminalCommand('rm -rf /', d), /not found/);
});
test('AI endpoint runs without credentials and rejects invalid input', async () => {
  delete process.env.GROQ_API_KEY;
  const r = await ask({ question: 'education' }, 'test-local');
  assert.equal(r.status, 200);
  assert.match(r.data.answer, /8.67/);
  assert.equal((await ask({ question: '' }, 'test-local')).status, 400);
  assert.equal((await ask({ question: 'x'.repeat(601) }, 'test-local')).status, 400);
});
test('recruiter match fallback is honest', async () => {
  const r = await ask({ task: 'match', question: 'Python and React' }, 'test-match');
  assert.match(r.data.answer, /Python/);
  assert.match(r.data.source, /Keyword fallback/);
});
test('unconfigured monitoring and invalid stats fail safely', async () => {
  assert.equal((await status()).available, false);
  assert.equal((await stats('other')).available, false);
});
test('per-process rate limit', () => {
  for (let i = 0; i < 8; i++) assert.equal(takeQuota('test-limit', 1000), true);
  assert.equal(takeQuota('test-limit', 1000), false);
  assert.equal(takeQuota('test-limit', 61001), true);
});
test('all primary view templates render from the shared profile', async () => {
  const v = await import('../public/js/views.js');
  for (const name of [
    'home',
    'education',
    'career',
    'projects',
    'skills',
    'playground',
    'journal',
    'ask',
    'life',
    'contact',
    'resume',
  ]) {
    const html = v[name](d);
    assert.match(html, /<h[12][ >]/, name);
  }
  for (const p of d.projects) assert.match(v.project(d, p.id), new RegExp(p.name));
});
