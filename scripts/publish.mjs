import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,readFileSync} from 'node:fs'
import {parseArgs} from 'node:util'

const {values} = parseArgs({options:{verify:{type:'boolean'},plain:{type:'boolean'}}})
const files = ['index.html','timeline.html','poster.html','style.css','activity.css','activity.js',
  'timeline.css','timeline.js','timeline.json','timeline.png','activity.json','activity.png','host.js','bridge.js','beat.svg','beat-lockup.svg','beat.wasm',
  'thumbnail.jpg','highlight.mp4','highlight-2x.mp4','beat-film.md','example.mp4','frames.js','encode.js','fluid.wasm','LICENSE-blood','mp4-muxer.mjs','LICENSE-mp4-muxer',
  'example.png','hack.png','hack-bold.woff2','LICENSE-Hack.md']
const path = 'plans/prototype/beat'
const root = 'https://bloodstack.dev/beat'
if (values.verify) {
  const redirect = await fetch(root,{redirect:'manual'})
  assert.equal(new URL(redirect.headers.get('location'),root).href,root+'/')
  await Promise.all(files.map(async file => {
    const response = await fetch(root+'/'+(file === 'index.html' ? '' : file))
    assert.equal(response.status,200,file)
    if (file === 'beat.wasm') assert.match(response.headers.get('content-type'),/^application\/wasm/)
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(readFileSync('web/'+file)),file+' differs')
  }))
  console.log((values.plain?'':'✅ ')+root+'/ matches all '+files.length+' release files')
} else {
  const site = '../bloodstack'
  assert.equal(execFileSync('git',['-C',site,'status','--porcelain','--',path],{encoding:'utf8'}),'',
    'Review pending Beat site changes first')
  execFileSync('pnpm',['test'],{stdio:'inherit'})
  mkdirSync(site+'/'+path,{recursive:true})
  for (const file of files) copyFileSync('web/'+file,site+'/'+path+'/'+file)
  for (const [file, count] of [['highlight.mp4',840],['highlight-2x.mp4',420]]) {
    const frames = execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0',
      '-show_entries','stream=nb_read_frames','-of','csv=p=0',site+'/'+path+'/'+file])
    assert.equal(frames.toString().trim(),String(count),file)
  }
  console.log((values.plain?'':'📦 ')+files.length+' files copied to '+site+'/'+path)
}
