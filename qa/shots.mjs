import { dependency } from './dependencies.mjs';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const { chromium } = (await dependency('playwright-core')).default;
import { pages, serve, mobile, executablePath, artifactName, realHero, reports } from './server.mjs';

const full = process.argv.includes('--full');
const routes = process.argv.slice(2).filter(arg => arg !== '--full');
const targets = routes.length ? routes : pages;
if (targets.some(route => !pages.includes(route))) throw Error('Unknown screenshot route');
const out = path.join(reports, 'shots');
const device = path.join(reports, 'device');
await mkdir(out, {recursive:true});
await mkdir(device, {recursive:true});
console.log('Captures', out);
const {server,origin}=await serve();
let browser;
try {
  browser=await chromium.launch({executablePath,args:['--no-sandbox']});
  for (const file of targets) for (const width of full ? [360,390,430,768,1280] : [390]) {
    const settings = width >= 768 ? {viewport:{width,height:width === 768 ? 1024 : 800}} : mobile(width);
    const page=await browser.newPage({...settings,reducedMotion:'reduce'});
    await page.goto(origin+'/'+file);
    await realHero(page, file);
    await page.evaluate(async () => {
      if (scrollY !== 0) throw Error('Expected the top of the page');
      const visible = [...document.images].filter(image => {
        const box = image.getBoundingClientRect();
        return box.top < innerHeight && box.bottom > 0 && box.left < innerWidth && box.right > 0;
      });
      await Promise.all(visible.map(image => image.decode()));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const base=path.join(out,artifactName(file)+'-'+width);
    await page.screenshot({path:base+'-fold.png',scale:'css',animations:'disabled'});
    if (width === 390) {
      await page.screenshot({path:path.join(device,artifactName(file)+'-2x.png'),animations:'disabled'});
      console.log(file, '390×844');
    }
    if(full) {
      const frames=await page.evaluate(async()=>{
        // Scroll through the real layout so lazy images load with their responsive sizes.
        const painted=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        for (const img of document.images) {
          img.scrollIntoView({block:'center',inline:'center'});
          await painted();
          await img.decode();
        }
        for (const strip of document.querySelectorAll('.reel')) strip.scrollLeft=0;
        scrollTo(0,0);
        await painted();
        return [...document.images].map(img=>{
          const {x,y,width,height}=img.getBoundingClientRect();
          return [img.currentSrc.split('/').at(-1),x+width/2,y+height/2];
        }).filter(([,x])=>x>0 && x<innerWidth);
      });
      await page.screenshot({path:base+'-full.png',scale:'css',fullPage:true,animations:'disabled'});
      // Reject a capture if a frame still shows only the plain mat.
      execFileSync('python3',['-c',`
import json, sys
from PIL import Image
with Image.open(sys.argv[1]) as capture:
    for name, x, y in json.loads(sys.argv[2]):
        tile = capture.crop((x-48, y-48, x+48, y+48))
        if tile.getcolors(1):
            raise ValueError(f'Blank image in {sys.argv[1]}: {name}')
`,base+'-full.png',JSON.stringify(frames)]);
    }
    if(full && file==='index.html' && width===390) {
      await page.getByRole('button',{name:'Open menu'}).tap();
      await page.getByRole('dialog').waitFor({state:'visible'});
      await page.waitForTimeout(550);
      await page.screenshot({path:path.join(out,'menu-open-390.png'),scale:'css',animations:'disabled'});
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.querySelector('.toggle').getAttribute('aria-expanded') === 'false');
      await page.evaluate(() => document.activeElement.blur());
    }
    await page.close();
  }
} finally {await browser?.close();server.close();}
