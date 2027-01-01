// Browser check for the timeline: answers both GitHub APIs from assets/ with
// page.route, so it needs Chrome and a local server, never the network.
// Usage: node scripts/timeline.cjs URL/ [--shot]
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const {readFileSync, mkdirSync} = require('node:fs')

const argument = process.argv[2]
if (!argument || argument.startsWith('--')) {
  console.error('usage: node scripts/timeline.cjs URL/ [--shot]')
  process.exit(2)
}
const root = new URL('timeline.html',argument.endsWith('/') ? argument : argument + '/').href
const shot = process.argv.includes('--shot')

const contributions = readFileSync('assets/timeline-test.json', 'utf8')
const commits = readFileSync('assets/commits.json', 'utf8')
const hostile = '<img src=x onerror=alert(1)>'
const hostileCommits = (() => {
  const page = JSON.parse(commits)
  page.items[0].commit.message = hostile
  return JSON.stringify(page)
})()
let commitMode = 'ok'

const cors = {
  'access-control-allow-origin': '*',
  'content-type': 'application/json; charset=utf-8',
}

async function intercept(page) {
  commitMode = 'ok'
  await page.route(() => true, route => {
    const url = route.request().url()
    if (url.endsWith('/timeline.json')) return route.fulfill({status: 200, headers: cors, body: contributions})
    if (url.startsWith('https://github-contributions-api.jogruber.de/v4/')) {
      if (url.includes('no-such-user-xyz')) {
        return route.fulfill({status: 404, headers: cors, body: '{"error":"Not Found"}'})
      }
      return route.fulfill({status: 200, headers: cors, body: contributions})
    }
    if (url.startsWith('https://api.github.com/search/commits')) {
      if (commitMode === 'limit') {
        return route.fulfill({status: 403, headers: {...cors,
          'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 7)}, body: '{"message":"rate limit"}'})
      }
      if (commitMode === 'hostile') {
        return route.fulfill({status: 200, headers: cors, body: hostileCommits})
      }
      return route.fulfill({status: 200, headers: cors, body: commits})
    }
    return route.continue()
  })
}

const text = async (page, id) => (await page.locator(id).textContent()).trim()
const wait = (page, id, value, timeout = 30000) => page.waitForFunction(
  ([selector, wanted]) => document.querySelector(selector)?.textContent.trim() === wanted,
  [id, value], {timeout})
const bars = page => page.locator('#chart .bar').count()
const rows = page => page.locator('#commits .commit').count()
const sliders = page => page.evaluate(() => ({
  from: Number(document.querySelector('#from').value),
  to: Number(document.querySelector('#to').value),
}))

// A hash drives the page through a real reload; a hash change alone is a
// same-document navigation and must not be confused with the load path.
async function visit(page, hash) {
  await page.evaluate(value => { location.hash = value }, hash)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#headline')?.textContent.trim().length > 0,
    null, {timeout: 30000})
}

async function check(browser, width) {
  const context = await browser.newContext({viewport: {width, height: 844}})
  const page = await context.newPage()
  const errors = []
  const dialogs = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.dismiss() })
  await intercept(page)

  // The bundled snapshot, last 365 days.
  await page.goto(root)
  await wait(page, '#headline', '5,691 contributions')
  assert.equal(await bars(page), 53)
  assert.equal(await text(page, '#readout'), '')
  assert.match(await page.locator('#poster-link').getAttribute('href'), /poster\.html\?u=Kevin-Mok/)
  await page.waitForFunction(() => document.querySelectorAll('#commits .commit').length === 30,
    null, {timeout: 30000})
  assert.equal(await rows(page), 30)
  await wait(page, '#commits-title', '2,143 public commits')

  // Home on the start thumb asks for the whole history.
  await page.locator('#from').focus()
  await page.keyboard.press('Home')
  await wait(page, '#headline', '9,733 contributions')
  assert.equal(await bars(page), 119)

  // A zoomed window parsed from the hash on load.
  await visit(page, '#Kevin-Mok/2026-12-01/2026-12-31')
  await wait(page, '#headline', '2,779 contributions')
  assert.equal(await bars(page), 31)
  assert.equal(await page.locator('#start').inputValue(), '2026-12-01')
  assert.equal(await page.locator('#end').inputValue(), '2026-12-31')

  // Zooming into a bar pushes one entry, so Back zooms out.
  await page.locator('#chart .bar[data-from="3600"][data-to="3600"]').click()
  await wait(page, '#headline', '344 contributions')
  assert.equal(await bars(page), 1)
  assert.equal(await page.locator('#chart .bar').getAttribute('aria-label'), 'DEC 28, 2026 · 344 contributions')
  await page.goBack()
  await wait(page, '#headline', '2,779 contributions')
  assert.equal(await bars(page), 31)

  // Dragging the window keeps its length in days.
  await visit(page, '#Kevin-Mok/2018-01-01/2022-12-31')
  const before = await sliders(page)
  const windowBox = await page.locator('#window').boundingBox()
  const stripBox = await page.locator('#strip').boundingBox()
  const y = stripBox.y + stripBox.height / 2
  const distance = Math.max(20, Math.round(windowBox.width / 4))
  await page.mouse.move(windowBox.x + windowBox.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(windowBox.x + windowBox.width / 2 - distance, y, {steps: 10})
  await page.mouse.up()
  const after = await sliders(page)
  assert.equal(after.to - after.from, before.to - before.from, 'window kept its length')
  assert.ok(after.from < before.from, 'window moved left')
  const draggedBox = await page.locator('#window').boundingBox()
  assert.ok(Math.abs(draggedBox.width - windowBox.width) < 2, 'window pixel width')

  // Coincident thumbs at the right edge separate, and the right-edge thumb
  // stays grabbable 10 px outside the strip.
  await visit(page, '#Kevin-Mok/2026-12-31/2026-12-31')
  await wait(page, '#headline', '29 contributions')
  const zFrom = await page.evaluate(() => Number(getComputedStyle(document.querySelector('#from')).zIndex))
  const zTo = await page.evaluate(() => Number(getComputedStyle(document.querySelector('#to')).zIndex))
  assert.ok(zFrom > zTo, 'start thumb sits on top past the midpoint')
  const edge = await page.locator('#strip').boundingBox()
  const x = edge.x + edge.width + 10
  await page.mouse.move(x, edge.y + edge.height / 2)
  await page.mouse.down()
  await page.mouse.move(x - 80, edge.y + edge.height / 2, {steps: 12})
  await page.mouse.up()
  const separated = await sliders(page)
  assert.ok(separated.from < separated.to, 'thumbs separated')
  assert.ok((await page.locator('#window').boundingBox()).width > 0, 'window widened')
  await page.waitForFunction(() => document.querySelectorAll('#commits .commit').length === 30,
    null, {timeout: 30000})

  // A rate-limited search states the wait.
  commitMode = 'limit'
  await page.locator('#month').click()
  await page.waitForFunction(() => document.querySelector('#commits-status')
    .textContent.includes("GitHub's search limit is reached."), null, {timeout: 20000})
  assert.equal(await rows(page), 0)

  // Untrusted commit text stays text.
  commitMode = 'hostile'
  await page.locator('#last').click()
  await page.waitForFunction(title => document.querySelector('#commits .commit .title')?.textContent === title,
    hostile, {timeout: 20000})
  assert.equal(await page.locator('#commits img').count(), 0)
  assert.equal(await text(page, '#commits-status'), '')

  // A missing account keeps the timeline that is already shown.
  const kept = await text(page, '#headline')
  await page.locator('form input').fill('no-such-user-xyz')
  await page.locator('form button').click()
  await page.waitForFunction(() => document.querySelector('#status').textContent
    .includes('GitHub account not found.'), null, {timeout: 20000})
  assert.equal(await text(page, '#headline'), kept)

  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    `page overflows at ${width} px`)
  assert.deepEqual(errors, [])
  assert.deepEqual(dialogs, [])
  await context.close()
  console.log('PASS', width, kept)
}

async function capture(browser) {
  const context = await browser.newContext({viewport: {width: 1200, height: 630}})
  const page = await context.newPage()
  await intercept(page)
  await page.goto(root)
  await wait(page, '#headline', '5,691 contributions')
  await page.waitForFunction(() => document.querySelectorAll('#commits .commit').length === 30,
    null, {timeout: 30000})
  mkdirSync('web', {recursive: true})
  await page.screenshot({path: 'web/timeline.png'})
  await context.close()
  console.log('PASS shot web/timeline.png at 1200 by 630')
}

chromium.launch({channel: 'chrome'}).then(async browser => {
  try {
    for (const width of [390, 1280]) await check(browser, width)
    if (shot) await capture(browser)
    console.log('PASS timeline at 390 and 1280')
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  } finally {
    await browser.close()
  }
})
