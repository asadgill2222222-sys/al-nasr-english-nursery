import path from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dependency } from './dependencies.mjs';
import { root, reports, pages, serve, executablePath, artifactName } from './server.mjs';

const { default: lighthouse } = await dependency('lighthouse');
const { launch } = await dependency('chrome-launcher');
const categories = ['performance', 'accessibility', 'best-practices', 'seo'];
const metrics = ['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time'];
const live = process.argv.includes('--live');
const routes = process.argv.slice(2).filter(arg => arg !== '--live')
  .map(route => route === '/' ? 'index.html' : route.replace(/^\//, ''));
if (routes.some(route => !pages.includes(route))) throw Error('Unknown Lighthouse route');

async function audit(origin, page) {
  const chrome = await launch({
    chromePath: executablePath,
    chromeFlags: ['--headless', '--no-sandbox', '--disable-dev-shm-usage']
  });
  try {
    const url = origin + '/' + (page === 'index.html' ? '' : page);
    const { lhr } = await lighthouse(url, {
      port: chrome.port, logLevel: 'error', formFactor: 'mobile', onlyCategories: categories
    });
    if (lhr.runtimeError) throw Error(lhr.runtimeError.message);
    await writeFile(path.join(details, artifactName(page) + '.json'), JSON.stringify(lhr));
    if (lhr.finalDisplayedUrl !== url) throw Error('Unexpected destination ' + lhr.finalDisplayedUrl);
    const findings = Object.fromEntries(categories.map(key => [
      key, lhr.categories[key].auditRefs.filter(ref => ref.weight > 0 || key === 'accessibility').map(ref => lhr.audits[ref.id])
        .filter(audit => typeof audit.score === 'number' && audit.score < 0.9)
        .map(audit => ({id:audit.id, title:audit.title, score:audit.score, details:audit.details?.items}))
    ]));
    return {
      page,
      categories: Object.fromEntries(categories.map(key => [key, Math.round(lhr.categories[key].score * 100)])),
      metrics: Object.fromEntries(metrics.map(key => [key, lhr.audits[key].numericValue])),
      findings
    };
  } finally {
    await chrome.kill();
  }
}

const out = live ? path.join(root, 'lighthouse', 'live') : path.join(root, 'lighthouse');
const details = path.join(reports, live ? 'lighthouse-live' : 'lighthouse');
await mkdir(out, { recursive: true });
await mkdir(details, { recursive: true });
const table = ['# Mobile Lighthouse', '', '| Page | Performance | Accessibility | Best practices | SEO | CLS |', '|---|---:|---:|---:|---:|---:|'];
const home = await readFile(path.join(root, 'index.html'), 'utf8');
const { origin, server } = live ? new URL(home.match(/<link rel="canonical" href="([^"]+)"/)[1]) : await serve();
try {
  for (const page of pages) {
    const file = path.join(out, artifactName(page) + '.json');
    let report;
    if (routes.length && !routes.includes(page)) {
      report = JSON.parse(await readFile(file, 'utf8'));
    } else {
      report = await audit(origin, page);
      await writeFile(file, JSON.stringify(report, null, 2) + '\n');
    }
    const scores = categories.map(key => report.categories[key]);
    const cls = report.metrics['cumulative-layout-shift'];
    if (report.page !== page || !scores.every(Number.isInteger) || !Number.isFinite(cls)) {
      throw Error('Invalid report for ' + page);
    }
    const findings = Object.values(report.findings).flat();
    if (scores[0] < 95 || scores.slice(1).some(score => score < 100) || cls !== 0 || findings.length) {
      process.exitCode = 1;
      for (const {id, score} of findings) console.error(page, id, score);
    }
    table.push('| ' + [page, ...scores, cls].join(' | ') + ' |');
    console.log(page, scores.join(' / '), 'CLS', cls);
  }
  await writeFile(path.join(live ? out : root, 'lighthouse-summary.md'), table.join('\n') + '\n');
} finally {
  server?.close();
}
