# Alejos Towing website: tools record

Last updated 2026-10-29. Costs are in USD and come from general knowledge, not live price pages; each one gets re-checked with Yordan before anything is bought.

## 1. Development tools (installed and tested in the build environment)

None of these is sent to website visitors. All free and open source.

| Tool | Purpose | Status |
|---|---|---|
| Node 22, npm, git | Build scripts, version history | Working |
| Astro 7.3 (+ @astrojs/sitemap) | Builds the site into plain HTML and CSS, with almost no JavaScript | In use; 16 pages build in about 1.5 seconds |
| Playwright 1.56 + Chromium | Real-browser checks of every page at 360, 390, 820 and 1440px wide, the request journey, keyboard use, screenshots | In use (`npm test`) |
| axe-core | Accessibility scan (WCAG), including color contrast | 0 problems on all 16 pages, phone and desktop |
| Lighthouse 12 | Speed, accessibility, best practices and search basics on a simulated slow phone connection | Production build, 2026-10-14 (with the logo): home pages 97–99 for speed from run to run (English and Spanish), towing page 100; 100 for accessibility, best practices and search basics on every page tested |
| Wrangler 4 (Cloudflare's tool) | Uploads the built site on every deploy (Cloudflare's build runs it), and `npm run serve` shows the production build exactly as Cloudflare serves it | Installed 2026-10-29. Tested locally: every page answers, a missing address gets the English or Spanish "page not found" page with a 404 status, `/home` redirects, the cache and security headers apply |
| html-validate | HTML correctness | 0 errors on every page (one rule switched off in `.htmlvalidate.json`: phone numbers are kept on one line with CSS instead) |
| sharp | Makes the icons and the link-preview images; turns Yordan's photos into AVIF/WebP at three sizes during every build | In use (`npm run icons`, `npm run build`) |
| ImageMagick | Prepared Yordan's photos once: resized to 1600px, cropped one, blurred a customer's license plate | Used in the build environment only; not needed to build or run the site |
| Python 3 with OpenCV, NumPy, SciPy, Pillow, fontTools and potrace (potracer) | Redrew the truck-door logo as vector files from Yordan's two door photos (2026-10-14) | Used once in the build environment; not needed to build or run the site. The SVG files in `src/assets/logo/` are now the logo's source |
| us-atlas, topojson-client, d3-geo | Draw the Florida service-area map from US Census boundaries | Used once to generate `src/data/florida.json` (`npm run map`) |

## 2. What visitors download

| Item | Size | Notes |
|---|---|---|
| Page HTML (includes all CSS, the icon set and the map) | Home page about 20KB compressed; other pages about 14KB | One request per page, nothing blocks the first paint |
| Photos (AVIF, WebP for older browsers) | 15–65KB each on a typical phone; the home page's first photo 56KB (112KB on the sharpest phone screens) | Only the first photo loads at once; the rest load as they scroll into view |
| Logo (SVG) | Header emblem about 7KB compressed (the wide version from 1150px, about 8KB); footer logo about 14KB, loaded only as the footer comes near the screen | Fingerprinted names, so browsers keep them for a year |
| Fonts: Overpass and Public Sans (Fontsource, open font license) | 39KB + 27KB, cached after the first page | Self-hosted, preloaded, with size-matched fallbacks |
| JavaScript | About 5KB for the request form, plus a small inline script for the menu and phone action bar | No framework |
| Third parties | None | No trackers, no cookies, no ads, no outside requests |

## 3. Integrations (need an account, permission, or money)

| Service | Purpose | Cost | Status |
|---|---|---|---|
| GitHub repository `gozugamer09-ux/towing-website` | Version history, backups, source for deploys | Free | Created by Yordan. The site is on `main` (merged 2026-10-21); every push to `main` publishes the live site |
| Cloudflare Workers (static files, plus `worker/index.js` for `/api/request`), built by Workers Builds | Hosting, HTTPS, global CDN, rollback to any of the last 100 versions | Free plan: requests for static files are free and unlimited; 3,000 build minutes a month (a build takes about 2 minutes) | Live since 2026-10-29 at alejostowingfl.com (and towing-website.gozugamer09.workers.dev), in Yordan's Cloudflare account. `wrangler.jsonc` sets what is uploaded and the 404 pages; cache and security headers are in `public/_headers`, and `public/_redirects` sends the old site's `/home` address to the home page |
| Domain name alejostowingfl.com | The site's address | About $10.50 per year (Cloudflare charges the registry's price, no markup) | Bought by Yordan in their own Cloudflare account on 2026-10-29 (renews 2027-10-29) and attached to the site the same day, with www.alejostowingfl.com. alejostowing.com stays with the old web company |
| Request form | Opens a text to (239) 888-7001 on the customer's own phone, with every detail and an optional GPS map link | Free, no service | Built and tested in a browser; still needs one real test from a phone |
| Email copy of each request | Reaches Yordan even when the customer never presses Send in Messages | Free: Cloudflare's own email, to one verified address; the free plan answers 100,000 form posts a day | Built (`worker/index.js`). Works once Email Routing is on, the address is verified and the secret `REQUEST_EMAIL` is set |
| Cloudflare Web Analytics | Visitor counts without cookies or a consent banner | Free | Not set up; comes with the Cloudflare account |
| Google Business Profile, Search Console | Google rating and review count for the site; search visibility | Free | Need Yordan's profile link (and the domain, for Search Console) |
| Service-area map | Florida map with routes | Free | Done, built into the page; no Google Maps account or API key needed |

Connectors that failed to connect in this environment (Figma, Canva, Notion, Slack and others returned a network-policy error) are not needed for the site.

## 4. Generated artifacts

| Artifact | Where |
|---|---|
| Clickable preview of the full site | https://claude.ai/artifact/CkV5aZ9LEXGV7aa7288KTg (earlier versions showed the three design directions) |
| Screenshots of every page and size | `screenshots/site/` after `npm test -- --shots` (not stored in git) |
| Design-direction preview | `design/preview/alejos-preview.html` |
| The logo, redrawn from the truck-door photos | Vector files in `src/assets/logo/` (README there says which version goes where); print-ready PNG and PDF copies for Yordan in the project's files, `website/logo/` |

## 5. Running the site long term

- **Hosting:** static files on Cloudflare, plus one small function for the email copy of a request. No database or AI session to keep alive; the site stays up on its own.
- **Yearly:** domain renewal (set to auto-renew).
- **Optional, later:** a scheduled check that runs the test suite against the live site and reports problems, and the Friday connection described in `docs/AGENT-WORKFLOW.md`.

## Credentials rule

API keys and passwords go in the hosting provider's encrypted settings, never in the repository or the website's public files. The site currently needs none.
