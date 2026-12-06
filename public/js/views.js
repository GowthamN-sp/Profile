import { html } from './utils/html.js';
import { escapeHtml as e, tags, link } from './core.js';
import { icon } from './icons.js';
import { route, heading, sectionHead, list } from './components/render.js';
import { projectCard, projectImage } from './components/projects.js';
export { projectCard };
export function educationRows(d) {
  return d.education
    .map(
      (x) =>
        html`<article class="score-row">
          <div>
            <div class="kicker">${e(x.level)} · ${e(x.period)}</div>
            <h3>${e(x.field)}</h3>
            <p>${e(x.institution)}</p>
            <details class="detail">
              <summary>Explore milestone</summary>
              <p>${e(x.description)}</p>
              ${tags(x.topics)}${link(x.certificate, 'Certificate')}
            </details>
          </div>
          <div class="scorebox">
            <div class="score">${e(x.score)}</div>
            <div class="subtle">${e(x.unit)}</div>
          </div>
        </article>`,
    )
    .join('');
}
export function home(d) {
  const i = d.identity;
  return html`<section class="hero">
      <div class="shell hero-inner">
        <div class="hero-copy">
          <div class="kicker">
            ${e(i.location)} <span class="hero-divider">/</span> Academic & professional portfolio
          </div>
          <h1>${e(i.name)}</h1>
          <div class="hero-byline">
            <span class="byline-rule"></span
            ><span>${e(i.name)} <span class="subtle">/</span> ${e(i.role)}</span>
          </div>
          <p class="intro">${e(i.intro)}</p>
          <div class="actions">
            ${route('projects', 'Explore selected work', 'btn primary')}${route('resume', 'View r\u00e9sum\u00e9')}
          </div>
          <div class="hero-note">
            <span class="note-mark" aria-hidden="true">+</span>${e(i.availability)}
          </div>
        </div>
        <aside class="engineer-card personal-only" aria-label="Portfolio at a glance">
          <div class="card-topline">
            <span class="kicker">The engineer’s notebook</span>${icon('layers')}
          </div>
          <div class="notebook-monogram" aria-hidden="true">${e(i.initials)}<span>.</span></div>
          <div class="notebook-caption">Curiosity, translated into code.</div>
          <div class="notebook-facts">
            <div><span>Foundation</span><strong>Computer Science</strong></div>
            <div><span>Practice</span><strong>AI & full stack systems</strong></div>
            <div><span>Perspective</span><strong>Still learning. Still building.</strong></div>
          </div>
          <div class="notebook-bottom">
            <span>${e(i.brand)}</span><span>Selected engineering work.</span>
          </div>
        </aside>
      </div>
      <div class="shell hero-bottom">
        <span>Education. Experience. Engineering.</span><span>Discover the work below</span>
      </div>
    </section>
    <nav class="shell chapter-strip" aria-label="Explore the portfolio">
      ${[
        ['education', 'book', 'The foundation', 'Education & qualifications'],
        ['career', 'briefcase', 'The professional', 'Experience & contributions'],
        ['projects', 'layers', 'The builder', 'Projects & architecture'],
        ['playground', 'sparkle', 'The laboratory', 'Interactive experiments'],
      ]
        .map(
          ([id, image, t, desc]) =>
            html`<a href="#/${id}"
              >${icon(image)}<b>${t}</b><span class="subtle">${desc}</span></a
            >`,
        )
        .join('')}
    </nav>
    <section class="paper section">
      <div class="shell">
        ${sectionHead('The foundation', 'Learning to build.', 'Academic milestones that shaped how I think, solve and create.')}${educationRows(d)}
        <div class="actions" style="margin-top:32px">
          ${route('education', 'Explore academic journey', 'btn primary')}
        </div>
      </div>
    </section>
    <section class="section shell">
      ${sectionHead('Selected engineering', 'Ideas into systems.', 'The problems, decisions and technical details behind the work.')}
      <div class="grid three">${d.projects.slice(0, 3).map(projectCard).join('')}</div>
      <div class="actions section-link">${route('projects', 'View all projects')}</div>
    </section>
    <section class="section shell evidence-section">
      ${sectionHead('Technical focus', 'Built on strong foundations.', 'Academic achievement and practical work across backend, AI and computer vision.')}
      <div class="grid three">
        ${d.proof
          .map(
            (p) =>
              html`<div class="metric">
                <div class="score">${e(p.value)}</div>
                <h3>${e(p.label)}</h3>
                <p>${e(p.note)}</p>
              </div>`,
          )
          .join('')}
      </div>
    </section>
    <section class="section shell">
      <div class="conversation-card">
        <div>
          <div class="kicker">A more personal introduction</div>
          <h2>Good work starts<br />with a conversation.</h2>
          <p>
            Ask about my academic journey, the systems I’ve built, or the experience I bring to a
            team.
          </p>
        </div>
        <div class="conversation-actions">
          <button class="btn primary" data-action="chat">${icon('sparkle')} Ask Me AI</button
          >${route('contact', 'Let\u2019s connect')}
        </div>
      </div>
    </section>`;
}
export function education(d) {
  return html`${heading('01 / The foundation', 'A journey of learning.', 'Academic milestones, qualifications and practical training.')}
    <section class="paper section"><div class="shell">${educationRows(d)}</div></section>`;
}
export function career(d) {
  return html`${heading('02 / The professional', 'Building what matters.', 'Professional experience, technical contributions and areas of responsibility.')}
    <section class="section shell">
      ${d.career
        .map(
          (c) =>
            html`<article class="card">
              <div class="kicker">${e(c.period)}</div>
              <h2 style="font-size:42px;margin:15px 0">${e(c.role)}</h2>
              <h3>${e(c.company)}</h3>
              <p>${e(c.description)}</p>
              ${list(c.contributions)}${tags(c.stack)}${link(c.website, 'Company website')}
            </article>`,
        )
        .join('')}
    </section>`;
}
export function projects(d) {
  return html`${heading('03 / The builder', 'Selected work.', 'Explore the problems, technical decisions and architecture behind each application.')}
    <section class="section shell">
      <div class="actions project-filters" role="group" aria-label="Filter projects">
        ${['All', ...new Set(d.projects.map((project) => project.category))].map((category) => html`<button class="btn small" data-action="project-filter" data-category="${e(category)}" aria-pressed="${category === 'All'}">${e(category)}</button>`).join('')}
      </div>
      <div class="grid two" id="project-list">${d.projects.map(projectCard).join('')}</div>
    </section>
    ${
      d.integrations.devpilotEnabled
        ? html`<section class="section shell">
            ${sectionHead('Live monitoring', 'Project availability.', 'Explore current service health.')}
            <div id="monitor">
              <button class="btn" data-action="monitor">Check project status</button>
            </div>
          </section>`
        : ''
    }`;
}
export function project(d, id) {
  const p = d.projects.find((x) => x.id === id);
  if (!p) return missing();
  return html`${heading(p.category, p.name, p.tagline)}
    <section class="section shell">
      <a class="back" href="#/projects">← All projects</a>${projectImage(p, true)}
      <div class="grid two">
        <article class="card">
          <div class="kicker">The problem</div>
          <h3>${e(p.problem)}</h3>
          <p>${e(p.description)}</p>
        </article>
        <article class="card">
          <div class="kicker">The solution</div>
          <h3>${e(p.solution)}</h3>
          ${tags(p.stack)}
        </article>
      </div>
      <div class="actions" style="margin:24px 0">
        ${link(p.repo, 'Source code', 'btn primary')}${link(p.demo, 'Live demo')}<button
          class="btn"
          data-action="trailer"
          data-id="${e(p.id)}"
        >
          Play project story
        </button>
      </div>
      <div class="notice">${e(p.status)}</div>
      <div class="grid two">
        <article class="card">
          <h3>Features</h3>
          ${list(p.features)}
        </article>
        <article class="card">
          <h3>Engineering challenge</h3>
          <p>${e(p.challenge)}</p>
        </article>
      </div>
      ${
        p.limitations?.length
          ? html`<article class="card">
              <h3>Limitations</h3>
              ${list(p.limitations)}
            </article>`
          : ''
      }
      <div style="margin-top:45px">
        ${sectionHead('System design', 'Architecture explorer.', 'Select a component to see its responsibility. This is a simplified architecture overview.')}
        <div class="arch" id="architecture">
          ${p.architecture.map((a, i) => html`<button class="btn" data-action="arch" data-id="${e(p.id)}" data-index="${i}" aria-pressed="${i === 0}">${e(a.name)}</button>`).join('')}
        </div>
        <div class="info-panel" id="arch-detail">${e(p.architecture[0]?.detail)}</div>
        ${p.architectureEdges ? html`<div class="arch-connections" aria-label="Architecture connections">${p.architectureEdges.map(([from, to]) => html`<p>${e(from)} → ${e(to)}</p>`).join('')}</div>` : ''}
        <div id="trailer" aria-live="polite"></div>
        <div class="section-head" style="margin-top:32px"><h3>Related projects</h3></div>
        <div class="actions">
          ${d.projects
            .filter(
              (other) =>
                other.id !== p.id && other.stack.some((technology) => p.stack.includes(technology)),
            )
            .slice(0, 3)
            .map((other) => route('projects/' + other.id, other.name))
            .join('')}
        </div>
      </div>
    </section>`;
}
export function skills(d) {
  return html`${heading('04 / Technical evidence', 'A connected toolkit.', 'Explore the technologies behind my projects and professional work.')}
    <section class="section shell">
      <div class="skill-map">
        ${d.skills.map((s, i) => `${i === 4 ? '<div class="center">Engineering</div>' : ''}<button class="btn" data-action="skill" data-index="${i}" aria-pressed="${i === 0}">${e(s.name)}</button>`).join('')}
      </div>
      <div id="skill-detail" class="info-panel" style="margin-top:20px">${skillDetail(d, 0)}</div>
    </section>
    <section class="section shell">
      ${sectionHead('Live integrations', 'Developer activity.', 'GitHub activity and LeetCode problem solving.')}
      <div class="grid two">
        <article class="card">
          <h3>GitHub</h3>
          <div id="github">
            <button class="btn" data-action="github">Load GitHub statistics</button>
          </div>
          ${link(d.identity.links.GitHub, 'Profile')}
        </article>
        <article class="card">
          <h3>LeetCode</h3>
          <div id="leetcode">
            <button class="btn" data-action="leetcode">Load public statistics</button>
          </div>
          <p>Visit the public profile for the latest problem-solving activity.</p>
          ${link(d.identity.links.LeetCode, 'View problem-solving profile')}
        </article>
      </div>
    </section>`;
}
export function skillDetail(d, i) {
  const s = d.skills[i];
  if (!s) return '';
  return html`<div class="kicker">${e(s.group)}</div>
    <h3>${e(s.name)}</h3>
    <p>${e(s.description)}</p>
    <div class="actions">
      ${
        s.projects
          .map((id) => {
            const p = d.projects.find((p) => p.id === id);
            return p ? route('projects/' + id, p.name) : '';
          })
          .join('') || route('career', 'Professional experience')
      }
    </div>`;
}
export function playground() {
  return html`${heading('05 / The laboratory', 'Learn by doing.', 'Interactive browser-based demonstrations of algorithms, system design and development concepts.')}
    <section class="section shell">
      <div class="grid two">
        <article class="card">
          <div class="kicker">01 / Terminal</div>
          <h3>Developer console</h3>
          <div class="terminal">
            <pre id="terminal-output" aria-live="polite">
Welcome to the portfolio terminal.
Type help to explore.</pre>
            <form id="terminal-form">
              <label for="terminal-input" class="subtle">$</label
              ><input
                id="terminal-input"
                class="field"
                autocomplete="off"
                placeholder="help"
                aria-label="Terminal command"
              /><button class="btn small" type="submit">Run</button>
            </form>
          </div>
        </article>
        <article class="card">
          <div class="kicker">02 / DSA</div>
          <h3>Binary search visualizer</h3>
          <label class="form-label" for="binary-target">Target value</label
          ><input id="binary-target" class="field" type="number" value="17" />
          <div id="binary-bars" class="chart-bars"></div>
          <div class="actions">
            <button class="btn" data-action="binary-reset">Start</button
            ><button class="btn primary" data-action="binary-next">Next step</button>
          </div>
          <p id="binary-status" aria-live="polite">Click Start to initialize the algorithm.</p>
        </article>
        <article class="card">
          <div class="kicker">03 / API</div>
          <h3>Request / response lab</h3>
          <label class="form-label" for="api-scenario">Scenario (simulated)</label
          ><select id="api-scenario" class="field">
            <option value="200">GET /health — 200</option>
            <option value="503">GET /health — 503</option>
            <option value="401">GET /private — 401</option>
          </select>
          <div class="actions">
            <button class="btn primary" data-action="api-demo">Send simulated request</button>
          </div>
          <pre id="api-output" class="result">No request yet.</pre>
        </article>
        <article class="card">
          <div class="kicker">04 / AI</div>
          <h3>Retrieval pipeline</h3>
          <label class="form-label" for="rag-query">Search the portfolio knowledge base</label
          ><input id="rag-query" class="field" value="monitoring incidents" />
          <div class="actions">
            <button class="btn primary" data-action="rag-demo">Retrieve context</button>
          </div>
          <pre id="rag-output" class="result">Local keyword retrieval.</pre>
        </article>
        <article class="card">
          <div class="kicker">05 / Reliability</div>
          <h3>Incident detection lab</h3>
          <p>A simulation of service failures and recovery.</p>
          <div class="actions">
            <button class="btn" data-action="incident-fail">Fail check</button
            ><button class="btn" data-action="incident-ok">Healthy check</button
            ><button class="btn" data-action="incident-reset">Reset</button>
          </div>
          <pre id="incident-output" class="result">Healthy · 0 failures</pre>
        </article>
        <article class="card">
          <div class="kicker">06 / Build story</div>
          <h3>Architecture case studies</h3>
          <p>
            Explore the real application components and responsibilities behind the project designs.
          </p>
          ${route('projects', 'View project architecture')}
        </article>
      </div>
    </section>`;
}
export function journal(d) {
  return html`${heading('06 / Engineering journal', 'Behind the build.', 'Short engineering notes on the problems, approaches and lessons behind selected projects.')}
    <section class="section shell">
      <div class="grid two">
        ${d.journal
          .map(
            (j) =>
              html`<article class="card">
                <div class="kicker">${e(j.topic)}</div>
                <h3>${e(j.title)}</h3>
                <p><strong>Problem:</strong> ${e(j.problem)}</p>
                <p><strong>Approach:</strong> ${e(j.approach)}</p>
                <p><strong>Lesson:</strong> ${e(j.lesson)}</p>
                ${route('projects/' + j.project, 'Related project')}
              </article>`,
          )
          .join('')}
      </div>
    </section>`;
}
export function ask(d) {
  return html`${heading('07 / The conversation', 'Ask me anything.', 'Ask about published academic and professional information. The assistant is not the person and may make mistakes.')}
    <section class="section shell">
      <div class="grid two">
        <article class="card">
          <h3>Personal assistant</h3>
          <p>
            Ask about projects, education or professional experience. You can type or use voice
            input.
          </p>
          <div class="actions">
            <button class="btn primary" data-action="chat">Open assistant ✦</button>
          </div>
          ${d.assistant.suggestions.map((q) => html`<button class="btn small" style="margin:8px 4px 0 0" data-action="suggest" data-question="${e(q)}">${e(q)}</button>`).join('')}
        </article>
        <article class="card">
          <h3>Recruiter matching</h3>
          <p>
            Compare a job description against the published skills. Do not paste confidential
            information.
          </p>
          <label class="form-label" for="jd">Job description</label
          ><textarea
            id="jd"
            class="field"
            rows="5"
            placeholder="Python, React, PostgreSQL…"
          ></textarea>
          <div class="actions">
            <button class="btn primary" data-action="match">Compare documented skills</button
            ><button class="btn" data-action="ai-match">AI review (optional)</button>
          </div>
          <div id="match-output" aria-live="polite"></div>
        </article>
      </div>
    </section>`;
}
export function life(d) {
  const l = d.life;
  if (!l.published)
    return html`${heading('08 / A separate chapter', l.title, 'Personal updates will appear here.')}
      <section class="section shell">
        <div class="card">
          <div class="kicker">Coming soon</div>
          <h2 style="font-size:48px;margin:14px 0">To be continued.</h2>
          <p>Explore my education, professional experience and engineering projects.</p>
          <div class="actions">
            ${route('education', 'Explore education')}${route('projects', 'Explore projects')}
          </div>
        </div>
      </section>`;
  return html`${heading('08 / The person', l.title, l.intro)}
    <section class="section shell">
      ${l.interests.length ? `<h2>Interests</h2>${tags(l.interests)}` : ''}
      <div class="grid two">
        ${l.milestones
          .map(
            (m) =>
              html`<article class="card">
                <div class="kicker">${e(m.period)}</div>
                <h3>${e(m.title)}</h3>
                <p>${e(m.description)}</p>
              </article>`,
          )
          .join('')}${l.memories
          .map(
            (m) =>
              html`<article class="card">
                ${safeImage(m.image, m.title)}
                <h3>${e(m.title)}</h3>
                <p>${e(m.description)}</p>
              </article>`,
          )
          .join('')}
      </div>
    </section>`;
}
function safeImage(url, alt) {
  if (typeof url === 'string' && /^\/assets\/[\w./-]+$/.test(url) && !url.includes('..'))
    return html`<img
      src="${e(url)}"
      alt="${e(alt)}"
      style="width:100%;height:auto"
      loading="lazy"
    />`;
  return '';
}
export function contact(d) {
  const i = d.identity;
  return html`${heading('Contact', 'Let’s connect.', i.availability)}
    <section class="section shell">
      <div class="grid two">
        <article class="card contact-card">
          <div class="kicker">Email</div>
          <h3>
            <a href="mailto:${e(i.publicEmail)}">${e(i.publicEmail).replace('@', '<wbr>@')}</a>
          </h3>
          <button class="btn" data-action="copy-contact" data-field="publicEmail">
            ${icon('copy')} Copy email
          </button>
        </article>
        <article class="card contact-card">
          <div class="kicker">Phone</div>
          <h3><a href="tel:${e(i.phoneUri)}">${e(i.phone)}</a></h3>
          <button class="btn" data-action="copy-contact" data-field="phone">
            ${icon('copy')} Copy phone number
          </button>
        </article>
        <article class="card">
          <h3>${e(i.name)}</h3>
          <p>${e(i.location)}</p>
          <div class="actions">
            ${Object.entries(i.links)
              .map(([n, u]) => link(u, n))
              .join('')}
          </div>
        </article>
        <article class="card">
          <h3>Résumé</h3>
          <p>${i.resumeUrl ? 'View or download my résumé.' : 'View my professional profile.'}</p>
          <div class="actions">
            ${i.resumeUrl ? link(i.resumeUrl, 'View résumé', 'btn primary') : route('resume', 'View résumé', 'btn primary')}<a
              class="btn"
              href="${e(i.resumeUrl || '/assets/documents/gowtham-n-resume.pdf')}"
              download
              >Download résumé</a
            >
          </div>
        </article>
      </div>
      <p id="contact-feedback" role="status" aria-live="polite"></p>
    </section>`;
}
export function resume(d) {
  const i = d.identity;
  return html`<section class="section shell">
    <div class="actions">
      ${i.resumeUrl ? link(i.resumeUrl, 'View résumé PDF', 'btn primary') : ''}<a
        class="btn"
        href="${e(i.resumeUrl || '/assets/documents/gowtham-n-resume.pdf')}"
        download
        >Download résumé</a
      >
      <button class="btn" data-action="print">Print profile / save as PDF</button
      >${route('contact', 'Back to contact')}
    </div>
    <h1 style="font-size:56px;margin-top:24px">${e(i.name)}</h1>
    <p>${e(i.role)} · ${e(i.location)}</p>
    <p>
      <a href="mailto:${e(i.publicEmail)}">${e(i.publicEmail)}</a> ·
      <a href="tel:${e(i.phoneUri)}">${e(i.phone)}</a>
    </p>
    <p>${e(i.intro)}</p>
    <h2 style="margin:24px 0 10px">Education</h2>
    ${d.education.map((x) => html`<p><strong>${e(x.field)}</strong> · ${e(x.institution || x.level)} · ${e(x.score)} ${e(x.unit)} · ${e(x.period)}</p>`).join('')}
    <h2 style="margin:24px 0 10px">Experience</h2>
    ${d.career
      .map(
        (c) =>
          html`<h3>${e(c.role)} — ${e(c.company)}</h3>
            <p>${e(c.period)}</p>
            ${list(c.contributions)}`,
      )
      .join('')}
    <h2 style="margin:24px 0 10px">Skills</h2>
    ${tags(d.skills.map((s) => s.name))}
    <h2 style="margin:24px 0 10px">Projects</h2>
    ${d.projects
      .map(
        (p) =>
          html`<article style="margin:12px 0">
            <h3>${e(p.name)}</h3>
            <p>${e(p.description)}</p>
            <p>${e(p.stack.join(' · '))}</p>
            <p>${e(p.repo)}</p>
          </article>`,
      )
      .join('')}
    <h2 style="margin:24px 0 10px">Links</h2>
    ${Object.entries(i.links)
      .map(([n, u]) => html`<p>${e(n)}: ${e(u)}</p>`)
      .join('')}
  </section>`;
}
export function missing() {
  return html`${heading('404 / Chapter not found', 'Page not found.', 'Return to the homepage.')}
    <section class="section shell">${route('', 'Home', 'btn primary')}</section>`;
}
