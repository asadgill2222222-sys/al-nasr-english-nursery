import http from 'node:http';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const executablePath = '/usr/bin/google-chrome';
export const mobile = width => ({ viewport: {width, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
export const artifactName = route => route.replace(/\.html$/, '').replaceAll('/', '-');
export const reports = path.join(root, 'qa', 'reports');

// The order matches the menu. Only the home page switches to a separate wide cover.
const covers = {
  'index.html': 'hero-mobile',
  'programmes.html': 'learning-shelf',
  'programmes/bilingual-learning.html': 'svc-bilingual',
  'programmes/islamic-studies.html': 'svc-islamic',
  'programmes/indoor-play.html': 'svc-play',
  'programmes/creative-learning.html': 'svc-creative',
  'visit-and-enrol.html': 'snack-table',
  'parents-guide.html': 'guide-bag',
  'style-inspiration.html': 'gallery-2',
  'about.html': 'about-nursery',
  'faq.html': 'play-hall',
  'contact.html': 'closing'
};
export const pages = Object.keys(covers);

export async function realHero(page, route) {
  const key = route === 'index.html' && page.viewportSize().width >= 768 ? 'hero-wide' : covers[route];
  await page.evaluate(async expected => {
    const image = document.querySelector('.hero img');
    await Promise.all([document.fonts.ready, image.decode()]);
    const url = new URL(image.currentSrc);
    if (url.origin !== location.origin || !/^\/images\/[\w-]+-\d+\.webp$/.test(url.pathname) ||
        url.pathname.replace(/-\d+\.webp$/, '') !== '/images/' + expected) {
      throw Error('Unexpected hero ' + url.href);
    }
  }, key);
}

export async function captureDir(prefix) {
  await mkdir(reports, {recursive: true});
  return mkdtemp(path.join(reports, prefix + '-'));
}

const mime = {
  html:'text/html; charset=utf-8', css:'text/css', js:'text/javascript', webp:'image/webp',
  woff2:'font/woff2', svg:'image/svg+xml', jpg:'image/jpeg', txt:'text/plain', xml:'application/xml'
};
const config = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'));
const rules = config.headers.map(({source, headers}) => ({
  pattern: new RegExp('^' + source + '$'),
  values: Object.fromEntries(headers.map(({key, value}) => [key, value]))
}));

export async function serve() {
  const missing = await readFile(path.join(root, '404.html'));
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const target = pathname === '/' ? 'index.html' : pathname.slice(1);
      if (!pages.includes(target) && !/^(?:404\.html|site\.(?:css|js)|favicon\.svg|robots\.txt|sitemap\.xml|fonts\/[\w-]+\.woff2|images\/[\w-]+\.(?:webp|jpg))$/.test(target)) {
        throw Error('Outside published site');
      }
      const file = path.join(root, target);
      const info = await stat(file);
      if (!info.isFile()) throw Error('Expected a file');
      const extension = path.extname(file).slice(1);
      const text = ['html', 'css', 'js', 'svg', 'xml', 'txt'].includes(extension);
      const gzip = text && /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '');
      const data = req.method === 'HEAD' && !gzip ? undefined : await readFile(file);
      const body = gzip ? gzipSync(data) : data;
      if (text) res.setHeader('Vary', 'Accept-Encoding');
      if (gzip) res.setHeader('Content-Encoding', 'gzip');
      for (const {pattern, values} of rules) {
        if (pattern.test(pathname)) for (const [key, value] of Object.entries(values)) res.setHeader(key, value);
      }
      res.writeHead(200, {'content-type': mime[extension], 'content-length': body?.length ?? info.size});
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      res.writeHead(404, {'content-type': mime.html, 'content-length': missing.length});
      res.end(req.method === 'HEAD' ? undefined : missing);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {server, origin: 'http://127.0.0.1:' + server.address().port};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {origin} = await serve();
  console.log(origin);
}
