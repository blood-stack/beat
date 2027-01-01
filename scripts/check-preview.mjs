#!/usr/bin/env node
// Prove the live link card: the deployed /beat/ page names the poster PNG in
// its og:image and serves bytes equal to the local web/activity.png, and the
// GitHub card asset is still a 1280 x 640 PNG under 1 MB.
// Run: node scripts/check-preview.mjs
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const page = 'https://bloodstack.dev/beat/'
const local = new URL('../web/activity.png', import.meta.url)
const card = new URL('../assets/social-preview.png', import.meta.url)

const dimensions = path => {
  const png = readFileSync(path)
  assert.ok(png.subarray(1, 4).toString() === 'PNG', `${path} is not a PNG`)
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20), bytes: png.length }
}

const shot = dimensions(local)
assert.equal(shot.width, 1200)
assert.equal(shot.height, 630)
const social = dimensions(card)
assert.equal(social.width, 1280)
assert.equal(social.height, 640)
assert.ok(social.bytes < 1024 * 1024, `social-preview.png is ${social.bytes} bytes`)

const html = await (await fetch(page)).text()
const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
assert.equal(image, 'https://bloodstack.dev/beat/activity.png')

const served = await fetch(image)
assert.equal(served.status, 200, image)
assert.match(served.headers.get('content-type'), /^image\/png\b/)
assert.ok(Buffer.from(await served.arrayBuffer()).equals(readFileSync(local)),
  'Published artwork differs from web/activity.png')

console.log(`PASS ${page} serves web/activity.png (${shot.bytes} bytes)`)
console.log(`PASS assets/social-preview.png is 1280 x 640 (${social.bytes} bytes)`)
