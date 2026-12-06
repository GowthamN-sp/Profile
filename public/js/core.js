import { html } from './utils/html.js';
export const escapeHtml = (value = '') =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function safeUrl(value) {
  try {
    const u = new URL(value, 'https://local.invalid');
    if (
      u.origin === 'https://local.invalid' &&
      String(value).startsWith('/') &&
      !String(value).startsWith('//')
    )
      return u.pathname + u.search + u.hash;
    if (u.protocol === 'https:' && u.hostname !== 'local.invalid') return u.href;
  } catch {}
  return '';
}
export function tags(items) {
  return html`<div class="tags">
    ${items.map((x) => html`<span class="tag">${escapeHtml(x)}</span>`).join('')}
  </div>`;
}
export function link(url, label, cls = 'btn') {
  const safe = safeUrl(url);
  return safe
    ? `<a class="${cls}" href="${escapeHtml(safe)}" ${safe.startsWith('https:') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(label)}</a>`
    : '';
}
export function binarySteps(values, target) {
  let lo = 0,
    hi = values.length - 1;
  const steps = [];
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const v = values[mid];
    steps.push({
      lo,
      hi,
      mid,
      found: v === target,
      message:
        v === target
          ? `Found ${target} at index ${mid}.`
          : v < target
            ? `${v} is smaller than ${target}; search right.`
            : `${v} is larger than ${target}; search left.`,
    });
    if (v === target) return steps;
    if (v < target) lo = mid + 1;
    else hi = mid - 1;
  }
  steps.push({ lo, hi, mid: -1, found: false, message: `${target} was not found.` });
  return steps;
}
export function matchSkills(text, data) {
  const input = String(text).toLowerCase();
  const known = data.skills.filter((s) =>
    new RegExp(
      '(^|[^a-z0-9])' +
        s.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
        '(?=$|[^a-z0-9])',
      'i',
    ).test(input),
  );
  return known;
}
export function localAnswer(question, data, history = []) {
  const q = String(question).toLowerCase();
  const { identity: i, education, career, projects, skills } = data;
  let project = projects.find((p) => q.includes(p.name.toLowerCase()) || q.includes(p.id));
  if (!project && /\bit\b|\bits\b|that project|this project/.test(q)) {
    for (const message of history.slice(-8).reverse()) {
      if (message.role !== 'user') continue;
      const content = String(message.content || message.answer || '').toLowerCase();
      project = projects.find(
        (item) => content.includes(item.name.toLowerCase()) || content.includes(item.id),
      );
      if (project) break;
    }
  }
  if (project && /architectur|component|pipeline|design/.test(q))
    return {
      answer:
        `**${project.name}** architecture:\n` +
        project.architecture
          .map((component) => `- **${component.name}**: ${component.detail}`)
          .join('\n'),
      route: `#/projects/${project.id}`,
      source: 'Profile data',
    };
  if (project && /challenge/.test(q))
    return { answer: project.challenge, route: `#/projects/${project.id}`, source: 'Profile data' };
  if (project && /limitation|offline|webcam/.test(q) && project.limitations)
    return {
      answer: project.limitations.map((item) => '- ' + item).join('\n'),
      route: `#/projects/${project.id}`,
      source: 'Profile data',
    };
  if (project)
    return {
      answer: `${project.name} — ${project.tagline}. ${project.description} Stack: ${project.stack.join(', ')}.`,
      route: `#/projects/${project.id}`,
      source: 'Profile data',
    };
  if (/cgpa|grade point/.test(q)) {
    const degree = education.find((item) => item.id === 'be');
    if (degree)
      return {
        answer: `${i.name} earned a CGPA of **${degree.score}/10** in ${degree.field}.`,
        route: '#/education',
        source: 'Profile data',
      };
  }
  if (/educat|academic|college|school|cgpa|degree|puc|sslc|train|graduat/.test(q))
    return {
      answer: education
        .map((e) => `${e.level}: ${e.field}, ${e.institution || e.period}, ${e.score} ${e.unit}.`)
        .join('\n'),
      route: '#/education',
      source: 'Profile data',
    };
  if (/skill|technolog|stack|language/.test(q))
    return {
      answer: skills.map((s) => s.name).join(', ') + '. Explore the skill evidence for details.',
      route: '#/skills',
      source: 'Profile data',
    };
  if (/career|experience|company|work at|job|brightpath/.test(q))
    return {
      answer: career
        .map(
          (c) =>
            `${c.role} at ${c.company} (${c.period}). ${c.description}\n${c.contributions.join('\n')}`,
        )
        .join('\n'),
      route: '#/career',
      source: 'Profile data',
    };
  if (/project|built|portfolio|work/.test(q))
    return {
      answer: projects
        .filter((project) => !/best|key|featured/.test(q) || project.highlighted)
        .map((p) => `- **${p.name}** — ${p.tagline}`)
        .join('\n'),
      route: '#/projects',
      source: 'Profile data',
    };
  if (/resume|résumé/.test(q))
    return {
      answer: `View or download ${i.name}’s résumé on the [résumé page](#/resume).`,
      route: '#/resume',
      source: 'Profile data',
    };
  if (/contact|email|phone|telephone|hire|opportunit|linkedin|github|connect/.test(q))
    return {
      answer: `${i.availability}. Email ${i.publicEmail}, phone ${i.phone}. Connect through the professional links on the Contact page or download the profile résumé.`,
      route: '#/contact',
      source: 'Profile data',
    };
  if (/life|personal|hobb|interest|family/.test(q))
    return {
      answer: data.life.published
        ? data.life.intro + ' ' + data.life.interests.join(', ')
        : 'The personal Life chapter has not been published yet.',
      route: '#/life',
      source: 'Profile data',
    };
  if (/who|introduc|about|yourself|name|location/.test(q))
    return {
      answer: `${i.name} — ${i.role}, ${i.location}. ${i.intro}`,
      route: '#/',
      source: 'Profile data',
    };
  return { answer: data.assistant.unknown, route: '', source: 'Profile data' };
}
export function terminalCommand(command, data) {
  const q = command.trim().toLowerCase();
  const i = data.identity;
  const map = {
    help: 'Commands: whoami, education, skills, projects, experience, github, leetcode, contact, future, clear',
    whoami: `${i.name}\n${i.role}\n${i.location}`,
    education: data.education.map((e) => `${e.level}: ${e.score} ${e.unit}`).join('\n'),
    skills: data.skills.map((s) => s.name).join(' · '),
    projects: data.projects.map((p) => `${p.name} — ${p.tagline}`).join('\n'),
    experience: data.career.map((c) => `${c.role} @ ${c.company}`).join('\n'),
    github: i.links.GitHub,
    leetcode: i.links.LeetCode,
    contact: `${i.publicEmail} · ${i.phone} · ${i.links.LinkedIn}`,
    future: i.tagline,
  };
  return map[q] || 'Command not found. Type help.';
}
