import { transform } from 'esbuild';
import { resumePdf } from './resume.mjs';
import { escapeHtml } from '../public/js/core.js';
import { cp, rm, readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
const d = JSON.parse(
  await readFile(new URL('../public/data/portfolio.json', import.meta.url), 'utf8'),
);
if (!d.identity?.name || !Array.isArray(d.education) || !Array.isArray(d.projects))
  throw Error('Invalid portfolio content');
await mkdir(new URL('../public/assets/documents/', import.meta.url), { recursive: true });
await writeFile(
  new URL('../public/assets/documents/gowtham-n-resume.pdf', import.meta.url),
  resumePdf(d),
);
await rm(new URL('../dist', import.meta.url), { recursive: true, force: true });
await cp(new URL('../public', import.meta.url), new URL('../dist', import.meta.url), {
  recursive: true,
});
console.log('Built static frontend in dist/. Server functions remain in api/.');

const originValue =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : '');
let origin = '';
if (originValue) {
  const url = new URL(originValue);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.hostname === 'localhost' ||
    url.hostname === '127.0.0.1'
  )
    throw Error('SITE_URL must be the public HTTPS deployment origin');
  origin = url.origin;
}
let index = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const title = `${d.identity.name} — ${d.identity.role}`;
const description = `${d.identity.name}: ${d.identity.role}. Academic qualifications, experience and selected engineering projects.`;
index = index
  .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
  .replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?\s*>/,
    `<meta name="description" content="${escapeHtml(description)}">`,
  );
const metadata = `<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:image" content="${origin}/assets/social-preview.png"><meta name="twitter:title" content="${escapeHtml(title)}"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${origin}/assets/social-preview.png">`;
index = index.replace(
  '</head>',
  metadata +
    (origin
      ? `<link rel="canonical" href="${origin}/"><meta property="og:url" content="${origin}/"><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: d.identity.name, jobTitle: d.identity.role, url: origin + '/', sameAs: Object.values(d.identity.links) }).replace(/</g, '\u003c')}</script>`
      : '') +
    '</head>',
);
await writeFile(new URL('../dist/index.html', import.meta.url), index);
await writeFile(
  new URL('../dist/robots.txt', import.meta.url),
  'User-agent: *\nAllow: /\n' + (origin ? `Sitemap: ${origin}/sitemap.xml\n` : ''),
);
await writeFile(
  new URL('../dist/sitemap.xml', import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${origin ? `<url><loc>${origin}/</loc></url>` : ''}</urlset>`,
);
if (!origin)
  console.warn(
    'SITE_URL is unset: canonical URL, structured data and sitemap origin omitted. Set it before deployment.',
  );

async function minifyDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) await minifyDirectory(path);
    else if (/\.(js|css)$/.test(entry.name)) {
      const loader = entry.name.endsWith('.css') ? 'css' : 'js';
      const result = await transform(await readFile(path, 'utf8'), {
        loader,
        minify: true,
        target: 'es2022',
        legalComments: 'none',
      });
      await writeFile(path, result.code);
    }
  }
}
await minifyDirectory(new URL('../dist/', import.meta.url));
