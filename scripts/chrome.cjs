const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')

async function check(browser) {
  const page = await browser.newPage({acceptDownloads:true})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(process.argv[2])
  const input = page.getByLabel('GitHub username')
  const poster = page.locator('#poster')
  const link = page.locator('#download')
  for (const width of [1440,1280,768,390]) {
    await page.setViewportSize({width, height:844})
    await poster.evaluate(image => image.decode())
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    for (const field of [input, page.locator('button'), poster, link]) {
      const box = await field.boundingBox()
      assert(box && box.x >= 0 && box.x + box.width <= width && box.height > 0)
    }
  }
  await input.fill('a/b')
  await input.press('Enter')
  await page.getByText('Enter a valid GitHub username.').waitFor()
  assert.equal(await link.getAttribute('href'),null)
  for (const [width,name] of [[390,'Kevin-Mok'],[1280,'octocat']]) {
    await page.setViewportSize({width,height:844})
    await input.fill(name)
    await page.locator('button').click()
    await page.waitForFunction(name => document.querySelector('#download[href^="blob:"]')?.download === 'beat-'+name+'.png', name)
    await poster.evaluate(image => image.decode())
    const src = await poster.getAttribute('src')
    assert.equal(await link.getAttribute('href'),src)
    const bytes = await poster.evaluate(async image => {
      if (image.naturalWidth !== 1920 || image.naturalHeight !== 1080) throw Error('Unexpected size')
      return Array.from(new Uint8Array(await (await fetch(image.src)).arrayBuffer()))
    })
    const [file] = await Promise.all([page.waitForEvent('download'),link.click()])
    assert.equal(file.suggestedFilename(),'beat-'+name+'.png')
    assert.deepEqual(readFileSync(await file.path()),Buffer.from(bytes))
    console.log('PASS', width, await poster.getAttribute('alt'), bytes.length, 'identical bytes')
  }
  assert.deepEqual(errors,[])
}
chromium.launch({channel:'chrome'}).then(async browser => {
  try { await check(browser) } finally { await browser.close() }
})
