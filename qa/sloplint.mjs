import path from 'node:path';
import { homedir } from 'node:os';
import { spawn } from 'node:child_process';
import { readdir, writeFile } from 'node:fs/promises';
import { pages, root, serve, executablePath, captureDir } from './server.mjs';

const tool = path.join(homedir(), '.agents/skills/hallmark/scripts/sloplint.mjs');
import {resolveDependency} from './dependencies.mjs';
const deps = resolveDependency('puppeteer-core');
const environment = {...process.env, HALLMARK_PUPPETEER:deps, CHROME_PATH:executablePath, PUPPETEER_EXECUTABLE_PATH:executablePath};
const {origin, server} = await serve();
const sources = (await readdir(root)).filter(name => /\.(css|js)$/.test(name)).sort();
const files = [...pages, '404.html'];
const counts = new Map(files.map(page => [page, {FAIL:0, WARN:0, WAIVED:0, REFLEX:0}]));
let log = '';

async function run(args, cwd = root) {
  const child = spawn(process.execPath, [tool, ...args], {cwd, env:environment});
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {output += data.toString();});
  const code = await new Promise((resolve,reject) => {child.on('close', resolve);child.on('error', reject);});
  process.stdout.write(output);
  log += output;
  if (code || /^\s+(?:FAIL|WARN|REFLEX|WAIVED)\s/m.test(output)) process.exitCode = code || 1;
  let current;
  for (const line of output.split('\n')) {
    if (!line.startsWith(' ')) {
      current = line.startsWith(origin + '/') ? line.slice(origin.length + 1) : line;
      continue;
    }
    const finding = line.match(/^\s+(FAIL|WARN|WAIVED|REFLEX)\s/);
    if (finding && counts.has(current)) counts.get(current)[finding[1]]++;
  }
  return output;
}
try {
  await run([...sources, ...pages, '--genre', 'editorial']);
  // The 404 links to /site.css from arbitrary URL depths. Supply that stylesheet
  // directly for the file-based check, then test every URL over HTTP below.
  await run([...sources, '404.html', '--genre', 'editorial']);
  // Hallmark saves URL captures under its working directory.
  const captures = await captureDir('lint');
  const renderArgs = [...sources.map(file => path.join(root, file)), '--genre', 'editorial', '--render'];
  const render = await run([...renderArgs, ...pages.flatMap(page => ['--url', origin + '/' + page])], captures);
  // Only the recovery message is unique to the 404. It reuses the closing and
  // footer and is intentionally shorter than a five-section content page.
  const recovery = await run([...renderArgs, '--stage', 'hero', '--url', origin + '/404.html'], captures);
  for (const output of [render, recovery]) {
    if (!output.includes('render tier:') || output.includes('render tier not run')) process.exitCode = 1;
  }
  await writeFile(path.join(root, 'sloplint.log'), log);
  const table = ['| URL | FAIL | WARN | WAIVED | REFLEX |', '|---|---:|---:|---:|---:|'];
  for (const [page, row] of counts) table.push('| /' + page + ' | ' + Object.values(row).join(' | ') + ' |');
  const summary = [render, recovery].map(output => output.trim().split('\n').at(-1)).join('\n\n');
  await writeFile(path.join(root, 'sloplint-summary.md'), '# Hallmark sweep\n\n' + table.join('\n') + '\n\n' + summary + '\n');
} finally {
  server.close();
}
