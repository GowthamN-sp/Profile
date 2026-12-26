import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readSSE } from '../public/js/utils/sse.js';
import { createVisibleContentFilter } from '../public/js/utils/visible-content.js';
import { streamAnswer } from '../server/ask-stream.mjs';
import { requestAnswer } from '../public/js/services/chat-transport.js';
import { renderMarkdown } from '../public/js/markdown.js';
import { conversationHistory, portfolioRoute } from '../public/js/utils/conversation.js';
import { profile, prepareAsk, handle, ask } from '../server/service.mjs';
import { localAnswer } from '../public/js/core.js';
import { project, projects, home, skillDetail } from '../public/js/views.js';

const encode = (value) => new TextEncoder().encode(value);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function byteStream(text, size = 1) {
  const bytes = encode(text);
  return new ReadableStream({
    start(controller) {
      for (let index = 0; index < bytes.length; index += size)
        controller.enqueue(bytes.slice(index, index + size));
      controller.close();
    },
  });
}
const providerDelta = (text) =>
  `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`;
const providerEnd = 'data: [DONE]\n\n';
class ResponseSink extends EventEmitter {
  constructor() {
    super();
    this.headers = {};
    this.parts = [];
    this.writableEnded = false;
    this.destroyed = false;
  }
  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value;
  }
  flushHeaders() {}
  write(value) {
    this.parts.push(value);
    return true;
  }
  end(value) {
    if (value) this.parts.push(value);
    this.writableEnded = true;
  }
}
const prepared = {
  useProvider: true,
  request: { model: 'fixture', messages: [] },
  fallback: {
    answer: 'Local profile answer',
    source: 'Local profile answer',
    route: '#/education',
  },
};
async function events(sink) {
  const result = [];
  for await (const event of readSSE(byteStream(sink.parts.join(''), 3)))
    result.push({ event: event.event, ...JSON.parse(event.data) });
  return result;
}

test('SSE parsing handles split events, comments, CRLF, multiline data and split UTF-8', async () => {
  const result = [];
  for await (const event of readSSE(
    byteStream(
      ': ping\r\nevent: delta\r\ndata: Hello 👋\r\ndata: café\r\n\r\nevent: done\ndata: {}\n\n',
    ),
  ))
    result.push(event);
  assert.deepEqual(result, [
    { event: 'delta', data: 'Hello 👋\ncafé' },
    { event: 'done', data: '{}' },
  ]);
});

test('Markdown supports compact lists, emphasis, headings, safe links and stacked tables', () => {
  const result = renderMarkdown(
    '### Projects\n\n**DevPilot** and *VisionControl*.\n\n1. Read\n2. Build\n\n[Project](#/projects/visioncontrol) [Repo](https://github.com/GowthamN-sp/VisionControl)\n\n| Name | Stack | Result | More | Note |\n| --- | --- | --- | --- | --- |\n| **VisionControl** | Python<br>Qt | Local | Safe | Desktop |',
  );
  assert.match(result, /<h4>Projects<\/h4>/);
  assert.match(result, /<strong>DevPilot<\/strong>/);
  assert.match(result, /<em>VisionControl<\/em>/);
  assert.match(result, /<ol><li>Read<\/li><li>Build<\/li><\/ol>/);
  assert.match(result, /href="#\/projects\/visioncontrol"/);
  assert.match(result, /rel="noopener noreferrer"/);
  assert.match(result, /<dl class="chat-table-row">/);
  assert.doesNotMatch(result, /<table|&lt;br|\| ---/);
  assert.match(result, /Python<br>Qt/);
  for (const value of [
    '[attack](javascript:alert(1))',
    '[attack](data:text/html,x)',
    '<svg onload=alert(1)>',
    '<img src=x onerror=alert(1)>',
    '**unfinished',
    '```js\n<script>bad()</script>',
  ])
    assert.doesNotMatch(
      renderMarkdown(value),
      /<script|<svg|<img|href="(?:javascript|data):|onerror=/,
    );
});

test('hidden reasoning is removed even when tags and closing tags cross chunks', () => {
  const filter = createVisibleContentFilter();
  assert.equal(
    ['<thi', 'nk>private', ' reasoning</th', 'ink>Visible ', '<analysis>secret</analysis>answer']
      .map((chunk) => filter.push(chunk))
      .join(''),
    'Visible answer',
  );
});

test('VisionControl uses verified data, fallback art, ordering and related skill evidence', async () => {
  const data = await profile();
  const item = data.projects.find((project) => project.id === 'visioncontrol');
  assert.deepEqual(
    data.projects.map((project) => project.id),
    ['devpilot', 'codelens', 'savora', 'visioncontrol', 'tinycache'],
  );
  assert.equal(item.demo, '');
  assert.equal(item.image, undefined);
  assert.ok(item.limitations.length >= 5);
  assert.equal(item.architecture.length, 10);
  assert.ok(item.architectureEdges.length);
  assert.match(projects(data), /VisionControl AI/);
  assert.match(project(data, item.id), /Mode routing and safety/);
  assert.match(project(data, item.id), /project-art/);
  assert.doesNotMatch(project(data, item.id), />Live demo</);
  assert.doesNotMatch(home(data), /VisionControl AI/);
  for (const name of [
    'Python',
    'Computer Vision',
    'OpenCV',
    'MediaPipe',
    'PySide6',
    'NumPy',
    'PyAutoGUI',
  ]) {
    const index = data.skills.findIndex((skill) => skill.name === name);
    assert.ok(data.skills[index].projects.includes(item.id));
    assert.match(skillDetail(data, index), /VisionControl/);
  }
  assert.equal(portfolioRoute('#/projects/visioncontrol', data), '#/projects/visioncontrol');
  assert.equal(portfolioRoute('#/life', data), '');
  assert.equal(portfolioRoute('javascript:alert(1)', data), '');
});

test('AI context includes VisionControl and chat-friendly instructions, excluding unpublished Life', async () => {
  const key = process.env.GROQ_API_KEY,
    model = process.env.GROQ_MODEL;
  process.env.GROQ_API_KEY = 'fixture';
  process.env.GROQ_MODEL = 'fixture';
  try {
    const result = await prepareAsk({ question: 'VisionControl' }, 'vision-context');
    const prompt = result.request.messages[0].content;
    assert.match(prompt, /VisionControl AI/);
    assert.match(prompt, /Do not use Markdown tables/);
    assert.doesNotMatch(prompt, /"life":/);
  } finally {
    if (key === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = key;
    if (model === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = model;
  }
});

test('stream relay delivers the first token before provider completion and retains source/route', async () => {
  const original = globalThis.fetch;
  let provider;
  globalThis.fetch = async (_url, options) => {
    assert.equal(JSON.parse(options.body).stream, true);
    return new Response(
      new ReadableStream({
        start(controller) {
          provider = controller;
        },
      }),
    );
  };
  const sink = new ResponseSink();
  let settled = false;
  try {
    const running = streamAnswer(new EventEmitter(), sink, prepared).then(() => (settled = true));
    await pause(1);
    provider.enqueue(encode(providerDelta('Hello 👋')));
    await pause(5);
    assert.ok(sink.parts.join('').includes('Hello 👋'));
    assert.equal(settled, false);
    provider.enqueue(encode(providerDelta(' world') + providerEnd));
    provider.close();
    await running;
    const result = await events(sink);
    assert.equal(
      result
        .filter((event) => event.event === 'delta')
        .map((event) => event.text)
        .join(''),
      'Hello 👋 world',
    );
    assert.equal(result.at(-1).event, 'done');
    assert.equal(result.at(-1).route, '#/education');
    assert.match(result.at(-1).source, /AI-generated/);
    assert.equal(sink.headers['cache-control'], 'no-cache, no-transform');
  } finally {
    globalThis.fetch = original;
  }
});

test('stream relay falls back before content, marks interruption after content and handles empty streams', async () => {
  const original = globalThis.fetch;
  try {
    for (const [name, stream] of [
      ['empty', providerEnd],
      ['truncated', providerDelta('Partial')],
      ['malformed', 'data: bad\n\ndata: bad\n\ndata: bad\n\ndata: bad\n\n'],
      [
        'reasoning',
        `data: ${JSON.stringify({ choices: [{ delta: { reasoning: 'SECRET', content: '<think>PRIVATE</think>Visible' } }] })}\n\n` +
          providerEnd,
      ],
    ]) {
      globalThis.fetch = async () => new Response(byteStream(stream, 2));
      const sink = new ResponseSink();
      await streamAnswer(new EventEmitter(), sink, prepared);
      const result = await events(sink);
      if (name === 'truncated') {
        assert.equal(result.at(-1).event, 'error');
        assert.equal(
          result
            .filter((event) => event.event === 'delta')
            .map((event) => event.text)
            .join(''),
          'Partial',
        );
      } else if (name === 'reasoning') {
        assert.doesNotMatch(sink.parts.join(''), /SECRET|PRIVATE/);
        assert.ok(sink.parts.join('').includes('Visible'));
      } else {
        assert.equal(result.at(-1).fallback, true);
        assert.equal(result.at(-1).retryable, true);
      }
    }
    globalThis.fetch = async () => new Response('{}', { status: 429 });
    const sink = new ResponseSink();
    await streamAnswer(new EventEmitter(), sink, prepared);
    assert.equal((await events(sink)).at(-1).fallback, true);
    globalThis.fetch = async () => {
      throw Error('Unavailable');
    };
    const failed = new ResponseSink();
    await streamAnswer(new EventEmitter(), failed, prepared);
    assert.equal((await events(failed)).at(-1).fallback, true);
  } finally {
    globalThis.fetch = original;
  }
});

test('upstream timeout and client disconnect abort provider requests and remove listeners', async () => {
  const original = globalThis.fetch;
  let signal;
  globalThis.fetch = async (_url, options) => {
    signal = options.signal;
    return new Promise((_resolve, reject) =>
      signal.addEventListener('abort', () => reject(Error('Aborted')), { once: true }),
    );
  };
  try {
    const request = new EventEmitter(),
      sink = new ResponseSink();
    await streamAnswer(request, sink, prepared, { timeoutMs: 10 });
    assert.ok(signal.aborted);
    assert.equal((await events(sink)).at(-1).fallback, true);
    assert.equal(request.listenerCount('aborted'), 0);
    assert.equal(sink.listenerCount('close'), 0);
    const closed = new ResponseSink();
    const disconnected = streamAnswer(new EventEmitter(), closed, prepared);
    await pause(1);
    closed.emit('close');
    await disconnected;
    assert.ok(signal.aborted);
    assert.doesNotMatch(closed.parts.join(''), /event: delta/);
  } finally {
    globalThis.fetch = original;
  }
});

test('browser transport parses progressive responses, interruption and JSON compatibility', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(
        byteStream(
          'event: meta\ndata: {"source":"AI-generated","route":"#/education"}\n\nevent: delta\ndata: {"text":"Hello 👋"}\n\nevent: done\ndata: {}\n\n',
        ),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    const chunks = [];
    const result = await requestAnswer('question', [], { onDelta: (text) => chunks.push(text) });
    assert.equal(result.answer, 'Hello 👋');
    assert.deepEqual(chunks, ['Hello 👋']);
    globalThis.fetch = async () =>
      new Response(
        byteStream('event: delta\ndata: {"text":"Partial"}\n\nevent: error\ndata: {}\n\n'),
        { headers: { 'Content-Type': 'text/event-stream' } },
      );
    await assert.rejects(requestAnswer('q', [], {}), /interrupted/);
    globalThis.fetch = async () =>
      Response.json({ answer: 'Local fallback', source: 'Profile data' });
    assert.equal((await requestAnswer('q', [], {})).answer, 'Local fallback');
    globalThis.fetch = async () => new Response('{}', { status: 429 });
    await assert.rejects(requestAnswer('q', [], {}), /Too many/);
  } finally {
    globalThis.fetch = original;
  }
});

test('interrupted and in-flight answers never enter follow-up history', () => {
  const messages = [
    { role: 'user', answer: 'q1' },
    { role: 'assistant', answer: 'a1', failed: true },
    { role: 'user', answer: 'q2' },
    { role: 'assistant', answer: 'a2', streaming: true },
    { role: 'user', answer: 'q3' },
    { role: 'assistant', answer: 'a3' },
  ];
  assert.deepEqual(conversationHistory(messages), [
    { role: 'user', content: 'q3' },
    { role: 'assistant', content: 'a3' },
  ]);
});

test('local fallback answers stay concise, contextual and grounded in current portfolio data', async () => {
  const data = await profile();
  const cgpa = localAnswer('What is his CGPA?', data);
  assert.match(cgpa.answer, /\*\*8.67\/10\*\*/);
  assert.ok(cgpa.answer.length < 180);
  assert.equal(
    localAnswer('What stack does it use?', data, [
      { role: 'user', content: 'Tell me about VisionControl' },
    ]).route,
    '#/projects/visioncontrol',
  );
  assert.match(localAnswer('VisionControl architecture', data).answer, /Shared Qt camera worker/);
  assert.match(localAnswer('VisionControl offline limitations', data).answer, /initial model/i);
  assert.equal(localAnswer('View resume', data).route, '#/resume');
  assert.match(localAnswer('What is his phone?', data).answer, /9036903971/);
});
test('concurrent streaming admission is atomic, disconnects release slots, and cancellations retain quota', async () => {
  const originalFetch = globalThis.fetch;
  const oldKey = process.env.GROQ_API_KEY,
    oldModel = process.env.GROQ_MODEL,
    oldVercel = process.env.VERCEL;
  process.env.GROQ_API_KEY = 'fixture';
  process.env.GROQ_MODEL = 'fixture';
  process.env.VERCEL = '1';
  const signals = [],
    sinks = [],
    running = [];
  const key = '203.0.113.77';
  globalThis.fetch = async (_url, options) => {
    signals.push(options.signal);
    return new Promise((_resolve, reject) =>
      options.signal.addEventListener('abort', () => reject(Error('Canceled')), { once: true }),
    );
  };
  const start = () => {
    const request = new EventEmitter();
    Object.assign(request, {
      method: 'POST',
      url: '/api/ask',
      headers: {
        'content-type': 'application/json',
        accept: 'text/event-stream',
        'x-real-ip': key,
      },
      body: { question: 'education' },
    });
    const sink = new ResponseSink();
    sinks.push(sink);
    const promise = handle(request, sink, 'ask');
    running.push(promise);
    return { sink, promise };
  };
  try {
    const first = start(),
      second = start(),
      third = start();
    await Promise.race([
      third.promise,
      pause(200).then(() => {
        throw Error('Concurrency limit did not reject promptly');
      }),
    ]);
    assert.equal(third.sink.statusCode, 429);
    for (let count = 0; count < 50 && signals.length < 2; count++) await pause(5);
    assert.equal(signals.length, 2);
    first.sink.emit('close');
    second.sink.emit('close');
    await Promise.all([first.promise, second.promise]);
    assert.ok(signals.every((signal) => signal.aborted));
    delete process.env.GROQ_API_KEY;
    const next = start();
    await next.promise;
    assert.equal(next.sink.statusCode, 200);
    assert.match(next.sink.parts.join(''), /event: done/);
    for (let count = 0; count < 5; count++)
      assert.equal((await ask({ question: 'education' }, key)).status, 200);
    assert.equal((await ask({ question: 'education' }, key)).status, 429);
  } finally {
    sinks.forEach((sink) => {
      if (!sink.writableEnded) sink.emit('close');
    });
    await Promise.allSettled(running);
    globalThis.fetch = originalFetch;
    if (oldKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = oldModel;
    if (oldVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = oldVercel;
  }
});
