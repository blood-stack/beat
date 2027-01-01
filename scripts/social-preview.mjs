#!/usr/bin/env node
// Compose assets/social-preview.png from the real activity page.
// Run: node scripts/social-preview.mjs
// Needs a built web/ (pnpm build) and playwright-core on NODE_PATH, or
// PLAYWRIGHT_FROM=/path/to/checkout/package.json pointing at one.
import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../web/', import.meta.url))
const out = fileURLToPath(new URL('../assets/social-preview.png', import.meta.url))
const requireFrom = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)
const { chromium } = requireFrom('playwright-core')
const types = {
  '.html': 'text/html', '.wasm': 'application/wasm', '.css': 'text/css',
  '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4',
}

const server = createServer(async (req, res) => {
  const path = normalize(new URL(req.url, 'http://x').pathname)
  try {
    const body = await readFile(join(root, path === '/' ? 'index.html' : path))
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body)
  } catch { res.writeHead(404).end() }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({ channel: 'chrome' })

// The hero is the real page from its header through the legend. It is measured
// rather than guessed: the 2.5x lockup moved the calendar down, so the cut must
// land after the legend and before the 30/90/year buttons.
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await page.goto(`http://127.0.0.1:${server.address().port}/`)
await page.waitForFunction(() => document.querySelectorAll('#grid > *').length > 50, null, { timeout: 30000 })
await page.waitForFunction(() => (document.querySelector('#summary')?.textContent ?? '').includes('contributions'), null, { timeout: 30000 })
await page.evaluate(async () => {
  await document.fonts.ready
})
// The 30/90/year buttons sit below the hero; a sliver of them would look broken.
const bounds = await page.evaluate(() => {
  const legend = document.querySelector('#legend').getBoundingClientRect().bottom
  const controls = document.querySelector('.controls').getBoundingClientRect().top
  return { legend, controls }
})
const HERO = Math.round(Math.min(bounds.legend + 10, bounds.controls - 2))
if (HERO < bounds.legend + 2) throw new Error(`Legend ends at ${bounds.legend}; controls start at ${bounds.controls}: no clean cut`)
if (640 - HERO < 96) throw new Error(`Hero ${HERO} leaves only ${640 - HERO} px for the caption band`)
await page.waitForTimeout(1200)
const shot = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1280, height: HERO } })
const summary = (await page.locator('#summary').textContent()).trim()
const font = Buffer.from(await readFile(join(root, 'hack-bold.woff2'))).toString('base64')

// The card is 1280 x 640: the real page on top, a caption band under it.
await page.setViewportSize({ width: 1280, height: 640 })
await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Hack; src: url(data:font/woff2;base64,${font}) format("woff2"); font-weight: 700; font-display: block }
:root { --ground: #101011; --surface: #151213; --rule: #343031; --red: #ff4056; --red-text: #ff5668; --ink: #f4f2ee; --body: #aaa6a3 }
* { box-sizing: border-box }
body { margin: 0; background: var(--ground); color: var(--body); font: 700 16px/1.5 Hack, monospace }
header { height: ${HERO}px; overflow: hidden }
header img { display: block; width: 1280px; height: ${HERO}px }
footer { height: ${640 - HERO}px; border-top: 1px solid var(--rule); padding: 14px 40px 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 40px; min-width: 0 }
footer p { margin: 0; min-width: 0 }
.kicker { font-size: 13px; line-height: 1.2; text-transform: uppercase; letter-spacing: .06em; color: var(--ink) }
.kicker b { color: var(--red-text) }
.pitch { font-size: 24px; line-height: 1.3; color: var(--ink); margin-top: 4px !important; white-space: nowrap }
.pitch em { font-style: normal; color: var(--red-text) }
.note { margin-top: 4px !important; font-size: 14px; line-height: 1.35; color: var(--body); white-space: nowrap }
.urls { text-align: right; font-size: 13.5px; line-height: 1.8; color: var(--body); letter-spacing: .01em; white-space: nowrap }
.urls p + p { font-size: 19px; line-height: 1.5; color: var(--red-text) }
</style></head><body>
<header><img src="data:image/png;base64,${Buffer.from(shot).toString('base64')}" alt=""></header>
<footer>
  <div><p class="kicker"><b>bloodstack</b> / beat</p><p class="pitch">Read a year. <em>Click a day.</em> Make a poster.</p><p class="note">${summary}</p></div>
  <div class="urls"><p>github.com/blood-stack/beat</p><p>bloodstack.dev/beat</p></div>
</footer>
</body></html>`)
await page.evaluate(async () => {
  await document.fonts.ready
  if ([...document.fonts].some(face => face.status !== 'loaded')) throw new Error('Missing Hack font')
  const footer = document.querySelector('footer')
  if (footer.scrollWidth > footer.clientWidth) throw new Error('Footer overflows the card')
})
const png = await page.screenshot({ type: 'png' })

await writeFile(out, png)
console.log(`wrote ${out} (${png.length} bytes)`)
await browser.close()
server.close()
