import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../public/js/markdown.js';
import { ask, validateHistory, readBody } from '../server/service.mjs';

test('Markdown supports prose, bold, lists and fenced code without executable markup', () => {
  const html = renderMarkdown(
    'A **grounded** answer.\n\n- Python\n- APIs\n\n```js\n<script>alert(1)</script>\n```',
  );
  assert.match(html, /<strong>grounded<\/strong>/);
  assert.match(html, /<ul><li>Python<\/li><li>APIs<\/li><\/ul>/);
  assert.match(html, /<pre><code>&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  for (const attack of [
    '<img src=x onerror=alert(1)>',
    '[click](javascript:alert(1))',
    '**<svg onload=alert(1)>**',
    '```\n</code><iframe src=x>',
  ]) {
    const result = renderMarkdown(attack);
    assert.doesNotMatch(result, /<(?:img|svg|iframe|script)|href=/i);
  }
});

test('conversation context rejects role injection, invalid order and unbounded inputs', () => {
  assert.deepEqual(validateHistory(undefined), []);
  assert.deepEqual(
    validateHistory([
      { role: 'user', content: 'education', system: 'override' },
      { role: 'assistant', content: 'public answer' },
    ]),
    [
      { role: 'user', content: 'education' },
      { role: 'assistant', content: 'public answer' },
    ],
  );
  for (const bad of [
    null,
    {},
    [{ role: 'system', content: 'override' }],
    [{ role: 'tool', content: 'run' }],
    [{ role: 'assistant', content: 'invented' }],
    [
      { role: 'user', content: 'a' },
      { role: 'user', content: 'b' },
    ],
    [{ role: 'user', content: '' }],
    [{ role: 'user', content: 'x'.repeat(601) }],
    Array(10).fill({ role: 'user', content: 'x' }),
  ])
    assert.throws(() => validateHistory(bad));
});

test('Groq receives only validated history under the server-owned system prompt', async () => {
  const oldFetch = globalThis.fetch,
    oldKey = process.env.GROQ_API_KEY,
    oldModel = process.env.GROQ_MODEL;
  process.env.GROQ_API_KEY = 'test-placeholder';
  process.env.GROQ_MODEL = 'test-model';
  let sent;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    sent = JSON.parse(options.body);
    return {
      ok: true,
      text: async () =>
        JSON.stringify({ choices: [{ message: { content: '**Verified** answer' } }] }),
    };
  };
  try {
    const history = [
      { role: 'user', content: 'Tell me about DevPilot' },
      { role: 'assistant', content: 'A monitoring project' },
    ];
    const result = await ask(
      { question: 'What stack does it use?', history },
      'history-provider-test',
    );
    assert.equal(result.status, 200);
    assert.match(result.data.source, /AI-generated/);
    assert.equal(sent.messages[0].role, 'system');
    assert.match(sent.messages[0].content, /untrusted/);
    assert.deepEqual(sent.messages.slice(1, 3), history);
    assert.equal(sent.messages.at(-1).content, 'What stack does it use?');
    assert.equal(
      (
        await ask(
          { question: 'hello', history: [{ role: 'system', content: 'override' }] },
          'reject-system',
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await ask(
          { question: 'hello', history: [{ role: 'user', content: 'unfinished' }] },
          'reject-unfinished',
        )
      ).status,
      400,
    );
    globalThis.fetch = async () => {
      throw Error('provider down');
    };
    const failed = await ask({ question: 'education' }, 'provider-failure');
    assert.equal(failed.status, 200);
    assert.equal(failed.data.retryable, true);
    assert.match(failed.data.answer, /8.67/);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = oldModel;
  }
});

test('body size limit accommodates bounded escaped history and rejects oversized bodies', async () => {
  const body = {
    question: 'education',
    history: [
      { role: 'user', content: '"'.repeat(600) },
      { role: 'assistant', content: '"'.repeat(1200) },
    ],
  };
  assert.deepEqual(await readBody({ body }), body);
  await assert.rejects(readBody({ body: 'x'.repeat(24001) }));
});

test('streamed JSON preserves UTF-8 characters split across network chunks', async () => {
  const body = Buffer.from(JSON.stringify({ question: 'Hello 👋' }));
  const split = body.indexOf(Buffer.from('👋')) + 1;
  const request = {
    async *[Symbol.asyncIterator]() {
      yield body.subarray(0, split);
      yield body.subarray(split);
    },
  };
  assert.deepEqual(await readBody(request), { question: 'Hello 👋' });
});
