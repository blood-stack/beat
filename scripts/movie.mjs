import {connect} from '../web/bridge.js'
import {spawn,execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {frames} from '../web/frames.js'

const load = file => readFileSync('web/'+file)
const stack = process.argv.includes('--bloodstack')
let poster
if (stack) {
  const {author, start, commits} = JSON.parse(readFileSync('assets/bloodstack-commits.json'))
  const contributions = Array.from({length:365}, (_,i) => {
    const date = new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10)
    return {date, count:date < start ? 0 : commits[i-(365-commits.length)]}
  })
  const app = await connect(await WebAssembly.compile(load('beat.wasm')),author,"2026-01-01","2026-12-31")
  const {view,bytes} = app.receive(200,Buffer.from(JSON.stringify({contributions})),load('hack.png'))
  assert.equal(view.alt,'@Kevin-Mok · 1,552 contributions · JAN 1, 2026 - DEC 31, 2026')
  poster = execFileSync('python3',['scripts/stack-poster.py'],{input:bytes})
} else {
  poster = load('example.png')
}
const encoder = spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba',
  '-video_size','1920x1080','-framerate','60','-i','pipe:0','-an','-vcodec','libx264',
  '-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',stack ? '.blood/stack/poster.mp4' : 'web/example.mp4'],
  {stdio:['pipe','inherit','inherit']})
const done = once(encoder,'close')
let n = 0
for await (const frame of frames(load('beat.wasm'),load('fluid.wasm'),poster)) {
  await new Promise((resolve,reject) => encoder.stdin.write(frame,error => error ? reject(error) : resolve()))
  if (++n%60===0) console.log((process.argv.includes('--plain')?'':'🎞️ ')+n+'/240')
}
encoder.stdin.end()
assert.equal(n,240)
assert.equal((await done)[0],0)
