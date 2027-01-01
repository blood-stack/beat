import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const {instance:{exports:wasm}} = await WebAssembly.instantiate(readFileSync('web/beat.wasm'))
wasm.__wasm_call_ctors?.()
const destination = wasm.blood_alloc(1024,16)
const length = wasm.proof(destination)
assert(length > 50 && length <= 1024)
execFileSync('python3',['-c',`
import io, sys
from PIL import Image
im = Image.open(io.BytesIO(sys.stdin.buffer.read()))
assert im.size == (2,1)
assert list(im.convert('RGBA').getdata()) == [(10,10,10,255),(255,36,56,255)]
`],{input:new Uint8Array(wasm.memory.buffer,destination,length)})
console.log('PASS WASM PNG pixels')

import {connect} from '../web/bridge.js'
import {writeFileSync} from 'node:fs'
const module = await WebAssembly.compile(readFileSync('web/beat.wasm'))
const font = readFileSync('web/hack.png')
const fixture = readFileSync('assets/kevin-mok.json')
const generate = async () => {
  const app = await connect(module,'Kevin-Mok','2025-12-28','2026-12-31')
  assert.equal(app.initial.url,'https://github-contributions-api.jogruber.de/v4/Kevin-Mok')
  const {view, bytes} = app.receive(200,fixture,font)
  assert.equal(view.alt,'@Kevin-Mok · 5,662 contributions · DEC 28, 2025 - DEC 31, 2026',view.message)
  assert.equal(view.file,'beat-Kevin-Mok.png')
  return Buffer.from(bytes)
}
const poster = await generate()
assert.deepEqual(poster,await generate())
execFileSync('python3',['-c',`
import io,sys
from PIL import Image
im = Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB')
assert im.size == (1920,1080)
assert im.getpixel((0,0)) == (10,10,10)
assert im.getpixel((1792,736)) == (255,36,56)
assert im.crop((300,100,1600,480)).getextrema()[0][1] >= 245
`],{input:poster})
if (process.argv.includes('--example')) writeFileSync('web/example.png',poster)
else assert.deepEqual(poster,readFileSync('web/example.png'))
const invalid = await connect(module,'../invalid','2026-01-01','2026-12-31')
assert.equal(invalid.initial.url,'')
const missing = await connect(module,'missing','2026-01-01','2026-12-31')
assert.match(missing.receive(404,Buffer.alloc(0),font).view.message,/not found/)
assert.equal(missing.receive(200,Buffer.alloc(524289),font).bytes.length,0)
const reversed = await connect(module,'Kevin-Mok','2026-12-31','2026-01-01')
assert.match(reversed.initial.message,/start and end date/)
const empty = await connect(module,'Kevin-Mok','2016-01-01','2016-12-31')
const blank = empty.receive(200,fixture,font)
assert.equal(blank.bytes.length,0)
assert.match(blank.view.message,/No public contributions/)
console.log('PASS 1920×1080 PNG, dates, peak pixel, repeat export and errors')
