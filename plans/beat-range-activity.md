# Beat date-range poster and GitHub-style activity page

## Purpose

Ship three user-facing changes to https://bloodstack.dev/beat/:

1. The poster generator accepts any public date range, not just the last 365 days.
2. The generated 1920 × 1080 poster zooms the contribution heatmap to that range:
   larger cells, month labels and weekday labels for short spans.
3. `/beat/` becomes an interactive black-and-red GitHub "Contribution activity"
   page: year picker, contribution calendar, date-grouped commit feed with
   repository counts and bars. The existing slider timeline moves to
   `/beat/timeline.html`; the poster generator stays at `/beat/poster.html`.

Measured facts and earlier contracts live in [timeline.md](timeline.md) and
[beat.md](beat.md).

## Decisions

- **Range source:** fetch the full contribution feed (`/v4/NAME`, no year
  query) from the GitHub Contributions API. It is 153,765 bytes for
  Kevin-Mok with 3,604 days; `beatcore.history` already accepts 524,288 bytes
  and 8,036 days.
- **Poster page:** date inputs with `Last 30 days`, `Last 90 days`, `1 year`
  presets. Invalid or reversed dates clamp to the loaded history; a range with
  no history days says so and never renders a partial poster.
- **Heatmap zoom:** cells are square and bottom-aligned at y = 912.
  `step = min(1720 / columns, 74)` and columns = `(offset + days + 6) / 7`.
  A full year keeps the current 32 px cells; a month reaches 74 px. The grid is
  centred, gets month labels above it and MON/WED/FRI labels beside it when
  `step >= 16`.
- **Activity heatmap:** one 53-week calendar for the selected year, following
  GitHub's layout (Sunday top row, month labels on first week). Cells are
  buttons; clicking a day selects that day, a month label selects that month.
- **Activity feed:** 30-day default range ending on the latest loaded day.
  GitHub commit search supplies public commits for the range at
  `per_page=100`, up to 10 pages (1,000 commits, the search result cap).
  Group by day, count repositories, width each bar by that day's peak.
  Contributions and public commits stay labelled separately.
- **One API budget:** GitHub allows about 10 commit-search requests per minute.
  A full-year selection can exhaust it; the page reports the reset wait instead
  of retrying.
- **No invented events:** repository-creation events from the GitHub profile
  feed cannot be derived from commit search, so activity groups contain commits
  only.
- **State:** `#NAME/YYYY-MM-DD/YYYY-MM-DD` for both interactive pages. The
  activity page additionally keeps the calendar year in the year picker;
  [beat-rolling-365.md](beat-rolling-365.md) makes its default calendar the
  last 365 loaded days with `Last 365 days` as a picker option.
- **Naming:** `index.html` becomes the activity page, `timeline.html` the
  slider. `timeline.css`/`timeline.js` stay with the slider; `activity.css`/
  `activity.js` are new.

## Contract

### `beatcore` (core)

- `pub fn spread(h: History, start: u64, end: u64) -> Calendar fails { InvalidCalendar }`
  slices the day ordinals `start` and `end` inclusive. `counts` are the days in
  that slice, `offset` is `start % 7`, `total` and `peak` come from the slice,
  and `range` is `JAN 1, 2026 - MAR 31, 2026`. Reject reversed bounds, days
  outside `[h.first, h.first + len)`, and spans over 8,036 days.
- `beatcore.parse` and `beatcore.Calendar` keep their existing single-year
  behaviour for the legacy sample tests.

### `beat` (app)

- `begin(input, start, end) -> View` and `finish(input, status, body, start, end, font)
  -> ResultView`. `start` and `end` are ISO strings; the URL is
  `https://github-contributions-api.jogruber.de/v4/NAME`.
- `submit(input, size, start, start_size, end, end_size, view) -> u32`
- `receive(input, size, code, body, length, start, start_size, end, end_size,
  font, font_size, view, output) -> u32`
- `timeline_calendar(days, n, first, from, to, view) -> u32` returns
  `{message, year, offset, total, active, peak, cells:[{count, color, label}],
  months:[{label, column}]}` for a year slice of the loaded history.
- `timeline_search(...)` gains a `per_page` argument (30 for the slider, 100 for
  activity).

### `web`

- `poster.html` ids: `#start`, `#end`, `#day30`, `#day90`, `#year1`, `#status`,
  `#poster`, `#download`, `#movie`, `#play`, `#highlight`, `#copy`, textarea.
- Activity ids: `form`, `#status`, `#year`, `#summary`, `#calendar`, `#legend`,
  `#start`, `#end`, `#activity`, `#activity-status`, `#range-label`, `#note`.

## Work

### 1. Merge and split pages

- [x] Fast-forward `bloodstack-film` onto local `main` so `web/timeline.js`,
      `scripts/timeline.cjs`, `scripts/build.mjs` and `plans/timeline.md` arrive.
- [x] Rename `web/index.html` to `web/timeline.html`; update its canonical URL,
      title, nav links and script path.
- [x] Keep `web/index.html` as the new activity page.
- [x] Update `web/poster.html` and `web/timeline.html` nav links.
- [x] `scripts/build.mjs` copies `assets/timeline.json` to `web/timeline.json`.
- [x] `scripts/publish.mjs` lists `timeline.html`, `timeline.css`, `timeline.js`,
      `timeline.json`, `activity.css`, `activity.js`, `activity.png`.

### 2. Range poster

- [x] RED: `core/history_tests.blood` gains `spread` cases; `blood test
      --release core/history_tests.blood` fails on the missing function.
- [x] Implement `spread`; tests pass.
- [x] RED: `app/timeline_tests.blood` poster-range tests and
      `app/poster_tests.blood` zoom geometry fail against the old signatures.
- [x] Rewrite `app/state.blood`, `app/abi.blood`, `app/poster.blood`,
      `app/raster.blood`: range arguments, adaptive heatmap, labels.
- [x] Update `web/bridge.js`, `web/host.js`, `web/poster.html`.
- [x] Update `scripts/verify.mjs`, `scripts/chrome.cjs`; regenerate
      `web/example.png` with `node scripts/verify.mjs --example`, then
      `node scripts/movie.mjs` for `web/example.mp4`.

### 3. Activity page

- [x] RED: `app/timeline_tests.blood` calendar and per-page tests fail.
- [x] Implement `timeline_calendar` and the `per_page` argument.
- [x] `web/index.html`, `web/activity.css`, `web/activity.js`: black/red
      GitHub-style calendar, year picker, range controls, day/repo feed.
- [x] `scripts/activity.cjs`: route both APIs from `assets/`, assert the 2026
      calendar, a day click, a month click, repository counts, a 403 message,
      hostile commit text, no page errors, and no horizontal overflow at 390 and
      1280 px. `--shot` writes `web/activity.png`.
- [x] Add `node scripts/activity.cjs` coverage to `pnpm test` where possible
      (it needs a running server, so it stays a manual check documented in
      `docs/smoke-tests.md`).

### 4. Docs and release

- [x] README: lead with the activity page, describe the range poster and zoom,
      update the asset count and the `pnpm test` coverage.
- [x] `docs/smoke-tests.md`: add activity and poster range rows.
- [x] `plans/timeline.md`: mark host/release checkboxes honestly and point to
      this plan.
- [x] Publish with `node scripts/publish.mjs`, commit and push
      `../bloodstack` for `plans/prototype/beat`, update the Bloodstack entry
      copy/image, verify `node scripts/publish.mjs --verify`, and run
      `blink https://bloodstack.dev/beat/ --all --audit`.

## Evidence (2027-01-01)

- `pnpm test`: `blood check` ok, `0 lint findings`, `executed=40 passed=40
  failed=0`, release WASM rebuilt, PNG pixels pass, `PASS 1920×1080 PNG, dates,
  peak pixel, repeat export and errors`, `PASS timeline 3,604 days, 5 windows,
  30 commits, errors, speed and memory`.
- `node scripts/web check`: `PASS activity at 390 and 1280` with day, month,
  year, arrow-key, rate-limit and hostile-text checks; `PASS 390/1280
  5,691 contributions` for the moved timeline page; `PASS MP4`, `PASS 390`
  and `PASS 1280 @Kevin-Mok · 2,750 contributions · DEC 1, 2026 - DEC 31, 2026`
  for the range poster.
- The range poster was reviewed at 369 days, 90 days and 30 days; the short
  ranges keep the caption clear of the calendar.
- `node scripts/publish.mjs --verify` printed
  `✅ https://bloodstack.dev/beat/ matches all 31 release files`.
- Blink printed the live Beat activity card at 1200 × 630, 68,494 bytes, with
  title, site, description, image, favicon, canonical and card fields resolved.
- The live activity page loaded 365 cells, 10 years, 2,668 public commits in 33
  repositories for the default range before its 600-commit cap; the live poster
  rendered @Kevin-Mok, 3,011 contributions for DEC 1–31, 2026 and exposed the
  MP4 download. A 390 px live load reported no horizontal overflow.

## Verification

- `pnpm test`: Blood check, lint, all tests, release WASM, PNG proof, sample
  poster geometry, timeline exports.
- `node scripts/timeline.mjs`: slider contract unchanged.
- Browser checks with the local server: `scripts/chrome.cjs` (poster + MP4),
  `scripts/timeline.cjs --shot` (slider), `scripts/activity.cjs --shot`.
- Live: `node scripts/publish.mjs --verify` matches every release file; the
  Blink audit serves the new OG image; a phone opens the Tailscale URL and both
  interactive pages.

## Risks

- Commit search is rate-limited to about 10 requests/minute; a full-year range
  stops after 1,000 commits and says so.
- The full contribution feed is large for long-lived accounts; Blood's 524,288
  byte and 8,036 day limits stay enforced with an actionable message.
- Regenerating `example.png`/`example.mp4` changes the checked-in sample; review
  the pixels before committing.
- Browsers without WASM streaming keep the existing fallback loader.
