# Al Nasr English Nursery

Al Nasr English Nursery is an independent private nursery in Al Azra, Sharjah. Parents can explore the English and Arabic curriculum, prepare for a first morning and call to arrange a tour.

## Pages

| Page | File |
| --- | --- |
| Home | [index.html](index.html) |
| Programmes | [programmes.html](programmes.html) |
| Bilingual learning | [programmes/bilingual-learning.html](programmes/bilingual-learning.html) |
| Islamic studies | [programmes/islamic-studies.html](programmes/islamic-studies.html) |
| Indoor play | [programmes/indoor-play.html](programmes/indoor-play.html) |
| Creative learning | [programmes/creative-learning.html](programmes/creative-learning.html) |
| Visit & enrol | [visit-and-enrol.html](visit-and-enrol.html) |
| Parents’ guide | [parents-guide.html](parents-guide.html) |
| Style inspiration | [style-inspiration.html](style-inspiration.html) |
| About | [about.html](about.html) |
| FAQ & tours | [faq.html](faq.html) |
| Contact | [contact.html](contact.html) |

## Before sharing

- Ask the owner to test the landline **[06 524 4454](tel:+97165244454)** and confirm the [Instagram account](https://www.instagram.com/nasr.nursery/).
- Confirm the [Maps pin](https://www.google.com/maps/search/?api=1&query=Al%20Nasr%20English%20Nursery%20Sharjah&query_place_id=ChIJeYjQBLJZXz4RnXz0eJJJg_8) and recheck the **4.8** rating shown in the closing invitations.
- Review the photos with the owner. They illustrate possible activities and settings during a nursery day.
- Check the link preview and repeat the mobile Lighthouse tests on the deployed pages.

## Deploy on Vercel

Import the GitHub repository with the project root set to the repository root. Choose **Other** as the framework preset, leave the install and build commands empty and set the output directory to `.`. Vercel serves the static files directly. The deployment excludes the documentation, maintenance scripts, tests and reports.

The configured origin is `https://al-nasr-english-nursery.vercel.app`. Home uses the canonical path `/`. The other pages keep their `.html` extensions. The [error page](404.html) uses root-relative links and assets so that nested missing URLs work. It carries `noindex` and is excluded from the [sitemap](sitemap.xml).

### Change the site origin

Run this command from the repository root with the new HTTP or HTTPS origin. Omit credentials, paths, queries and fragments.

```sh
node scripts/set-site-url.mjs https://real-domain
```

The script reads the canonical link in `index.html` and updates all root and programme pages, including `404.html`, plus `robots.txt`, `sitemap.xml` and this README. Relative links stay intact. Repeating the command with the same origin leaves the files untouched. Redeploy after changing the origin.

## Mobile loading

- The browser selects a responsive WebP using `srcset` and `sizes`. Every image includes its width, height and alternative text.
- Each hero and its matching preload use high fetch priority. Home switches from a portrait to a wide photo at 768px. Images below the hero load lazily and decode asynchronously.
- Corben, Varela Round and Mada load from local WOFF2 files with preloads and `font-display: swap`. Mada displays the Arabic name.
- Each page loads one stylesheet, `site.css`, and defers `site.js`.

## Local verification

Use Node.js, Chrome, Hallmark and Python with Pillow and NumPy. The QA scripts use `playwright-core`, `puppeteer-core`, `chrome-launcher` and `lighthouse` from the shared `qa/node_modules` directory or a local installation at the repository root. Run the checks from the root.

```sh
node qa/sloplint.mjs
node qa/check.mjs
node qa/hero-contrast.mjs
node qa/hero-brightness.mjs
python3 qa/contrast.py
node qa/shots.mjs
node qa/lh.mjs
```

Each browser check starts its own local server. It applies the site’s cache and security headers and compresses text responses when the browser accepts gzip. Hallmark checks all 12 content pages and runs the static and hero checks on the short error page. Layout tests cover 360, 390 and 430px, including the error page. The browser also follows the home link from a missing nested URL.

The screenshot command saves 390 × 844 views in `qa/reports/shots/`. Add `--full` for full pages and additional widths. Lighthouse runs one page at a time and writes results to `lighthouse/` and `lighthouse-summary.md`.

After deployment, run `node qa/lh.mjs --live` to test the configured origin. The live results go into `lighthouse/live/`, separate from the local scores.
