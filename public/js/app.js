import { createChat } from './chat.js';
import { escapeHtml, safeUrl } from './core.js';
import { loadProfile, bindProfile } from './profile.js';
import { renderSections, projectDetails } from './features/sections.js';
import { renderSkills } from './features/skills.js';
import { initMotion } from './features/motion.js';
import { initActivity } from './features/activity.js';
import { createPalette } from './features/palette.js';
import { createPreviews } from './features/previews.js';
import { bindDemoControls } from './features/demo-controls.js';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const modal = $('#project');
const profile = await loadProfile();
const assistant = createChat(profile);
const projects = profile.projects.map((item) => ({
  ...item,
  ...item.showcase,
  repo: safeUrl(item.repo),
  demo: item.demo ? safeUrl(item.demo) : '',
}));
$('.cards').replaceChildren();
bindProfile(profile);
renderSections(profile);
renderSkills(profile);
initActivity(profile);
const { windowUI, previewIndex, samples, logo, icon } = createPreviews(projects);
const deck = $('.deck'),
  dots = $('.dots');
let current = 0,
  paused = motion.matches,
  clock,
  hovering = false;
const slideCount = Math.min(3, projects.length);
projects.slice(0, slideCount).forEach((p, i) => {
  const el = document.createElement('button');
  el.className = 'slide';
  el.setAttribute('aria-haspopup', 'dialog');
  el.innerHTML = windowUI(i, 'deck', false);
  el.firstElementChild.setAttribute('role', 'img');
  el.onclick = () => (i === current ? openProject(i, el) : select(i));
  el.onpointerenter = (e) => {
    if (e.pointerType === 'mouse' && current !== i && !deck.locked) {
      deck.locked = true;
      select(i);
    }
  };
  const dot = document.createElement('button');
  dot.setAttribute('aria-label', 'Show ' + p.name);
  dot.onclick = () => select(i);
  deck.append(el);
  dots.append(dot);
});
function schedule() {
  clearInterval(clock);
  if (
    !paused &&
    !hovering &&
    !modal.open &&
    !document.hidden &&
    !$('.art').querySelector(':focus-visible') &&
    scrollY < innerHeight
  )
    clock = setInterval(() => select((current + 1) % slideCount), 6000);
}
function select(i) {
  current = i;
  $$('.slide').forEach((el, j) => {
    if (j === i && !el.querySelector('.screen').childElementCount) {
      el.innerHTML = windowUI(j, 'deck');
      el.firstElementChild.setAttribute('role', 'img');
    }
    el.dataset.layer = (j - i + slideCount) % slideCount;
    el.firstElementChild.setAttribute(
      'aria-label',
      (j === i ? 'Open ' : 'Show ') + projects[j].name + ' simulated preview',
    );
    el.tabIndex = j === i ? 0 : -1;
  });
  $$('.dots button').forEach((d, j) => d.setAttribute('aria-pressed', String(j === i)));
  schedule();
}
const carousel = $('.art');
carousel.onpointerenter = (e) => {
  if (e.pointerType === 'mouse') {
    hovering = true;
    schedule();
  }
};
carousel.onpointerleave = () => {
  hovering = false;
  deck.locked = false;
  schedule();
  deck.removeAttribute('style');
};
carousel.onfocusin = schedule;
carousel.onfocusout = () => requestAnimationFrame(schedule);
carousel.onpointermove = (e) => {
  if (motion.matches || e.pointerType !== 'mouse') return;
  const r = carousel.getBoundingClientRect();
  deck.style.setProperty('--tilt', ((e.clientX - r.left) / r.width - 0.5) * 7 + 'deg');
  deck.style.setProperty('--roll', ((e.clientY - r.top) / r.height - 0.5) * -6 + 'deg');
};
function syncPause() {
  $('#auto use').setAttribute('href', paused ? '#play' : '#pause');
  $('#auto').setAttribute('aria-label', paused ? 'Play rotation' : 'Pause rotation');
  schedule();
}
$('#auto').onclick = () => {
  paused = !paused;
  syncPause();
  if (!paused) {
    $('#auto').blur();
    hovering = false;
    schedule();
  }
};
motion.onchange = () => {
  paused = motion.matches;
  syncPause();
};
document.addEventListener('visibilitychange', schedule);
new IntersectionObserver(([entry]) =>
  entry.isIntersecting ? schedule() : clearInterval(clock),
).observe(deck);
select(0);
syncPause();
function cover(p, i) {
  const art = [
    '<path d="M0 155H600M0 105H600M0 55H600" stroke-dasharray="3 7" opacity=".14"/><path class="art-trace" d="M0 150L45 135 77 145 110 100 145 117 190 82 220 93 260 45 290 68 330 54 360 92 400 70 430 100 460 53 500 75 535 36 570 48 600 22"/><path d="M35 190H240M35 202H170M365 185H560" opacity=".3"/>',
    '<rect x="70" y="55" width="95" height="125" rx="8"/><path d="M88 85h55M88 100h55M88 115h42M88 130h50"/><path d="M165 115h70m-8-6 8 6-8 6" stroke-dasharray="4 5"/><rect x="240" y="70" width="285" height="102" rx="12"/><path d="M260 98h180M260 116h240M260 134h200M260 152h120"/>',
    '<circle cx="175" cy="120" r="78"/><circle cx="175" cy="120" r="57"/><path d="M335 100v40m16-55v70m16-92v114m16-74v34m16-52v70m16-82v94m16-68v42m16-32v22" stroke-width="5"/>',
    '<path d="M150 195l-20-58-35-35-17-24 14-15 43 35-16-59 18-6 25 54-1-69 20-1 12 69 12-60 19 4-3 62 24-39 17 11-30 66-12 60z"/><circle cx="161" cy="86" r="5"/><circle cx="193" cy="86" r="5"/><circle cx="217" cy="92" r="5"/><path d="M330 150q45-140 100-80t-5 80 100-40" stroke-dasharray="4 5"/>',
    '<rect x="90" y="45" width="235" height="60" rx="15"/><path d="m110 105-12 18 35-18M112 67h170M112 83h110"/><rect x="270" y="130" width="235" height="60" rx="15"/><path d="m485 190 12 18-35-18M292 153h170M292 170h110"/>',
  ][i];
  return `<div class="cover"><svg class="project-art" viewBox="0 0 600 240" aria-hidden="true">${art}</svg><span>${logo(p)}${escapeHtml(p.name)}</span><small>${escapeHtml(p.tagline)}</small></div>`;
}
projects.forEach((p, i) => {
  const article = document.createElement('article');
  article.className = 'card reveal';
  article.style.setProperty('--c', p.color);
  article.style.setProperty('--tint', p.color + '21');
  article.innerHTML = `<div class="visual" aria-hidden="true">${cover(p, i)}<div class="simulation"></div></div>
 <div class="blurb"><div class="project-card-top"><span class="project-status">${escapeHtml(p.status)}</span><span class="project-number">0${i + 1}</span></div><h3><button aria-haspopup="dialog" aria-label="View ${escapeHtml(p.name)} details">${escapeHtml(p.name)}<b aria-hidden="true">+</b></button></h3><p>${escapeHtml(p.short)}</p>${p.evidence ? `<p class="card-evidence">${escapeHtml(p.evidence.summary)}</p>` : ''}
 <div class="lower"><div class="meta">${p.stack.slice(0, 3).map(escapeHtml).join(' &nbsp;·&nbsp; ')}</div>
 <div class="quick">${p.demo ? '<a target="_blank" rel="noopener" href="' + escapeHtml(p.demo) + '">' + icon('play') + 'Live demo</a>' : ''}<a target="_blank" rel="noopener" href="${escapeHtml(p.repo)}">${icon('github')}GitHub</a></div></div><div class="card-cta"><span aria-hidden="true">View details ↗</span><button class="preview-toggle" aria-pressed="false" aria-label="Toggle ${escapeHtml(p.name)} simulated preview">Preview <span aria-hidden="true">▷</span></button></div></div>`;
  article.querySelector('button').onclick = () => openProject(i, article);
  const ensurePreview = () => {
    const simulation = article.querySelector('.simulation');
    if (!simulation.childElementCount) simulation.innerHTML = windowUI(i, 'card');
  };
  article.addEventListener('pointerenter', ensurePreview, { once: true });
  article.addEventListener('focusin', ensurePreview, { once: true });
  article.querySelector('.preview-toggle').onclick = (event) => {
    ensurePreview();
    const button = event.currentTarget;
    const active = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(active));
    article.classList.toggle('previewing', active);
  };
  $('.cards').append(article);
});
$$('.switch button').forEach(
  (el, i) =>
    (el.onclick = () => {
      $$('.switch button').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
      $('.cards').classList.toggle('list', !!i);
      if (!motion.matches)
        $$('.card').forEach((card, j) =>
          card.animate(
            [
              { opacity: 0, translate: '0 12px' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 300, delay: j * 35, fill: 'backwards' },
          ),
        );
      refresh();
    }),
);
let previousY = 0,
  projectOrigin;
function openProject(i, source) {
  previousY = window.scrollY;
  projectOrigin = source.querySelector?.('h3 button') || source;
  const p = projects[i],
    box = source.getBoundingClientRect();
  $('#title').textContent = p.name;
  $('.about').textContent = p.description;
  $('.decision').textContent = p.decision;
  $('.tech').textContent = p.stack.join(' · ');
  $('.project-detail-content').innerHTML = projectDetails(p);
  $('dialog .white').hidden = !p.demo;
  if (p.demo) $('dialog .white').href = p.demo;
  else $('dialog .white').href = '#projects';
  $('dialog .actions a:last-child').href = p.repo;
  const gallery = $('.gallery');
  const views = [['Animation', windowUI(i, 'modal')]];
  if (p.image?.src)
    views.push([
      'Screenshot',
      '<figure><img width="' +
        p.image.width +
        '" height="' +
        p.image.height +
        '" src="' +
        escapeHtml(safeUrl(p.image.src)) +
        '" srcset="' +
        p.image.sources.map((x) => escapeHtml(safeUrl(x.src)) + ' ' + x.width + 'w').join(', ') +
        '" sizes="(max-width: 740px) 88vw, 730px" alt="' +
        escapeHtml(p.image.alt) +
        '"><figcaption>' +
        escapeHtml(p.image.caption) +
        '</figcaption></figure>',
    ]);
  $('.tabs').replaceChildren();
  views.forEach(([text, content], idx) => {
    const control = document.createElement('button');
    control.textContent = text;
    control.onclick = () => {
      gallery.classList.remove('demo-active');
      gallery.innerHTML = content;
      $('.demo-controls').replaceChildren();
      if (!idx) bindDemoControls(p.id, gallery, $('.demo-controls'));
      gallery.setAttribute(
        'aria-label',
        idx ? p.name + ' screenshot' : 'Illustrative preview. ' + samples[previewIndex(p)],
      );
      $$('.tabs button').forEach((btn) =>
        btn.setAttribute('aria-pressed', String(btn === control)),
      );
    };
    $('.tabs').append(control);
  });
  $('.tabs button').click();
  if (!$('#chat-panel').hidden) assistant.close();
  modal.showModal();
  modal.scrollTop = 0;
  schedule();
  if (!motion.matches) {
    const target = modal.getBoundingClientRect();
    const from =
      'translate(' +
      (box.x + box.width / 2 - innerWidth / 2) +
      'px,' +
      (box.y + box.height / 2 - innerHeight / 2) +
      'px) scale(' +
      Math.min(0.83, box.width / target.width) +
      ')';
    modal.animate(
      [
        { opacity: 0.25, transform: from },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: 'cubic-bezier(.2,.83,.22,1)' },
    );
  }
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
$('dialog button').onclick = () => modal.close();
modal.onclose = () => {
  if (modal.open) return;
  window.scrollTo({ top: previousY, behavior: 'instant' });
  $('.gallery').replaceChildren();
  $('.demo-controls').replaceChildren();
  projectOrigin?.focus({ preventScroll: true });
  schedule();
};
createPalette(profile, openProject);
const menu = $('.menu'),
  nav = $('nav');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  $('.menu use').setAttribute('href', open ? '#x' : '#list');
}
menu.onclick = () => showMenu(!nav.classList.contains('open'));
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) showMenu(false);
});
$$('.card,.button').forEach(
  (el) =>
    (el.onpointermove = (e) => {
      if (motion.matches || e.pointerType !== 'mouse') return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--x', e.clientX - rect.left + 'px');
      el.style.setProperty('--y', e.clientY - rect.top + 'px');
    }),
);
const links = $$('nav a'),
  sections = links.map((a) => $(a.hash)),
  progress = $('.progress');
let queued = false;
function refresh() {
  const end = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = 'scaleX(' + Math.min(1, scrollY / Math.max(end, 1)) + ')';
  let current = sections.filter((s) => s.getBoundingClientRect().top <= innerHeight * 0.34).pop();
  if (scrollY >= end - 4) current = sections.at(-1);
  links.forEach((a, i) => {
    if (sections[i] === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  $('#app > header').classList.toggle('compact', scrollY > 35);
  queued = false;
}
for (const ev of ['resize', 'scroll', 'load'])
  addEventListener(
    ev,
    () => {
      if (!queued) requestAnimationFrame(refresh);
      queued = true;
    },
    { passive: true },
  );
refresh();
initMotion();
let timer;
$('#copyEmail').onclick = async () => {
  const email = $('.address').textContent;
  let copied = false;
  try {
    await navigator.clipboard.writeText(email);
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.address'));
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    try {
      copied = document.execCommand('copy');
    } catch {}
    if (copied) sel.removeAllRanges();
  }
  $('#copyEmail span').textContent = copied ? 'Copied!' : 'Email selected';
  clearTimeout(timer);
  timer = setTimeout(() => ($('#copyEmail span').textContent = 'Copy email'), 2400);
};

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
function followProfileLink() {
  const hash = location.hash;
  if (!hash.startsWith('#/')) return;
  const [, part, id] = hash.split('/');
  const section =
    {
      career: 'experience',
      resume: 'home',
      ask: 'home',
      journal: 'engineering',
      playground: 'projects',
    }[part] || part;
  const destination = document.getElementById(section) || document.getElementById('home');
  history.replaceState(null, '', '#' + destination.id);
  if (part === 'resume') {
    location.assign(safeUrl(profile.identity.resumeUrl));
    return;
  }
  if (part === 'ask') {
    assistant.open();
    return;
  }
  destination.scrollIntoView({ behavior: 'instant' });
  if (part === 'projects' && id) {
    const index = projects.findIndex((item) => item.id === id);
    if (index >= 0) openProject(index, $$('.card')[index]);
  }
}
window.addEventListener('hashchange', followProfileLink);
followProfileLink();

if (location.hash && !location.hash.startsWith('#/')) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
}
