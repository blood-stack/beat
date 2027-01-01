// Refresh Beat's public activity snapshot without GitHub commit search.
//
// Full mode walks each quarter through GraphQL commitContributionsByRepository,
// then reads every needed repository window through the REST commits endpoint
// (5,000 core requests per hour instead of 10 search requests per minute).
// Local git history is scanned first and fills repos whose local commit count
// already covers GitHub's contribution count.
//
// Default mode refreshes only the last few days, merges them into the snapshot,
// rebuilds web/activity.json, and publishes the changed data files to the
// Bloodstack checkout. The systemd timer runs it every 15 minutes.
//
// Usage:
//   node scripts/refresh-activity.mjs [--author NAME] [--full] [--dry-run]
//        [--no-publish] [--local-roots DIR[,DIR]]
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {parseArgs} from 'node:util'

const {values} = parseArgs({
  options: {
    author: {type: 'string'},
    full: {type: 'boolean', default: false},
    'dry-run': {type: 'boolean', default: false},
    'no-publish': {type: 'boolean', default: false},
    'local-roots': {type: 'string'},
    quiet: {type: 'boolean', default: false},
  },
})

const author = values.author || process.env.BEAT_AUTHOR || 'Kevin-Mok'
const authorMatch = process.env.BEAT_AUTHOR_MATCH || 'kevin-mok.com|Kevin-Mok|Kevin Mok'
const roots = (values['local-roots'] || process.env.BEAT_LOCAL_ROOTS || join(homedir(), 'coding'))
  .split(',').map(value => value.trim()).filter(Boolean)
const snapshotFile = 'assets/commits-all.json'
const stateFile = 'assets/commits-state.json'
const contributionsFile = 'assets/timeline.json'
const bundleFile = 'web/activity.json'
const site = process.env.BLOODSTACK_DIR || join(homedir(), 'coding/blood/bloodstack')
const sitePath = 'plans/prototype/beat'

const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const log = (...parts) => { if (!values.quiet) console.log(...parts) }

let token = process.env.GITHUB_TOKEN || ''
if (!token) {
  try { token = execFileSync('gh', ['auth', 'token'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim() }
  catch { token = '' }
}

const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8'))
  : {author, lastRun: '', repoMap: {}}
const previousSnapshot = existsSync(snapshotFile) ? JSON.parse(readFileSync(snapshotFile, 'utf8')) : null
state.repoMap ||= {}

// Every response waits at least a second so the timer never trips a secondary
// limit. A 403 or 429 backs off until the reset header says it is safe.
let blocked = 0
async function request(url, {graphql = false, body = null} = {}) {
  if (!token) throw Error('No GitHub token available')
  for (let attempt = 0; attempt < 6; attempt++) {
    await sleep(1000)
    const response = await fetch(url, {
      method: graphql ? 'POST' : 'GET',
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'content-type': 'application/json',
        'user-agent': 'beat-activity-refresh',
      },
      body: graphql ? JSON.stringify(body) : null,
    })
    if (response.ok) return await response.json()
    if (response.status === 401 || response.status === 404) {
      const message = await response.text()
      throw Error(`GitHub ${response.status}: ${message.slice(0, 120)}`)
    }
    if (response.status === 403 || response.status === 429) {
      const wait = Math.max(Number(response.headers.get('retry-after') || 0),
        Number(response.headers.get('x-ratelimit-reset') || 0) - Date.now() / 1000,
        30 + blocked++ * 60)
      log(`  GitHub ${response.status}; waiting ${Math.round(wait)}s`)
      await sleep(wait * 1000)
      continue
    }
    const message = await response.text()
    throw Error(`GitHub ${response.status}: ${message.slice(0, 200)}`)
  }
  throw Error('GitHub stayed unavailable after 6 attempts')
}

// One day is one calendar day in the commit's own offset, matching the feed.
function pad(value) { return String(value).padStart(2, '0') }
function isoDay(text) { return text.slice(0, 10) }
function title(message) {
  const first = String(message || '').split(/\r?\n/)[0]
  return first.length > 120 ? first.slice(0, 120) : first
}

function remoteRepo(url) {
  const ssh = url.match(/github\.com:([^/]+)\/(.+?)(?:\.git)?$/)
  const https = url.match(/github\.com\/([^/]+)\/(.+?)(?:\.git)?$/)
  const match = ssh || https
  return match ? `${match[1]}/${match[2]}` : ''
}

// Public names only: a private repository must never appear on the site, even
// though the contributions calendar may count its activity.
async function repoInfo(name) {
  const cached = state.repoMap[name]
  if (cached && typeof cached === 'object') return cached
  if (cached && typeof cached === 'string') {
    state.repoMap[name] = {full_name: cached, private: false}
    return state.repoMap[name]
  }
  try {
    const repo = await request(`https://api.github.com/repos/${name}`)
    const info = {full_name: repo.full_name, private: Boolean(repo.private), fork: Boolean(repo.fork)}
    state.repoMap[name] = info
    state.repoMap[repo.full_name] = info
    return info
  } catch {
    return {full_name: name, private: false, fork: false}
  }
}

// The local checkout already knows every commit it holds. Read all branches in
// every clone under the root, map the remote to its canonical GitHub name and
// keep commits whose author looks like the account.
const localItems = new Map()
const localByRepoYear = new Map()
async function localScan(since) {
  if (!existsSync(roots[0])) return
  const gitDirs = []
  for (const root of roots) {
    try {
      gitDirs.push(...execFileSync('find', [root, '-maxdepth', '3', '-name', '.git', '-type', 'd'],
        {encoding: 'utf8'}).trim().split('\n').filter(Boolean))
    } catch { /* a missing root contributes nothing */ }
  }
  let repos = 0
  for (const gitDir of gitDirs) {
    const cwd = gitDir.replace(/\/\.git$/, '')
    // The site checkout is where this script commits refreshed data; reading it
    // back would create a new self-authored commit every run.
    if (cwd === site) continue
    let remote = ''
    try { remote = execFileSync('git', ['-C', cwd, 'config', '--get', 'remote.origin.url'], {encoding: 'utf8'}).trim() }
    catch { continue }
    if (!remote.includes('github.com')) continue
    const raw = remoteRepo(remote)
    if (!raw) continue
    const info = await repoInfo(raw)
    if (info.private) continue
    const repo = info.full_name
    const logArgs = ['-C', cwd, 'log', '--all', '--format=%H%x1f%an%x1f%ae%x1f%aI%x1f%s']
    if (since) logArgs.push(`--since=${since}`)
    let text = ''
    try { text = execFileSync('git', logArgs, {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024}) }
    catch { continue }
    const pattern = new RegExp(authorMatch, 'i')
    for (const line of text.split('\n')) {
      if (!line) continue
      const [sha, name, email, date, ...rest] = line.split('\x1f')
      if (!date || !pattern.test(`${name} <${email}>`)) continue
      const at = isoDay(date)
      localItems.set(sha.slice(0, 7), {sha: sha.slice(0, 7), repo, url: `https://github.com/${repo}/commit/${sha}`,
        title: title(rest.join('\x1f')), iso: at, time: date.slice(11, 16)})
      const key = `${repo}|${at.slice(0, 4)}`
      localByRepoYear.set(key, (localByRepoYear.get(key) || 0) + 1)
    }
    repos++
  }
  log(`local git: ${repos} repositories, ${localItems.size} commits${since ? ` since ${since}` : ''}`)
}

async function githubWindow(from, to) {
  if (!token) return []
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!) {
    user(login:$login) {
      contributionsCollection(from:$from,to:$to) {
        commitContributionsByRepository(maxRepositories:100) {
          repository { nameWithOwner isPrivate }
          contributions { totalCount }
        }
      }
    }
  }`
  const data = await request('https://api.github.com/graphql', {graphql: true, body: {
    query, variables: {login: author, from, to},
  }})
  if (data.errors) throw Error(data.errors[0].message)
  const repos = data.data.user.contributionsCollection.commitContributionsByRepository
  if (process.env.BEAT_DEBUG) {
    log(`  graphql ${from.slice(0, 10)}..${to.slice(0, 10)}: ${repos.length} repos,`,
      repos.reduce((sum, entry) => sum + entry.contributions.totalCount, 0), 'contributions')
  }
  return repos
}

async function restWindow(repo, from, to) {
  const items = []
  for (let page = 1; page <= 20; page++) {
    const url = `https://api.github.com/repos/${repo}/commits?author=${author}`
      + `&since=${from}&until=${to}&per_page=100&page=${page}`
    const pageItems = await request(url)
    for (const item of pageItems) {
      const at = isoDay(item.commit.author.date)
      items.push({sha: item.sha.slice(0, 7), repo, url: item.html_url,
        title: title(item.commit.message), iso: at, time: item.commit.author.date.slice(11, 16)})
    }
    if (pageItems.length < 100) break
  }
  return items
}

// Fetch only repo windows whose local commit count does not already cover
// GitHub's contribution count.
async function fillGithub(windows) {
  let fetched = 0
  let skipped = 0
  for (const {from, to, repos} of windows) {
    for (const entry of repos) {
      if (entry.repository.isPrivate) continue
      const repo = entry.repository.nameWithOwner
      const want = entry.contributions.totalCount
      const key = `${repo}|${from.slice(0, 4)}`
      const have = localByRepoYear.get(key) || 0
      if (have >= want) { skipped++; continue }
      const items = await restWindow(repo, from, to)
      if (process.env.BEAT_DEBUG) log(`    rest ${repo} ${from.slice(0, 10)}: ${items.length} of ${want} (local ${have})`)
      fetched += items.length
      for (const item of items) merged.set(item.sha, item)
    }
  }
  log(`github: fetched ${fetched} commits, skipped ${skipped} repo windows covered locally`)
}

if (values['dry-run']) {
  const previous = existsSync(snapshotFile) ? JSON.parse(readFileSync(snapshotFile, 'utf8')) : {items: []}
  console.log(JSON.stringify({author, mode: values.full ? 'full' : 'incremental', token: Boolean(token),
    roots, snapshot: previous.items?.length || 0, lastRun: state.lastRun || null}, null, 2))
  process.exit(0)
}

const merged = new Map(localItems)
if (values.full) {
  await localScan('')
  for (const [sha, item] of localItems) merged.set(sha, item)
  const yearSource = existsSync(contributionsFile) ? contributionsFile
    : existsSync('assets/timeline-test.json') ? 'assets/timeline-test.json' : ''
  const contributions = yearSource ? JSON.parse(readFileSync(yearSource, 'utf8')).contributions : []
  // The contributions API lists years newest first; the last entry is oldest.
  const firstYear = contributions.length ? Number(contributions[contributions.length - 1].date.slice(0, 4)) : new Date().getUTCFullYear()
  const now = new Date()
  const windows = []
  for (let year = firstYear; year <= now.getUTCFullYear(); year++) {
    for (let quarter = 0; quarter < 4; quarter++) {
      const startMonth = pad(quarter * 3 + 1)
      const endMonth = quarter === 3 ? '12' : pad(quarter * 3 + 3)
      const from = `${year}-${startMonth}-01T00:00:00Z`
      const endDay = new Date(Date.UTC(year, quarter * 3 + 3, 0)).getUTCDate()
      const windowEnd = `${year}-${endMonth}-${pad(endDay)}T23:59:59Z`
      const to = new Date(windowEnd) > now ? now.toISOString() : windowEnd
      if (new Date(from) > now) continue
      const repos = await githubWindow(from, to)
      if (repos.length) windows.push({from, to, repos})
    }
  }
  await fillGithub(windows)
} else {
  const since = state.lastRun ? new Date(Date.parse(state.lastRun) - 2 * 86400000).toISOString() : null
  if (!since) {
    throw Error('No previous run; start with --full once')
  }
  await localScan(isoDay(since))
  if (token) {
    const from = since
    const to = new Date().toISOString()
    const repos = await githubWindow(from, to)
    if (repos.length) await fillGithub([{from, to, repos}])
  }
}

// Merge new local and GitHub commits into the existing snapshot.
if (!values.full && previousSnapshot) {
  for (const item of previousSnapshot.items) if (!merged.has(item.sha)) merged.set(item.sha, item)
}
if (!values.full) {
  // localScan already ran; build the merged view from local items too.
  for (const [sha, item] of localItems) merged.set(sha, item)
}

const items = [...merged.values()]
  .filter(item => !(item.repo === 'blood-stack/bloodstack'
    && item.title.startsWith('chore(beat): refresh activity data')))
  .sort((a, b) => a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : a.sha < b.sha ? 1 : -1)

async function fetchContributions() {
  const response = await fetch(`https://github-contributions-api.jogruber.de/v4/${author}`, {
    signal: AbortSignal.timeout(20000), credentials: 'omit',
  })
  if (!response.ok) throw Error(`Contributions API ${response.status}`)
  return await response.text()
}

const dry = values['dry-run']
log(`${dry ? 'DRY RUN ' : ''}${author}: ${items.length} commits in memory`)

if (!dry) {
  // One keyless request keeps the calendar in step with the commit snapshot.
  try {
    const feed = await fetchContributions()
    if (!existsSync(contributionsFile) || readFileSync(contributionsFile, 'utf8') !== feed) {
      writeFileSync(contributionsFile, feed)
      log('updated contributions feed')
    }
  } catch (error) {
    log(`contributions feed unchanged: ${error.message}`)
  }
  // Keep the previous timestamp when nothing changed, so the published bundle
  // stays byte-identical and the timer does not push an empty data commit.
  const unchanged = previousSnapshot && previousSnapshot.items.length === items.length
    && previousSnapshot.items.every((item, index) => item.sha === items[index].sha)
  writeFileSync(snapshotFile, JSON.stringify({
    author,
    generated: unchanged ? previousSnapshot.generated : new Date().toISOString(),
    total: items.length,
    items,
  }, null, 1))
  // Creation dates age like commits do: a new public repository changes the
  // count the activity page and the film report, so refresh that snapshot too.
  try {
    execFileSync(process.execPath, ['scripts/repo-created.mjs'], {stdio: 'inherit'})
  } catch (error) {
    log(`repository creation snapshot unchanged: ${String(error.message).split('\n')[0]}`)
  }
  execFileSync(process.execPath, ['scripts/activity-data.mjs'], {stdio: 'inherit'})
  state.author = author
  state.lastRun = new Date().toISOString()
  writeFileSync(stateFile, JSON.stringify(state, null, 1))
  log(`wrote ${snapshotFile} (${items.length} commits) and ${bundleFile}`)
}

// Copy the two changed data files into the published site and push only when
// their bytes changed. A missing token or missing checkout leaves local data
// refreshed and reports the skip.
async function publish() {
  if (values['no-publish'] || dry) return
  if (!existsSync(`${site}/${sitePath}`) || !existsSync(`${site}/.git`)) {
    log('site checkout missing; data stayed local')
    return
  }
  const files = [[bundleFile, 'activity.json'], [contributionsFile, 'timeline.json']]
  let changed = false
  for (const [from, name] of files) {
    const target = `${site}/${sitePath}/${name}`
    const bytes = readFileSync(from)
    const before = existsSync(target) ? readFileSync(target) : null
    if (!before || !before.equals(bytes)) { writeFileSync(target, bytes); changed = true }
  }
  if (!changed) { log('site data already current'); return }
  const path = `${sitePath}/activity.json`
  try {
    execFileSync('git', ['-C', site, 'add', path, `${sitePath}/timeline.json`])
    if (!execFileSync('git', ['-C', site, 'status', '--porcelain', '--', sitePath], {encoding: 'utf8'}).trim()) {
      log('site data unchanged after add')
      return
    }
    execFileSync('git', ['-C', site, 'commit', '-q', '-m', 'chore(beat): refresh activity data'])
    execFileSync('git', ['-C', site, 'fetch', 'origin'], {stdio: 'ignore'})
    try {
      execFileSync('git', ['-C', site, 'merge', 'origin/main', '--no-edit'], {stdio: 'ignore'})
    } catch {
      execFileSync('git', ['-C', site, 'merge', '--abort'], {stdio: 'ignore'})
      log('site has unrelated merge conflicts; local commit left unpublished')
      return
    }
    execFileSync('git', ['-C', site, 'push', 'origin', 'HEAD:main'], {stdio: 'ignore'})
    log('published refreshed activity data')
  } catch (error) {
    log(`site publish skipped: ${String(error.message).split('\n')[0]}`)
  }
}

await publish()
if (!dry) assert(items.length > 0, 'snapshot is empty')
