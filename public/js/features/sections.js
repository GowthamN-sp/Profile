import { escapeHtml as e, safeUrl, link } from '../core.js';
import { icon } from '../icons.js';

const tags = (items) =>
  `<div class="stack-tags">${items.map((s) => `<span>${e(s)}</span>`).join('')}</div>`;
const heading = (number, label, title, description, id = '') =>
  `<div class="section-heading"><p class="eyebrow">${number} / ${label}</p><h2${id ? ` id="${id}"` : ''}>${e(title)}</h2>${description ? `<p class="section-intro">${e(description)}</p>` : ''}</div>`;

export function renderSections(data) {
  const about = data.about;
  document.querySelector('#about').innerHTML = `
    <div class="editorial reveal${data.identity.portrait ? ' editorial-with-portrait' : ''}"><div class="about-heading">${heading('01', 'THE DEVELOPER', about.heading, '', 'about-heading')}<div class="principles">${about.principles.map((p) => `<span>${e(p)}</span>`).join('')}</div></div>
    <div class="about-copy"><p class="about-intro">${e(about.intro)}</p>${about.paragraphs.map((p) => `<p>${e(p)}</p>`).join('')}</div>
    ${data.identity.portrait ? `<figure class="about-portrait"><img src="${e(safeUrl(data.identity.portrait))}" alt="Portrait of ${e(data.identity.name)}" width="880" height="1100" loading="lazy" decoding="async"></figure>` : ''}</div>
    <div class="highlights" aria-label="Professional highlights">${data.highlights
      .map((h, i) => {
        const count = h.source === 'projects' ? data.projects.length : h.number;
        return `<div class="highlight reveal"><span class="highlight-index">0${i + 1}</span><strong ${count !== undefined ? `data-counter="${count}" data-decimals="${h.decimals || 0}"` : ''} ${h.from ? `data-range="${h.from},${h.to}" data-suffix="${e(h.suffix)}"` : ''}>${e(h.source === 'projects' ? data.projects.length : h.value)}</strong><h3>${e(h.label)}</h3><p>${e(h.note)}</p></div>`;
      })
      .join('')}</div>`;

  const job = data.career[0];
  document.querySelector('.work').innerHTML =
    `<div class="job-heading"><span class="company-mark" aria-hidden="true">b<span>p</span></span><span class="job-current">CURRENT POSITION <i></i></span></div>
    <div class="row"><h3>${e(job.role)}</h3><span>${e(job.period)}</span></div><p class="sub">${e(job.company)}<br><span>${e(job.location)}</span></p>
    <div class="metric"><strong id="count" data-range="${job.metric.from},${job.metric.to}" data-suffix="%">${e(job.metric.value)}</strong><span>${e(job.metric.label)}<small>${e(job.metric.note)}</small></span></div>
    ${job.homepageContribution ? `<div class="homepage-achievement"><div><strong>Homepage design</strong><p>${e(job.homepageContribution)}</p></div>${link(job.website, 'Visit BPAI.in ↗', 'text-link')}</div>` : ''}
    <div class="contributions">${job.details.map((c, i) => `<details class="contribution reveal"><summary><span class="contribution-icon">${icon(c.icon)}</span><span class="contribution-label"><span class="contribution-number">0${i + 1}</span><b>${e(c.title)}</b>${c.showText ? `<span class="contribution-summary-text">${e(c.text)}</span>` : ''}</span><span class="expand-sign" aria-hidden="true">+</span></summary>${c.showText ? '' : `<p>${e(c.text)}</p>`}<div class="detail-body"><p>${e(c.detail)}</p></div></details>`).join('')}</div>${tags(job.stack)}`;

  // Page order is intentional; native scrolling and stable anchor IDs are preserved.
  const container = document.querySelector('main > .wrap');
  container.insertBefore(
    document.querySelector('#experience'),
    document.querySelector('#projects'),
  );

  document.querySelector('#engineering').innerHTML =
    heading(
      '04',
      'ENGINEERING NOTES',
      'Behind the code.',
      'The decisions that make an application work beyond the happy path.',
      'engineering-heading',
    ) +
    `<div class="engineering-grid">${data.engineering
      .map((item, i) => {
        const project = data.projects.find((p) => p.id === item.project);
        return `<details class="insight reveal"><summary><span class="insight-top"><span class="eyebrow">${e(item.topic)}</span><span class="insight-number">0${i + 1}</span></span><span class="insight-title">${e(item.title)}</span><span class="insight-bottom">${e(project?.name || job.company.split(' Technology')[0])}<span class="expand-sign" aria-hidden="true">+</span></span></summary><div class="insight-content">${[
          ['The problem', item.problem],
          ['Technical approach', item.approach],
          ['Implementation', item.implementation],
          ['Outcome', item.outcome],
        ]
          .map(([label, text]) => `<h4>${label}</h4><p>${e(text)}</p>`)
          .join(
            '',
          )}<a class="text-link" href="${project ? '#/projects/' + project.id : '#experience'}">${project ? 'Explore project' : 'View experience'} <span aria-hidden="true">↗</span></a></div></details>`;
      })
      .join('')}</div>`;

  const degree = data.education.find((x) => x.id === 'be');
  const training = data.education.find((x) => x.id === 'training');
  document.querySelector('#education > div:last-child').innerHTML =
    `<div class="education-timeline"><article class="education-item"><span class="eyebrow">${e(degree.period)} · DEGREE</span><h3>${e(degree.level)}</h3><p>${e(degree.field)}</p><p class="sub">${e(degree.institution)}<br>${e(degree.university)}</p><span class="academic-score">${e(degree.score)} <span>/ 10 CGPA</span></span></article><article class="education-item"><span class="eyebrow">${e(training.period)} · PROFESSIONAL TRAINING</span><h3>${e(training.field)}</h3><p class="sub">${e(training.institution)}</p></article></div><details class="earlier-education"><summary>Earlier academics <span aria-hidden="true">+</span></summary><div>${data.education
      .filter((x) => ['puc', 'sslc'].includes(x.id))
      .map((x) => `<p>${e(x.field)}<strong>${e(x.score)}</strong></p>`)
      .join('')}</div></details>`;

  const contact = document.querySelector('#contact');
  contact.querySelector('h2').textContent = data.contact.heading;
  contact.querySelector('.contact-eyebrow').textContent = data.contact.eyebrow;
  contact.querySelector('h2 + p').textContent = data.contact.description;
  contact
    .querySelector('.actions')
    .insertAdjacentHTML(
      'beforeend',
      `<a class="button" data-resume download href="${e(safeUrl(data.identity.resumeUrl))}">${icon('book')}Resume</a>`,
    );
  contact.insertAdjacentHTML(
    'beforeend',
    `<div class="contact-socials">${Object.entries(data.identity.links)
      .map(([name, url]) => link(url, name + ' ↗', 'text-link'))
      .join('')}</div>`,
  );
  for (const resume of document.querySelectorAll('[data-resume], [download]'))
    resume.href = safeUrl(data.identity.resumeUrl);
  document.querySelector('.availability').textContent = data.identity.availability;
}

export function projectDetails(project) {
  return `<p class="project-status">${e(project.status)} <span>· ${e(project.tagline)}</span></p><div class="case-grid"><section><h3>The problem</h3><p>${e(project.problem)}</p></section><section><h3>The solution</h3><p>${e(project.solution)}</p></section></div><h3>Main features</h3><ul class="feature-list">${project.features.map((x) => `<li>${e(x)}</li>`).join('')}</ul><h3>Engineering challenges</h3><p>${e(project.challenge)}</p><h3>Technical implementation</h3><div class="architecture-list">${project.architecture.map((x, i) => `<div><span>${String(i + 1).padStart(2, '0')}</span><p><b>${e(x.name)}</b>${e(x.detail)}</p></div>`).join('')}</div>${project.limitations?.length ? `<details class="project-limitations"><summary>Platform requirements & limitations</summary><ul>${project.limitations.map((x) => `<li>${e(x)}</li>`).join('')}</ul></details>` : ''}${project.evidence ? `<section class="project-verification"><h3>Test evidence</h3><p>${e(project.evidence.detail)}</p>${link(project.evidence.url, project.evidence.label + ' ↗', 'text-link')}</section>` : ''}<h3>Technology stack</h3>`;
}
