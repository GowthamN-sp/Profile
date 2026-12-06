import { html } from '../utils/html.js';
import { escapeHtml as e, tags, link } from '../core.js';
import { route } from './render.js';
export function projectCard(p) {
  return html`<article class="card project-card">
    ${projectImage(p)}
    <div class="kicker">${e(p.category)}</div>
    <h3>${e(p.name)}</h3>
    <p>${e(p.tagline)}</p>
    ${tags(p.stack)}
    <div class="actions">
      ${route('projects/' + p.id, 'Case study')}${link(p.demo, 'Live demo')}${link(p.repo, 'GitHub')}
    </div>
    <div class="status">${e(p.status)}</div>
  </article>`;
}
export function projectImage(project, expanded = false) {
  const image = project.image;
  if (!image)
    return html`<div class="project-art" aria-hidden="true">
      <span>${e(project.name.slice(0, 2))}.</span>
    </div>`;
  return html`<figure class="project-figure ${expanded ? 'large' : ''}">
    <button
      class="image-preview"
      data-action="preview"
      data-id="${e(project.id)}"
      aria-label="Expand ${e(project.name)} screenshot"
    >
      <img
        src="${e(image.src)}"
        srcset="
          ${image.sources?.map((source) => `${e(source.src)} ${source.width}w`).join(', ') || ''}
        "
        sizes="${expanded ? '(max-width: 850px) 90vw, 1200px' : '(max-width: 530px) 85vw, (max-width: 850px) 44vw, 36vw'}"
        alt="${e(image.alt)}"
        width="${image.width}"
        height="${image.height}"
        loading="lazy"
        decoding="async"
      /></button
    >${expanded ? `<figcaption>${e(image.caption)}</figcaption>` : ''}
  </figure>`;
}
