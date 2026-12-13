import { dependency } from './dependencies.mjs';
import { inspectContrast } from './contrast-render.mjs';
const { chromium } = (await dependency('playwright-core')).default;
import { pages, serve, mobile, executablePath, realHero, root } from './server.mjs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const widths = [360,390,430];
const routes = ['', ...pages, '404.html'];
const robots = await readFile(path.join(root, 'robots.txt'), 'utf8');
const sitemap = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
// Use the configured sitemap origin independently of each HTML file.
const published = new URL(robots.match(/^Sitemap:\s*(\S+)$/m)?.[1]).origin;
const expectedURLs = pages.map(file => published + '/' + (file === 'index.html' ? '' : file));
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
if (!robots.includes('Sitemap: ' + published + '/sitemap.xml') ||
    locations.sort().join() !== expectedURLs.sort().join()) throw Error('Incorrect sitemap or robots origin');
const html = [];
for (const dir of ['', 'programmes']) {
  for (const entry of await readdir(path.join(root, dir))) {
    if (entry.endsWith('.html')) html.push(path.posix.join(dir, entry));
  }
}
if (html.sort().join() !== routes.filter(Boolean).sort().join()) throw Error('Page inventory mismatch');
const descriptions = new Set();
const issues = [];
const {server, origin} = await serve();
let browser;

function inspectLayout() {
  const errors = [];
  const scope = document.querySelector('dialog[open]') || document.body;
  for (const el of [document.documentElement, scope]) {
    if (el.scrollWidth > el.clientWidth) errors.push('Horizontal overflow in ' + el.tagName);
  }
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    if (!node.textContent.trim() || node.parentElement.closest('script,style,svg')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (range.getBoundingClientRect().height && node.parentElement.checkVisibility() &&
        parseFloat(getComputedStyle(node.parentElement).fontSize) < 16) {
      errors.push('Small text: ' + node.textContent.trim());
    }
  }
  for (const el of scope.querySelectorAll('a,button,summary,input,select,textarea')) {
    if (!el.checkVisibility({visibilityProperty:true})) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 44 || rect.height < 44) errors.push('Small target: ' + el.outerHTML.slice(0,120));
  }
  const footer = document.querySelector('footer');
  for (const summary of footer.querySelectorAll('summary')) {
    if (summary.getBoundingClientRect().height < 56) errors.push('Small footer summary');
  }
  for (const link of footer.querySelectorAll('a')) {
    if (link.checkVisibility() && (link.scrollWidth>link.offsetWidth+1 || link.getBoundingClientRect().right>innerWidth || link.offsetHeight>55)) errors.push('Wrapped or clipped footer link');
    if (getComputedStyle(link).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  }
  if (footer.querySelector('.big').scrollWidth > footer.querySelector('.big').clientWidth + 1) errors.push('Wordmark overflow');
  return errors;
}

async function inspectReferences({programmePage, published, pages}) {
  const errors = [];
  const urls = new Set();
  const missing = location.pathname === '/404.html';
  const canonical = published + (location.pathname === '/index.html' ? '/' : location.pathname);
  const preview = published + '/images/whatsapp-preview.jpg';
  const description = document.querySelector('meta[name="description"]')?.content;
  const canonicalLinks = document.querySelectorAll('link[rel=canonical]');
  if (canonicalLinks.length !== 1 || canonicalLinks[0].getAttribute('href') !== canonical) {
    errors.push('Incorrect canonical for ' + canonical);
  }
  const tags = {
    description, 'theme-color': '#FBF7F0',
    'og:type': 'website', 'og:site_name': 'Al Nasr English Nursery',
    'og:title': document.title, 'og:description': description, 'og:url': canonical,
    'og:image': preview, 'og:image:width': '1200', 'og:image:height': '630',
    'og:image:alt': document.querySelector('meta[property="og:image:alt"]')?.content,
    'twitter:card': 'summary_large_image', 'twitter:title': document.title,
    'twitter:description': description, 'twitter:image': preview
  };
  for (const [name, expected] of Object.entries(tags)) {
    const attr = name.startsWith('og:') ? 'property' : 'name';
    const values = document.querySelectorAll('meta[' + attr + '="' + name + '"]');
    if (!expected?.trim() || values.length !== 1 || values[0].content !== expected) errors.push('Incorrect ' + name);
  }
  if (missing !== Boolean(document.querySelector('meta[name=robots][content*="noindex" i]'))) errors.push('Indexing directive');
  if (missing && !document.querySelector('main a[href="/"]')) errors.push('Missing home link on 404');
  const tel = 'tel:+97165244454';
  const pin = 'https://www.google.com/maps/search/?api=1&query=Al%20Nasr%20English%20Nursery%20Sharjah&query_place_id=ChIJeYjQBLJZXz4RnXz0eJJJg_8';
  const account = 'https://www.instagram.com/nasr.nursery/';
  // Exempt only the exact preview URL on the two image metadata fields.
  const source = document.documentElement.cloneNode(true);
  for (const tag of source.querySelectorAll('head meta[property="og:image"],head meta[name="twitter:image"]')) {
    if (tag.content === preview) tag.removeAttribute('content');
  }
  const forbidden = /wa\.me|api\.whats[a]pp\.com|whats[a]pp|(?:\+?971[ -]?|0)5(?:[ -]?\d){8}/i;
  if (forbidden.test(source.outerHTML) || forbidden.test(source.textContent) || forbidden.test(document.body.innerText)) {
    errors.push('Forbidden contact channel or mobile number');
  }
  function checkReference(value, base, isLink = false) {
    let url;
    try {
      url = new URL(value, base);
    } catch {
      errors.push('Invalid URL ' + value);
      return;
    }
    if (url.origin === published) url = new URL(url.pathname + url.search + url.hash, location.origin);
    if (isLink && url.origin !== location.origin && ![tel,pin,account].includes(url.href)) errors.push('Unverified link '+value);
    if (url.origin === location.origin) urls.add(url.href);
    else if (!isLink && !['data:', 'blob:'].includes(url.protocol)) errors.push('Remote asset ' + value);
  }
  for (const el of document.querySelectorAll('[src],[href],[srcset],[imagesrcset],meta[property="og:image"],meta[property="og:url"],meta[name="twitter:image"]')) {
    for (const key of ['src','href','srcset','imagesrcset','content']) {
      const value = el.getAttribute(key);
      if (value === null) continue;
      if (!value.trim() || value === '#') errors.push('Empty ' + key);
      const items = key.endsWith('srcset') ? value.split(',').map(item => item.trim().split(/\s+/)[0]) : [value];
      for (const item of items) {
        if (missing && !/^(?:\/|https?:|tel:)/.test(item)) errors.push('Relative URL on 404 ' + item);
        checkReference(item, document.baseURI, el.tagName === 'A');
      }
    }
  }
  const visitedSheets = new Set();
  function inspectSheet(sheet) {
    if (visitedSheets.has(sheet)) return;
    visitedSheets.add(sheet);
    const base = sheet.href || document.baseURI;
    for (const rule of sheet.cssRules) {
      for (const match of rule.cssText.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/gi)) checkReference(match[1], base);
      if (rule.styleSheet) inspectSheet(rule.styleSheet);
    }
  }
  for (const sheet of document.styleSheets) inspectSheet(sheet);
  for(const el of document.querySelectorAll('.hero-copy,.hero-copy *:not(svg,path),body:not(.missing) header,header a,header button.toggle')){
    const style=getComputedStyle(el);
    if(style.backgroundColor!=='rgba(0, 0, 0, 0)' || style.backgroundImage!=='none' || style.boxShadow!=='none' || style.borderStyle!=='none') errors.push('Box behind '+el.tagName);
  }
  const floating = document.querySelector('a.float[hidden][inert]');
  if (!floating || document.querySelectorAll('.float').length!==1 || floating.getAttribute('href')!==tel ||
      floating.getAttribute('aria-label')!=='Call Al Nasr English Nursery' ||
      !floating.querySelector('svg path') || floating.querySelector('button') ||
      floating.href !== document.querySelector('.closing .primary')?.href) errors.push('Floating telephone anchor');
  const route = location.pathname.slice(1).replace(/\.html$/, '') || 'index';
  const arabic=[...document.querySelectorAll('span[lang=ar][dir=rtl]')];
  const name='حضانة النصر الإنجليزية';
  if(arabic.length!==1+Number(route==='contact') || !document.querySelector('footer .signature span[lang=ar]') ||
      document.body.textContent.split(name).length-1!==arabic.length ||
      (route==='contact' && !document.querySelector('main .contact span[lang=ar]'))) errors.push('Arabic name placement');
  const loaded=await document.fonts.load('500 23px Mada', name);
  for(const el of arabic) {
    const s=getComputedStyle(el);
    if(el.textContent!==name || s.direction!=='rtl' || !s.fontFamily.startsWith('Mada') || !loaded.length || loaded[0].status!=='loaded') errors.push('Arabic font and direction');
    const c=document.createElement('canvas').getContext('2d');
    c.direction='rtl'; c.font='500 40px Mada';
    const joined=c.measureText(name).width;
    if(Math.abs(joined-c.measureText([...name].join('\u200c')).width)<1) errors.push('Arabic text appears disconnected');
  }
  const accounts=[...document.querySelectorAll('a[href*="instagram.com"]')];
  if(accounts.length!==(route==='contact'?4:3) || accounts.some(a=>a.href!==account || a.textContent!=='Message us on Instagram' || !a.closest('footer,.closing') && route!=='contact')) errors.push('Unexpected Instagram link');
  if(!document.querySelector('.closing .social') || document.querySelector('.closing .primary').textContent!=='Call to book a tour' ||
      !document.querySelector('.closing').innerText.includes('Visiting times are confirmed by phone.')) errors.push('Missing tour contacts');
  if(!document.querySelector('footer .footbar a[href="tel:+97165244454"]') || document.querySelector('form')) errors.push('Footer number or form');
  const sources = [...document.querySelectorAll('.hero source,.hero img')];
  const preloads = [...document.querySelectorAll('link[rel=preload][as=image]')];
  const active = preloads.filter(link => matchMedia(link.media || 'all').matches);
  if (sources.length !== preloads.length || active.length !== (missing ? 0 : 1)) errors.push('Hero preload count');
  for (const source of sources) {
    if (!preloads.some(link => link.fetchPriority === 'high' && link.type === 'image/webp' &&
        link.imageSrcset === source.srcset && link.imageSizes === source.sizes &&
        (!source.media || link.media === source.media))) errors.push('Mismatched hero preload');
  }
  const fonts = [...document.querySelectorAll('link[rel=preload][as=font][type="font/woff2"][crossorigin]')];
  for (const name of ['display', 'body', 'arabic']) {
    if (!fonts.some(link => link.href === location.origin + '/fonts/' + name + '.woff2')) errors.push('Missing font preload ' + name);
  }
  if (document.querySelectorAll('link[rel=stylesheet]').length !== 1 ||
      document.querySelector('script[src]:not([defer])')) errors.push('Blocking assets');
  if (document.querySelector('.hero :is(button,.primary,a[href^="tel:"],a[href^="https:"])')) errors.push('Unexpected hero action');
  if (document.querySelectorAll('.hero h1').length!==1 || document.querySelectorAll('.hero p').length!==1) errors.push('Hero structure');
  if (!document.querySelector('button.toggle[aria-controls="menu"][aria-expanded="false"][aria-label="Open menu"]') || !document.querySelector('dialog#menu')) errors.push('Menu contract');
  if (route==='visit-and-enrol' && document.querySelectorAll('.step').length!==8) errors.push('Visit sequence');
  if (route==='faq' && document.querySelectorAll('main details').length!==10) errors.push('Missing questions');
  const ratings = [...document.body.innerText.matchAll(/\d\.\d on Google/g)];
  if (ratings.length !== 1 || ratings.length && !document.querySelector('.closing').innerText.includes(ratings[0][0])) errors.push('Misplaced rating');
  const primary = document.querySelector('.closing a.primary[href="tel:+97165244454"]');
  const mapLinks = [...document.querySelectorAll('.closing a')].filter(link => link.hostname === 'www.google.com');
  if (!primary || !['Open in Google Maps','Read our reviews on Google'].every(label => mapLinks.some(link => link.textContent === label))) errors.push('Missing contact details');

  for(const el of document.querySelectorAll('footer summary')) if(el.getBoundingClientRect().height<44) errors.push('Small footer summary');
  for(const el of document.querySelectorAll('footer a')) if(getComputedStyle(el).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  if(!document.querySelector('footer .big[aria-hidden="true"]')) errors.push('Missing decorative wordmark');
  const menuRoutes = [...document.querySelectorAll('#menu nav a')].map(a=>a.pathname.slice(1) || 'index.html');
  if(menuRoutes.join()!==pages.join()) errors.push('Menu routes');
  for(const image of document.images){
    const hero=!!image.closest('.hero');
    if (!image.closest('picture') || !image.src.endsWith('.webp') || !image.srcset || !image.sizes || !image.alt.trim() ||
        !(Number(image.getAttribute('width')) > 0 && Number(image.getAttribute('height')) > 0)) errors.push('Incomplete image metadata');
    if(hero ? image.loading==='lazy'||image.fetchPriority!=='high' : image.loading!=='lazy'||image.decoding!=='async') errors.push('Image loading');
  }
  for (const source of document.querySelectorAll('img, picture source')) {
    if (!source.sizes || !source.srcset.split(',').every(item => /\.webp\s+\d+w$/.test(item.trim()))) errors.push('Invalid responsive image');
  }
  for(const el of document.querySelectorAll('.step picture')) {
    const r=el.getBoundingClientRect();
    if(el.closest('.step').querySelector('.caption').getBoundingClientRect().top < r.bottom-1) errors.push('Portrait must precede step copy');
    if(Math.abs(r.width/r.height-.8)>.015) errors.push('Step image aspect ratio');
  }
  if (programmePage) {
    for (const selector of ['.story','.included','.journey','.finishing','.audience','.faq-section','.enquiry','.closing']) {
      if (!document.querySelector(selector)) errors.push('Missing ' + selector);
    }
    if (document.querySelectorAll('.step').length !== 3 || document.querySelectorAll('main details').length !== 5) errors.push('Incomplete programme sections');
    if (![...document.querySelectorAll('h2')].some(h => h.textContent === 'Who it’s for')) errors.push('Missing audience');
    const action = document.querySelector('.enquiry a');
    if (action?.href!==tel || action.textContent!=='Call to book a tour') errors.push('Programme tour action');
  }
  await Promise.all([...urls].map(async href => {
    const url = new URL(href);
    try {
      const response = await fetch(url, {method:url.hash ? 'GET' : 'HEAD'});
      if (!response.ok) {
        errors.push('Missing ' + href);
      } else if (/\.(webp|jpg)$/.test(url.pathname)) {
        const probe = new Image();
        probe.src = href;
        await probe.decode();
        if (href.endsWith('.jpg') && (probe.naturalWidth !== 1200 || probe.naturalHeight !== 630 ||
            Number(response.headers.get('content-length')) >= 300000)) errors.push('Incorrect preview size');
      } else if (url.hash) {
        const html = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (!html.getElementById(decodeURIComponent(url.hash.slice(1)))) errors.push('Missing fragment ' + href);
      }
    } catch (error) {
      errors.push('Cannot check ' + href + ' (' + error.message + ')');
    }
  }));
  return errors;
}

async function inspectDetails(page, report, programmePage) {
  const details = await page.locator('details').all();
  if (programmePage && !details.length) report('Missing programme FAQs');
  for (const item of details) {
    const summary = item.locator(':scope > summary');
    const name = await summary.textContent();
    const wasOpen = await item.evaluate(el => el.open);
    await summary.focus();
    await page.keyboard.press('Enter');
    if (await item.evaluate(el => el.open) === wasOpen) report('Enter failed on ' + name);
    await page.keyboard.press('Space');
    if (await item.evaluate(el => el.open) !== wasOpen) report('Space failed on ' + name);
  }
}

try {
  // The local server allowlists the public pages and their assets.
  browser = await chromium.launch({executablePath,args:['--no-sandbox']});
  for (const file of routes) {
    const route = '/' + file;
    const programmePage = file.startsWith('programmes/');
    for (const width of widths) {
      const page = await browser.newPage(mobile(width));
      const report = message => issues.push(route + ' ' + width + ': ' + message);
      page.on('pageerror', error => report(error.message));
      page.on('console', msg => { if (msg.type() === 'error') report(msg.text()); });
      page.on('requestfailed', request => report('Request failed ' + request.url()));
      page.on('response', response => { if (response.status() >= 400) report(response.status() + ' ' + response.url()); });
      page.on('request', request => { if (new URL(request.url()).origin !== origin) report('Remote request ' + request.url()); });
      await page.goto(origin + route);
      await page.evaluate(() => document.fonts.ready);
      if (file !== '404.html') await realHero(page, file || 'index.html');
      if (width === widths[0] && file) {
        const description = await page.evaluate(() => document.querySelector('meta[name=description]')?.content);
        if (descriptions.has(description)) report('Duplicate meta description');
        descriptions.add(description);
      }
      (await page.evaluate(inspectLayout)).forEach(report);
      (await page.evaluate(inspectReferences, {programmePage, published, pages})).forEach(report);
      (await page.evaluate(inspectContrast)).forEach(report);
      for (const disclosure of await page.locator('details').all()) {
        const initial = await disclosure.evaluate(el => el.open);
        await disclosure.evaluate(el => el.open = true);
        (await page.evaluate(inspectLayout)).forEach(report);
        (await page.evaluate(inspectContrast)).forEach(report);
        await disclosure.evaluate((el, open) => el.open = open, initial);
      }
      const floating = page.locator('.float');
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Floating link active at the hero');
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight - 18));
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Link active before hero fully out');
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight + 10));
      await floating.waitFor({state:'visible'});
      if (await floating.evaluate(el => el.inert || el.tagName!=='A' || el.offsetWidth < 44 || el.offsetHeight < 44 || !document.querySelector('header.past-hero') || el.href!=='tel:+97165244454' || el.href!==document.querySelector('.closing .primary').href || el.getBoundingClientRect().bottom>innerHeight-12 || el.getBoundingClientRect().right>innerWidth-12)) report('Invalid floating link or header after hero');
      if (width===390 || file==='style-inspiration.html') {
        await page.emulateMedia({reducedMotion:'reduce'});
        if (file==='parents-guide.html') {
          const ticks=page.locator('.list li button');
          for(const tick of await ticks.all()) {
            await tick.click();
            if(await tick.getAttribute('aria-pressed')!=='true') report('Packing list toggle');
          }
          await page.locator('.reset').click();
          if(await page.locator('.list [aria-pressed=true]').count() || !await page.locator('.reset').isDisabled()) report('Packing reset');
        }
        if (file==='style-inspiration.html') {
          const zoom=page.getByRole('button',{name:'Enlarge image 1'});
          await zoom.click();
          (await page.evaluate(inspectLayout)).forEach(report);
          (await page.evaluate(inspectContrast)).forEach(report);
          await page.keyboard.press('ArrowRight');
          if (await page.locator('#album picture').getAttribute('data-image')!=='gallery-3') report('Album arrow');
          await page.getByRole('button',{name:'Previous image'}).click();
          if (await page.locator('#album picture').getAttribute('data-image')!=='gallery-1') report('Album button');
          await page.keyboard.press('Escape');
          await page.waitForFunction(()=>document.querySelectorAll('.gallery picture').length===5 && document.activeElement===document.querySelector('.zoom'));
        }
      }
      if (programmePage && width===390) {
        await page.getByRole('button',{name:'Next idea'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft>100);
        await page.getByRole('button',{name:'Previous idea'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft<2);
      }
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      if (!await floating.evaluate(el=>el.inert)) report('Floating link not inert on return');
      await page.locator('.closing .primary').evaluate(el => el.scrollIntoView({
        block:document.body.classList.contains('missing') ? 'start' : 'center', behavior:'instant'
      }));
      await floating.waitFor({state:'visible'});
      await inspectDetails(page, report, programmePage);
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      const toggle = page.getByRole('button',{name:'Open menu'});
      await toggle.click();
      if (!await page.getByRole('dialog').isVisible() || await toggle.getAttribute('aria-expanded') !== 'true') report('Menu failed to open');
      (await page.evaluate(inspectLayout)).forEach(report);
      (await page.evaluate(inspectContrast)).forEach(report);
      const menuItems=page.locator('#menu a,#menu button');
      await menuItems.last().focus();
      await page.keyboard.press('Tab');
      if(!await menuItems.first().evaluate(el=>el===document.activeElement)) report('Tab escaped menu');
      await page.keyboard.press('Shift+Tab');
      if(!await menuItems.last().evaluate(el=>el===document.activeElement)) report('Shift+Tab escaped menu');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog[open]') && document.activeElement === document.querySelector('.toggle'));
      await page.close();
    }
    for(const width of [768,1280]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      await page.goto(origin + route);
      await page.evaluate(()=>document.fonts.ready);
      if (file !== '404.html') await realHero(page, file || 'index.html');
      const errors = await page.evaluate(()=>{
        const failures=[];
        if (document.documentElement.scrollWidth>innerWidth) failures.push('Overflow');
        const visible = document.querySelector('footer .columns');
        if (document.querySelector('footer .big').scrollWidth>document.querySelector('footer .big').clientWidth+1) failures.push('Desktop wordmark width');
        if (visible.children.length!==3 || !visible.offsetHeight || document.querySelector('footer .compact').offsetHeight) failures.push('Desktop footer');
        for(const a of visible.querySelectorAll('a')) if(a.offsetHeight<44 || a.offsetWidth<44 || a.getBoundingClientRect().right>innerWidth+1 || getComputedStyle(a).textDecorationLine!=='none' || a.scrollWidth>a.offsetWidth+1) failures.push('Footer links');
        for(const [i,step] of [...document.querySelectorAll('.step')].entries()) {
          const img = step.querySelector('picture').getBoundingClientRect();
          const label = step.querySelector('.caption').getBoundingClientRect();
          if (Math.abs(img.width/img.height-.8)>.015 || (img.left<label.left)!==(i%2===0)) failures.push('Step layout');
        }
        return failures;
      });
      if(width===1280 && file==='index.html') {
        for(const entry of await page.locator('.preview .entry').all()) {
          await entry.focus();
          if(!await entry.evaluate(el=>el.classList.contains('open'))) errors.push('Programme preview');
        }
      }
      issues.push(...errors.map(e=>route+' '+width+': '+e));
      await page.close();
    }
    if (programmePage) {
      const page = await browser.newPage({...mobile(390), javaScriptEnabled:false});
      await page.goto(origin + route);
      await inspectDetails(page, message => issues.push(route + ' without JavaScript: ' + message), true);
      await page.close();
    }
    console.log(route, widths.join('/'));
  }
  const deep = await browser.newPage(mobile(390));
  deep.on('pageerror', error => issues.push(error.message));
  deep.on('response', response => {
    if (response.status() >= 400 && response.request().resourceType() !== 'document') issues.push('Missing ' + response.url());
  });
  const response = await deep.goto(origin + '/missing/deep/path');
  if (response.status() !== 404 || await response.text() !== await readFile(path.join(root, '404.html'), 'utf8')) {
    issues.push('Missing route did not serve the error document');
  }
  await deep.evaluate(() => document.fonts.ready);
  (await deep.evaluate(inspectLayout)).forEach(error => issues.push('Deep 404 ' + error));
  await deep.locator('main a[href="/"]').click();
  await deep.waitForURL(origin + '/');
  await deep.close();
} finally {
  await browser?.close();
  server.close();
}
console.log(issues.length ? issues.join('\n') : 'ALL OK at 360/390/430 on all ' + routes.length + ' URLs including /, /index.html and /404.html. Deep 404, metadata, links, images, contrast, menus, footer, Arabic text and phone contacts passed.');
process.exitCode = issues.length ? 1 : 0;
