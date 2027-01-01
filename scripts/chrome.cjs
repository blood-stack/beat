const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')

async function check(browser) {
  const page = await browser.newPage({acceptDownloads:true})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.context().grantPermissions(['clipboard-read','clipboard-write'])
  const writes = []
  page.on('request', request => { if (request.method() !== 'GET') writes.push(request.url()) })
  // The contribution API answer comes from the saved public response, so this
  // check does not depend on network or on any account's current activity.
  const fixture = readFileSync('assets/kevin-mok.json','utf8')
  const timeline = readFileSync('assets/timeline-test.json','utf8')
  await page.route(url => url.href.startsWith('https://github-contributions-api.jogruber.de/')
      || url.pathname.endsWith('/timeline.json'),
    route => {
      if (route.request().url().endsWith('/timeline.json')) {
        return route.fulfill({status:200, headers:{'content-type':'application/json'}, body:timeline})
      }
      return route.fulfill({status:200, headers:{'access-control-allow-origin':'*',
        'content-type':'application/json'}, body:fixture})
    })
  const url = new URL('poster.html', process.argv[2])
  const response = await page.goto(url.href)
  assert.equal(response.status(),200)
  assert.equal(await page.locator('#highlight').count(),1)
  assert.equal(await page.locator('a[download="beat-kevin-mok-1080p60.mp4"]').count(),1)
  assert.equal(await page.locator('a[download="beat-kevin-mok-1080p60-2x.mp4"]').count(),1)
  await page.waitForFunction(() => document.querySelector('#highlight').duration === 7)
  await page.locator("#highlight").scrollIntoViewIfNeeded()
  await page.waitForFunction(() => document.querySelector("#highlight").currentTime > 0, null, {timeout:10000})
  const input = page.getByLabel('GitHub username')
  const poster = page.locator('#poster')
  const link = page.locator('#download')
  for (const width of [1440,1280,768,390]) {
    await page.setViewportSize({width, height:844})
    await poster.evaluate(image => image.decode())
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    for (const field of [input, page.locator('form button'), poster, link]) {
      const box = await field.boundingBox()
      assert(box && box.x >= 0 && box.x + box.width <= width && box.height > 0)
    }
  }
  const movie = page.locator('#movie')
  assert.equal(await movie.getAttribute('href'),'./example.mp4')
  await input.fill('a/b')
  await input.press('Enter')
  await page.getByText('Enter a valid GitHub username.').waitFor()
  assert.equal(await link.getAttribute('href'),null)

  // A chosen range re-renders with that range's own total and dates.
  await page.locator('#start').fill('2026-12-01')
  await page.locator('#end').fill('2026-12-31')
  await input.fill('Kevin-Mok')
  await page.locator('form button').click()
  await page.waitForFunction(() => document.querySelector('#poster').alt.includes('DEC 1, 2026 - DEC 31, 2026'),
    null, {timeout:60000})
  assert.equal(await poster.getAttribute('alt'),'@Kevin-Mok · 2,779 contributions · DEC 1, 2026 - DEC 31, 2026')
  await poster.evaluate(image => image.decode())
  for (const [width,name] of [[390,'Kevin-Mok'],[1280,'octocat']]) {
    await page.setViewportSize({width,height:844})
    await input.fill(name)
    await page.locator('form button').click()
    await page.waitForFunction(name => document.querySelector('#download[href^="blob:"]')?.download === 'beat-'+name+'.png', name)
    await poster.evaluate(image => image.decode())
    await page.locator('#copy').click()
    await page.getByText('Copied', {exact:true}).waitFor()
    const prompt = await page.evaluate(() => navigator.clipboard.readText())
    assert(prompt.includes('@'+name) && prompt.includes('Bloodshot'))
    const src = await poster.getAttribute('src')
    assert.equal(await link.getAttribute('href'),src)
    const bytes = await poster.evaluate(async image => {
      if (image.naturalWidth !== 1920 || image.naturalHeight !== 1080) throw Error('Unexpected size')
      return Array.from(new Uint8Array(await (await fetch(image.src)).arrayBuffer()))
    })
    const [file] = await Promise.all([page.waitForEvent('download'),link.click()])
    assert.equal(file.suggestedFilename(),'beat-'+name+'.png')
    assert.deepEqual(readFileSync(await file.path()),Buffer.from(bytes))
    if (name === 'Kevin-Mok') {
      await page.locator('#movie[href^="blob:"]').waitFor({timeout:120000})
      const [clip] = await Promise.all([page.waitForEvent('download'),movie.click()])
      assert.equal(clip.suggestedFilename(),'beat-Kevin-Mok.mp4')
      const metadata = require('node:child_process').execFileSync('ffprobe',['-v','error','-count_frames',
        '-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate,nb_read_frames,duration',
        '-of','json',await clip.path()])
      const [stream] = JSON.parse(metadata).streams
      assert.equal(stream.width,1920)
      assert.equal(stream.height,1080)
      assert.equal(stream.nb_read_frames,'240')
      assert(Math.abs(Number(stream.duration)-4)<0.001)
      assert.equal(await page.locator('.stage video').getAttribute('src'),await movie.getAttribute('href'))
      console.log('PASS MP4',stream)
    }
    console.log('PASS', width, await poster.getAttribute('alt'), bytes.length, 'identical bytes')
  }
  url.searchParams.set('u','octocat')
  await page.goto(url.href)
  assert.equal(await input.inputValue(),'octocat')
  assert.equal(await link.getAttribute('href'),'./example.png')
  assert.equal(await page.locator('[role=status]').textContent(),'')
  assert.deepEqual(writes,[])
  assert.deepEqual(errors,[])
}
chromium.launch({channel:'chrome'}).then(async browser => {
  try { await check(browser) } finally { await browser.close() }
})
