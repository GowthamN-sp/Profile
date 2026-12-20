import { escapeHtml as e } from '../core.js';

const brands = {
  Python: ['#ffd343', 'py'],
  FastAPI: ['#009688', 'ϟ'],
  Django: ['#44b78b', 'dj'],
  React: ['#61dafb', '⚛'],
  JavaScript: ['#f7df1e', 'JS'],
  TypeScript: ['#3178c6', 'TS'],
  HTML: ['#e34f26', '5'],
  CSS: ['#663399', '3'],
  Vite: ['#bd34fe', 'ϟ'],
  PostgreSQL: ['#5997c3', 'Pg'],
  MySQL: ['#69a9c6', 'my'],
  Redis: ['#ff4438', '▱'],
  Docker: ['#2496ed', '▦'],
  Git: ['#f05032', '◇'],
  GitHub: ['#f5f5f7', 'gh'],
  Vercel: ['#ffffff', '▲'],
  OpenCV: ['#5cbd50', '◉'],
  MediaPipe: ['#56d5e6', '⠿'],
  Ollama: ['#ffffff', 'ö'],
  ChromaDB: ['#ffbc61', '◕'],
  Postman: ['#ff6c37', '↗'],
  'VS Code': ['#23a9f2', '⋈'],
  'GitHub Actions': ['#55aaff', '▶'],
  WebSockets: ['#a78bfa', '⇌'],
  'Sentence Transformers': ['#ffce4b', '↔'],
};
const logoFiles = {
  Python: 'python',
  FastAPI: 'fastapi',
  Django: 'django',
  React: 'react',
  JavaScript: 'javascript',
  TypeScript: 'typescript',
  HTML: 'html5',
  CSS: 'css',
  Vite: 'vite',
  PostgreSQL: 'postgresql',
  MySQL: 'mysql',
  Redis: 'redis',
  Docker: 'docker',
  Git: 'git',
  GitHub: 'github',
  Vercel: 'vercel',
  OpenCV: 'opencv',
  MediaPipe: 'mediapipe',
  Ollama: 'ollama',
  Postman: 'postman',
  'GitHub Actions': 'githubactions',
  NumPy: 'numpy',
};

export function renderSkills(data) {
  const host = document.querySelector('.skills');
  const groups = [
    ['Backend', ['Backend']],
    ['Frontend', ['Frontend']],
    ['AI & Machine Learning', ['AI', 'Computer Vision', 'Desktop']],
    ['Databases', ['Data']],
    ['DevOps', ['Infrastructure']],
    ['Tools', ['Tools']],
  ];
  host.innerHTML = groups
    .map(
      ([name, keys], i) =>
        `<section class="skill-category reveal"><div class="skill-category-title"><span class="eyebrow">0${i + 1}</span><h3>${e(name)}</h3></div><div class="technology-list">${data.skills
          .filter((s) => keys.includes(s.group))
          .map((s) => {
            const [color, mark] = brands[s.name] || ['#a78bfa', s.name.slice(0, 2)];
            return `<button class="technology" data-skill="${e(s.name)}" style="--brand:${color}" aria-pressed="false"><span class="tech-icon ${logoFiles[s.name] ? 'brand-logo' : ''}" ${logoFiles[s.name] ? `style="--tech-logo:url(/assets/technology/${logoFiles[s.name]}.svg)"` : ''} aria-hidden="true">${logoFiles[s.name] ? '' : e(mark)}</span><span>${e(s.name)}</span></button>`;
          })
          .join('')}</div></section>`,
    )
    .join('');
  host.insertAdjacentHTML(
    'afterend',
    '<div class="skill-context" aria-live="polite"><span class="context-mark" aria-hidden="true">↳</span><div><h3>Explore the toolkit</h3><p>Select a technology for experience and related projects.</p></div></div>',
  );
  const context = document.querySelector('.skill-context');
  host.addEventListener('click', (event) => {
    const control = event.target.closest('[data-skill]');
    if (!control) return;
    const skill = data.skills.find((s) => s.name === control.dataset.skill);
    for (const btn of host.querySelectorAll('button'))
      btn.setAttribute('aria-pressed', String(btn === control));
    const atWork = data.career[0].stack.includes(skill.name);
    context.innerHTML = `<span class="context-mark" aria-hidden="true">↳</span><div><h3>${e(skill.name)}</h3><p>${e(skill.description)}</p><div class="related-projects">${atWork ? '<a href="#experience">Brightpath ↗</a>' : ''}${skill.projects
      .map((id) => {
        const p = data.projects.find((x) => x.id === id);
        return `<a href="#/projects/${e(p.id)}">${e(p.name)} ↗</a>`;
      })
      .join(
        '',
      )}${!atWork && !skill.projects.length ? '<span>Part of my development toolkit.</span>' : ''}</div></div>`;
  });
}
