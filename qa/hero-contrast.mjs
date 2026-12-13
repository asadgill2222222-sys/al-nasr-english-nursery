import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { dependency } from './dependencies.mjs';
import { serve, pages, mobile, executablePath, artifactName, realHero, captureDir, root } from './server.mjs';

const { chromium } = (await dependency('playwright-core')).default;
const captures = await captureDir('heroes');
const {server, origin} = await serve();
const results = [];
const sizes = [
  ...[360, 390, 430, 768, 1280, 1440, 1920].map(width => ({
    viewport: {width, height: ({768:1024, 1280:800, 1440:900, 1920:1080})[width] || 844}
  })),
  ...[360, 390, 430].map(mobile)
];
let browser;
try {
  browser = await chromium.launch({executablePath, args:['--no-sandbox']});
  for (const route of pages) {
    for (const settings of sizes) {
      const {viewport: {width, height}, deviceScaleFactor: scale = 1} = settings;
      const page = await browser.newPage({...settings, reducedMotion:'reduce'});
      await page.goto(origin+'/'+route);
      await realHero(page, route);
      if ([390,768,1280].includes(width)) await page.screenshot({path:path.join(captures,artifactName(route)+'-'+width+'-'+scale+'x-fold.png')});
      const elements = await page.evaluate(() => [...document.querySelectorAll('.hero h1,.hero p,.hero a,header .word,header button.toggle')].map(el => {
        const r = el.getBoundingClientRect();
        if (r.top<0 || r.left<0 || r.right>innerWidth+0.01 || r.bottom>innerHeight+0.01) throw Error('Text outside viewport');
        return {label:el.matches('.word')?'Wordmark':el.tagName.toLowerCase(), rgb:getComputedStyle(el).color.match(/[\d.]+/g).map(Number),x:Math.floor(r.x),y:Math.floor(r.y),w:Math.ceil(r.right)-Math.floor(r.x),h:Math.ceil(r.bottom)-Math.floor(r.y)};
      }));
      await page.addStyleTag({content:'header > *,.hero-copy > *{visibility:hidden!important}'});
      const png = (await page.screenshot()).toString('base64');
      const samples = await page.evaluate(async ({png,elements}) => {
        const img = new Image();
        img.src='data:image/png;base64,'+png;
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=img.width; canvas.height=img.height;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(img,0,0);
        const linear=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4);
        const lum=(r,g,b)=>.2126*linear[r]+.7152*linear[g]+.0722*linear[b];
        return elements.map(({label,rgb,x,y,w,h})=>{
          // DOM rectangles use CSS pixels. Sample the complete device-pixel area.
          const scale = canvas.width / innerWidth;
          const data=ctx.getImageData(x*scale,y*scale,w*scale,h*scale).data;
          const values=new Float64Array(data.length/4);
          for(let i=0;i<values.length;i++) values[i]=lum(data[4*i],data[4*i+1],data[4*i+2]);
          values.sort();
          const bg=values[Math.ceil(values.length*.95)-1];
          const fg=lum(...rgb);
          if(rgb.length!==3) throw Error('Expected opaque foreground');
          return {label,bg,ratio:(fg+.05)/(bg+.05),peak:(fg+.05)/(values.at(-1)+.05)};
        });
      },{png,elements});
      results.push(...samples.map(sample=>({route,viewport:width+'×'+height+' @'+scale+'x',...sample})));
      await page.close();
    }
  }
} finally {await browser?.close();server.close();}
results.sort((a,b)=>a.ratio-b.ratio);
const first=results[0];
const worstPeak=results.reduce((a,b)=>a.peak<b.peak?a:b);
const summary='Lowest P95 contrast '+first.ratio.toFixed(2)+':1 on '+first.route+' at '+first.viewport+' ('+first.label+'). Lowest peak '+worstPeak.peak.toFixed(3)+':1 on '+worstPeak.route+' at '+worstPeak.viewport+' ('+worstPeak.label+').';
await writeFile(path.join(root,'hero-contrast.md'),['# Rendered hero contrast','',summary,'','The browser decoded the approved local WebP for each route and width. Opaque warm oat foreground over the sampled browser screenshot. P95 uses the 95th percentile of pixel luminance across the full element rectangle. Peak uses its brightest single pixel.','','| Page | Viewport | Element | P95 luminance | P95 ratio | Peak ratio |','|---|---|---|---:|---:|---:|',...results.map(r=>'| '+[r.route,r.viewport,r.label,r.bg.toFixed(5),r.ratio.toFixed(3),r.peak.toFixed(3)].join(' | ')+' |'),''].join('\n'));
console.log(summary);
if(results.some(r=>r.ratio<4.5 || r.peak<4.5)) process.exitCode=1;
