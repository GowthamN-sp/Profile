import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { isPublicAddress, publicEndpointJson } from '../server/public-endpoint.mjs';
import { resumePdf } from '../server/resume.mjs';
import { profile, ask, requestIp } from '../server/service.mjs';
import { joinMetadata } from '../public/js/utils/metadata.js';
import { contact, project, projectCard } from '../public/js/views.js';
import { localAnswer } from '../public/js/core.js';
import { projectDetails } from '../public/js/features/sections.js';

test('public project statuses are concise and QA audit notes stay out of project presentation', async () => {
  const data = await profile();
  const expected = [
    'Live Demo Available',
    'Live Demo Available',
    'Live Demo Available',
    'Desktop Application',
    'Local Application',
  ];
  assert.deepEqual(
    data.projects.map((item) => item.status),
    expected,
  );
  for (const item of data.projects) {
    assert.ok(projectCard(item).includes(item.status));
    const html = project(data, item.id);
    assert.ok(html.includes(item.status));
    assert.doesNotMatch(
      html,
      /not independently verified|verification required|homepage reachable on|supplied project screenshot/i,
    );
  }
  assert.ok(
    data.projects
      .find((item) => item.id === 'savora')
      .features.some((feature) => /test-mode/i.test(feature)),
  );
  assert.ok(
    data.projects
      .find((item) => item.id === 'visioncontrol')
      .limitations.some((limit) => /lighting/i.test(limit)),
  );
  assert.ok(data.proof.every((item) => !/historical|tests/i.test(item.label + ' ' + item.note)));
});

test('optional navigation metadata never leaves separators or empty fields', () => {
  assert.equal(joinMetadata('PCMB', ''), 'PCMB');
  assert.equal(joinMetadata('SSLC', undefined, null, '  '), 'SSLC');
  assert.equal(joinMetadata('  Python ', ' QSpiders  '), 'Python · QSpiders');
  assert.equal(joinMetadata(null, ''), '');
});

test('rate-limit identity ignores spoofed forwarding headers outside Vercel', () => {
  const previous = process.env.VERCEL;
  const request = { headers: { 'x-real-ip': '8.8.8.8' }, socket: { remoteAddress: '127.0.0.1' } };
  try {
    delete process.env.VERCEL;
    assert.equal(requestIp(request), '127.0.0.1');
    process.env.VERCEL = '1';
    assert.equal(requestIp(request), '8.8.8.8');
    request.headers['x-real-ip'] = 'not-an-address';
    assert.equal(requestIp(request), '127.0.0.1');
  } finally {
    if (previous === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous;
  }
});

test('monitoring blocks internal, reserved and mapped network addresses', async () => {
  for (const address of [
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '198.18.0.1',
    '224.0.0.1',
    '::1',
    '::ffff:127.0.0.1',
  ])
    assert.equal(isPublicAddress(address), false, address);
  assert.equal(isPublicAddress('8.8.8.8'), true);
  for (const url of [
    'http://example.com',
    'https://user:password@example.com',
    'https://example.com:8443',
    'https://127.0.0.1',
  ])
    await assert.rejects(publicEndpointJson(url));
});

test('project screenshots share canonical paths, captions and dimensions', async () => {
  const data = await profile();
  for (const id of ['devpilot', 'codelens', 'savora']) {
    const item = data.projects.find((project) => project.id === id);
    assert.ok(item.image.alt && item.image.caption && item.image.width && item.image.height);
    await access(new URL('../public' + item.image.src, import.meta.url));
    assert.ok(projectCard(item).includes(item.image.src));
    assert.ok(project(data, id).includes(item.image.caption));
  }
});

test('contact and assistant use canonical details, résumé is a valid generated PDF', async () => {
  const data = await profile();
  const view = contact(data);
  assert.ok(view.includes('mailto:' + data.identity.publicEmail));
  assert.ok(view.includes('tel:' + data.identity.phoneUri));
  assert.ok(localAnswer('contact', data).answer.includes(data.identity.publicEmail));
  const pdf = resumePdf(data).toString();
  assert.match(pdf, /^%PDF-1.4/);
  assert.ok(pdf.includes(data.identity.publicEmail));
  assert.match(pdf, /startxref\n\d+\n%%EOF/);
});

test('provider rate limits, timeout signals and malformed responses fall back honestly', async () => {
  const original = globalThis.fetch;
  const oldKey = process.env.GROQ_API_KEY;
  const oldModel = process.env.GROQ_MODEL;
  process.env.GROQ_API_KEY = 'fixture';
  process.env.GROQ_MODEL = 'fixture-model';
  try {
    for (const scenario of ['rate-limit', 'timeout', 'malformed']) {
      globalThis.fetch = async (_url, options) => {
        assert.ok(options.signal instanceof AbortSignal);
        if (scenario === 'timeout') throw new DOMException('Timed out', 'TimeoutError');
        return { ok: scenario !== 'rate-limit', text: async () => '{"choices":[]}' };
      };
      const result = await ask({ question: 'education' }, 'failure-' + scenario);
      assert.equal(result.status, 200);
      assert.equal(result.data.retryable, true);
      assert.match(result.data.answer, /8.67/);
    }
  } finally {
    globalThis.fetch = original;
    if (oldKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = oldModel;
  }
});

test('TinyCache has grounded local-only case study and repository link', async () => {
  const data = await profile();
  const item = data.projects.find((entry) => entry.id === 'tinycache');
  assert.ok(item);
  assert.equal(item.demo, '');
  assert.equal(item.repo, 'https://github.com/GowthamN-sp/TinyCache');
  assert.ok(item.limitations.some((limit) => /no authentication or TLS/i.test(limit)));
  assert.match(project(data, item.id), /LRU/);
  assert.doesNotMatch(project(data, item.id), />Live demo</);
  assert.ok(data.skills.find((skill) => skill.name === 'Python').projects.includes(item.id));
  assert.ok(!data.projects.some((entry) => entry.id === 'chatu'));
});

test('recruiter highlights and project test evidence remain grounded in the profile', async () => {
  const data = await profile();
  const job = data.career[0];
  assert.deepEqual(
    job.details.filter((item) => item.showText).map((item) => item.title),
    ['Backend engineering', 'Third-party integrations', 'Communication workflows'],
  );
  assert.match(job.metric.note, /conversation-context evaluation/);
  assert.match(job.metric.note, /relevant context/);
  assert.match(job.contributions[0], /50–60%/);
  const evidence = data.projects.filter((item) => item.evidence);
  assert.deepEqual(
    evidence.map((item) => item.id),
    ['devpilot', 'codelens', 'tinycache'],
  );
  for (const item of evidence) {
    const html = projectDetails(item);
    assert.ok(html.includes('Test evidence'));
    assert.ok(html.includes(item.evidence.url));
    assert.ok(html.includes(item.evidence.detail));
  }
  assert.equal(data.projects.find((item) => item.id === 'tinycache').demo, '');
});

test('canonical and legacy résumé downloads contain the same linked PDF', async () => {
  const data = await profile();
  const primary = await readFile(new URL('../public' + data.identity.resumeUrl, import.meta.url));
  const alias = await readFile(
    new URL('../public/assets/documents/gowtham-n-resume.pdf', import.meta.url),
  );
  assert.deepEqual(alias, primary);
  for (const item of data.projects.filter(({ id }) =>
    ['devpilot', 'codelens', 'savora'].includes(id),
  )) {
    assert.ok(primary.includes(item.repo));
    assert.ok(primary.includes(item.demo));
  }
  assert.ok(primary.includes('https://gowtham-n-portfolio.vercel.app/'));
});
