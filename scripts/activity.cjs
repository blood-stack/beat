// Browser check for the contribution activity page. Both GitHub APIs are
// answered from assets/ with page.route, so this needs Chrome and a local
// server, never the live network.
// Usage: node scripts/activity.cjs URL/ [--shot]
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const {readFileSync, mkdirSync} = require('node:fs')

const argument = process.argv[2]
if (!argument || argument.startsWith('--')) {
  console.error('usage: node scripts/activity.cjs URL/ [--shot]')
  process.exit(2)
}
const root = new URL(argument.endsWith('/') ? argument : argument + '/').href
const shot = process.argv.includes('--shot')

const timeline = readFileSync('assets/timeline-test.json', 'utf8')
const fixture = JSON.parse(readFileSync('assets/commits.json', 'utf8'))
fixture.total_count = fixture.items.length
const hostile = '<img src=x onerror=alert(1)>'
const hostileCommits = JSON.parse(JSON.stringify(fixture))
hostileCommits.items[0].repository.full_name = hostile
const commits = JSON.stringify(fixture)
const hostileBody = JSON.stringify(hostileCommits)
const repos = JSON.parse(readFileSync('assets/blood-stack-repos.json', 'utf8'))
const orgRepos = JSON.stringify(repos.repos.map(repo => ({name: repo.name,
  created_at: repo.iso + 'T00:00:00Z'})))
const createdBetween = (start, end) => repos.repos
  .filter(repo => repo.iso >= start && repo.iso <= end).length
let commitMode = 'ok'

const cors = {
  'access-control-allow-origin': '*',
  'content-type': 'application/json; charset=utf-8',
}

async function intercept(page) {
  commitMode = 'ok'
  await page.route(() => true, route => {
    const url = route.request().url()
    if (url.endsWith('/timeline.json')) return route.fulfill({status: 200, headers: cors, body: timeline})
    if (url.startsWith('https://github-contributions-api.jogruber.de/v4/')) {
      if (url.includes('no-such-user-xyz')) {
        return route.fulfill({status: 404, headers: cors, body: '{"error":"Not Found"}'})
      }
      return route.fulfill({status: 200, headers: cors, body: timeline})
    }
    if (url.startsWith('https://api.github.com/orgs/blood-stack/repos')) {
      assert.match(url, /type=public/, 'repository listing asks for public repos')
      assert.match(url, /sort=created/, 'repository listing sorts by creation')
      return route.fulfill({status: 200, headers: cors, body: orgRepos})
    }
    if (url.startsWith('https://api.github.com/search/commits')) {
      assert.match(url, /per_page=100/, 'activity asks for wide pages')
      if (commitMode === 'limit') {
        return route.fulfill({status: 403, headers: {...cors,
          'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 7)}, body: '{"message":"rate limit"}'})
      }
      if (commitMode === 'hostile') {
        return route.fulfill({status: 200, headers: cors, body: hostileBody})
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

async function visit(page, hash) {
  await page.evaluate(value => { location.hash = value }, hash)
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#range-label')?.textContent.length > 0,
    null, {timeout: 30000})
}

async function check(browser, width) {
  const context = await browser.newContext({viewport: {width, height: 900}})
  const page = await context.newPage()
  const errors = []
  const dialogs = []
  let searches = 0
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => {
    if (request.url().startsWith('https://api.github.com/search/commits')) searches++
  })
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.dismiss() })
  await intercept(page)

  // The bundled Kevin-Mok snapshot opens on the rolling 365-day window and the
  // latest 30 days; the fixture's last 365 loaded days are calendar 2026.
  await page.goto(root)
  await wait(page, '#summary',
    '@Kevin-Mok · 5,691 contributions in the last 365 days · 267 active days · busiest DEC 28, 2026 with 344')
  assert.equal(await page.locator('#grid .cell').count(), 365)
  assert.equal(await page.locator('#grid .month').count(), 12)
  assert.equal(await page.locator('#year option').count(), 11)
  assert.equal(await page.locator('#year').inputValue(), 'last')
  assert.equal(await page.locator('#start').inputValue(), '2026-12-02')
  assert.equal(await page.locator('#end').inputValue(), '2026-12-31')
  await page.waitForFunction(() => /public commits in/.test(
    document.querySelector('#range-summary').textContent), null, {timeout: 30000})
  await page.waitForFunction(() => document.querySelector('#note').textContent
    .includes('saved public commit snapshot'), null, {timeout: 10000})
  assert.ok(await page.locator('#activity .repo').count() > 10, 'snapshot fills the feed')
  assert.match(await text(page, '#range-label'), /DEC 2, 2026 to DEC 31, 2026/)
  // Creation dates come from the saved repository snapshot, never a request.
  const created = createdBetween('2026-12-02', '2026-12-31')
  await page.waitForFunction(wanted => document.querySelector('#range-summary')
    .textContent.includes(wanted), ` · ${created} new in blood-stack`, {timeout: 20000})
  assert.equal(searches, 0, 'the saved snapshot needs no commit search')

  // A heatmap day selects that day and pushes one history entry.
  await page.locator('#grid .cell[data-iso="2026-12-28"]').click()
  assert.equal(await page.locator('#start').inputValue(), '2026-12-28')
  assert.equal(await page.locator('#end').inputValue(), '2026-12-28')
  assert.equal(await page.locator('#grid .cell.selected').count(), 1)
  await page.waitForFunction(() => location.hash.includes('/2026-12-28/2026-12-28'))

  // An arrow key walks the calendar by one day.
  await page.locator('#grid .cell[data-iso="2026-12-28"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#start').inputValue(), '2026-12-29')

  // A month label selects that month and titles it with its own year.
  await page.locator('#grid .month[title="Select DEC 2026"]').click()
  await wait(page, '#range-label', 'Public commits · DEC 1, 2026 to DEC 31, 2026')

  // Changing the year repaints the calendar and selects that year's last days.
  await page.locator('#year').selectOption('2018')
  await wait(page, '#summary',
    '@Kevin-Mok · 1,056 contributions in 2018 · 155 active days · busiest DEC 3, 2018 with 68')
  assert.equal(await page.locator('#start').inputValue(), '2018-12-02')
  assert.equal(await page.locator('#end').inputValue(), '2018-12-31')

  // Whole year covers the displayed calendar.
  await page.locator('#year1').click()
  assert.equal(await page.locator('#start').inputValue(), '2018-01-01')
  assert.equal(await page.locator('#end').inputValue(), '2018-12-31')

  // Another account has no saved snapshot, so it still uses commit search.
  await page.locator('form input').fill('octocat')
  await page.locator('form button').click()
  await page.waitForFunction(() => !document.querySelector('#status').textContent, null, {timeout: 20000})
  await page.waitForFunction(() => /public commits in/.test(
    document.querySelector('#range-summary').textContent), null, {timeout: 20000})
  assert.ok(searches > 0, 'an unknown account still searches commits')
  // The live path asks the organization once for its creation dates.
  const asked = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => entry.name.startsWith('https://api.github.com/orgs/')).length)
  assert.ok(asked > 0, 'a live feed asks the owner for repository creation dates')
  await page.waitForFunction(wanted => document.querySelector('#range-summary')
    .textContent.includes(wanted), ` · ${created} new in blood-stack`, {timeout: 20000})

  // A rate-limited search states the wait instead of retrying.
  commitMode = 'limit'
  await page.locator('#day90').click()
  await page.waitForFunction(() => document.querySelector('#activity-status')
    .textContent.includes("GitHub's search limit is reached."), null, {timeout: 20000})
  assert.equal(await page.locator('#activity .repo').count(), 0)

  // Untrusted repository text stays text.
  commitMode = 'hostile'
  await page.locator('#year1').click()
  await page.waitForFunction(title => [...document.querySelectorAll('#activity .repo .name')]
    .some(name => name.textContent === title), hostile, {timeout: 20000})
  assert.equal(await page.locator('#activity img').count(), 0)

  // A missing account keeps the activity that is already shown.
  const kept = await text(page, '#summary')
  await page.locator('form input').fill('no-such-user-xyz')
  await page.locator('form button').click()
  await page.waitForFunction(() => document.querySelector('#status').textContent
    .includes('GitHub account not found.'), null, {timeout: 20000})
  assert.equal(await text(page, '#summary'), kept)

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
  // The shipped card shows the real bundled snapshot, so no API is answered.
  await page.goto(root)
  await page.waitForFunction(() => /contributions in the last 365 days/.test(
    document.querySelector('#summary')?.textContent ?? ''), null, {timeout: 30000})
  await page.waitForFunction(() => document.querySelectorAll('#activity .repo').length > 0,
    null, {timeout: 30000})
  mkdirSync('web', {recursive: true})
  await page.screenshot({path: 'web/activity.png'})
  await context.close()
  console.log('PASS shot web/activity.png at 1200 by 630')
}

chromium.launch({channel: 'chrome'}).then(async browser => {
  try {
    for (const width of [390, 1280]) await check(browser, width)
    if (shot) await capture(browser)
    console.log('PASS activity at 390 and 1280')
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  } finally {
    await browser.close()
  }
})
