#!/usr/bin/env node
// Snapshot repository creation dates for one GitHub owner, so Beat can say how
// many repositories were created in a stretch of time without asking GitHub
// again at render time.
//
// Usage:
//   node scripts/repo-created.mjs                         # public orgs/blood-stack -> assets
//   node scripts/repo-created.mjs --owner Kevin-Mok --kind user
//   node scripts/repo-created.mjs --owner blood-stack --out assets/blood-stack-repos.json
//   node scripts/repo-created.mjs --check --window 2026-12-24:2026-12-31 --expect 32
//   node scripts/repo-created.mjs --dry-run               # print the plan, fetch nothing
//
// Exit codes: 0 ok, 2 usage or check failure, 3 network or API failure.
// Set GITHUB_TOKEN to lift the unauthenticated 60-requests-per-hour budget.
import assert from 'node:assert/strict'
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {parseArgs} from 'node:util'

const usage = `usage: node scripts/repo-created.mjs [--owner NAME] [--kind org|user]
       [--out PATH] [--check] [--window FROM:TO] [--expect N] [--dry-run]`

const {values} = parseArgs({
  options: {
    owner: {type: 'string', default: 'blood-stack'},
    kind: {type: 'string', default: 'org'},
    out: {type: 'string'},
    check: {type: 'boolean', default: false},
    window: {type: 'string', default: '2026-12-24:2026-12-31'},
    expect: {type: 'string'},
    'dry-run': {type: 'boolean', default: false},
    help: {type: 'boolean', default: false},
  },
})

if (values.help) {
  console.log(usage)
  process.exit(0)
}
if (!/^[A-Za-z0-9-]+$/.test(values.owner)) {
  console.error(`invalid owner: ${values.owner}`)
  process.exit(2)
}
if (!['org', 'user'].includes(values.kind)) {
  console.error(`invalid kind: ${values.kind} (org or user)`)
  process.exit(2)
}
const [from, to] = values.window.split(':')
for (const iso of [from, to]) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) {
    console.error(`invalid window: ${values.window} (use FROM:TO as ISO dates)`)
    process.exit(2)
  }
}
if (values.expect != null && !Number.isInteger(Number(values.expect))) {
  console.error(`invalid --expect: ${values.expect}`)
  process.exit(2)
}

const out = values.out || `assets/${values.owner.toLowerCase()}-repos.json`
const count = (repos, start, end) =>
  repos.filter(repo => repo.iso >= start && repo.iso <= end).length

if (values.check) {
  assert.equal(existsSync(out), true, `missing snapshot ${out}; run without --check first`)
  const snapshot = JSON.parse(readFileSync(out, 'utf8'))
  assert.equal(snapshot.owner, values.owner, `${out} is not a ${values.owner} snapshot`)
  assert.equal(snapshot.kind, values.kind, `${out} kind`)
  assert.ok(Array.isArray(snapshot.repos) && snapshot.repos.length, 'snapshot needs repos')
  const names = new Set()
  for (const repo of snapshot.repos) {
    assert.match(repo.name, /^[A-Za-z0-9._-]+$/, `bad repo name ${repo.name}`)
    assert.match(repo.iso, /^\d{4}-\d{2}-\d{2}$/, `bad creation date for ${repo.name}`)
    assert.ok(!names.has(repo.name), `duplicate repo ${repo.name}`)
    names.add(repo.name)
  }
  const window = count(snapshot.repos, from, to)
  if (values.expect != null) assert.equal(window, Number(values.expect), `${from}..${to} count`)
  const year = count(snapshot.repos, '2026-01-01', '2026-12-31')
  console.log(`PASS ${snapshot.owner} repos: ${snapshot.repos.length} total, ${window} created ${from}..${to}, ${year} in 2026`)
  process.exit(0)
}

const headers = {accept: 'application/vnd.github+json', 'user-agent': 'beat-repo-created'}
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`

const base = `https://api.github.com/${values.kind === 'org' ? 'orgs' : 'users'}/${values.owner}/repos`
const page = number => `${base}?per_page=100&type=public&sort=created&direction=desc&page=${number}`
console.log(`plan: ${base} public repos, created-descending, -> ${out}`)
if (values['dry-run']) {
  console.log(`dry run: would fetch ${page(1)} and later pages while full`)
  process.exit(0)
}

const repos = []
for (let number = 1; number <= 10; number++) {
  let response
  try {
    response = await fetch(page(number), {headers, signal: AbortSignal.timeout(20000)})
  } catch (error) {
    console.error(`fetch failed for ${page(number)}: ${error.message}`)
    process.exit(3)
  }
  if (response.status === 404) {
    console.error(`${values.owner} is not a public ${values.kind}`)
    process.exit(3)
  }
  if (!response.ok) {
    console.error(`GitHub answered ${response.status} for ${page(number)}`)
    process.exit(3)
  }
  const body = await response.json()
  for (const repo of body) repos.push({name: repo.name, iso: repo.created_at.slice(0, 10)})
  if (body.length < 100) break
}

const sorted = repos.sort((a, b) => b.iso < a.iso ? -1 : b.iso > a.iso ? 1 : a.name < b.name ? -1 : 1)
const snapshot = {owner: values.owner, kind: values.kind,
  generated: new Date().toISOString(), repos: sorted}
mkdirSync(dirname(out), {recursive: true})
writeFileSync(out, JSON.stringify(snapshot, null, 2) + '\n')
console.log(`wrote ${out}: ${sorted.length} public repos, ${count(sorted, from, to)} created ${from}..${to}`)
