import { escapeHtml as e, link, safeUrl } from '../core.js';

function metrics(items) {
  return `<dl class="activity-metrics">${items
    .filter((item) => Number.isFinite(item.value) && item.value >= 0)
    .map(
      (item) =>
        `<div><dd data-counter="${item.value}">${e(item.value.toLocaleString())}</dd><dt>${e(item.label)}</dt></div>`,
    )
    .join('')}</dl>`;
}

// A 12-week window may intersect 13 calendar weeks. Use Sunday-first positions
// like GitHub, and preserve the distinction between missing and zero-count days.
export function githubCalendarCells(days) {
  const dayMs = 86400000;
  const end = Date.parse(days.at(-1)?.date);
  if (!Number.isFinite(end)) return [];
  const first = end - 83 * dayMs;
  const offset = new Date(first).getUTCDay();
  const counts = new Map(days.map(({ date, count }) => [date, count]));
  return Array.from({ length: 84 }, (_, i) => {
    const date = new Date(first + i * dayMs).toISOString().slice(0, 10);
    return {
      date,
      count: counts.get(date) ?? null,
      row: ((i + offset) % 7) + 1,
      column: Math.floor((i + offset) / 7) + 1,
    };
  });
}

export function heatmap(days, label, github = false) {
  if (!Array.isArray(days) || !days.length) return '';
  const max = Math.max(1, ...days.map((d) => d.count));
  const cells = github ? githubCalendarCells(days) : days;
  if (!cells.length) return '';
  const missing = cells.some((day) => day.count === null);
  const chart = cells
    .map((day, i) => {
      const position = github ? `grid-row:${day.row};grid-column:${day.column};` : '';
      if (day.count === null)
        return `<span class="heat-cell heat-cell--unavailable" style="${position}" title="${e(day.date)}: Activity history not returned"></span>`;
      return `<span class="heat-cell" style="${position}--level:${day.count ? Math.max(0.25, day.count / max).toFixed(2) : 0};--cell-delay:${(i % 40) * 10}ms" title="${e(day.date)}: ${e(day.count)} ${e(label)}"></span>`;
    })
    .join('');
  return `<div class="heatmap-wrap"><div class="heatmap${github ? ' heatmap--github' : ''}" role="img" aria-label="${e(label)}${missing ? '; outlined days have no returned history' : ''}">${chart}</div><p class="chart-caption">${e(days[0].date)} — ${e(days.at(-1).date)}<span>Less <i></i><i></i><i></i> More</span></p>${missing ? '<p class="data-note heatmap-history-note">Outlined days: no activity history returned.</p>' : ''}</div>`;
}

function renderResult(kind, data, profile) {
  const url = profile.identity.links[kind === 'github' ? 'GitHub' : 'LeetCode'];
  if (!data.available)
    return `<div class="activity-fallback"><span aria-hidden="true">↗</span><h4>Follow the work.</h4><p>Public statistics are temporarily unavailable. Explore the profile for the latest activity.</p>${link(url, 'Open ' + (kind === 'github' ? 'GitHub' : 'LeetCode') + ' profile ↗', 'text-link')}</div>`;
  const date = new Date(data.fetchedAt);
  const timestamp = Number.isFinite(date.getTime())
    ? `<time datetime="${e(date.toISOString())}">Updated ${e(date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</time>`
    : '';
  let detail = '';
  if (kind === 'github') {
    if (data.languages?.length)
      detail += `<div class="language-bar" role="img" aria-label="Repository languages: ${e(data.languages.map((x) => x.name + ' ' + x.count + ' repositories').join(', '))}">${data.languages.map((x, i) => `<span style="--share:${x.count};--language-color:var(--language-${i % 5})" title="${e(x.name)} · ${e(x.count)} repositories"></span>`).join('')}</div><div class="language-legend">${data.languages.map((x, i) => `<span style="--language-color:var(--language-${i % 5})"><i></i>${e(x.name)} <b>${e(x.count)}</b></span>`).join('')}</div>`;
    if (data.languageScope)
      detail += `<p class="data-note">${e(data.languageScope)}. Languages are counted per repository.</p>`;
    detail += heatmap(
      data.calendar,
      data.calendarKind === 'public-contributions'
        ? 'GitHub contributions'
        : 'public GitHub events',
      true,
    );
    if (data.recentActivity?.length)
      detail += `<div class="recent-activity"><h4>Recent public activity</h4>${data.recentActivity
        .slice(0, 3)
        .map(
          (x) =>
            `<a href="${e(safeUrl(x.url))}" target="_blank" rel="noopener"><span>${e(x.label)}<small>${e(x.repo)}</small></span><span aria-hidden="true">↗</span></a>`,
        )
        .join('')}</div>`;
    if (data.repositories?.length)
      detail += `<div class="repo-links">${data.repositories
        .slice(0, 3)
        .map((x) => link(x.url, x.name + ' ↗', 'text-link'))
        .join('')}</div>`;
  } else {
    const breakdown = data.metrics.filter((m) => ['Easy', 'Medium', 'Hard'].includes(m.label));
    const total = Math.max(
      1,
      breakdown.reduce((sum, x) => sum + x.value, 0),
    );
    if (breakdown.length)
      detail += `<div class="solve-chart">${breakdown.map((x) => `<div class="difficulty ${x.label.toLowerCase()}"><span>${e(x.label)}</span><div><i style="--solved:${(x.value / total) * 100}%"></i></div><b>${e(x.value)}</b></div>`).join('')}</div>`;
    detail += heatmap(data.calendar, 'LeetCode submissions');
    if (Number.isFinite(data.currentStreak))
      detail += `<p class="streak">Current streak <strong>${e(data.currentStreak)} days</strong></p>`;
    else detail += '<p class="data-note">Current streak is not supplied by this public source.</p>';
  }
  return (
    metrics(data.metrics || []) +
    detail +
    `<p class="activity-updated">${timestamp}<span class="public-data-dot">Public profile data</span></p>`
  );
}

export function initActivity(profile) {
  const host = document.querySelector('#activity');
  host.innerHTML = `<div class="section-heading"><p class="eyebrow">06 / ALWAYS LEARNING</p><h2 id="activity-heading">${e(profile.activity.heading)}</h2><p class="section-intro">${e(profile.activity.description)}</p></div><div class="activity-grid">${['github', 'leetcode'].map((kind) => `<article class="activity-panel reveal" data-provider="${kind}"><div class="activity-top"><span class="activity-brand"><svg aria-hidden="true"><use href="#${kind === 'github' ? 'github' : 'leet'}"/></svg><h3>${kind === 'github' ? 'GitHub' : 'LeetCode'}</h3></span>${link(profile.identity.links[kind === 'github' ? 'GitHub' : 'LeetCode'], '@' + profile.integrations[kind + 'Username'] + ' ↗', 'profile-link')}</div><div class="activity-body" aria-live="polite" aria-busy="true"><div class="activity-skeleton" role="status"><span class="sr-only">Loading public activity</span><i></i><i></i><i></i></div></div><p class="activity-source-note">${e(profile.activity[kind + 'Note'])}</p><button class="text-link activity-retry" hidden>Try again ↻</button></article>`).join('')}</div>`;
  async function load(panel) {
    const body = panel.querySelector('.activity-body');
    const retry = panel.querySelector('.activity-retry');
    body.setAttribute('aria-busy', 'true');
    retry.hidden = true;
    try {
      const response = await fetch('/api/stats?kind=' + panel.dataset.provider, {
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw Error('Statistics unavailable');
      const result = await response.json();
      body.innerHTML = renderResult(panel.dataset.provider, result, profile);
      retry.hidden = !!result.available;
    } catch {
      body.innerHTML = renderResult(panel.dataset.provider, { available: false }, profile);
      retry.hidden = false;
    } finally {
      body.setAttribute('aria-busy', 'false');
      document.dispatchEvent(new CustomEvent('portfolio:activity', { detail: panel }));
    }
    retry.onclick = () => load(panel);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          load(entry.target);
        }
    },
    { rootMargin: '240px' },
  );
  host.querySelectorAll('.activity-panel').forEach((panel) => observer.observe(panel));
}
