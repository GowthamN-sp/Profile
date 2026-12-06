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
        res.end(
          JSON.stringify({
            available: true,
            fetchedAt: 'browser QA fixture',
            metrics: [{ label: 'Fixture metric', value: 7 }],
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
  const screenshot = async (name) => {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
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
  await until(`!!document.querySelector('.hero-copy')`);
  check(
    'desktop home has no horizontal overflow',
    await evaluate('document.documentElement.scrollWidth<=innerWidth'),
  );
  await screenshot('desktop-home');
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
  await until(`!!document.querySelector('.score-row')`);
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
  await send('Emulation.setDeviceMetricsOverride', {
    width: 375,
    height: 812,
    deviceScaleFactor: 1,
    mobile: true,
  });
  for (const route of [
    '',
    'education',
    'career',
    'projects',
    'projects/devpilot',
    'skills',
    'playground',
    'journal',
    'ask',
    'life',
    'contact',
    'resume',
  ]) {
    await evaluate(`location.hash=${JSON.stringify('#/' + route)}`);
    await pause(100);
    check(
      `mobile route /${route} renders without overflow`,
      await evaluate(
        `!!document.querySelector('#main h1')&&document.documentElement.scrollWidth<=innerWidth`,
      ),
    );
  }
  await evaluate(`location.hash='#/'`);
  await pause(100);
  await screenshot('mobile-home');
  await evaluate(`location.hash='#/skills'`);
  await until(`!!document.querySelector('#skill-detail')`);
  await click('[data-action="skill"][data-index="3"]');
  check(
    'skill explorer still selects project evidence',
    await evaluate(
      `document.querySelector('#skill-detail h3').textContent==='React'&&document.querySelector('[data-action="skill"][data-index="3"]').getAttribute('aria-pressed')==='true'`,
    ),
  );
  await evaluate(`location.hash='#/projects/devpilot'`);
  await until(`!!document.querySelector('#arch-detail')`);
  await click('[data-action="arch"][data-index="2"]');
  check(
    'architecture explorer still updates responsibilities',
    await evaluate(
      `document.querySelector('#arch-detail').textContent.includes('Service records')`,
    ),
  );
  await evaluate(`location.hash='#/playground'`);
  await until(`!!document.querySelector('#binary-target')`);
  await click('[data-action="binary-reset"]');
  for (let i = 0; i < 10; i++) await click('[data-action="binary-next"]');
  check(
    'binary search demonstration still finds its target',
    await evaluate(`document.querySelector('#binary-status').textContent.includes('Found 17')`),
  );
  await evaluate(
    `document.querySelector('#terminal-input').value='whoami';document.querySelector('#terminal-form').requestSubmit()`,
  );
  check(
    'safe terminal still returns profile data',
    await evaluate(`document.querySelector('#terminal-output').textContent.includes('Gowtham')`),
  );
  await evaluate(`location.hash='#/ask'`);
  await until(`!!document.querySelector('#jd')`);
  await evaluate(`document.querySelector('#jd').value='Python React PostgreSQL'`);
  await click('[data-action="match"]');
  check(
    'recruiter matching still reports documented keywords',
    await evaluate(
      `document.querySelector('#match-output').textContent.includes('3 documented skill keywords')`,
    ),
  );
  await click('[data-action="mode"]');
  check(
    'recruiter mode keeps Life separate',
    await evaluate(
      `document.querySelector('#app').classList.contains('recruiter')&&!document.querySelector('.navlinks a[href="#/life"]')`,
    ),
  );
  await click('[data-action="mode"]');
  await click('[data-action="palette"]');
  check(
    'navigation palette remains functional',
    await evaluate(
      `document.querySelector('#palette').open&&document.activeElement.id==='palette-input'`,
    ),
  );
  await click('#palette-results a[href="#/projects"]');
  await until(`!!document.querySelector('.project-card')`);
  check(
    'palette links navigate and close dialog',
    await evaluate(`location.hash==='#/projects'&&!document.querySelector('#palette').open`),
  );
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  check(
    'reduced-motion disables route animation',
    await evaluate(`getComputedStyle(document.querySelector('#main')).animationName==='none'`),
  );
  await send('Emulation.setDeviceMetricsOverride', {
    width: 320,
    height: 700,
    deviceScaleFactor: 1,
    mobile: true,
  });
  for (const route of ['', 'education', 'projects', 'resume']) {
    await evaluate(`location.hash=${JSON.stringify('#/' + route)}`);
    await pause(100);
    check(
      `narrow 320px route /${route} has no overflow`,
      await evaluate(`document.documentElement.scrollWidth<=innerWidth`),
    );
  }

  const routes = [
    '',
    'education',
    'career',
    'projects',
    'projects/devpilot',
    'projects/codelens',
    'projects/savora',
    'projects/chatu',
    'projects/visioncontrol',
    'skills',
    'playground',
    'journal',
    'ask',
    'life',
    'contact',
    'resume',
    'not-a-route',
    'education/unexpected',
    'projects/not-a-project',
  ];
  const layoutMetrics = [];
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: width < 768,
    });
    for (const route of routes) {
      await evaluate(`location.hash=${JSON.stringify('#/' + route)}`);
      await pause(65);
      check(
        `${width}px /${route} renders without horizontal overflow`,
        await evaluate(
          `!!document.querySelector('#main h1') && document.documentElement.scrollWidth<=innerWidth`,
        ),
      );
      check(
        `${width}px /${route} uses native document scrolling`,
        await evaluate(
          `getComputedStyle(document.documentElement).scrollSnapType==='none' && getComputedStyle(document.body).overflowY!=='hidden' && !document.body.classList.contains('chat-modal-open')`,
        ),
      );
      check(
        `${width}px /${route} has named interactive controls`,
        await evaluate(
          `[...document.querySelectorAll('main button, main a')].every(el=>!!(el.textContent.trim()||el.getAttribute('aria-label')||el.querySelector('img[alt]')))`,
        ),
      );
      check(
        `${width}px /${route} retains personal branding`,
        await evaluate(
          `document.querySelector('.brand').textContent==='GOWTHAM N.' && !document.querySelector('main').textContent.includes('BECOMING')`,
        ),
      );
      if (['not-a-route', 'education/unexpected', 'projects/not-a-project'].includes(route))
        check(
          `${width}px invalid route has a noindex 404`,
          await evaluate(
            `document.querySelector('.page-head .kicker').textContent.includes('404') && document.querySelector('meta[name="robots"]').content.includes('noindex')`,
          ),
        );
      const scrollGeometry = await evaluate(
        `({height:document.documentElement.scrollHeight,viewport:innerHeight})`,
      );
      if (scrollGeometry.height > scrollGeometry.viewport + 10) {
        const scrollTarget = Math.min(121, scrollGeometry.height - scrollGeometry.viewport);
        await evaluate(`scrollTo(0,${scrollTarget})`);
        check(
          `${width}px /${route} scrolls between section boundaries`,
          await evaluate(`Math.abs(scrollY-${scrollTarget})<2`),
        );
        await evaluate(`scrollTo(0,0)`);
      }
      if (
        ['projects', 'projects/devpilot', 'projects/codelens', 'projects/savora'].includes(route)
      ) {
        await evaluate(`document.querySelectorAll('main img').forEach(img=>img.loading='eager')`);
        await until(
          `[...document.querySelectorAll('main img')].every(img=>img.complete && img.naturalWidth>0)`,
        );
      }
    }
    await evaluate(`location.hash='#/'`);
    await pause(100);
    await send('Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      x: Math.min(200, width - 20),
      y: 450,
      deltaX: 0,
      deltaY: 317,
    });
    await pause(100);
    check(`${width}px mouse wheel advances document`, await evaluate(`scrollY>0`));
    const before = await evaluate('scrollY');
    await click('[data-action="mode"]');
    await pause(50);
    check(
      `${width}px recruiter toggle preserves scroll position`,
      await evaluate(`Math.abs(scrollY-${before})<2`),
    );
    await click('[data-action="mode"]');
    await evaluate(`location.hash='#/contact'`);
    await pause(80);
    check(
      `${width}px email and telephone use native actions`,
      await evaluate(
        `document.querySelector('a[href^="mailto:"]')?.href.includes('@') && document.querySelector('a[href^="tel:"]')?.href.includes('+91')`,
      ),
    );
    if ([320, 1440].includes(width)) await screenshot(`contact-${width}`);
    await click('[data-action="palette"]');
    check(
      `${width}px palette fits viewport`,
      await evaluate(
        `document.querySelector('#palette').getBoundingClientRect().width<=innerWidth && document.body.classList.contains('dialog-open')`,
      ),
    );
    check(
      `${width}px palette entries omit empty metadata`,
      await evaluate(
        `[...document.querySelectorAll('#palette-results [role="option"]>span:first-child')].every(item=>!/[·|]\\s*$/.test(item.textContent) && !/undefined|null/.test(item.textContent))`,
      ),
    );
    await evaluate(
      `document.querySelector('#palette-input').value='RAG';document.querySelector('#palette-input').dispatchEvent(new Event('input'))`,
    );
    check(
      `${width}px technology search finds CodeLens`,
      await evaluate(`document.querySelector('#palette-results').textContent.includes('CodeLens')`),
    );
    if ([320, 1440].includes(width)) await screenshot(`palette-${width}`);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown' });
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
    });
    await pause(60);
    await until(
      `!document.querySelector('#palette').open && !document.body.classList.contains('dialog-open') && document.activeElement.dataset.action==='palette'`,
    );
    check(
      `${width}px palette Escape restores focus and scrolling`,
      await evaluate(
        `!document.querySelector('#palette').open && !document.body.classList.contains('dialog-open') && document.activeElement.dataset.action==='palette'`,
      ),
    );
    layoutMetrics.push({
      width,
      documentWidth: await evaluate('document.documentElement.scrollWidth'),
    });
  }
  await evaluate(`location.hash='#/projects/devpilot'`);
  await until(`!!document.querySelector('.image-preview')`);
  await click('.image-preview');
  await pause(60);
  check(
    'image preview opens as a native modal',
    await evaluate(
      `document.querySelector('#image-dialog').open && document.querySelector('#image-dialog img').naturalWidth>0`,
    ),
  );
  await screenshot('image-preview');
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  });
  await pause(60);
  check(
    'image preview restores scroll and focus',
    await evaluate(
      `!document.querySelector('#image-dialog').open && !document.body.classList.contains('dialog-open') && document.activeElement.classList.contains('image-preview')`,
    ),
  );
  await evaluate(`location.hash='#/contact'`);
  await pause(80);
  await evaluate(
    `Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.qaCopied=value;}}})`,
  );
  await click('[data-action="copy-contact"][data-field="publicEmail"]');
  check(
    'copy email provides feedback',
    await evaluate(
      `window.qaCopied.includes('@') && document.querySelector('#contact-feedback').textContent.includes('Copied')`,
    ),
  );
  await click('[data-action="copy-contact"][data-field="phone"]');
  check(
    'copy phone uses canonical value',
    await evaluate(`window.qaCopied.includes('9036903971')`),
  );
  const profile = JSON.parse(await readFile(join(root, 'data', 'portfolio.json'), 'utf8'));
  const resumePath = profile.identity.resumeUrl || '/assets/documents/gowtham-n-resume.pdf';
  check(
    'contact downloads the configured résumé',
    await evaluate(
      `document.querySelector('a[download]').getAttribute('href')===${JSON.stringify(resumePath)}`,
    ),
  );
  const download = await fetch(url + resumePath);
  check('résumé download serves a PDF', download.ok && (await download.text()).startsWith('%PDF-'));
  await send('Performance.enable');
  const performance = await send('Performance.getMetrics');
  await writeFile(
    join(output, 'layout-metrics.json'),
    JSON.stringify({ layoutMetrics, performance }, null, 2),
  );

  for (const route of routes) {
    await send('Page.navigate', { url: url + '/#/' + route });
    await until(`!!document.querySelector('#main h1')`);
    check(`direct load /${route} renders`, await evaluate(`!!document.querySelector('#main h1')`));
    await send('Page.reload', { ignoreCache: true });
    await until(`!!document.querySelector('#main h1')`);
    check(`refresh /${route} renders`, await evaluate(`!!document.querySelector('#main h1')`));
  }
  await evaluate(`location.hash='#/playground'`);
  await until(`!!document.querySelector('#rag-query')`);
  await click('[data-action="api-demo"]');
  check(
    'API playground identifies simulation',
    await evaluate(
      `document.querySelector('#api-output').textContent.includes('"simulation": true')`,
    ),
  );
  await click('[data-action="rag-demo"]');
  check(
    'RAG demonstration retrieves project context',
    await evaluate(`document.querySelector('#rag-output').textContent.includes('DevPilot')`),
  );
  for (let index = 0; index < 3; index++) await click('[data-action="incident-fail"]');
  check(
    'incident simulation opens after three failures',
    await evaluate(
      `document.querySelector('#incident-output').textContent.includes('Incident open')`,
    ),
  );
  await click('[data-action="incident-ok"]');
  check(
    'incident simulation recovers',
    await evaluate(`document.querySelector('#incident-output').textContent.includes('Healthy')`),
  );
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await click('[data-action="menu"]');
  check(
    'mobile menu exposes navigation',
    await evaluate(
      `document.querySelector('#navlinks').classList.contains('open') && document.querySelector('[data-action="menu"]').getAttribute('aria-expanded')==='true'`,
    ),
  );
  await click('[data-action="palette"]');
  check(
    'palette closes competing mobile navigation',
    await evaluate(`!document.querySelector('#navlinks').classList.contains('open')`),
  );
  await click('[data-action="close-palette"]');
  await until(`!document.querySelector('#palette').open`);
  await evaluate(`location.hash='#/'`);
  await until(`!!document.querySelector('.hero-copy')`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 650 }] });
  for (const y of [600, 500, 400, 300])
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y }] });
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await pause(200);
  check('mobile touch gesture advances native scrolling', await evaluate(`scrollY>0`));
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await evaluate(`scrollTo(0,0); document.activeElement?.blur()`);
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'PageDown',
    code: 'PageDown',
    windowsVirtualKeyCode: 34,
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'PageDown',
    code: 'PageDown',
    windowsVirtualKeyCode: 34,
  });
  await pause(200);
  check('PageDown advances native scrolling', await evaluate(`scrollY>0`));
  await click('[data-action="palette"]');
  await evaluate(
    `document.querySelector('#palette-input').value='SSLC';document.querySelector('#palette-input').dispatchEvent(new Event('input'))`,
  );
  check(
    'qualification search omits missing institution separator',
    await evaluate(
      `document.querySelector('#palette-results [role="option"]>span').textContent==='SSLC'`,
    ),
  );
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Enter',
    code: 'Enter',
    windowsVirtualKeyCode: 13,
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'Enter',
    code: 'Enter',
    windowsVirtualKeyCode: 13,
  });
  await until(`location.hash==='#/education' && !document.querySelector('#palette').open`);
  check('Enter selects keyboard search result', true);
  for (const modifier of [2, 4]) {
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'k',
      code: 'KeyK',
      windowsVirtualKeyCode: 75,
      modifiers: modifier,
    });
    await send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'k',
      code: 'KeyK',
      windowsVirtualKeyCode: 75,
      modifiers: modifier,
    });
    await until(`document.querySelector('#palette').open`);
    check(`${modifier === 2 ? 'Ctrl' : 'Cmd'}+K opens palette`, true);
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'k',
      code: 'KeyK',
      windowsVirtualKeyCode: 75,
      modifiers: modifier,
    });
    await send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'k',
      code: 'KeyK',
      windowsVirtualKeyCode: 75,
      modifiers: modifier,
    });
    await until(`!document.querySelector('#palette').open`);
    check(`${modifier === 2 ? 'Ctrl' : 'Cmd'}+K toggles palette closed`, true);
  }
  await evaluate(`location.hash='#/projects/devpilot'`);
  await until(`!!document.querySelector('.image-preview')`);
  await click('.image-preview');
  await until(`document.querySelector('#image-dialog').open`);
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'k',
    code: 'KeyK',
    windowsVirtualKeyCode: 75,
    modifiers: 2,
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'k',
    code: 'KeyK',
    windowsVirtualKeyCode: 75,
    modifiers: 2,
  });
  await until(
    `document.querySelector('#palette').open && !document.querySelector('#image-dialog').open`,
  );
  check(
    'quick navigation replaces image dialog without losing scroll lock',
    await evaluate(`document.body.classList.contains('dialog-open')`),
  );
  await click('[data-action="close-palette"]');
  await until(`!document.body.classList.contains('dialog-open')`);
  check('closing switched dialog releases scrolling', true);
  await evaluate(`location.hash='#/education'`);
  await until(`!!document.querySelector('summary')`);
  const detailCount = await evaluate(`document.querySelectorAll('summary').length`);
  for (let index = 0; index < detailCount; index++) {
    await evaluate(`document.querySelectorAll('summary')[${index}].click()`);
    check(
      `academic details ${index + 1} expand`,
      await evaluate(`document.querySelectorAll('details')[${index}].open`),
    );
  }
  for (const project of profile.projects) {
    await evaluate(`location.hash=${JSON.stringify('#/projects/' + project.id)}`);
    await until(`!!document.querySelector('#arch-detail')`);
    for (let index = 0; index < project.architecture.length; index++) {
      await click(`[data-action="arch"][data-index="${index}"]`);
      check(
        `${project.name} architecture component ${index + 1}`,
        await evaluate(
          `document.querySelector('#arch-detail').textContent===${JSON.stringify(project.architecture[index].detail)}`,
        ),
      );
    }
    await click('[data-action="trailer"]');
    check(
      `${project.name} project story opens`,
      await evaluate(`!!document.querySelector('[data-action="stop-trailer"]')`),
    );
    if (project.id === 'devpilot')
      await until(`document.querySelector('#trailer .kicker').textContent.includes('02')`);
    await click('[data-action="stop-trailer"]');
    check(
      `${project.name} project story closes`,
      await evaluate(`document.querySelector('#trailer').innerHTML===''`),
    );
    if (project.image) {
      await click('.image-preview');
      await until(
        `document.querySelector('#image-dialog img').complete && document.querySelector('#image-dialog img').naturalWidth>0`,
      );
      check(`${project.name} expanded screenshot loads`, true);
      await click('[data-action="close-image"]');
      await until(`!document.querySelector('#image-dialog').open`);
    }
  }
  await evaluate(`location.hash='#/skills'`);
  await until(`!!document.querySelector('#skill-detail')`);
  for (let index = 0; index < profile.skills.length; index++) {
    await click(`[data-action="skill"][data-index="${index}"]`);
    check(
      `${profile.skills[index].name} evidence renders`,
      await evaluate(
        `document.querySelector('#skill-detail h3').textContent===${JSON.stringify(profile.skills[index].name)}`,
      ),
    );
  }
  for (const provider of ['github', 'leetcode']) {
    await click(`[data-action="${provider}"]`);
    await until(`document.querySelector('#${provider}').textContent.includes('Fixture metric')`);
    check(`${provider} UI renders API data`, true);
  }
  await evaluate(`location.hash='#/projects'`);
  await until(`!!document.querySelector('#project-list')`);
  if (profile.integrations.devpilotEnabled) {
    await until(`!!document.querySelector('[data-action="monitor"]')`);
    await click('[data-action="monitor"]');
    await until(`document.querySelector('#monitor').textContent.includes('not configured')`);
    check('unconfigured monitoring UI shows an honest fallback', true);
  } else {
    check(
      'disabled live monitoring stays out of the public page',
      await evaluate(`!document.querySelector('[data-action="monitor"]')`),
    );
  }
  await evaluate(`location.hash='#/ask'`);
  await until(`!!document.querySelector('#jd')`);
  await evaluate(`document.querySelector('#jd').value='Python FastAPI React'`);
  await click('[data-action="ai-match"]');
  await until(`document.querySelector('#match-output').textContent.includes('AI-generated')`);
  check(
    'optional recruiter AI review renders escaped API answer',
    await evaluate(
      `!document.querySelector('#match-output img') && document.querySelector('#match-output').textContent.includes('<img')`,
    ),
  );
  await evaluate(`location.hash='#/resume'`);
  await until(`!!document.querySelector('[data-action="print"]')`);
  await evaluate(`window.print=()=>{window.qaPrinted=true;}`);
  await click('[data-action="print"]');
  check('print action calls browser print', await evaluate(`window.qaPrinted===true`));
  check(
    'resume page links to the configured original PDF',
    await evaluate(`!!document.querySelector('main a[href="${resumePath}"]')`),
  );
  await click('#chat-launcher');
  await evaluate(
    `window.SpeechRecognition=class {start(){setTimeout(()=>{this.onresult({results:[[{transcript:'Recognized test'}]]});this.onend?.();},0)} abort(){this.onend?.()} stop(){this.onend?.()}};`,
  );
  await click('[data-chat="voice"]');
  await until(`document.querySelector('#chat-input').value.includes('Recognized test')`);
  check(
    'voice input keeps transcript editable before sending',
    await evaluate(`document.querySelector('#chat-notice').textContent.includes('Review')`),
  );
  await evaluate(
    `window.SpeechRecognition=class {start(){throw Error('Microphone denied')} abort(){} stop(){}}`,
  );
  await click('[data-chat="voice"]');
  check(
    'voice denial offers usable feedback',
    await evaluate(
      `document.querySelector('#chat-notice').textContent.includes('could not be started')`,
    ),
  );
  await type('education');
  await submit();
  await until(`!!document.querySelector('.message.assistant')`);
  await evaluate(
    `Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel(){window.qaSpeechCanceled=true;},speak(utterance){window.qaSpoken=utterance.text;}}});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.qaCopied=value;}}});`,
  );
  await click('[data-chat="speak"]');
  check(
    'read aloud passes answer to speech synthesis',
    await evaluate(`window.qaSpoken.includes('Browser QA answer') && window.qaSpeechCanceled`),
  );
  await click('[data-chat="copy"]');
  await until(`document.querySelector('#chat-notice').textContent.includes('copied')`);
  check(
    'chat answer copy provides feedback',
    await evaluate(`window.qaCopied.includes('Browser QA answer')`),
  );
  await click('[data-chat="minimize"]');
  check(
    'minimize closes widget and cancels playback',
    await evaluate(`document.querySelector('#chat-panel').hidden && window.qaSpeechCanceled`),
  );
  await evaluate(`location.hash='#/projects'`);
  await until(`!!document.querySelector('#project-list')`);
  await click('[data-action="project-filter"][data-category^="Computer Vision"]');
  check(
    'Computer Vision filter selects only VisionControl',
    await evaluate(
      `document.querySelectorAll('#project-list .project-card').length===1 && document.querySelector('#project-list').textContent.includes('VisionControl AI') && !document.querySelector('#project-list a[href^="https://devpilot-demo"]')`,
    ),
  );
  await click('[data-action="project-filter"][data-category="All"]');
  check(
    'project filter restores all five projects',
    await evaluate(`document.querySelectorAll('#project-list .project-card').length===5`),
  );
  await click('[data-action="palette"]');
  await evaluate(
    `document.querySelector('#palette-input').value='OpenCV';document.querySelector('#palette-input').dispatchEvent(new Event('input'))`,
  );
  check(
    'VisionControl appears in technology navigation search',
    await evaluate(
      `document.querySelector('#palette-results').textContent.includes('VisionControl AI')`,
    ),
  );
  await click('[data-action="close-palette"]');
  await until(`!document.querySelector('#palette').open`);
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
  await screenshot('desktop-streaming');
  await until(`document.querySelector('[data-streaming]').textContent.includes('Guarded')`);
  check(
    'stream updates keep one assistant bubble',
    await evaluate(
      `qaStreamBubble===document.querySelector('[data-streaming]') && document.querySelectorAll('.message.assistant').length===1`,
    ),
  );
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
  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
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
