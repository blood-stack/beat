# Rolling 365-day heatmaps

## Purpose

Both Beat heatmaps stop at the calendar year while the refreshed data already
reaches 2027-01-01. The poster sample is fixed at `DEC 28, 2025 - DEC 31, 2026`
(5,662) and the activity page opens on the 2026 calendar even though the feed
now has a 2027 day. Show the last rolling 365 days ending on the latest loaded
day (today: `JAN 2, 2026 - JAN 1, 2027`) on both surfaces.

## Decisions

- **Poster sample:** the shipped example and the poster form default become the
  365 days ending today, matching the existing `1 year` preset. A new saved
  public response (`?y=last`) replaces `assets/kevin-mok.json`; the example PNG
  and MP4 are regenerated from it so the checked-in sample still matches the
  fixture.
- **Activity calendar:** the default calendar is a 365-cell rolling window
  ending on the latest loaded day, spanning two calendar years when it must.
  The year picker keeps every public year for historical browsing and gains a
  first `Last 365 days` option, selected on load and after exploring an account.
- **Month labels:** `MonthView` carries the month's year so a window with two
  JAN labels still gets a correct `Select JAN 2026` / `Select JAN 2027` title.
  Label text stays bare, as GitHub's graph does.
- **Summary line:** a rolling window reads
  `@NAME · N contributions in the last 365 days · X active days · busiest DAY`.
  A selected calendar year keeps `in YYYY`.
- **Whole year:** the button selects the whole displayed calendar, so in
  rolling mode it selects `JAN 2, 2026 - JAN 1, 2027`.
- **Selection sync:** choosing a day or month inside the rolling window keeps
  the rolling calendar; picking a date in a year the window does not cover
  switches the calendar to that calendar year, as today.
- **Not changed:** the feed's 30-day default range, the timeline slider page and
  the poster zoom geometry.

## Contract

- `app/timeline.blood`: `MonthView { label, year, column, from, to }`; `calendar`
  fills `year` from the cell day. `CalendarView.year` stays the first day's year.
- `web/activity.js`: `state.mode` is `rolling` or `year`; `calendarRange()`
  returns `max(0, days - 365) .. days - 1` or the selected year's bounds.
  `buildCalendar` reads the range instead of the year bounds. Initial load and
  `explore()` set rolling mode and select the `Last 365 days` option.
- `web/host.js`: `sample` is computed as `today - 364 .. today` (same as
  `preset(365)`), not the fixed 2026 dates.
- `scripts/verify.mjs`: fixture `assets/kevin-mok.json`, range
  `2026-01-02..2027-01-01`, and `PASS`/alt text updated to 6,050 contributions.
- `scripts/activity.cjs`: fixture `assets/timeline-test.json` ends 2026-01-01, so
  the rolling window is `2025-01-02..2026-01-01` (290 contributions, 59 active
  days, busiest MAR 21, 2025 with 21); 365 cells, 13 months, 11 year options.

## Steps

- [x] RED: `app/timeline_tests.blood` asserts `months[0].year` and a two-year
      slice's distinct month years; `blood test` fails.
- [x] Add `MonthView.year`; tests pass.
- [x] RED: update `scripts/activity.cjs` to the rolling expectations; it fails
      against the year-only calendar.
- [x] Implement `state.mode`, `calendarRange`, the `Last 365 days` option,
      rolling summary, month titles and range-based build in `web/activity.js`.
- [x] Update the poster: fresh `assets/kevin-mok.json`,
      `web/host.js` computed sample, `scripts/verify.mjs`, `web/poster.html` alt,
      regenerate `web/example.png` (`--example`) and `web/example.mp4`
      (`scripts/movie.mjs`).
- [x] Update `scripts/chrome.cjs` (December 2026 total), README, CHANGELOG,
      `docs/smoke-tests.md`, `plans/beat-range-activity.md` pointer.
- [x] `pnpm test`, browser checks (`scripts/activity.cjs`, `scripts/chrome.cjs`)
      with a local server, then rebuild WASM and publish.

## Evidence (2027-01-01)

- `blood test --release app/timeline_tests.blood`: 7 passed, 0 refused.
- `pnpm test`: `ok: check`, `0 lint findings`, `41 passed`, release WASM, `PASS
  1920×1080 PNG, dates, peak pixel, repeat export and errors`, `PASS timeline
  3,604 days, 5 windows, 30 commits, errors, speed and memory`.
- `node scripts/activity.cjs http://127.0.0.1:4322/ --shot`: `PASS activity at
  390 and 1280`; the local build opens on JAN 2, 2026 – JAN 1, 2027 with 365
  cells, 13 months and 6,025 contributions in the last 365 days.
- `node scripts/chrome.cjs`: both widths pass, MP4 is 240 frames over 4 s.
- `web/example.png` reviewed: 6,050 contributions, `JAN 2, 2026 - JAN 1, 2027`.
- `web/activity.png` and `assets/social-preview.png` regenerated and reviewed.

## Risks

- Rolling month labels repeat JAN; the year lives in the button title and aria
  label rather than the visible text.
- Regenerating `example.png`/`example.mp4` changes the published sample; review
  frames before publishing.
- `assets/timeline-test.json` ends 2026-12-31, so the browser check's rolling
  window is exactly calendar 2026; the real two-year window is covered by the
  local build check above.
