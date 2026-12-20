import { gzipSync } from 'node:zlib';
import { resumePdf } from './resume.mjs';
import { profile } from './service.mjs';
import http from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle, json } from './service.mjs';
try {
  process.loadEnvFile('.env');
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}
await mkdir(new URL('../public/assets/documents/', import.meta.url), { recursive: true });
await writeFile(
  new URL('../public/assets/documents/gowtham-n-resume.pdf', import.meta.url),
  resumePdf(await profile()),
);
const servingBuild = process.env.SERVE_BUILD === '1';
const root = fileURLToPath(new URL(servingBuild ? '../dist/' : '../public/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff': 'font/woff',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
};
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
    );
    const api = url.pathname.match(/^\/api\/(ask|stats|status)$/);
    if (api) return await handle(req, res, api[1]);
    if (!['GET', 'HEAD'].includes(req.method))
      return json(res, 405, { error: 'Method not allowed' });
    const path = resolve(
      root,
      '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname),
    );
    if (!path.startsWith(resolve(root) + sep)) return json(res, 403, { error: 'Forbidden' });
    if (!(await stat(path)).isFile()) throw Error('Not a file');
    let body = await readFile(path);
    if (servingBuild && /\.(?:html|css|js|json|svg|xml|txt)$/.test(path)) {
      res.setHeader('Vary', 'Accept-Encoding');
      if (String(req.headers['accept-encoding'] || '').includes('gzip')) {
        body = gzipSync(body);
        res.setHeader('Content-Encoding', 'gzip');
      }
    }
    res.setHeader(
      'Cache-Control',
      servingBuild && url.pathname.startsWith('/assets/') ? 'public, max-age=86400' : 'no-cache',
    );
    res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream');
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    json(res, 404, { error: 'Not found' });
  }
});
const port = Number(process.env.PORT || 5173);
server.listen(port, '127.0.0.1', () => console.log(`Gowtham portfolio: http://127.0.0.1:${port}`));
