# Beat timeline

Workers: read `prompts/timeline-card.md` first and follow it, with `{{card}}` set to your card name.

## Purpose

Make https://bloodstack.dev/beat/ an interactive timeline of any GitHub
user's public history. A visitor enters a username, drags a time window across
every year, zooms into a bar and reads the commits from that period. The page
is dark, black and red. The poster generator keeps working at `/beat/poster.html`.

## Measured facts (2026-12-31, this machine)

| Fact | Evidence |
|---|---|
| Every year arrives in one keyless request with CORS `*` | `GET github-contributions-api.jogruber.de/v4/Kevin-Mok`: 200, 153,765 bytes, 3,652 days, 3.4 s |
| Years arrive newest first, with ascending dates inside each year | 2026 first, 2017 last |
| `beatcore.parse` cannot read it | Limits are 371 days, 65,536 bytes and consecutive input |
| Long accounts are larger | `octocat` returns 5,844 days |
| Commit search works without a token | `GET api.github.com/search/commits`: 200, CORS `*`, 10 requests per minute, `X-RateLimit-Reset` readable |
| Commit search pages are heavy | 100 commits are 921,044 bytes |
| Blood decodes that page in release WASM | 22.7 ms, memory steady at 3.8 MiB after 20 more calls |
| A long-lived instance does not grow | 10,000 `submit` calls: 45 ms, still 3.8 MiB |
| `beatcore.history` reads the real feed | 16.2 ms, first active day 2017-02-18 |

## Decisions

- **Scope chosen by Kevin:** any GitHub user; the timeline replaces Beat's home page.
- **Layout:** focus and context. The large chart shows the selected window. The strip
  below shows all history and carries the slider.
- **Slider:** two native `<input type="range">` elements over the strip, plus a draggable
  window between them. Native inputs supply touch, keyboard and screen-reader support.
- **Chart:** DOM buttons, at most 158 for day and week grains and one per month beyond that. Text stays sharp and bars
  are focusable. Blood supplies every value, height, color and label. No canvas or chart library.
- **Semantic zoom:** 1 to 92 days show days, 93 to 1,096 show Sunday-based weeks, longer
  windows show calendar months. Edge buckets are clipped to the window.
- **Scales:** chart heights are linear from zero. Strip heights use a square root so quiet
  years stay visible; the strip has no value axis.
- **Commits:** 30 per page, fetched 600 ms after the window settles, cached by URL for the
  session. A new selection aborts the previous request.
- **Two different numbers:** contributions include issues, reviews and private activity that
  the user shows. Commit search covers public default branches. Label them separately and
  never compare them.
- **State:** `#name/YYYY-MM-DD/YYYY-MM-DD`. Dragging replaces the entry. Zooming pushes one,
  so Back zooms out.
- **First view:** the bundled Kevin-Mok snapshot, last 365 days.

Not included: playback, repository filters, issue and review details, sign-in, saved data.

## Prior art

GitHub search on 2026-12-31 found no reusable match. "git history visualization timeline
slider" and two related queries returned nothing. `blm3886/contribution-timeline` and
`rabeeh-ta/the-github-showoff` have no license, so no code is borrowed. Reuse Beat's
`ordinal`, `color`, `login`, `grouped`, `read_bytes` and `copy_to`.

## Design

Reuse the tokens in `web/style.css`: background `#101011`, surface `#1a191a`, border
`#423d3e`, text `#f4f2ee`, muted `#aaa6a3`, action red `#ff4056`, Hack Bold.
Red marks activity, the selected window and the main action. Nothing else is red.

```text
Beat                                       Make a poster   Source
[@ username                                   ] [Explore]
2,779 contributions
28 active days · busiest DEC 28, 2026 with 344
|        focus chart: 320 px, 220 px on phones              |
[from date] [to date]            [30 days] [1 year] [Year v]
|  strip: 88 px, all history, window between two handles    |
2017  2018  2019  2020  2021  2022  2023  2024  2025  2026
2,143 public commits
DEC 31, 2026
13:10  feat: publish the Beat film...      blood-stack/bloodstack
[Show more]
```

- Widths 390, 768, 1280 and 1440 have no horizontal page scroll. Controls are at least 44 px high.
- Unselected strip areas are dimmed to 35% opacity.
- Bar height changes take 160 ms. `prefers-reduced-motion: reduce` removes the transition.
- Hovering or focusing a bar puts its label in `#readout`, a fixed-height line above the chart.

## Contract

### Already committed with this plan

- `core/history.blood`: `History { first: u64, counts: Vec<u32> }`, `date(day: u64) -> Date`,
  `history(input: str, today: str) -> History fails { InvalidCalendar }`.
  `first` is a day ordinal. `counts[i]` belongs to day `first + i`. Days after `today`
  and leading idle days are dropped.
- `assets/timeline.json`: the full Kevin-Mok feed. `assets/commits.json`: 30 public search
  results reduced to the fields Blood reads.

### Core

```blood
// core/timeline.blood. Indexes are offsets into counts. `to` is inclusive.
@derive(Copy)
pub struct Bar { pub from: u64, pub to: u64, pub total: u64, pub height: u32, pub color: u32 }
pub struct Selection {
    pub from: u64, pub to: u64, pub total: u64, pub active: u64
    pub best: u64, pub best_count: u64, pub grain: str, pub bars: Vec<Bar>
}
pub fn iso(day: u64) -> str       // "2026-12-31"
pub fn pretty(day: u64) -> str    // "DEC 31, 2026"
pub fn select(h: History, from: u64, to: u64) -> Selection
pub fn overview(h: History) -> str
```

- `select` swaps reversed bounds and clamps both to the last index. Empty history returns zeros and no bars.
- `grain` is `day`, `week` or `month`. `best` is the index of the first day with the highest count.
- `height` is `total * 1000 / peak`, at least 20 when total is above zero, otherwise 0. `peak` is the largest bar.
- `color` is `color(total, peak)`.
- `overview` returns SVG path data in a `max(1, n-1)` by 100 view box. Each 7-day bucket from
  index 0 is `M{x} 100V{y}H{x2}V100Z`, where `x2 = min(n-1, x+7)` and
  `y = 100 - max(2, round(100 * sqrt(total / peak)))`. Skip empty buckets.

```blood
// core/commits.blood
pub struct Commit { pub sha: str, pub title: str, pub repo: str, pub url: str, pub day: str, pub time: str }
pub struct Commits { pub total: u64, pub items: Vec<Commit> }
pub fn commits(input: str) -> Commits fails { InvalidCalendar }
```

- Input limit is 4,194,304 bytes. `sha` has 7 characters. `title` is the first message line,
  cut to 120 characters on a UTF-8 boundary. `day` uses the `pretty` form. `time` is `HH:MM` as written by the author.
- Skip an item whose `html_url` does not start with `https://github.com/`.
- The needed decoder shapes were proven: `Search { total_count, items }`,
  `Item { sha, html_url, commit, repository }`, `Detail { message, author }`,
  `Author { date }`, `Repository { full_name }`, each with `@derive(std.Json)`.

### WASM exports (`app/timeline.blood`)

All integers are `u32`. Each export writes JSON to `view` (capacity 262,144 bytes) and returns its length.

| Export | Arguments | JSON |
|---|---|---|
| `timeline_open` | `input, size, view` | `{url, name, message}` |
| `timeline_load` | `body, length, code, today, days, view` | `{message, days, first, path, years:[{year, from, to}]}` |
| `timeline_select` | `days, n, first, from, to, view` | `{from, to, start, end, headline, detail, grain, bars:[{from, to, height, color, label}]}` |
| `timeline_search` | `input, size, start, end, page, view` | `{url}`; `start` and `end` are day ordinals |
| `timeline_commits` | `body, length, code, wait, view` | `{message, total, headline, items:[{sha, title, repo, url, day, time}]}` |

- `today` points to 10 ASCII bytes. `days` points to 8,036 `u32` slots owned by the host.
- `timeline_open` uses the existing `login`. Its URL is `https://github-contributions-api.jogruber.de/v4/NAME`
  without a query. An invalid name returns an empty URL and `Enter a valid GitHub username.`
- `years` is newest first. `from` and `to` are clamped indexes. `start` and `end` are ISO dates.
- `headline` is `2,779 contributions`. Use `1 contribution` for one.
- `detail` is `28 active days · busiest DEC 28, 2026 with 344`. With no activity it is `No contributions in this period`.
- Bar labels are `DEC 28, 2026 · 344 contributions`, or `DEC 27, 2026 to DEC 31, 2026 · 1,331 contributions`.
- Search URL: `https://api.github.com/search/commits?q=author:NAME+author-date:START..END&sort=author-date&order=desc&per_page=30&page=PAGE`.
- Commit `headline` is `2,143 public commits`, `1 public commit` or `No public commits in this period`.
- Success has an empty `message`. Load messages reuse the 404, 429, other-status and invalid-data
  text from `finish` in `app/state.blood`. No activity returns `No public contributions yet.`
- Commit messages: 403 or 429 `GitHub's search limit is reached. Try again in WAIT seconds.`;
  422 `Commit search is unavailable for this account.`; anything else `Could not load commits. Try again.`

### DOM ids (`web/index.html`)

`form` with one input and one button; `#status` (`role="status"`); `#headline` (`h2`); `#detail`; `#readout`;
`#chart` (`role="group"`); `#start` and `#end` (date inputs); `#month` and `#last` (buttons);
`#year` (`select`, first option `All years`, value `all`); `#strip` holding `#overview` (`svg` with one `path`),
`#window`, `#from` and `#to` (range inputs); `#years`; `#commits-title` (`h2`); `#commits`;
`#commits-status` (`role="status"`); `#more` (button); `#poster-link` (link to `./poster.html`).

### Expected values from `assets/timeline.json`

Computed in Python, independently of Blood. The history has 3,604 days, starts at ordinal
736378 (2017-02-18) and totals 9,733.

| Window | Indexes | Total | Active | Grain | Bars | Largest bar |
|---|---|---:|---:|---|---:|---:|
| All | 0..3603 | 9,733 | 1,112 | month | 119 | 2,779 |
| Last 365 days | 3239..3603 | 5,691 | 267 | week | 53 | 1,331 |
| 2018 | 317..681 | 1,056 | 155 | week | 53 | 152 |
| December 2026 | 3573..3603 | 2,779 | 28 | day | 31 | 344 |
| 2026-12-31 | 3603..3603 | 29 | 1 | day | 1 | 29 |

The busiest day is 2026-12-28 with 344, except 2018-12-03 with 68 in 2018 and the single day itself.

## Shards

| Wave | Card | Owned files | Depends on |
|---|---|---|---|
| 1 | `range-core` | `core/timeline.blood`, `core/timeline_tests.blood` | none |
| 1 | `commits-core` | `core/commits.blood`, `core/commits_tests.blood` | none |
| 1 | `poster-page` | `web/poster.html`, `web/host.js`, `scripts/chrome.cjs` | none |
| 1 | `timeline-page` | `web/index.html`, `web/timeline.css` | none |
| 2 | `timeline-abi` | `app/timeline.blood`, `app/timeline_tests.blood`, `scripts/timeline.mjs`, `package.json` | `range-core`, `commits-core` |
| 3 | `timeline-host` | `web/timeline.js`, `web/timeline.css`, `scripts/timeline.cjs`, `scripts/build.mjs`, `.gitignore` | `timeline-abi`, `timeline-page`, `poster-page` |
| 4 | `release-files` | `scripts/publish.mjs`, `README.md`, `docs/smoke-tests.md`, `web/timeline.png` | `timeline-host` |
| 5 | `site-entry` | Bloodstack files, see card | `release-files`, Kevin's approval |

Wave 1 cards may run at the same time, each in `.worktrees/CARD` on branch `timeline/CARD`.
Add `.worktrees/` to `.git/info/exclude` first. `commits-core` needs `pretty`, so it formats
the day from `label` in `core/calendar.blood`, which returns the same text. The orchestrator
reruns each done-check, reads the diff and merges before the next wave. Only the orchestrator
resolves conflicts in this plan's checkboxes.

Launch any card from its checkout. The model is the `plan` default, `opendesign/deepseek-v4.1-flash-eco`:

```sh
opencode run -m 'opendesign/deepseek-v4.1-flash-eco' "Read prompts/timeline-card.md and follow it with card=CARD."
```

`opencode models` lists that model and `opencode run --help` lists `-m`. No worker has been launched.

## Cards

### range-core

- [x] **Goal:** any window returns correct totals and bars.
- **Evidence:** `blood check && blood lint && blood test --release core/timeline_tests.blood` printed `passed=6 failed=0`, and the full `blood test --release` printed `passed=25 failed=0`. A Python replica of `select` and `overview` reproduced all five rows of "Expected values", including 119 month bars, 53 week bars and the 344 peak.
- **Launch value:** `card=range-core`
- **Read:** `core/history.blood`, `core/calendar.blood`, `core/palette.blood`.
- **Steps:** Write `iso` and `pretty` from `date`. In `select`, walk the days once and start a new
  bar when the key changes: day index, `day - day % 7` (Sunday is 0), or `year * 12 + month`.
  Fill heights and colors after the largest bar is known.
- **RED:** tests named `reversed and oversized bounds are clamped`, `weeks start on Sunday and clip at the edges`,
  `months clip at the edges`, `ninety-two days stay daily and ninety-three become weekly`,
  `an empty history has no bars`, `the overview skips idle weeks`. They fail on the missing `select`.
- **Done-check:** `blood check && blood lint && blood test --release core/timeline_tests.blood` ends with `passed=6 failed=0`.
- **Commit:** `feat: select and bucket any window of contribution history`

### commits-core

- [x] **Goal:** a GitHub search response becomes safe, short rows.
- **Evidence:** `blood check && blood lint && blood test --release core/commits_tests.blood` printed `passed=4 failed=0`, and the full `blood test --release` printed `passed=29 failed=0`. An inline copy of the first item in `assets/commits.json` decodes to `bf74a0f`, `DEC 31, 2026`, `13:10`; a 4,195,328-byte body is rejected.
- **Launch value:** `card=commits-core`
- **Read:** `core/calendar.blood`, `assets/commits.json` (first item only).
- **RED:** tests named `a multiline message keeps its first line`, `a long title is cut on a character boundary`,
  `foreign links are skipped`, `malformed and oversized responses are rejected`. They fail on the missing `commits`.
- **Done-check:** `blood check && blood lint && blood test --release core/commits_tests.blood` ends with `passed=4 failed=0`.
- **Commit:** `feat: read public commit search results`

### poster-page

- [x] **Goal:** the poster generator works unchanged at `poster.html`.
- **Evidence:** the changed `scripts/chrome.cjs` failed with `404 !== 200` before
  `poster.html` existed, then printed `PASS MP4` and two `identical bytes` lines
  at 390 and 1280 px with exit 0. `?u=octocat` filled the field without a submit.
- **Launch value:** `card=poster-page`
- **Steps:** Copy `web/index.html` to `web/poster.html`; leave `index.html` alone. Set its canonical and
  `og:url` to `https://bloodstack.dev/beat/poster.html`. Add a `Timeline` link to `./` in the header.
  In `host.js`, fill the username from `new URLSearchParams(location.search).get('u')` when present; do not submit.
  In `chrome.cjs`, open `new URL('poster.html', process.argv[2])` and assert that `?u=octocat` fills the field.
- **RED:** the changed `chrome.cjs` fails because `poster.html` returns 404.
- **Done-check:** with `pnpm dev` running at URL,
  `NODE_PATH=$(dirname "$(ls -d ~/coding/*/node_modules/playwright-core | head -1)") node scripts/chrome.cjs URL/` exits 0 and prints
  `PASS MP4` and two `identical bytes` lines. This existing check calls the live contribution API.
- **Commit:** `feat: give the poster generator its own page`

### timeline-page

- [x] **Goal:** static markup and styles match Design at all four widths.
- **Evidence:** the done-check printed `MISSING
  status,headline,detail,readout,chart,start,end,month,last,year,strip,overview,window,from,to,years,commits-title,commits,commits-status,more,poster-link`
  and exited 1 before the edit, then printed `PASS 21 ids` and exited 0, with all 21 ids unique.
  A throwaway Chrome pass at 390, 768, 1280 and 1440 measured no horizontal page scroll, a 220 px
  chart on phones and 320 px above, an 88 px strip, a 26 px readout, and every control at least 44 px
  high and inside the viewport. `pnpm test` exited 0 with `passed=29 failed=0`, and the rebuild left
  `web/beat.wasm` unchanged.
- **Launch value:** `card=timeline-page`
- **Read:** `web/style.css`, `web/index.html`.
- **Steps:** Replace `web/index.html`. Load `style.css`, then `timeline.css`, then module `timeline.js`.
  Title `Beat · GitHub timeline`; `og:image` is `https://bloodstack.dev/beat/timeline.png` at 1200 × 630.
  Label `#from` `Start of period` and `#to` `End of period`. Keep a `noscript` message.
  `style.css` styles bare `section`, `footer`, `form` and `button`; override them only in `timeline.css`.
  Stack both range inputs over `#strip` with this rule, repeated for `::-moz-range-thumb`:

```css
#strip { position: relative; height: 88px; margin-inline: 14px; touch-action: pan-y }
#strip input { position: absolute; inset: 0 -14px; width: calc(100% + 28px); height: 100%; margin: 0;
  appearance: none; background: none; pointer-events: none }
#strip input::-webkit-slider-thumb { appearance: none; pointer-events: auto; width: 28px; height: 88px;
  cursor: ew-resize; border: 0; background: linear-gradient(#ff4056, #ff4056) center / 4px 100% no-repeat }
#strip input:focus-visible::-webkit-slider-thumb { outline: 2px solid #f4f2ee }
#window { position: absolute; inset-block: 0; cursor: grab; border-block: 2px solid #ff4056; touch-action: none }
```

- **RED:** run the done-check before editing; it exits 1 and lists the missing ids.
- **Done-check:**

```sh
node -e "const h=require('fs').readFileSync('web/index.html','utf8');const m='status headline detail readout chart start end month last year strip overview window from to years commits-title commits commits-status more poster-link'.split(' ').filter(i=>h.split('id=\"'+i+'\"').length!==2);console.log(m.length?'MISSING '+m:'PASS 21 ids');process.exit(m.length?1:0)"
```

- **Commit:** `feat: lay out the contribution timeline`

### timeline-abi

- [x] **Goal:** the browser can open, select and list commits through five exports.
- **Evidence:** `blood check` printed `ok: check`, `blood lint` printed `ok: 0 lint findings`,
  and `blood test --release` printed `executed=34 passed=34 failed=0`. `pnpm test` exited 0 and ended
  with `PASS timeline 3,604 days, 5 windows, 30 commits, errors, speed and memory`. A separate probe
  measured a 0.202 ms median over 2,000 full-range selects, a 13.4 ms worst call and 0 bytes of
  buffer growth.
- **Launch value:** `card=timeline-abi`
- **Read:** `app/abi.blood`, `app/state.blood`, `app/text.blood`, `web/bridge.js`, `scripts/verify.mjs`.
- **Steps:** Keep each export a thin wrapper around a private function that returns a `@derive(std.Json)` view.
  Read `days` with `std.ffi.MutPtr.from_raw<u32>`; reject `n` above 8,036. `scripts/timeline.mjs` loads
  `web/beat.wasm`, allocates its buffers once and asserts every row of "Expected values", the three commit
  errors, 30 commit items with total 2,143, and the search URL for December 2026. It then calls
  `timeline_select` on the full range 2,000 times, asserts a median of at most 4 ms and memory growth
  of at most 1 MiB. Append `&& node scripts/timeline.mjs` to the `test` script.
- **RED:** `node scripts/timeline.mjs` fails because `timeline_open` is not a function.
- **Done-check:** `pnpm test` exits 0 and ends with
  `PASS timeline 3,604 days, 5 windows, 30 commits, errors, speed and memory`.
- **If the speed check fails:** report the measured median. Do not raise the limit.
- **Commit:** `feat: expose the timeline to the browser`

### timeline-host

- [x] **Goal:** the slider, zoom, dates, history and commits work with mouse, touch and keyboard.
- **Evidence:** `node scripts/timeline.cjs URL/` exited 0 and ended with `PASS timeline at 390 and 1280`
  after `PASS 390` and `PASS 1280`. It proved the first view (5,691 and 53 bars), 30 commit rows, Home on
  `#from` (9,733 and 119 bars), the December 2026 hash (2,779 and 31 bars), the 2026-12-28 bar click
  (344 and one bar), Back (2,779), a `#window` drag that kept its 1,826 days and its pixel width, coincident
  thumbs that separated when grabbed 10 px past `#strip` with `#from` on top (z 3), a 403 that showed the
  limit message and 0 rows, a commit titled `<img src=x onerror=alert(1)>` that stayed text, a 404 that
  kept the headline, no page errors and no overflow at 390 and 1280. Recorded RED: the same command failed
  with `page.waitForFunction: Timeout 30000ms exceeded` before `web/timeline.js` existed. `pnpm test`
  exited 0 with `executed=34 passed=34 failed=0`, and `node scripts/chrome.cjs URL/` printed `PASS MP4`
  and two `identical bytes` lines. A separate probe measured no overflow and no control under 44 px at
  390, 768, 1280 and 1440 for the sample, all-years and December 2026 windows.
- **Launch value:** `card=timeline-host`
- **Read:** `web/index.html`, `web/timeline.css`, `web/bridge.js`, `scripts/chrome.cjs`.
- **Steps:**
  1. `build.mjs` copies `assets/timeline.json` to `web/timeline.json`. Git-ignore the copy.
  2. Create one WASM instance. Allocate the name, today, days and view buffers once. Allocate each response
     body, then release it with `blood_free(ptr, size)`. Measured: 300 pages stay at 1.9 MiB with
     that call and reach 264.6 MiB without it. Recreate `Uint8Array` views after every call because memory can grow.
  3. `choose(from, to, mode)` calls `timeline_select` and updates the DOM. `mode` is `replace` or `push`.
     Coalesce drag input with `requestAnimationFrame`. Reuse bar buttons instead of rebuilding them.
  4. A thumb stops at the other thumb. When `from` is past the midpoint, give `#from` the higher `z-index`
     so coincident thumbs at the right edge stay reachable. Set `aria-valuetext` on
     `#from` to `start` and on `#to` to `end`.
  5. Dragging `#window` keeps its length and clamps at both ends. Pressing the strip outside it centers it there.
  6. Clicking a bar selects that bar's range with `push`. One bar has `tabindex="0"`; Left, Right, Home and End
     move focus; Enter zooms.
  7. `#month` selects 30 days and `#last` 365, both ending on the last day. `#year` and the date inputs select
     their ranges. Ignore an incomplete date.
  8. Parse the hash on load and on `popstate`. An invalid hash falls back to the bundled example.
  9. Fetch commits 600 ms after the last change with a 15 s timeout. Compute `wait` from `X-RateLimit-Reset`,
     minimum 1. Group rows by day. `#more` is hidden when all results or 1,000 results are shown.
     Commit links open a new tab with `rel="noopener"`.
  10. Use the classes already styled in `timeline.css`: `#chart .bar`, `#commits .day`, `#commits .commit`
     with `time`, `.title` and `.repo`.
  11. Fix three things in `timeline.css`. Replace `overflow: hidden` on `#strip` with
     `clip-path: inset(0 -14px)`, because it cuts the end thumbs from 28 px to 14 px. Give `.controls select`
     the page font. Position each `#years` label at `from / (n - 1)` instead of spacing labels evenly, and
     hide labels that would overlap at 390 px.
  12. A failed username keeps the previous timeline and shows the message. `#poster-link` carries `?u=NAME`.
- **RED:** `scripts/timeline.cjs` fails waiting for `5,691 contributions`.
- **Browser check:** `scripts/timeline.cjs URL [--shot]` uses installed Chrome and `page.route` to answer both APIs
  from `assets/`, so it needs no network. Assert, at 390 and 1280 px: the first view; no page overflow; Home on
  `#from` gives `9,733 contributions`; the December 2026 hash gives `2,779 contributions` and 31 bars; clicking the
  2026-12-28 bar gives `344 contributions`; Back restores 2,779; dragging `#window` keeps its length; coincident
  thumbs at the right edge separate; a thumb at the right edge can be grabbed 10 px outside `#strip`; 30 commit rows; a 403 shows the limit message; a 404 username keeps the old
  headline; a commit titled `<img src=x onerror=alert(1)>` stays text; no page errors. `--shot` writes
  `web/timeline.png` at 1200 × 630.
- **Done-check:** with `pnpm dev` running at URL,
  `NODE_PATH=$(dirname "$(ls -d ~/coding/*/node_modules/playwright-core | head -1)") node scripts/timeline.cjs URL/` exits 0 and ends with
  `PASS timeline at 390 and 1280`. On 2027-01-01 this printed `PASS 390 5,691
  contributions`, `PASS 1280 5,691 contributions`, `PASS timeline at 390 and 1280`
  against `timeline.html`.
- **Commit:** `feat: explore GitHub history with a time slider`

### release-files

- [x] **Goal:** the release list and docs describe the shipped page.
- **Launch value:** `card=release-files`
- **Steps:** Generate `web/timeline.png` with `--shot`. `poster.html` is already listed. Add `timeline.css`, `timeline.js`,
  `timeline.json` and `timeline.png` to `files` in `publish.mjs`. In the README, lead with the timeline, move the
  poster below it, change the asset count from 20 to 26, and state that opening the page contacts GitHub's commit
  search and that entering a name also contacts the contribution API. Explain why contributions and commits differ.
  Add the browser-check behaviors to `docs/smoke-tests.md` as Action and Expected pairs.
- **RED:** the done-check fails on `poster.html`.
- **Done-check:**

```sh
node -e "const f=require('fs'),p=f.readFileSync('scripts/publish.mjs','utf8');for(const n of ['poster.html','timeline.css','timeline.js','timeline.json','timeline.png']){if(!p.includes(\"'\"+n+\"'\")||!f.existsSync('web/'+n)){console.log('MISSING '+n);process.exit(1)}}console.log('PASS release files')"
```

- **Commit:** `docs: introduce the Beat timeline`

### site-entry (ask user: this publishes)

- [x] **Goal:** https://bloodstack.dev/beat/ serves the timeline.
- **Launch value:** `card=site-entry`. Run it in `~/coding/blood/bloodstack` only after Kevin approves.
- **Files:** `plans/prototype/index.html` (Beat entry only), `README.md` (Beat rows only),
  `plans/prototype-checks/beat.test.mjs`, and `plans/prototype/beat/` through the publish script.
- **Protect:** Bloodstack has unrelated uncommitted edits and untracked files. Leave them alone.
- **Steps:** Run `node scripts/publish.mjs` in Beat. Change the entry's copy and link to `Explore a timeline`, keep a
  second link to `/beat/poster.html`, and use `beat/timeline.png` as its image. Keep the project order.
  The orchestrator commits, rebases and pushes, then waits for Vercel.
- **RED:** extend `beat.test.mjs` to require `poster.html` and `timeline.js`; it fails before the copy.
- **Evidence (2027-01-01):** the site now serves the activity page at `/beat/`,
  the slider at `/beat/timeline.html` and the poster at `/beat/poster.html`.
  `node --test plans/prototype-checks/beat.test.mjs plans/prototype-checks/inventory.test.mjs`
  passed 3 of 3, and `node scripts/publish.mjs --verify` matched all 30 files.
- **Done-check:** `node --test plans/prototype-checks/beat.test.mjs plans/prototype-checks/inventory.test.mjs` exits 0.
  After deployment, `node scripts/publish.mjs --verify` in Beat prints `matches all 31 release files`, and
  `~/coding/blood/blink/target/blink https://bloodstack.dev/beat/ --all --audit` shows the new image.
- **Commit:** `feat: open Beat on its GitHub timeline`

## Worker prompt

Saved: `prompts/timeline-card.md`. One template serves every card.

1. **Target:** a new user prompt for a DeepSeek V4.1 Flash coding worker, one card per process, under 50k tokens.
   Expert gap: focus and context, semantic zoom and honest scales. Raw material: the two frozen API responses.
   Method: tests before code, then a real browser. Outside judge: Python-computed totals and intercepted Chrome runs.
2. **Success criteria:** the card's done-check passes and `git show --stat` lists only its files and this plan.
3. **External context:** this plan, the card's files, `tasks/lessons.md`.
4. **Optimized prompt:** see the saved file. Its only variable is `{{card}}`.
5. **Adapter notes:** the prompt is portable. For another model change only the launch command.
6. **Eval set (prepared, not run):** `range-core` as the normal case; `timeline-abi` for a performance limit the worker
   must not relax; `timeline-host` for hostile commit text; an unknown card name, which must stop without edits.
7. **Optimization log:** added frozen fixtures, independent totals and a three-failure stop. Rejected one prompt per card,
   and playback and repository filters as scope growth.
8. **Residual risks:** `timeline-host` is the largest card and the likeliest to need a retry.

## Risks and rollback

- The contribution API is a third-party service. An outage shows its error and keeps the current timeline.
- Ten searches per minute per visitor IP is low. Debouncing and the cache reduce use; the message gives the wait.
- Commit search dates can differ from GitHub's contribution day by time zone. The README says so.
- Existing `/beat/` links now open the timeline. The poster is one click away.
- Roll back by reverting the Bloodstack release commit, then the Beat commits. No data is stored.

## Acceptance

- `pnpm test` and both Chrome checks pass on the integrated branch.
- Kevin opens the printed phone address over Tailscale, drags both handles, zooms into a bar and uses Back.
- Production matches the 31 release files.

## Progress

- [x] Measure both APIs, WASM decoding and memory. Confirm scope with Kevin.
- [x] Commit the fixtures, history loader, plan and prompt.
- [ ] Run waves 1 to 4, one card at a time in this checkout.
  - [x] `range-core`: b108f69. The orchestrator's rerun of the done-check exited 0 with 6 of 6 tests.
  - [x] `commits-core`: 0c34fb6. The orchestrator's rerun of the done-check exited 0 with 4 of 4 tests.
    Accepted: titles are cut at 120 bytes, and the date formatter repeats checks from `core/calendar.blood`.
  - [x] `poster-page`: ba2d90a. The orchestrator's rerun of the done-check exited 0 with `PASS MP4` and two `identical bytes` lines.
  - [x] `timeline-page`: 6b23b03. The orchestrator's rerun printed `PASS 21 ids`. Chrome showed no overflow and
    no control under 44 px at 390, 768, 1280 and 1440 px.
  - [x] `timeline-abi`: 96ca9af. The orchestrator's rerun of `pnpm test` exited 0 with the expected final line.
- [ ] Get approval, then run wave 5.

Starting state: clean `main` at 607dcd1. The loader was written during planning, so its tests have no recorded RED run.
