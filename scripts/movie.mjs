import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {frames} from '../web/frames.js'

const load = file => readFileSync('web/'+file)
const encoder = spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba',
  '-video_size','1920x1080','-framerate','60','-i','pipe:0','-an','-vcodec','libx264',
  '-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','web/example.mp4'],
  {stdio:['pipe','inherit','inherit']})
const done = once(encoder,'close')
let n = 0
for await (const frame of frames(load('beat.wasm'),load('fluid.wasm'),load('example.png'))) {
  await new Promise((resolve,reject) => encoder.stdin.write(frame,error => error ? reject(error) : resolve()))
  if (++n%60===0) console.log((process.argv.includes('--plain')?'':'🎞️ ')+n+'/240')
}
encoder.stdin.end()
assert.equal(n,240)
assert.equal((await done)[0],0)
