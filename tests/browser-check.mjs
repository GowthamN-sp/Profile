// Optional real-browser regression check, using Node and an installed Chromium.
// No dependencies, no provider requests, no changes to .env or browser profiles.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, mkdir, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(
  new URL(process.env.QA_BUILD === '1' ? '../dist/' : '../public/', import.meta.url),
);
const output = fileURLToPath(new URL('../artifacts/qa/', import.meta.url));
let browser, socket, server, browserProfile;
const results = [];
const check = (name, condition) => {
  assert.ok(condition, name);
  results.push(name);
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let lastRequest,
  requestCount = 0,
  failNext = false,
  delayNext = 0;
let streamScenario = '',
  fixtureDisconnects = 0;
let statsUnavailable = false;
let githubSparse = true;

try {
  const candidates = [
    process.env.BROWSER_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  let executable;
  for (const candidate of candidates) {
    try {
      await access(candidate);
      executable = candidate;
      break;
    } catch {}
  }
  if (!executable) throw Error('Set BROWSER_PATH to an installed Chromium browser.');
  server = createServer(async (req, res) => {
    try {
      if (req.url === '/api/ask') {
        let body = '';
        for await (const chunk of req) body += chunk;
        lastRequest = JSON.parse(body);
        requestCount++;
        const fail = failNext,
          delay = delayNext;
        failNext = false;
        delayNext = 0;
        if (streamScenario) {
          const scenario = streamScenario;
          streamScenario = '';
          let disconnected = false;
          res.on('close', () => {
            if (!res.writableEnded) {
              disconnected = true;
              fixtureDisconnects++;
            }
          });
          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
          });
          const emit = (event, value) => {
            if (!disconnected) res.write(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`);
          };
          emit('meta', {
            source:
              scenario === 'fallback'
                ? 'Local profile answer'
                : 'AI-generated · streaming browser QA fixture',
            route: '#/projects/visioncontrol',
            fallback: scenario === 'fallback',
          });
          await pause(80);
          const chunks =
            scenario === 'table'
              ? [
                  '### Project summary\n\n| Name | Stack | Mode | Note | Evidence |\n| --- | --- | --- | --- | --- |\n',
                  '| **VisionControl AI** | Python<br>Qt | Desktop | Safe | Local |\n\n',
                  '1. Track landmarks\n2. Route input\n\n[Case study](#/projects/visioncontrol)',
                ]
              : scenario === 'long'
                ? [
                    '**VisionControl AI**\n\n' +
                      'Reliable local tracking and guarded desktop input. '.repeat(55),
                    '\n\n- Mode isolation.',
                    '\n- Frame-rate-aware gestures.',
                  ]
                : scenario === 'fallback'
                  ? ['The documented CGPA is **8.67/10**.']
                  : [
                      '**VisionControl AI**',
                      ' uses local webcam landmarks.',
                      '\n\n- Guarded desktop input.',
                      '\n- An isolated drawing workspace.',
                    ];
          for (const text of chunks) {
            if (disconnected) return;
            emit('delta', { text });
            await pause(230);
            if (scenario === 'interrupted') {
              emit('error', { interrupted: true, retryable: true });
              res.end();
              return;
            }
          }
          if (!disconnected) {
            emit('done', {
              source:
                scenario === 'fallback'
                  ? 'Local profile answer'
                  : 'AI-generated · streaming browser QA fixture',
              route: '#/projects/visioncontrol',
              fallback: scenario === 'fallback',
              retryable: false,
            });
            res.end();
          }
          return;
        }
        await pause(delay);
        res.writeHead(fail ? 503 : 200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify(
            fail
              ? { error: 'Test unavailable' }
              : {
                  answer:
                    '**Browser QA answer**\n\n- Python\n- FastAPI\n\n```js\n<img src=x onerror=alert(1)>\n```',
                  source: 'AI-generated Â· browser QA fixture',
                  route: '#/projects',
                },
          ),
        );
        return;
      }
      if (req.url.startsWith('/api/stats?')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        const kind = new URL(req.url, 'http://localhost').searchParams.get('kind');
        res.end(
          JSON.stringify({
            available: !statsUnavailable,
            fetchedAt: '2026-12-20T12:00:00Z',
            metrics:
              kind === 'github'
                ? [
                    { label: 'Public repositories', value: 7 },
                    { label: 'Followers', value: 2 },
                  ]
                : [
                    { label: 'Total solved', value: 12 },
                    { label: 'Easy', value: 7 },
                    { label: 'Medium', value: 4 },
                    { label: 'Hard', value: 1 },
                  ],
            languages:
              kind === 'github'
                ? [
                    { name: 'Python', count: 3 },
                    { name: 'JavaScript', count: 2 },
                  ]
                : [],
            repositories:
              kind === 'github'
                ? [{ name: 'QA fixture repository', url: 'https://github.com/GowthamN-sp/Profile' }]
                : [],
            recentActivity:
              kind === 'github'
                ? [
                    {
                      label: 'QA fixture activity',
                      repo: 'GowthamN-sp/Profile',
                      url: 'https://github.com/GowthamN-sp/Profile',
                    },
                  ]
                : [],
            calendarKind:
              kind === 'github'
                ? githubSparse
                  ? 'public-events'
                  : 'public-contributions'
                : undefined,
            calendar: Array.from(
              { length: kind === 'github' && githubSparse ? 25 : 84 },
              (_, i) => ({
                date: new Date(
                  Date.UTC(2026, 11, 30 - (kind === 'github' && githubSparse ? 24 : 83) + i),
                )
                  .toISOString()
                  .slice(0, 10),
                count: i % 5,
              }),
            ),
          }),
        );
        return;
      }
      if (req.url === '/api/status') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            available: false,
            message: 'Live monitoring is not configured / browser QA fixture',
          }),
        );
        return;
      }
      const pathname = new URL(req.url, 'http://localhost').pathname;
      const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!path.startsWith(resolve(root) + sep)) throw Error('Invalid path');
      const types = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.svg': 'image/svg+xml',
      };
      res.writeHead(200, {
        'Content-Type': (types[extname(path)] || 'application/octet-stream') + '; charset=utf-8',
      });
      res.end(await readFile(path));
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  browserProfile = await mkdtemp(join(tmpdir(), 'becoming-browser-'));
  browser = spawn(
    executable,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${browserProfile}`,
      'about:blank',
    ],
    { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const endpoint = await new Promise((resolve, reject) => {
    let stderr = '';
    const timeout = setTimeout(() => reject(Error('Browser startup timeout')), 15000);
    browser.stderr.on('data', (chunk) => {
      stderr += chunk;
      if (process.env.QA_DEBUG) console.error(String(chunk));
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
    browser.on('error', reject);
  });
  const pages = await fetch(
    endpoint.replace('ws:', 'http:').replace(/\/devtools\/browser\/.*/, '/json/list'),
  ).then((r) => r.json());
  socket = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let id = 0;
  const pending = new Map(),
    errors = [];
  const consoleErrors = [],
    networkFailures = [],
    httpFailures = [],
    expectedHttpFailures = [],
    canceledRequests = [];
  const requests = new Map();
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (process.env.QA_DEBUG) console.error('CDP', String(event.data).slice(0, 250));
    if (message.id) {
      const p = pending.get(message.id);
      if (p) {
        pending.delete(message.id);
        clearTimeout(p.timer);
        message.error ? p.reject(Error(message.error.message)) : p.resolve(message.result);
      }
    } else if (message.method === 'Runtime.exceptionThrown')
      errors.push(message.params.exceptionDetails.text);
    else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error')
      consoleErrors.push(
        message.params.args.map((item) => item.value || item.description || '').join(' '),
      );
    else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      const entry = message.params.entry;
      if (!(entry.url?.endsWith('/api/ask') && entry.text.includes('503')))
        consoleErrors.push(entry.text);
    } else if (message.method === 'Network.requestWillBeSent')
      requests.set(message.params.requestId, message.params.request.url);
    else if (message.method === 'Network.loadingFailed') {
      const failure = {
        url: requests.get(message.params.requestId),
        error: message.params.errorText,
      };
      if (message.params.canceled || failure.error === 'net::ERR_ABORTED')
        canceledRequests.push(failure);
      else networkFailures.push(failure);
    } else if (
      message.method === 'Network.responseReceived' &&
      message.params.response.status >= 400
    ) {
      const response = message.params.response;
      const failure = { url: response.url, status: response.status };
      if (response.url.endsWith('/api/ask') && response.status === 503)
        expectedHttpFailures.push(failure);
      else httpFailures.push(failure);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const seq = ++id;
      const timer = setTimeout(() => {
        pending.delete(seq);
        reject(Error('CDP timeout: ' + method));
      }, 10000);
      pending.set(seq, { resolve, reject, timer });
      socket.send(JSON.stringify({ id: seq, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails)
      throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expression) => {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await pause(50);
    }
    throw Error('Timed out: ' + expression);
  };
  const click = (selector) =>
    evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const type = (value) =>
    evaluate(
      `(()=>{let i=document.querySelector('#chat-input');i.value=${JSON.stringify(value)};i.dispatchEvent(new Event('input',{bubbles:true}));})()`,
    );
  const submit = () => evaluate(`document.querySelector('#chat-form').requestSubmit()`);
  const screenshot = async (name, selector) => {
    const options = { format: 'png', captureBeyondViewport: Boolean(selector) };
    if (selector)
      options.clip = await evaluate(
        `(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:Math.max(0,r.x),y:Math.max(0,r.y+scrollY),width:r.width,height:r.height,scale:1};})()`,
      );
    const shot = await send('Page.captureScreenshot', options);
    await writeFile(join(output, name + '.png'), Buffer.from(shot.data, 'base64'));
  };
  await mkdir(output, { recursive: true });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Page.navigate', { url });
  await until(`!!document.querySelector('.card') && !!document.querySelector('#chat-launcher')`);
  check(
    'desktop home has no horizontal overflow',
    await evaluate('document.documentElement.scrollWidth<=innerWidth'),
  );
  await pause(1250);
  await screenshot('desktop-home');
  await evaluate("document.getElementById('experience').scrollIntoView({behavior:'instant'})");
  await pause(400);
  check(
    'three Brightpath achievements are readable with all accordions closed',
    await evaluate(
      `[...document.querySelectorAll('.contribution')].every(el=>!el.open) && [...document.querySelectorAll('.contribution-summary-text')].length===3 && [...document.querySelectorAll('.contribution-summary-text')].every(el=>el.getBoundingClientRect().height>0) && /FastAPI/.test(document.querySelector('.contribution:nth-child(2) summary').textContent) && /Chatwoot/.test(document.querySelector('.contribution:nth-child(3) summary').textContent) && /email conversation threading/i.test(document.querySelector('.contribution:nth-child(4) summary').textContent)`,
    ),
  );
  await click('.contribution:nth-child(2) summary');
  check(
    'backend accordion still expands for additional detail',
    await evaluate(
      "document.querySelector('.contribution:nth-child(2)').open && document.querySelector('.contribution:nth-child(2) .detail-body').getBoundingClientRect().height>0",
    ),
  );
  await click('.contribution:nth-child(2) summary');
  check(
    'Brightpath LLM mechanism is visible without requiring an accordion',
    await evaluate(
      "document.querySelector('.metric').textContent.includes('conversation-context evaluation') && document.querySelector('.metric').textContent.includes('relevant context')",
    ),
  );
  await evaluate("document.getElementById('projects').scrollIntoView({behavior:'instant'})");
  await pause(500);
  check(
    'project card links are visible without hover and keep technology metadata visible',
    await evaluate(
      `[...document.querySelectorAll('.cards .card')].every(card=>{const quick=card.querySelector('.quick'),meta=card.querySelector('.meta'); return quick.querySelectorAll('a').length>=1 && getComputedStyle(quick).opacity==='1' && getComputedStyle(quick).pointerEvents!=='none' && getComputedStyle(meta).opacity==='1' && [...quick.querySelectorAll('a')].every(a=>a.getBoundingClientRect().height>0 && a.tabIndex===0);})`,
    ),
  );
  check(
    'only projects with public demos expose live demo links',
    await evaluate(
      `[...document.querySelectorAll('.cards .card')].map(el=>[...el.querySelectorAll('.quick a')].map(a=>a.textContent.trim())).every((links,i)=>links.includes('GitHub') && (links.includes('Live demo') === (i<3)))`,
    ),
  );
  check(
    'test evidence is visible on exactly the three reviewed project cards',
    await evaluate(
      "document.querySelectorAll('.card-evidence').length===3 && [...document.querySelectorAll('.card-evidence')].every(el=>el.textContent.includes('test'))",
    ),
  );
  await evaluate('window.scrollTo(0,0)');
  await evaluate('window.qaLauncher=document.querySelector("#chat-launcher")');
  await click('#chat-launcher');
  check(
    'desktop chat is non-modal',
    await evaluate(
      `document.querySelector('#chat-panel').getAttribute('aria-modal')==='false'&&!document.querySelector('#app').inert`,
    ),
  );
  check(
    'chat panel is about 400px wide',
    await evaluate(`document.querySelector('#chat-panel').getBoundingClientRect().width===400`),
  );
  await pause(400);
  await screenshot('desktop-chat');
  await type('What is your education?');
  await submit();
  await until(`document.querySelectorAll('.message.assistant').length===1`);
  check(
    'Markdown is formatted and provider HTML is inert',
    await evaluate(
      `!!document.querySelector('.message strong')&&document.querySelectorAll('.message li').length===2&&!document.querySelector('.message img')`,
    ),
  );
  check('first request has empty history', lastRequest.history.length === 0);
  await type('What stack does it use?');
  await submit();
  await until(`document.querySelectorAll('.message.assistant').length===2`);
  check(
    'follow-up sends a complete conversation turn',
    lastRequest.history.length === 2 &&
      lastRequest.history[0].role === 'user' &&
      lastRequest.history[1].role === 'assistant',
  );
  delayNext = 250;
  const beforeDuplicate = requestCount;
  await type('Explain your projects');
  await submit();
  await submit();
  await until(`document.querySelectorAll('.message.assistant').length===3`);
  check('duplicate submissions are prevented', requestCount === beforeDuplicate + 1);
  await evaluate(`document.querySelector('#chat-log').scrollTop=0`);
  delayNext = 250;
  await type('Another project question');
  await submit();
  await evaluate(`document.querySelector('#chat-log').scrollTop=0`);
  await until(`document.querySelectorAll('.message.assistant').length===4`);
  check(
    'new answer preserves position while reading older messages',
    await evaluate(`document.querySelector('#chat-log').scrollTop===0`),
  );
  await type('Draft survives navigation');
  await evaluate(`location.hash='#/education'`);
  await until(`location.hash==='#education'`);
  check(
    'navigation keeps a single stable launcher and messages',
    await evaluate(
      `qaLauncher===document.querySelector('#chat-launcher')&&document.querySelectorAll('#chat-launcher').length===1&&document.querySelectorAll('.message').length===8`,
    ),
  );
  await click('[data-chat="minimize"]');
  await click('#chat-launcher');
  check(
    'minimize preserves draft',
    await evaluate(`document.querySelector('#chat-input').value==='Draft survives navigation'`),
  );
  await send('Page.reload');
  await until(`!!document.querySelector('#chat-launcher')`);
  await click('#chat-launcher');
  check(
    'session reload preserves conversation and draft',
    await evaluate(
      `document.querySelectorAll('.message').length===8&&document.querySelector('#chat-input').value==='Draft survives navigation'`,
    ),
  );
  failNext = true;
  await type('Tell me about projects');
  await submit();
  await until(`!!document.querySelector('[data-chat="retry"]')`);
  check(
    'failed request has local fallback and retry',
    await evaluate(
      `document.querySelector('.message.assistant:last-of-type').textContent.includes('fallback')`,
    ),
  );
  await click('[data-chat="retry"]');
  await until(`document.querySelectorAll('.message.assistant').length===6`);
  check(
    'retry sends bounded valid history',
    lastRequest.history.length <= 8 && lastRequest.history.at(-1).role === 'assistant',
  );
  await click('[data-chat="clear"]');
  await click('[data-chat="cancel-clear"]');
  check(
    'cancel clear preserves messages',
    await evaluate(`document.querySelectorAll('.message').length===12`),
  );
  delayNext = 500;
  await type('A pending request');
  await submit();
  await click('[data-chat="clear"]');
  await click('[data-chat="confirm-clear"]');
  await pause(650);
  check(
    'clearing in-flight requests prevents late answers',
    await evaluate(
      `document.querySelectorAll('.message').length===0&&!document.querySelector('.chat-thinking')`,
    ),
  );
  await type('A mobile draft');
  await click('[data-chat="close"]');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 375,
    height: 812,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await click('#chat-launcher');
  check(
    'mobile panel is modal and background is inert',
    await evaluate(
      `document.querySelector('#chat-panel').getAttribute('aria-modal')==='true'&&document.querySelector('#app').inert&&document.body.classList.contains('chat-modal-open')`,
    ),
  );
  check(
    'opening mobile chat does not focus textarea',
    await evaluate(`document.activeElement.id==='chat-panel'`),
  );
  check(
    'mobile panel fits viewport',
    await evaluate(
      `document.querySelector('#chat-panel').getBoundingClientRect().width===innerWidth&&document.documentElement.scrollWidth<=innerWidth`,
    ),
  );
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Tab',
    code: 'Tab',
    windowsVirtualKeyCode: 9,
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'Tab',
    code: 'Tab',
    windowsVirtualKeyCode: 9,
  });
  check(
    'mobile tab focus remains in panel',
    await evaluate(`document.querySelector('#chat-panel').contains(document.activeElement)`),
  );
  await pause(400);
  await screenshot('mobile-chat');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 375,
    height: 430,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await pause(100);
  check(
    'composer fits a reduced mobile viewport',
    await evaluate(
      `document.querySelector('.chat-send').getBoundingClientRect().bottom<=innerHeight&&document.querySelector('.chat-send').getBoundingClientRect().top>=0`,
    ),
  );
  await send('Emulation.setDeviceMetricsOverride', {
    width: 375,
    height: 812,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  });
  check(
    'Escape closes and restores launcher focus',
    await evaluate(
      `document.querySelector('#chat-panel').hidden&&document.activeElement.id==='chat-launcher'&&!document.querySelector('#app').inert`,
    ),
  );
  await click('#chat-launcher');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await pause(100);
  check(
    'resizing preserves draft and releases mobile scroll lock',
    await evaluate(
      `document.querySelector('#chat-input').value==='A mobile draft'&&!document.querySelector('#app').inert&&!document.body.classList.contains('chat-modal-open')`,
    ),
  );
  await click('[data-chat="close"]');
  const profile = JSON.parse(await readFile(join(root, 'data', 'portfolio.json'), 'utf8'));
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await evaluate("location.hash='#home';scrollTo({top:0,behavior:'instant'})");
  await pause(200);
  check(
    'reduced motion turns off ambient animation',
    await evaluate(
      "getComputedStyle(document.querySelector('.ambient-light')).animationName==='none'",
    ),
  );
  await click('.dots button:nth-child(2)');
  check(
    'carousel selection brings CodeLens to the front',
    await evaluate(
      "document.querySelector('.slide[data-layer=\"0\"]').textContent.includes('CodeLens')",
    ),
  );
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 860,
      deviceScaleFactor: 1,
      mobile: width <= 430,
    });
    await pause(120);
    check(
      width + 'px sections and navigation fit',
      await evaluate(
        "document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('main section')].every(s=>s.getBoundingClientRect().right<=innerWidth+1)",
      ),
    );
    check(
      width + 'px section headings and metrics do not clip',
      await evaluate(
        `[...document.querySelectorAll('main h1, main h2, main h3, .highlight strong')].every(el=>el.scrollWidth<=el.clientWidth+1)`,
      ),
    );
    if (width === 390) {
      await click('.menu');
      check(
        'mobile menu opens',
        await evaluate("document.querySelector('.menu').getAttribute('aria-expanded')==='true'"),
      );
      await click('nav a[href="#projects"]');
      await until("scrollY>100 && !document.querySelector('nav.open')");
      await screenshot('mobile-projects');
    }
    if ([320, 390, 768, 1440].includes(width)) {
      for (const [i, item] of profile.projects.entries()) {
        const before = await evaluate('window.scrollY');
        await click('.card:nth-child(' + (i + 1) + ') h3 button');
        await until("document.querySelector('dialog').open");
        check(
          width + 'px ' + item.name + ' details',
          await evaluate(
            "document.querySelector('#title').textContent===" +
              JSON.stringify(item.name) +
              "&& document.querySelector('dialog .actions a:last-child').href===" +
              JSON.stringify(item.repo) +
              "&&document.querySelector('dialog .white').hidden===" +
              !item.demo +
              "&&document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1",
          ),
        );
        if (item.evidence) {
          check(
            width +
              'px ' +
              item.name +
              ' immutable test evidence link stays distinct from source link',
            await evaluate(
              "document.querySelector('dialog .project-verification a').href===" +
                JSON.stringify(item.evidence.url) +
                "&&document.querySelector('dialog .actions a:last-child').href===" +
                JSON.stringify(item.repo),
            ),
          );
        }
        if (item.image) {
          await click('.tabs button:last-child');
          await until('document.querySelector(".gallery img")?.naturalWidth>0');
          await click('.tabs button:first-child');
        }
        if (item.id === 'devpilot')
          check(
            width + 'px monitoring preview content fits its screen',
            await evaluate(
              `document.querySelector('.gallery .monitor').scrollHeight<=document.querySelector('.gallery .monitor').clientHeight+2`,
            ),
          );
        if (width === 1440) await screenshot('project-' + item.id);
        await click('dialog button');
        await pause(65);
        check(
          width + 'px ' + item.name + ' closes without a jump',
          Math.abs((await evaluate('scrollY')) - before) < 2,
        );
      }
    }
  }
  await click('.switch button:last-child');
  check(
    'list view preserves five cards',
    await evaluate("document.querySelectorAll('.cards.list .card').length===5"),
  );
  await click('.switch button:first-child');
  await click('.technology[data-skill="FastAPI"]');
  check(
    'technology selection shows experience and related projects',
    await evaluate(
      "document.querySelector('.technology[data-skill=\"FastAPI\"]').getAttribute('aria-pressed')==='true' && document.querySelector('.skill-context').textContent.includes('DevPilot')",
    ),
  );
  await click('#experience summary');
  check(
    'experience details expand',
    await evaluate("document.querySelector('#experience details').open"),
  );
  await evaluate("location.hash='#/projects/visioncontrol'");
  await until(
    "document.querySelector('dialog').open && document.querySelector('#title').textContent.includes('VisionControl')",
  );
  await click('dialog button');
  await pause(80);
  await evaluate(
    "Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>window.qaCopied=value}})",
  );
  await click('#copyEmail');
  check(
    'contact copies correct email',
    (await evaluate('window.qaCopied')) === profile.identity.publicEmail,
  );
  check(
    'email opens Gmail compose in a new tab with a native mail fallback',
    await evaluate(
      `(() => { const email = document.querySelector('[data-email-compose]'); const compose = new URL(email.href); return compose.origin === 'https://mail.google.com' && compose.searchParams.get('view') === 'cm' && compose.searchParams.get('fs') === '1' && compose.searchParams.get('to') === ${JSON.stringify(profile.identity.publicEmail)} && email.target === '_blank' && email.relList.contains('noopener') && email.relList.contains('noreferrer') && document.querySelector('.address').getAttribute('href') === ${JSON.stringify('mailto:' + profile.identity.publicEmail)}; })()`,
    ),
  );
  check(
    'contact and résumé use profile values',
    (await evaluate("document.querySelector('.phone').getAttribute('href')")) ===
      'tel:' + profile.identity.phoneUri &&
      (await evaluate("document.querySelector('a[download]').getAttribute('href')")) ===
        profile.identity.resumeUrl,
  );
  const download = await fetch(url + profile.identity.resumeUrl);
  check('résumé is a PDF', download.ok && (await download.text()).startsWith('%PDF-'));
  check(
    'final section order follows the brief',
    await evaluate(
      `JSON.stringify([...document.querySelectorAll('main > .wrap > section')].map(x=>x.id))===JSON.stringify(['about','experience','projects','engineering','skills','activity','education','contact'])`,
    ),
  );
  check(
    'highlight project count comes from portfolio data',
    await evaluate(
      `document.querySelector('.highlight strong').textContent===String(${profile.projects.length})`,
    ),
  );
  for (let i = 0; i < 6; i++) {
    await click('.insight:nth-child(' + (i + 1) + ') summary');
    check(
      'engineering insight ' + (i + 1) + ' expands all documented fields',
      await evaluate(
        `document.querySelectorAll('.insight')[${i}].open && document.querySelectorAll('.insight')[${i}].querySelectorAll('h4').length===4`,
      ),
    );
    await click('.insight:nth-child(' + (i + 1) + ') summary');
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await click('.command-trigger');
  check(
    'command palette focuses its search field',
    await evaluate(
      `document.querySelector('#command-palette').open && document.activeElement.id==='palette-search'`,
    ),
  );
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'ArrowUp',
    code: 'ArrowUp',
    windowsVirtualKeyCode: 38,
  });
  check(
    'palette ArrowUp starts at the final result',
    await evaluate(`document.activeElement===document.querySelector('.palette-option:last-child')`),
  );
  await evaluate(`document.querySelector('#palette-search').focus()`);
  await evaluate(
    `document.querySelector('#palette-search').value='VisionControl';document.querySelector('#palette-search').dispatchEvent(new Event('input'))`,
  );
  check(
    'command palette filters projects',
    await evaluate(`document.querySelectorAll('.palette-option').length===1`),
  );
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Enter',
    code: 'Enter',
    windowsVirtualKeyCode: 13,
  });
  await until(`document.querySelector('#project').open`);
  check(
    'command palette opens selected project',
    await evaluate(
      `document.querySelector('#title').textContent==='VisionControl AI' && !document.querySelector('#command-palette').open`,
    ),
  );
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  });
  await until(`!document.querySelector('#project').open`);
  check(
    'Escape restores focus to the project action',
    await evaluate(`document.activeElement===document.querySelectorAll('.card h3 button')[3]`),
  );
  for (const [i, item] of profile.projects.entries()) {
    await click('.card:nth-child(' + (i + 1) + ') .preview-toggle');
    check(
      item.name + ' has a touch accessible simulated preview',
      await evaluate(`document.querySelectorAll('.card')[${i}].classList.contains('previewing')`),
    );
    await click('.card:nth-child(' + (i + 1) + ') h3 button');
    await click('.demo-action');
    check(
      item.name + ' simulated interaction updates its local state',
      await evaluate(
        `document.querySelector('.gallery').classList.contains('demo-active') && !!document.querySelector('.demo-status').textContent`,
      ),
    );
    await click('#project .inside > .row button');
    await click('.card:nth-child(' + (i + 1) + ') .preview-toggle');
  }
  await evaluate(`document.querySelector('#activity').scrollIntoView({behavior:'instant'})`);
  await until(`document.querySelectorAll('.activity-metrics').length===2`);
  check(
    'verified activity renders calendar cells and descriptions',
    await evaluate(
      `document.querySelectorAll('.heat-cell').length===168 && !!document.querySelector('.heatmap[aria-label]')`,
    ),
  );
  check(
    'GitHub event scope is explicit and no streak is invented',
    await evaluate(
      `document.querySelector('[data-provider="github"] .activity-source-note').textContent.includes('not the annual contributions calendar') && document.querySelector('[data-provider="leetcode"] .data-note').textContent.includes('not supplied')`,
    ),
  );
  check(
    'short GitHub event window is labeled with 59 unknown days, not zero counts',
    await evaluate(
      `document.querySelectorAll('.heatmap--github .heat-cell--unavailable').length===59 && document.querySelector('.heatmap--github [title^="2026-12-05:"]').classList.contains('heat-cell--unavailable') && document.querySelector('.heatmap--github [title^="2026-12-06:"]').title==='2026-12-06: 0 public GitHub events' && document.querySelector('[data-provider="github"] .chart-caption').textContent.includes('2026-12-06 — 2026-12-30')`,
    ),
  );
  for (const [width, height, mobile] of [
    [1024, 850, false],
    [375, 812, true],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
    });
    await evaluate(`document.querySelector('#activity').scrollIntoView({behavior:'instant'})`);
    check(
      `short GitHub calendar is compact and square at ${width}px`,
      await evaluate(
        `(()=>{const g=document.querySelector('.heatmap--github'), l=document.querySelector('[data-provider="leetcode"] .heatmap'), cell=g.querySelector('[title^="2026-12-06:"]').getBoundingClientRect(), mon=g.querySelector('[title^="2026-12-07:"]').getBoundingClientRect(), sun=g.querySelector('[title^="2026-12-13:"]').getBoundingClientRect(), lc=l.querySelector('.heat-cell').getBoundingClientRect();return cell.width<=17 && Math.abs(cell.width-cell.height)<1 && Math.abs(cell.width-lc.width)<2 && g.getBoundingClientRect().height<=140 && Math.abs(cell.x-mon.x)<1 && mon.y>cell.y && sun.x>cell.x && Math.abs(sun.y-cell.y)<1 && document.documentElement.scrollWidth<=innerWidth;})()`,
      ),
    );
    await screenshot('activity-sparse-' + width, '#activity');
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  statsUnavailable = true;
  await evaluate(`location.reload()`);
  await until(`!!document.querySelector('.card')`);
  await evaluate(`document.querySelector('#activity').scrollIntoView({behavior:'instant'})`);
  await until(`document.querySelectorAll('.activity-fallback').length===2`);
  check(
    'unavailable statistics show profile links without fabricated counts',
    await evaluate(
      `!document.querySelector('.activity-metrics') && document.querySelectorAll('.activity-fallback a[href^="https:"]').length===2`,
    ),
  );
  await screenshot('activity-unavailable', '#activity');
  statsUnavailable = false;
  githubSparse = false;
  await click('[data-provider="github"] .activity-retry');
  await click('[data-provider="leetcode"] .activity-retry');
  await until(`document.querySelectorAll('.activity-metrics').length===2`);
  check(
    'full GitHub contribution calendar renders verified counts without unknown placeholders',
    await evaluate(
      `document.querySelector('.heatmap--github').getAttribute('aria-label')==='GitHub contributions' && document.querySelectorAll('.heatmap--github .heat-cell').length===84 && !document.querySelector('.heatmap--github .heat-cell--unavailable') && document.querySelector('[data-provider="github"] .chart-caption').textContent.includes('2026-10-08 — 2026-12-30')`,
    ),
  );
  for (const [width, height, mobile] of [
    [1024, 850, false],
    [375, 812, true],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
    });
    await evaluate(`document.querySelector('#activity').scrollIntoView({behavior:'instant'})`);
    check(
      `full GitHub calendar fits at ${width}px`,
      await evaluate(
        `(()=>{const g=document.querySelector('.heatmap--github'), c=g.querySelector('.heat-cell').getBoundingClientRect();return c.width<=17 && Math.abs(c.width-c.height)<1 && g.getBoundingClientRect().height<=140 && document.documentElement.scrollWidth<=innerWidth;})()`,
      ),
    );
    await screenshot('activity-contributions-' + width, '#activity');
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await screenshot('activity-available', '#activity');
  await evaluate("location.hash='#home'");
  await send('Emulation.setEmulatedMedia', { features: [] });
  await pause(250);
  await click('#chat-launcher');
  await click('[data-chat="clear"]');
  await click('[data-chat="confirm-clear"]');
  check(
    'empty composer has compact height and hidden counter',
    await evaluate(
      `document.querySelector('#chat-input').getBoundingClientRect().height>=44 && document.querySelector('#chat-input').getBoundingClientRect().height<=48 && document.querySelector('#chat-count').hidden`,
    ),
  );
  await type('x'.repeat(480));
  check(
    'character counter appears near limit',
    await evaluate(`!document.querySelector('#chat-count').hidden`),
  );
  await type('line\n'.repeat(12));
  check(
    'textarea grows to its cap',
    await evaluate(
      `document.querySelector('#chat-input').getBoundingClientRect().height===120 && document.querySelector('#chat-input').scrollHeight>120`,
    ),
  );
  const beforeIme = requestCount;
  await evaluate(
    `document.querySelector('#chat-input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,isComposing:true}))`,
  );
  check('IME composition does not submit', requestCount === beforeIme);
  streamScenario = 'success';
  await type('fixture streaming');
  await submit();
  await until(
    `!!document.querySelector('[data-streaming]') && document.querySelector('[data-streaming]').textContent.includes('VisionControl')`,
  );
  check(
    'stream content is visible before completion',
    await evaluate(
      `!document.querySelector('#chat-stop').hidden && document.querySelector('#chat-send').hidden`,
    ),
  );
  check(
    'sending resets input height and hides large suggestions',
    await evaluate(
      `document.querySelector('#chat-input').getBoundingClientRect().height<=48 && !document.querySelector('.chat-welcome')`,
    ),
  );
  await evaluate(`window.qaStreamBubble=document.querySelector('[data-streaming]')`);
  const sent = requestCount;
  await submit();
  check('streaming prevents duplicate submissions', requestCount === sent);
  await until(`document.querySelector('[data-streaming]')?.textContent.includes('Guarded')`);
  check(
    'stream updates keep one assistant bubble',
    await evaluate(
      `qaStreamBubble===document.querySelector('[data-streaming]') && document.querySelectorAll('.message.assistant').length===1`,
    ),
  );
  await screenshot('desktop-streaming');
  await until(`document.querySelector('#chat-stop').hidden`);
  check(
    'completion restores composer and response actions',
    await evaluate(
      `!document.querySelector('#chat-send').hidden && !!document.querySelector('.message.assistant [data-chat="copy"]') && !document.querySelector('.chat-thinking')`,
    ),
  );
  streamScenario = 'success';
  await type('fixture stopped');
  await submit();
  await until(`!!document.querySelector('[data-streaming]')`);
  await click('#chat-stop');
  await until(`document.querySelector('#chat-stop').hidden`);
  check(
    'stop preserves partial text and exposes retry',
    await evaluate(
      `document.querySelector('.message.assistant:last-of-type').textContent.includes('VisionControl') && !!document.querySelector('.message.assistant:last-of-type [data-chat="retry"]') && document.querySelector('.message.assistant:last-of-type').textContent.includes('interrupted')`,
    ),
  );
  streamScenario = 'success';
  await click('.message.assistant:last-of-type [data-chat="retry"]');
  await until(`document.querySelector('#chat-stop').hidden`);
  check(
    'retry completes a new bounded turn',
    lastRequest.history.length <= 8 &&
      lastRequest.history.every((message) => !message.content.includes('Generation stopped')),
  );
  streamScenario = 'interrupted';
  await type('fixture interrupted');
  await submit();
  await until(`document.querySelector('#chat-stop').hidden`);
  check(
    'midstream error keeps partial answer instead of appending local fallback',
    await evaluate(
      `document.querySelector('.message.assistant:last-of-type').textContent.includes('interrupted') && !document.querySelector('.message.assistant:last-of-type').textContent.includes('Local profile fallback')`,
    ),
  );
  streamScenario = 'table';
  await type('fixture table');
  await submit();
  await until(`document.querySelector('#chat-stop').hidden`);
  check(
    'wide Markdown table becomes safe stacked fields',
    await evaluate(
      `!!document.querySelector('.message.assistant:last-of-type dl') && !document.querySelector('.message.assistant:last-of-type table') && !!document.querySelector('.message.assistant:last-of-type ol') && !!document.querySelector('.message.assistant:last-of-type a[href="#/projects/visioncontrol"]')`,
    ),
  );
  await screenshot('desktop-chat-formatted');
  streamScenario = 'long';
  await type('fixture long');
  await submit();
  await until(
    `!!document.querySelector('[data-streaming]') && document.querySelector('#chat-log').scrollHeight>document.querySelector('#chat-log').clientHeight+100`,
  );
  await evaluate(
    `document.querySelector('#chat-log').scrollTop=0;document.querySelector('#chat-log').dispatchEvent(new Event('scroll'))`,
  );
  await pause(300);
  check(
    'streaming preserves reading position and exposes latest action',
    await evaluate(
      `document.querySelector('#chat-log').scrollTop===0 && !document.querySelector('#chat-latest').hidden`,
    ),
  );
  await click('#chat-latest');
  check(
    'latest action returns to current response',
    await evaluate(
      `document.querySelector('#chat-log').scrollHeight-document.querySelector('#chat-log').scrollTop-document.querySelector('#chat-log').clientHeight<10`,
    ),
  );
  await until(`document.querySelector('#chat-stop').hidden`);
  streamScenario = 'success';
  await type('fixture cleared');
  await submit();
  await until(`!!document.querySelector('[data-streaming]')`);
  await click('[data-chat="clear"]');
  await click('[data-chat="confirm-clear"]');
  streamScenario = 'fallback';
  await type('fixture fallback');
  await submit();
  await until(`document.querySelector('#chat-stop').hidden`);
  await pause(300);
  check(
    'clear aborts old stream and protects newer fallback answer',
    await evaluate(
      `document.querySelectorAll('.message').length===2 && document.querySelector('.message.assistant').textContent.includes('8.67') && !document.querySelector('.message.assistant').textContent.includes('VisionControl')`,
    ),
  );
  check(
    'fallback is labeled as profile data',
    await evaluate(
      `document.querySelector('.message.assistant .message-source').textContent==='Local profile answer'`,
    ),
  );
  check('canceled browser requests reach fixture disconnect cleanup', fixtureDisconnects >= 2);
  await click('[data-chat="close"]');
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 844,
      deviceScaleFactor: 1,
      mobile: width <= 430,
    });
    await click('#chat-launcher');
    check(
      `${width}px compact composer and panel fit`,
      await evaluate(
        `document.documentElement.scrollWidth<=innerWidth && document.querySelector('.chat-send:not([hidden])').getBoundingClientRect().bottom<=innerHeight && document.querySelector('#chat-input').getBoundingClientRect().height<=48`,
      ),
    );
    if (width === 375) await screenshot('mobile-chat-compact');
    await click('[data-chat="close"]');
  }
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 844,
    height: 390,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await click('#chat-launcher');
  check(
    'mobile landscape uses a viewport-sized panel with visible composer',
    await evaluate(
      `document.querySelector('#chat-panel').getBoundingClientRect().width===innerWidth && document.querySelector('.chat-send:not([hidden])').getBoundingClientRect().bottom<=innerHeight`,
    ),
  );
  await screenshot('mobile-chat-landscape');
  await click('[data-chat="close"]');
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: width < 600,
    });
    for (const id of [
      'about',
      'experience',
      'projects',
      'engineering',
      'skills',
      'activity',
      'education',
      'contact',
    ]) {
      await evaluate(`document.getElementById('${id}').scrollIntoView({behavior:'instant'})`);
      await pause(80);
      await screenshot((width === 1440 ? 'desktop' : 'mobile') + '-' + id, '#' + id);
    }
  }
  const ax = await send('Accessibility.getFullAXTree');
  const unnamed = ax.nodes.filter(
    (node) =>
      !node.ignored && ['button', 'link'].includes(node.role?.value) && !node.name?.value?.trim(),
  );
  check('all exposed buttons and links have accessible names', unnamed.length === 0);
  await writeFile(
    join(output, 'browser-diagnostics.json'),
    JSON.stringify(
      { consoleErrors, networkFailures, httpFailures, expectedHttpFailures, canceledRequests },
      null,
      2,
    ),
  );
  check('no unexpected browser console errors', consoleErrors.length === 0);
  check(
    'no unexpected failed network requests',
    networkFailures.length === 0 && httpFailures.length === 0,
  );
  check('deliberate API failure was observed', expectedHttpFailures.length === 1);
  check('no browser JavaScript exceptions', errors.length === 0);
  await writeFile(
    join(output, 'results.json'),
    JSON.stringify(
      {
        checks: results,
        requestCount,
        errors,
        consoleErrors,
        networkFailures,
        httpFailures,
        expectedHttpFailures,
        canceledRequests,
      },
      null,
      2,
    ),
  );
  console.log(`${results.length} browser checks passed. Screenshots and results: artifacts/qa/`);
} finally {
  socket?.close();
  if (browser && !browser.killed) {
    browser.kill();
    await pause(500);
  }
  if (server) await new Promise((r) => server.close(r));
  if (browserProfile)
    await rm(browserProfile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
