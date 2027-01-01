// Turn the scraped commit snapshot into the small day/repository bundle the
// activity page loads. One day costs one object, so the page can paint any
// range without a commit search request.
//
// Usage:
//   node scripts/activity-data.mjs [--input assets/commits-all.json]
//        [--out web/activity.json] [--check]
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {parseArgs} from 'node:util'

const {values} = parseArgs({
  options: {
    input: {type: 'string', default: 'assets/commits-all.json'},
    out: {type: 'string', default: 'web/activity.json'},
    check: {type: 'boolean', default: false},
  },
})

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
const pretty = iso => {
  const [year, month, day] = iso.split('-').map(Number)
  return `${MONTHS[month - 1]} ${day}, ${year}`
}

const source = JSON.parse(readFileSync(values.input, 'utf8'))
assert(source.author && Array.isArray(source.items), 'snapshot needs author and items')

const byDay = new Map()
const seen = new Set()
for (const item of source.items) {
  assert.match(item.iso, /^\d{4}-\d{2}-\d{2}$/, `bad date ${item.iso}`)
  assert(item.repo && item.sha && item.url, 'bad commit row')
  if (seen.has(item.sha)) continue
  seen.add(item.sha)
  let group = byDay.get(item.iso)
  if (!group) {
    group = {iso: item.iso, commits: 0, repos: new Map()}
    byDay.set(item.iso, group)
  }
  group.commits += 1
  group.repos.set(item.repo, (group.repos.get(item.repo) || 0) + 1)
}

const days = []
for (const group of byDay.values()) {
  const repos = [...group.repos.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
  const total = repos.reduce((sum, [, count]) => sum + count, 0)
  assert.equal(total, group.commits, `repo totals for ${group.iso}`)
  days.push({iso: group.iso, day: pretty(group.iso), commits: group.commits,
    repos: repos.map(([repo, count]) => ({repo, count}))})
}
days.sort((a, b) => a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0)

const bundle = {
  author: source.author,
  generated: source.generated || new Date().toISOString(),
  total: days.reduce((sum, day) => sum + day.commits, 0),
  days,
}

if (values.check) {
  assert.equal(bundle.total, [...seen].length, 'commit total')
  assert(bundle.days.length > 0, 'bundle needs days')
  console.log(`PASS activity bundle ${bundle.author}: ${bundle.total} commits over ${bundle.days.length} days`)
  process.exit(0)
}

mkdirSync(dirname(values.out), {recursive: true})
writeFileSync(values.out, JSON.stringify(bundle))
console.log(`wrote ${values.out}: ${bundle.total} commits over ${bundle.days.length} days for ${bundle.author}`)
