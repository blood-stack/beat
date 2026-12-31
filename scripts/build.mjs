import {execFileSync} from 'node:child_process'
import {copyFileSync, mkdirSync, renameSync, rmSync} from 'node:fs'

mkdirSync('.blood', {recursive:true})
const temp = '.blood/beat-' + process.pid + '.wasm'
try {
  execFileSync('blood', ['--frozen','build','app','--release','--target','wasm32-unknown-unknown','--emit','cdylib','-o',temp], {
    stdio:'inherit', env:{...process.env, BLOOD_WASM_LD:process.env.BLOOD_WASM_LD || 'wasm-ld-19'}
  })
  renameSync(temp,'web/beat.wasm')
  copyFileSync("prompts/beat-film.md", "web/beat-film.md")
  copyFileSync("assets/timeline.json", "web/timeline.json")
} finally {
  rmSync(temp,{force:true})
}
