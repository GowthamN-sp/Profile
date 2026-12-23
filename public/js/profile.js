import { safeUrl } from './core.js';

export async function loadProfile() {
  try {
    const response = await fetch('/data/portfolio.json');
    if (!response.ok) throw Error('Profile request failed');
    const data = await response.json();
    if (!data.identity || !data.projects?.length) throw Error('Missing portfolio details');
    return data;
  } catch (err) {
    const note = document.querySelector('.cards');
    const retry = document.createElement('button');
    retry.className = 'button';
    retry.textContent = 'Reload projects';
    retry.onclick = () => location.reload();
    note.textContent = 'Projects could not be loaded. ';
    note.append(retry);
    throw err;
  }
}
export function bindProfile(data) {
  const { identity } = data;
  const select = (s) => document.querySelector(s);
  const name = identity.name.replace(/\.$/, '');
  select('h1').firstChild.textContent = name;
  for (const brand of document.querySelectorAll('.brand'))
    brand.lastChild.textContent = identity.name;
  select('.role').textContent = identity.role;
  select('.lead').textContent = identity.summary;
  select('[download]').href = safeUrl(identity.resumeUrl);
  for (const link of document.querySelectorAll('a[href^="mailto:"]'))
    link.href = 'mailto:' + identity.publicEmail;
  select('[data-email-compose]').href =
    'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(identity.publicEmail);
  select('.address').textContent = identity.publicEmail;
  select('.phone').href = 'tel:' + identity.phoneUri;
  select('.phone').textContent = identity.phone;
  for (const link of document.querySelectorAll('.social a, footer div a,.more a')) {
    const key = link.closest('.more') ? 'GitHub' : link.textContent.trim();
    link.href = safeUrl(identity.links[key]);
  }
  select('.location').textContent =
    identity.location.split(',')[0] + ', ' + identity.location.split(',').at(-1).trim();
}
