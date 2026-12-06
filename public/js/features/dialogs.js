import { html } from '../utils/html.js';
import { escapeHtml as e, safeUrl } from '../core.js';
import { joinMetadata } from '../utils/metadata.js';

// Native dialogs provide focus trapping; preserve the page position and opener too.
export function createDialogs(data, assistant) {
  const palette = document.querySelector('#palette');
  const preview = document.querySelector('#image-dialog');
  let opener;
  let savedY = 0;
  let savedRoute;
  let selected = 0;
  let results = [];
  const entries = [
    ...data.navigation.map((n) => ({ group: 'Navigation', label: n.label, route: n.path })),
    ...data.education.map((n) => ({
      group: 'Qualifications',
      label: joinMetadata(n.field, n.institution),
      keywords: n.period,
      route: 'education',
    })),
    ...data.career.map((n) => ({
      group: 'Experience',
      label: joinMetadata(n.role, n.company),
      route: 'career',
    })),
    ...data.projects.map((p) => ({
      group: 'Featured Projects',
      label: p.name,
      keywords: [p.tagline, ...p.stack].join(' '),
      route: `projects/${p.id}`,
    })),
    ...data.skills.map((s) => ({
      group: 'Technical Skills',
      label: s.name,
      keywords: s.description,
      route: 'skills',
    })),
    ...data.journal.map((j) => ({
      group: 'Engineering Journal',
      label: j.title,
      keywords: j.topic,
      route: 'journal',
    })),
    ...[
      'Developer terminal',
      'Binary search',
      'API playground',
      'RAG demonstration',
      'Incident simulation',
    ].map((label) => ({ group: 'Engineering Tools', label, route: 'playground' })),
    { group: 'Quick Actions', label: 'Open Ask Me AI', action: () => assistant.open() },
    {
      group: 'Quick Actions',
      label: 'View résumé',
      ...(data.identity.resumeUrl ? { url: data.identity.resumeUrl } : { route: 'resume' }),
    },
    {
      group: 'Quick Actions',
      label: 'Download résumé',
      url: data.identity.resumeUrl || '/assets/documents/gowtham-n-resume.pdf',
      download: true,
    },
    {
      group: 'Quick Actions',
      label: 'Copy email address',
      keywords: data.identity.publicEmail,
      action: () => copyContact('publicEmail'),
    },
    {
      group: 'Quick Actions',
      label: 'Contact me',
      keywords: `${data.identity.publicEmail} ${data.identity.phone}`,
      route: 'contact',
    },
    {
      group: 'Quick Actions',
      label: 'Switch recruiter mode',
      action: () => document.querySelector('[data-action="mode"]').click(),
    },
    ...Object.entries(data.identity.links).map(([label, url]) => ({
      group: 'Quick Actions',
      label: `Open ${label} profile`,
      url,
    })),
  ];

  function open(dialog, trigger) {
    for (const other of [palette, preview]) {
      if (other !== dialog && other.open) other.close();
    }
    opener = trigger || document.activeElement;
    assistant.close();
    document.querySelector('#navlinks')?.classList.remove('open');
    document.querySelector('[data-action="menu"]')?.setAttribute('aria-expanded', 'false');
    savedRoute = location.hash;
    savedY = window.scrollY;
    document.body.classList.add('dialog-open');
    dialog.showModal();
  }

  for (const dialog of [palette, preview]) {
    dialog.addEventListener('close', () => {
      if (palette.open || preview.open) return;
      document.body.classList.remove('dialog-open');
      if (location.hash === savedRoute) window.scrollTo({ top: savedY, behavior: 'instant' });
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        const box = dialog.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          dialog.close();
      }
    });
  }

  function highlight() {
    palette.querySelectorAll('[data-result]').forEach((item, index) => {
      item.classList.toggle('selected', index === selected);
      item.setAttribute('aria-selected', String(index === selected));
    });
    const active = palette.querySelector(`[data-result="${selected}"]`);
    document
      .querySelector('#palette-input')
      .setAttribute('aria-activedescendant', active?.id || '');
    active?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  function search(query) {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    results = entries
      .filter((entry) =>
        terms.every((term) =>
          `${entry.label} ${entry.keywords || ''} ${entry.group}`.toLowerCase().includes(term),
        ),
      )
      .sort(
        (a, b) =>
          Number(b.label.toLowerCase().startsWith(query.toLowerCase())) -
          Number(a.label.toLowerCase().startsWith(query.toLowerCase())),
      );
    selected = 0;
    let group = '';
    document.querySelector('#palette-results').innerHTML =
      results
        .map((entry, index) => {
          const label =
            entry.group !== group
              ? `<div class="palette-group" role="presentation">${e(entry.group)}</div>`
              : '';
          group = entry.group;
          return `${label}<a role="option" id="result-${index}" data-result="${index}" href="${entry.route !== undefined ? '#/' + e(entry.route) : e(safeUrl(entry.url) || '#')}" tabindex="-1"><span>${e(entry.label)}</span><span aria-hidden="true">↗</span></a>`;
        })
        .join('') ||
      '<p class="notice">No results. Try a project, technology, qualification or contact action.</p>';
    highlight();
  }

  function openPalette() {
    if (palette.open) {
      palette.close();
      return;
    }
    palette.innerHTML = html`<div class="dialog-head">
        <h2 id="palette-title">Quick navigation</h2>
        <button class="btn small" data-action="close-palette" aria-label="Close quick navigation">
          ×
        </button>
      </div>
      <label class="palette-search"
        >⌕
        <input
          id="palette-input"
          class="field"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-autocomplete="list"
          aria-label="Search portfolio"
          placeholder="Search projects, skills, actions…"
          autocomplete="off"
      /></label>
      <div
        class="palette-results"
        id="palette-results"
        role="listbox"
        aria-label="Search results"
      ></div>
      <p class="subtle palette-hints">↑ ↓ Navigate · Enter Select · Escape Close</p>`;
    open(palette, document.querySelector('[data-action="palette"]'));
    search('');
    const input = document.querySelector('#palette-input');
    input.focus();
    input.addEventListener('input', () => search(input.value));
    input.addEventListener('keydown', (event) => {
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        selected = results.length
          ? (selected + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
          : 0;
        highlight();
      } else if (event.key === 'Enter' && results.length) {
        event.preventDefault();
        choose(selected);
      }
    });
  }

  function choose(index) {
    const entry = results[index];
    palette.close();
    if (entry.action) entry.action();
    else if (entry.route !== undefined) location.hash = '#/' + entry.route;
    else if (safeUrl(entry.url)) {
      const anchor = document.createElement('a');
      anchor.href = safeUrl(entry.url);
      if (entry.download) anchor.download = '';
      else {
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
      }
      anchor.click();
    }
  }

  palette.addEventListener('click', (event) => {
    const result = event.target.closest('[data-result]');
    if (result) {
      event.preventDefault();
      choose(Number(result.dataset.result));
    }
  });

  async function copyContact(field) {
    const feedback =
      document.querySelector('#contact-feedback') || document.querySelector('#global-feedback');
    try {
      await navigator.clipboard.writeText(data.identity[field]);
      feedback.textContent = 'Copied to clipboard.';
    } catch {
      feedback.textContent = `Copy unavailable. Select and copy: ${data.identity[field]}`;
    }
  }

  function showImage(id) {
    const project = data.projects.find((p) => p.id === id);
    if (!project?.image) return;
    const image = project.image;
    preview.innerHTML = html`<div class="dialog-head">
        <h2>${e(project.name)}</h2>
        <button class="btn" data-action="close-image" aria-label="Close image preview">
          Close ×
        </button>
      </div>
      <img
        src="${e(image.src)}"
        alt="${e(image.alt)}"
        width="${image.width}"
        height="${image.height}"
      />
      <p>${e(image.caption)}</p>`;
    open(preview, document.querySelector(`.image-preview[data-id="${id}"]`));
  }

  return { openPalette, copyContact, showImage };
}
