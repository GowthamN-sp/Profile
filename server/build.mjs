import { build as bundle, transform } from 'esbuild';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '../public/js/core.js';
import { cp, rm, readFile, writeFile, copyFile, readdir } from 'node:fs/promises';
const d = JSON.parse(
  await readFile(new URL('../public/data/portfolio.json', import.meta.url), 'utf8'),
);
if (!d.identity?.name || !Array.isArray(d.education) || !Array.isArray(d.projects))
  throw Error('Invalid portfolio content');
// Serve the same reviewed résumé at the canonical and legacy download URLs.
await copyFile(
  new URL('../public/assets/documents/Gowtham-N.pdf', import.meta.url),
  new URL('../public/assets/documents/gowtham-n-resume.pdf', import.meta.url),
);
await rm(new URL('../dist', import.meta.url), { recursive: true, force: true });
// Old page templates remain available to regression tests, outside the deployment.
const developmentOnly = new Set([
  'js/views.js',
  'js/components/render.js',
  'js/components/projects.js',
  'js/features/dialogs.js',
  'styles/layout.css',
  'styles/tokens.css',
  'styles/components',
]);
const publicRoot = fileURLToPath(new URL('../public', import.meta.url));
await cp(publicRoot, new URL('../dist', import.meta.url), {
  recursive: true,
  filter: (path) => !developmentOnly.has(relative(publicRoot, path).replaceAll('\\', '/')),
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

// Preserve native modules in source; deliver one tree-shaken entry in production.
await bundle({
  entryPoints: [fileURLToPath(new URL('../public/js/app.js', import.meta.url))],
  outfile: fileURLToPath(new URL('../dist/js/app.js', import.meta.url)),
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  legalComments: 'none',
});
await bundle({
  stdin: {
    contents:
      '@import "./main.css"; @import "./previews.css"; @import "./chat.css"; @import "./premium.css";',
    resolveDir: fileURLToPath(new URL('../public/styles/', import.meta.url)),
    loader: 'css',
  },
  outfile: fileURLToPath(new URL('../dist/styles/main.css', import.meta.url)),
  bundle: true,
  minify: true,
  target: 'es2022',
  external: ['/assets/*'],
  legalComments: 'none',
});
const indexPath = new URL('../dist/index.html', import.meta.url);
const bundledIndex = (await readFile(indexPath, 'utf8')).replace(
  /\s*<link rel="stylesheet" href="\/styles\/(?:previews|chat|premium)\.css"\s*\/>/g,
  '',
);
await writeFile(indexPath, bundledIndex);
