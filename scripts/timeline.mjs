import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const {instance:{exports:wasm}} = await WebAssembly.instantiate(readFileSync('web/beat.wasm'))
wasm.__wasm_call_ctors?.()
const encoder = new TextEncoder()
const decoder = new TextDecoder()

function allocate(size) {
  const ptr = wasm.blood_alloc(size, 16) >>> 0
  if (!ptr) throw Error('WebAssembly allocation failed')
  return ptr
}
const bytes = (ptr, length) => new Uint8Array(wasm.memory.buffer, ptr, length)
const json = (ptr, size) => JSON.parse(decoder.decode(bytes(ptr, size)))
function write(ptr, value, capacity) {
  const data = typeof value === 'string' ? encoder.encode(value) : value
  const buffer = bytes(ptr, capacity)
  buffer.fill(0)
  buffer.set(data.subarray(0, capacity))
  return data.length
}

// Every buffer below is allocated once, outside every call.
const name = allocate(256)
const today = allocate(16)
const days = allocate(8036 * 4)
const view = allocate(262144)
const body = allocate(4194304)

write(today, '2026-12-31', 16)

const opened = wasm.timeline_open(name, write(name, 'Kevin-Mok', 256), view)
const open = json(view, opened)
assert.equal(open.url, 'https://github-contributions-api.jogruber.de/v4/Kevin-Mok')
assert.equal(open.name, 'Kevin-Mok')
assert.equal(open.message, '')
const invalid = json(view, wasm.timeline_open(name, write(name, '../invalid', 256), view))
assert.equal(invalid.url, '')
assert.equal(invalid.message, 'Enter a valid GitHub username.')

const feed = readFileSync('assets/timeline-test.json')
const loaded = json(view, wasm.timeline_load(body, write(body, feed, 4194304), 200, today, days, view))
assert.equal(loaded.message, '')
assert.equal(loaded.days, 3604)
assert.equal(loaded.first, 736378)
assert.ok(loaded.path.startsWith('M0 100V'))
assert.ok(loaded.path.endsWith('V100Z'))
const expectedYears = [
  {year:2026,from:3239,to:3603},{year:2025,from:2874,to:3238},{year:2024,from:2508,to:2873},
  {year:2023,from:2143,to:2507},{year:2022,from:1778,to:2142},{year:2021,from:1413,to:1777},
  {year:2020,from:1047,to:1412},{year:2019,from:682,to:1046},{year:2018,from:317,to:681},
  {year:2017,from:0,to:316},
]
assert.deepEqual(loaded.years, expectedYears)

const loadErrors = [
  [404, 'GitHub account not found. Check the spelling.'],
  [429, 'Too many requests. Try again in a minute.'],
  [500, 'Could not load contributions. Try again.'],
]
for (const [code, message] of loadErrors) {
  const failed = json(view, wasm.timeline_load(body, write(body, feed, 4194304), code, today, days, view))
  assert.equal(failed.message, message)
  assert.equal(failed.days, 0)
  assert.deepEqual(failed.years, [])
}
const bad = json(view, wasm.timeline_load(body, write(body, '{"contributions":[]}', 4194304), 200, today, days, view))
assert.equal(bad.message, 'Invalid contribution data. Try again later.')

const windows = [
  {from:0,to:3603,n:119,grain:'month',total:'9,733',active:'1,112 active days · busiest DEC 28, 2026 with 344',
   start:'2017-02-18',end:'2026-12-31',top:'DEC 1, 2026 to DEC 31, 2026 · 2,779 contributions'},
  {from:3239,to:3603,n:53,grain:'week',total:'5,691',active:'267 active days · busiest DEC 28, 2026 with 344',
   start:'2026-01-01',end:'2026-12-31',top:'DEC 20, 2026 to DEC 26, 2026 · 1,331 contributions'},
  {from:317,to:681,n:53,grain:'week',total:'1,056',active:'155 active days · busiest DEC 3, 2018 with 68',
   start:'2018-01-01',end:'2018-12-31',top:'DEC 2, 2018 to DEC 8, 2018 · 152 contributions'},
  {from:3573,to:3603,n:31,grain:'day',total:'2,779',active:'28 active days · busiest DEC 28, 2026 with 344',
   start:'2026-12-01',end:'2026-12-31',top:'DEC 28, 2026 · 344 contributions'},
  {from:3603,to:3603,n:1,grain:'day',total:'29',active:'1 active day · busiest DEC 31, 2026 with 29',
   start:'2026-12-31',end:'2026-12-31',top:'DEC 31, 2026 · 29 contributions'},
]
for (const w of windows) {
  const s = json(view, wasm.timeline_select(days, loaded.days, loaded.first, w.from, w.to, view))
  assert.equal(s.from, w.from, `from of ${w.start}..${w.end}`)
  assert.equal(s.to, w.to, `to of ${w.start}..${w.end}`)
  assert.equal(s.start, w.start)
  assert.equal(s.end, w.end)
  assert.equal(s.headline, `${w.total} contributions`)
  assert.equal(s.detail, w.active)
  assert.equal(s.grain, w.grain)
  assert.equal(s.bars.length, w.n)
  const peak = s.bars.reduce((a, bar) => Math.max(a, bar.height), 0)
  assert.equal(peak, 1000)
  assert.equal(s.bars.find(bar => bar.height === 1000).label, w.top)
  for (const bar of s.bars) {
    assert.ok(bar.from <= bar.to && bar.to <= w.to && bar.from >= w.from)
    assert.equal(typeof bar.color, 'number')
    assert.ok(bar.label.length > 0)
  }
}
const inverted = json(view, wasm.timeline_select(days, loaded.days, loaded.first, 9000, 2, view))
assert.equal(inverted.from, 2)
assert.equal(inverted.to, 3603)

const empty = json(view, wasm.timeline_select(days, 0, loaded.first, 0, 3603, view))
assert.equal(empty.headline, '0 contributions')
assert.equal(empty.detail, 'No contributions in this period')
assert.deepEqual(empty.bars, [])

const search = json(view, wasm.timeline_search(name, write(name, 'Kevin-Mok', 256),
  loaded.first + 3573, loaded.first + 3603, 1, 30, view))
assert.equal(search.url, 'https://api.github.com/search/commits?q=author:Kevin-Mok'
  + '+author-date:2026-12-01..2026-12-31&sort=author-date&order=desc&per_page=30&page=1')
const wide = json(view, wasm.timeline_search(name, write(name, 'Kevin-Mok', 256),
  loaded.first + 3573, loaded.first + 3603, 2, 100, view))
assert.equal(wide.url, 'https://api.github.com/search/commits?q=author:Kevin-Mok'
  + '+author-date:2026-12-01..2026-12-31&sort=author-date&order=desc&per_page=100&page=2')

const calendar = json(view, wasm.timeline_calendar(days, loaded.days, loaded.first, 3573, 3603, view))
assert.equal(calendar.message, '')
assert.equal(calendar.year, 2026)
assert.equal(calendar.cells.length, 31)
assert.equal(calendar.total, 2779)
assert.equal(calendar.peak, 344)
assert.equal(calendar.months.length, 1)
assert.equal(calendar.months[0].label, 'DEC')
assert.equal(calendar.cells[27].label, 'DEC 28, 2026 · 344 contributions')
assert.equal(calendar.cells[27].color, 0xff2438)

const commits = json(view, wasm.timeline_commits(body, write(body, readFileSync('assets/commits.json'), 4194304), 200, 0, view))
assert.equal(commits.message, '')
assert.equal(commits.total, 2143)
assert.equal(commits.headline, '2,143 public commits')
assert.equal(commits.items.length, 30)
assert.deepEqual(commits.items[0], {
  sha: 'bf74a0f', title: 'feat: publish the Beat film and personalized prompt',
  repo: 'blood-stack/bloodstack',
  url: 'https://github.com/blood-stack/bloodstack/commit/bf74a0f3b69f0a4de4b97f3e44cc0e76b85b719b',
  day: 'DEC 31, 2026', time: '13:10',
})

const commitErrors = [
  [403, 6, "GitHub's search limit is reached. Try again in 6 seconds."],
  [429, 12, "GitHub's search limit is reached. Try again in 12 seconds."],
  [422, 0, 'Commit search is unavailable for this account.'],
  [500, 0, 'Could not load commits. Try again.'],
]
for (const [code, wait, message] of commitErrors) {
  const failed = json(view, wasm.timeline_commits(body, 0, code, wait, view))
  assert.equal(failed.message, message)
  assert.equal(failed.total, 0)
  assert.deepEqual(failed.items, [])
}

// 2,000 selections of the whole history must stay fast and must not grow memory.
const before = wasm.memory.buffer.byteLength
const times = []
for (let i = 0; i < 2000; i++) {
  const at = performance.now()
  wasm.timeline_select(days, loaded.days, loaded.first, 0, 3603, view)
  times.push(performance.now() - at)
}
times.sort((a, b) => a - b)
const median = times[1000]
assert.ok(median <= 4, `median ${median.toFixed(2)} ms`)
assert.ok(wasm.memory.buffer.byteLength - before <= 1048576,
  `memory grew ${wasm.memory.buffer.byteLength - before} bytes`)

console.log(`PASS timeline 3,604 days, 5 windows, 30 commits, errors, speed and memory`)
