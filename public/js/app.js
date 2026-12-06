import { html } from './utils/html.js';
import { createDialogs } from './features/dialogs.js';
import { escapeHtml as e, link, binarySteps, matchSkills, terminalCommand } from './core.js';
import * as views from './views.js';
import { createChat } from './chat.js';
const root = document.querySelector('#app');
let assistant, dialogs;
let lastRoute;
const palette = document.querySelector('#palette');
let nav = [];
let d,
  mode = 'story',
  incident = 0,
  incidentOpen = false,
  steps = [],
  step = -1,
  trailerTimer;
try {
  mode = localStorage.getItem('portfolio-mode') === 'recruiter' ? 'recruiter' : 'story';
} catch {}
const values = [2, 5, 8, 11, 14, 17, 21, 27, 32];
function route() {
  return location.hash.startsWith('#/') ? location.hash.slice(2) : '';
}
const $ = (id) => document.getElementById(id);
function navHtml(active) {
  return html`<header class="top">
    <div class="shell nav">
      <a class="brand" href="#/" aria-label="${e(d.identity.brand)} Home">${e(d.identity.brand)}</a>
      <nav class="navlinks" id="navlinks" aria-label="Main navigation">
        ${nav.map(([r, n]) => html`<a href="#/${r}" ${active === r ? 'class="active" aria-current="page"' : ''} ${r === 'life' ? 'data-personal="true"' : ''}>${n}</a>`).join('')}
      </nav>
      <div class="nav-actions">
        <button
          class="btn small"
          data-action="mode"
          aria-pressed="${mode === 'recruiter'}"
          title="Toggle recruiter mode"
        >
          <span aria-hidden="true">◉</span
          ><span class="mode-label">${mode === 'recruiter' ? 'Recruiter' : 'Story'}</span></button
        ><button
          class="btn small"
          data-action="palette"
          title="Quick navigation (Ctrl or Cmd + K)"
          aria-label="⌘ K Quick navigation"
        >
          ⌘ K</button
        ><button
          class="btn small mobile"
          data-action="menu"
          aria-controls="navlinks"
          aria-expanded="false"
        >
          Menu
        </button>
      </div>
    </div>
  </header>`;
}
function render() {
  clearInterval(trailerTimer);
  const segments = route().split('/');
  const [page, id] = segments;
  const active = page || '';
  const f = {
    education: views.education,
    career: views.career,
    projects: id ? (x) => views.project(x, id) : views.projects,
    skills: views.skills,
    playground: views.playground,
    journal: views.journal,
    ask: views.ask,
    life: views.life,
    contact: views.contact,
    resume: views.resume,
  }[page];
  const invalidRoute = Boolean(
    (page && !f) ||
    segments.length > (page === 'projects' ? 2 : 1) ||
    (page === 'projects' && id && !d.projects.some((project) => project.id === id)),
  );
  const content = invalidRoute ? views.missing() : page ? f(d) : views.home(d);
  root.className = mode === 'recruiter' ? 'recruiter' : '';
  root.innerHTML = html`${navHtml(active)}
    <main id="main" class="fade" tabindex="-1">${content}</main>
    <footer class="footer">
      <div class="shell footer-inner">
        <div>
          <div class="kicker">${e(d.identity.brand)} · ${e(d.identity.tagline)}</div>
          <h2>Let’s build something useful.</h2>
          <p>${e(d.identity.name)} · ${e(d.identity.role)}</p>
        </div>
        <div class="footer-links">
          ${Object.entries(d.identity.links)
            .map(([n, u]) => link(u, n, ''))
            .join('')}<a href="#/resume">Résumé ↗</a>
        </div>
      </div>
    </footer>`;
  const projectName = page === 'projects' && id ? d.projects.find((p) => p.id === id)?.name : '';
  document.title = `${invalidRoute ? '404' : projectName || nav.find(([r]) => r === active)?.[1] || 'Portfolio'} — ${d.identity.name}`;
  let robots = document.querySelector('meta[name="robots"]');
  if (!robots) {
    robots = document.createElement('meta');
    robots.name = 'robots';
    document.head.append(robots);
  }
  robots.content =
    (page === 'life' && !d.life.published) || invalidRoute ? 'noindex, nofollow' : 'index, follow';
  if (page === 'playground' && !invalidRoute) {
    steps = [];
    step = -1;
    incident = 0;
    incidentOpen = false;
    drawBinary();
  }
  if (mode === 'recruiter') {
    root.querySelectorAll('[data-personal]').forEach((x) => (x.hidden = true));
  }
  // The browser owns first-load position; scrolling here forces layout before first paint.
  if (lastRoute !== undefined && lastRoute !== route())
    window.scrollTo({ top: 0, behavior: 'instant' });
  lastRoute = route();
}
function drawBinary() {
  const s = steps[step];
  $('binary-bars').innerHTML = values
    .map(
      (v, i) =>
        html`<div
          class="bar ${s?.mid === i ? (s.found ? 'found' : 'active') : ''}"
          style="height:${(v / 32) * 100}%${s && (i < s.lo || i > s.hi) ? ';opacity:.24' : ''}"
        >
          ${v}
        </div>`,
    )
    .join('');
  $('binary-status').textContent = s
    ? `Step ${step + 1}: ${s.message}`
    : 'Click Start to initialize the algorithm.';
}
function resetBinary() {
  const v = $('binary-target').valueAsNumber;
  if (!Number.isFinite(v)) {
    $('binary-status').textContent = 'Enter a numeric target.';
    return false;
  }
  steps = binarySteps(values, v);
  step = 0;
  drawBinary();
  return true;
}
function openPalette() {
  dialogs.openPalette();
}
async function request(url, options = {}) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(18000) });
  if (!r.ok) throw new Error('Service unavailable (' + r.status + ')');
  return r.json();
}
async function loadStats(kind) {
  const el = $(kind);
  if (!el) return;
  el.textContent = 'Loading public data…';
  try {
    const x = await request('/api/stats?kind=' + kind);
    if (!el.isConnected) return;
    if (!x.available) {
      el.textContent = x.message || 'Live statistics unavailable.';
      return;
    }
    el.innerHTML = html`<div class="grid two">
        ${x.metrics
          .map(
            (m) =>
              html`<div>
                <div class="score" style="font-size:38px">${e(m.value)}</div>
                <span class="subtle">${e(m.label)}</span>
              </div>`,
          )
          .join('')}
      </div>
      <p class="subtle">Updated ${e(x.fetchedAt)}</p>`;
  } catch {
    el.textContent = 'Live data temporarily unavailable. Use the profile link.';
  }
}
async function loadMonitor() {
  const el = $('monitor');
  el.textContent = 'Checking configured endpoint…';
  try {
    const x = await request('/api/status');
    if (!x.available) {
      el.textContent = x.message;
      return;
    }
    el.innerHTML = html`<div class="grid two">
        ${x.services
          .map(
            (s) =>
              html`<div class="card">
                <h3>${e(s.name)}</h3>
                <p>${e(s.status)}</p>
                ${s.latencyMs !== null ? `<p>${e(s.latencyMs)} ms</p>` : ''}
              </div>`,
          )
          .join('')}
      </div>
      <p class="subtle">Fetched ${e(x.fetchedAt)}. Source: configured DevPilot endpoint.</p>`;
  } catch {
    el.textContent = 'Monitoring endpoint unavailable.';
  }
}
function showTrailer(p) {
  clearInterval(trailerTimer);
  const el = $('trailer');
  const frames = [
    ['01 / The problem', p.problem],
    ['02 / The approach', p.solution],
    ['03 / The stack', p.stack.join(' · ')],
    ['04 / The challenge', p.challenge],
  ];
  let i = 0;
  function show() {
    el.innerHTML = html`<div class="card fade" style="margin-top:24px;min-height:175px">
      <div class="kicker">${e(frames[i][0])}</div>
      <h2 style="font-size:36px;margin:16px 0">${e(frames[i][1])}</h2>
      <div class="actions">
        <button class="btn small" data-action="stop-trailer">Close story</button
        ><span class="subtle">${i + 1} / ${frames.length}</span>
      </div>
    </div>`;
  }
  show();
  trailerTimer = setInterval(() => {
    if (i === frames.length - 1) {
      clearInterval(trailerTimer);
      return;
    }
    i++;
    show();
  }, 3500);
}
function match() {
  const text = $('jd').value.trim();
  const output = $('match-output');
  if (!text) {
    output.textContent = 'Enter a job description first.';
    return;
  }
  const found = matchSkills(text, d);
  output.innerHTML = html`<div class="notice">
      ${found.length} documented skill keywords matched. This is not a hiring score or an assessment
      of proficiency.
    </div>
    ${found.map((s) => html`<p><strong>${e(s.name)}</strong> — ${e(s.description)} ${s.projects.map((id) => html`<a href="#/projects/${e(id)}">${e(d.projects.find((p) => p.id === id)?.name || id)} ↗</a>`).join(' ')}</p>`).join('') || '<p>No exact skill keywords matched. Other requirements have not been verified.</p>'}`;
}
async function aiMatch() {
  const text = $('jd').value.trim();
  if (!text) {
    $('match-output').textContent = 'Enter a job description first.';
    return;
  }
  match();
  const el = $('match-output');
  el.insertAdjacentHTML('beforeend', '<p class="subtle">Requesting optional AI review…</p>');
  try {
    const r = await request('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: text.slice(0, 4000), task: 'match' }),
    });
    if (el.isConnected)
      el.insertAdjacentHTML(
        'beforeend',
        `<div class="notice">${e(r.source)}<p style="white-space:pre-wrap">${e(r.answer)}</p></div>`,
      );
  } catch {
    if (el.isConnected)
      el.insertAdjacentHTML(
        'beforeend',
        '<p>AI review unavailable; use the documented keyword results above.</p>',
      );
  }
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-action]');
  if (!b || !d) return;
  const a = b.dataset.action;
  if (a === 'preview') {
    dialogs.showImage(b.dataset.id);
  } else if (a === 'close-image') {
    document.querySelector('#image-dialog').close();
  } else if (a === 'copy-contact') {
    dialogs.copyContact(b.dataset.field);
  } else if (a === 'mode') {
    mode = mode === 'story' ? 'recruiter' : 'story';
    try {
      localStorage.setItem('portfolio-mode', mode);
    } catch {}
    render();
  } else if (a === 'menu') {
    const n = $('navlinks');
    const open = n.classList.toggle('open');
    b.setAttribute('aria-expanded', String(open));
  } else if (a === 'palette') {
    openPalette();
  } else if (a === 'close-palette' || a === 'palette-link') {
    palette.close();
  } else if (a === 'chat') {
    assistant.open();
  } else if (a === 'suggest') {
    assistant.ask(b.dataset.question);
  } else if (a === 'project-filter') {
    const category = b.dataset.category;
    $('project-list').innerHTML = d.projects
      .filter((project) => category === 'All' || project.category === category)
      .map(views.projectCard)
      .join('');
    root
      .querySelectorAll('[data-action="project-filter"]')
      .forEach((button) => button.setAttribute('aria-pressed', String(button === b)));
  } else if (a === 'skill') {
    const i = Number(b.dataset.index);
    $('skill-detail').innerHTML = views.skillDetail(d, i);
    root
      .querySelectorAll('[data-action="skill"]')
      .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  } else if (a === 'arch') {
    const p = d.projects.find((p) => p.id === b.dataset.id);
    $('arch-detail').textContent = p.architecture[Number(b.dataset.index)].detail;
    root
      .querySelectorAll('[data-action="arch"]')
      .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  } else if (a === 'binary-reset') {
    resetBinary();
  } else if (a === 'binary-next') {
    if (step < 0) {
      resetBinary();
      return;
    }
    if (step < steps.length - 1) step++;
    drawBinary();
  } else if (a === 'api-demo') {
    const code = Number($('api-scenario').value);
    $('api-output').textContent = JSON.stringify(
      {
        simulation: true,
        status: code,
        body:
          code === 200
            ? { status: 'healthy' }
            : code === 503
              ? { error: 'Service unavailable' }
              : { error: 'Unauthorized' },
      },
      null,
      2,
    );
  } else if (a === 'rag-demo') {
    const terms = $('rag-query')
      .value.toLowerCase()
      .split(/\W+/)
      .filter((x) => x.length > 2);
    const hits = d.projects
      .map((p) => ({
        p,
        score: terms.filter((t) => JSON.stringify(p).toLowerCase().includes(t)).length,
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    $('rag-output').textContent = hits.length
      ? hits.map((x) => `${x.p.name} [${x.score} matched terms]\n${x.p.description}`).join('\n\n')
      : 'No matching project context.';
  } else if (a.startsWith('incident-')) {
    if (a === 'incident-fail') {
      incident++;
      if (incident >= 3) incidentOpen = true;
    } else {
      incident = 0;
      incidentOpen = false;
    }
    $('incident-output').textContent =
      `${incidentOpen ? 'Incident open' : incident ? 'Degraded' : 'Healthy'} · ${incident} consecutive failures${incidentOpen ? '\nAlert would be queued in a real system.' : ''}`;
  } else if (a === 'github' || a === 'leetcode') {
    loadStats(a);
  } else if (a === 'monitor') {
    loadMonitor();
  } else if (a === 'trailer') {
    showTrailer(d.projects.find((p) => p.id === b.dataset.id));
  } else if (a === 'stop-trailer') {
    clearInterval(trailerTimer);
    $('trailer').innerHTML = '';
  } else if (a === 'match') {
    match();
  } else if (a === 'ai-match') {
    aiMatch();
  } else if (a === 'print') {
    window.print();
  }
});
document.addEventListener('submit', (ev) => {
  if (ev.target.id === 'terminal-form') {
    ev.preventDefault();
    const input = $('terminal-input');
    const cmd = input.value.trim().slice(0, 100);
    if (!cmd) return;
    const out = $('terminal-output');
    out.textContent =
      cmd.toLowerCase() === 'clear'
        ? ''
        : (out.textContent + '\n$ ' + cmd + '\n' + terminalCommand(cmd, d)).slice(-10000);
    out.scrollTop = out.scrollHeight;
    input.value = '';
  }
});
document.addEventListener('keydown', (ev) => {
  if (
    (ev.ctrlKey || ev.metaKey) &&
    !ev.altKey &&
    !ev.shiftKey &&
    ev.key.toLowerCase() === 'k' &&
    d
  ) {
    ev.preventDefault();
    assistant.close();
    openPalette();
  }
});
document.querySelector('.skip').addEventListener('click', (ev) => {
  ev.preventDefault();
  $('main')?.focus();
  $('main')?.scrollIntoView();
});
window.addEventListener('hashchange', () => {
  if (d) render();
});
try {
  const r = await fetch('/data/portfolio.json');
  if (!r.ok) throw Error('Content unavailable');
  d = await r.json();
  nav = d.navigation.map((n) => [n.path, n.label]);
  render();
  assistant = createChat(d);
  dialogs = createDialogs(d, assistant);
} catch (err) {
  root.innerHTML =
    '<main class="shell section"><h1>Unable to load portfolio.</h1><p>Please refresh the page or try again later.</p></main>';
  console.error(err);
}
