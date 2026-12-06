import { html } from '../utils/html.js';
import { escapeHtml as e } from '../core.js';
export const route = (path, label, cls = 'btn') =>
  html`<a class="${cls}" href="#/${path}">${e(label)}</a>`;
export const heading = (chapter, title, desc) =>
  html`<header class="page-head">
    <div class="shell">
      <div class="kicker">${e(chapter)}</div>
      <h1>${e(title)}</h1>
      <p>${e(desc)}</p>
    </div>
  </header>`;
export const sectionHead = (chapter, title, desc = '') =>
  html`<div class="section-head">
    <div>
      <div class="kicker">${e(chapter)}</div>
      <h2>${e(title)}</h2>
    </div>
    ${desc ? `<p>${e(desc)}</p>` : ''}
  </div>`;
export const list = (items) =>
  html`<ul class="list-clean">
    ${items.map((x) => html`<li>${e(x)}</li>`).join('')}
  </ul>`;
