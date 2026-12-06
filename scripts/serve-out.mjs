// out/ を配信する小さな静的サーバー（E2E 用）。
// /topics/foo → out/topics/foo.html のように、拡張子なしの URL を .html に対応させる。
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve('out');
const PORT = Number(process.argv[2] ?? process.env.E2E_PORT ?? 4321);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function resolveFile(urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  const base = path.join(ROOT, clean);
  if (!base.startsWith(ROOT)) return null;
  const candidates = [base, `${base}.html`, path.join(base, 'index.html')];
  // ページ遷移時の部分データ: /types/__next.types.__PAGE__.txt は
  // out/types/__next.types/__PAGE__.txt に書き出されている（2 つ目以降の . がフォルダの区切り）
  const name = path.basename(base);
  if (name.startsWith('__next.') && name.endsWith('.txt')) {
    const parts = name.slice(0, -'.txt'.length).split('.');
    if (parts.length > 2) {
      const nested = `${parts[0]}.${parts[1]}/${parts.slice(2).join('/')}.txt`;
      candidates.push(path.join(path.dirname(base), nested));
    }
  }
  return candidates.find((file) => fs.existsSync(file) && fs.statSync(file).isFile()) ?? null;
}

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    const file = resolveFile(pathname);
    if (!file) {
      res.writeHead(404, { 'content-type': TYPES['.html'] });
      fs.createReadStream(path.join(ROOT, '404.html')).pipe(res);
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`serving out/ at http://127.0.0.1:${PORT}/`);
  });
