import { escapeHtml } from '../core.js';

export function createPreviews(projects) {
  function previewIndex(p) {
    return ['devpilot', 'codelens', 'savora', 'visioncontrol', 'tinycache'].indexOf(p.id);
  }

  const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
  const logo = (p) =>
    '<svg class="emblem" viewBox="0 0 24 24"><path d="' + escapeHtml(p.icon) + '"/></svg>';
  const samples = [
    'API latency rose briefly before returning to normal.',
    'A sample answer is grounded in an indexed document.',
    'One margherita pizza added to the cart by voice.',
    'Index fingertip draws a stroke on the virtual canvas.',
    'A sample cache key expires and a read changes from hit to miss.',
  ];
  function dashboard(key) {
    const curve =
      'M0 90 L8 87 15 91 24 70 33 79 42 76 50 88 62 84 74 50 79 62 88 57 99 70 108 65 116 69 126 41 132 56 144 53 150 66 159 58 168 65 175 52 183 72 192 69 199 74 205 69 214 83 222 78 229 81 235 60 242 65 251 44 257 53 269 49 277 35 285 42 294 29 303 37 311 20 320 24 327 6 337 39 342 35 351 52 357 39 365 41 372 32 382 36 390 23 400 30';
    return `<div class="monitor"><div class="sampletitle">Overview <span class="ok">● All systems operational</span></div>
 <div class="stats"><span>Uptime<b>99.98<small>%</small></b></span><span>Avg. latency<b>124 <small>ms</small></b></span><span>Active incidents<b>0</b></span></div>
 <div class="plot"><div>Response time <small>Last 24 hours</small></div>
 <svg viewBox="0 0 400 110" preserveAspectRatio="none">
 <defs><linearGradient id="g${key}" x2="0" y2="1"><stop stop-color="#8274ff" stop-opacity=".55"/><stop offset="1" stop-color="#8274ff" stop-opacity=".015"/></linearGradient></defs>
 <path d="M0 20H400M0 52H400M0 84H400" stroke="#ffffff18" stroke-width="1" stroke-dasharray="3 4"/>
 <path class="area" fill="url(#g${key})" stroke="none" d="${curve}V110H0Z"/>
 <path d="${curve}" stroke="#9387ff" stroke-width="2.1" opacity=".7"/>
 <path class="trace" d="${curve}" stroke="#a296ff" stroke-width="2.4" pathLength="1"/>
 <circle r="3.4" cx="399" cy="30" fill="#eeeaff" stroke="#927aff"/></svg>
 <div class="time"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>Now</span></div></div>
 <div class="deployment"><span>↳ Release v1.4.2</span><span>Checks completed</span></div><div class="toast">✓ &nbsp; API service recovered</div></div>`;
  }
  function preview(i, key) {
    if (i < 0) return '<div class="sampletitle">Project overview</div>';
    if (i === 0) return dashboard(key);
    if (i === 1)
      return `<div class="lens"><div class="sampletitle">Knowledge chat <span class="ok">● Ready</span></div><div class="uploaded">${icon('doc')} Indexing guide.pdf</div><span class="msg query">How are answers grounded?</span><div class="bot">${icon('spark')}<span class="typed">Retrieve context, then generate an answer.</span></div><div class="source">Source: indexing guide.pdf</div></div>`;
    if (i === 2)
      return `<div class="food"><img alt="" width="640" height="310" loading="lazy" decoding="async" src="/assets/projects/savora/overview-640.webp"><div class="order"><span class="sound">${Array.from({ length: 11 }, (_, j) => '<i style="animation-delay:-' + j * 0.17 + 's"></i>').join('')}</span>Add a margherita pizza<div>✓ Added to cart &nbsp; · &nbsp; 1 item</div></div></div>`;
    if (i === 3) {
      const fingers = [
        'M90 125L68 98 49 82 35 64 26 48',
        'M90 125L74 66 72 39 70 20 69 4',
        'M90 125L98 63 99 45 96 33 86 41',
        'M90 125L119 69 119 50 110 44 104 55',
        'M90 125L136 81 139 66 130 60 123 70',
      ];
      const landmarks = [...new Set(fingers.flatMap((path) => path.match(/\d+ \d+/g)))];
      return `<div class="vision"><svg viewBox="0 0 400 160"><g class="hand" transform="translate(25 16)">${fingers.map((path) => '<path d="' + path + '"/>').join('')}${landmarks
        .map((point, index) => {
          const [x, y] = point.split(' ');
          return `<circle data-landmark="${index}" cx="${x}" cy="${y}" r="3" fill="currentColor"/>`;
        })
        .join(
          '',
        )}<path d="M74 66 98 63 119 69 136 81"/><path class="pinch-line" d="M26 48L69 4" stroke-dasharray="3 4"/></g><path d="M197 20v120" stroke="#ffffff26"/><path class="trace" pathLength="1" stroke-width="4" d="M228 112C290 -15 322 18 282 80S338 145 363 48"/><circle class="tracked-cursor" cx="0" cy="0" r="5" fill="currentColor"/></svg><div>21 landmarks · index tracked <span>Air Canvas</span></div></div>`;
    }
    return '<div class="messages"><div class="sampletitle">Cache explorer <span class="ok">● Local</span></div><span class="msg">SETEX presence:42 30 online</span><span class="msg query">TTL: 30s · 1 live key</span><span class="msg received">GET presence:42 → online · HIT</span><span class="msg cache-activity">Expiry timer running</span></div>';
  }
  function windowUI(i, scope, renderScreen = true) {
    const p = projects[i];
    return `<span class="window" style="--c:${escapeHtml(p.color)}"><span class="chrome">${logo(p)}${escapeHtml(p.name)}<span class="preview-sim">SIMULATION</span><span class="lights"><i></i><i></i><i></i></span></span><span class="screen">${renderScreen ? preview(previewIndex(p), scope + '-' + p.id) : ''}</span></span>`;
  }

  return { windowUI, previewIndex, samples, logo, icon };
}
