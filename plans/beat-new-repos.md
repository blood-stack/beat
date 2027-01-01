# New repositories on the film and the activity page

Show how many repositories were created in a stretch of time, beside the commit
totals Beat already reports. The 30-second Bloodstack cut gains the org's
creation stat, and `/beat/` gains a created-repository count for any selected
range. Both read the same snapshot so the numbers cannot disagree.

## Scope

- `scripts/repo-created.mjs` fetches `created_at` for an owner (organization or
  user), writes `assets/<owner>-repos.json`, and `--check` asserts the count.
- `scripts/activity-data.mjs` folds those creation dates into
  `web/activity.json` as `created: [{repo, iso}]`.
- `web/activity.js` counts created repositories inside the selected dates for
  the owners named in the commit feed, appends `· N new in <owner>` to the range
  summary, and links the owner. Bundle path uses the snapshot; live path asks
  `api.github.com` once per owner and omits the count when rate-limited.
- `scripts/film.py` adds `+34 NEW REPOSITORIES` to the summary shot and a
  `BLOOD-STACK / ORG` line to the ranking shot, asserted against the snapshot.
- `scripts/refresh-activity.mjs` refreshes the creation snapshot before the
  bundle, so the 15-minute timer keeps the published count current.

## Assumptions

- "New repository" means GitHub `created_at` inside the range. Not a repository
  whose first commit falls in the range.
- Counts are public repositories, read from GitHub on 2027-01-01: 36 public in
  blood-stack, 34 created 2026-12-24..2026-12-31, 34 created in 2026, and the
  two 2027-01-01 repositories excluded from the eight-day window.
- Short and 14-second cuts stay unchanged; only the 30-second `feature.json`
  gains the stat, so the 10-second `visit.json` is untouched.

## Tasks

- [x] RED: `scripts/activity.cjs` requires the created count in the range
  summary and a fixture for `orgs/blood-stack/repos`; the run stopped at the
  bundle assertion with `Timeout 20000ms exceeded`.
- [x] `scripts/repo-created.mjs` writes and checks `assets/blood-stack-repos.json`.
- [x] `scripts/activity-data.mjs` carries `created` and `--check` asserts it.
- [x] `web/activity.js` renders the count from bundle, then from live owners.
- [x] `scripts/film.py` adds both stat lines and asserts the count.
- [x] Docs: README counts, `docs/smoke-tests.md` expectations, CHANGELOG 0.6.1.

## Verification

- `node scripts/repo-created.mjs --check --expect 34` -> `PASS blood-stack repos:
  36 total, 34 created 2026-12-24..2026-12-31, 34 in 2026`; `--expect 99` failed
  with `34 !== 99`, so the check is real.
- `node scripts/activity-data.mjs --check` -> `PASS activity bundle Kevin-Mok:
  5973 commits over 650 days, 36 repository creation dates`.
- `NODE_PATH=… node scripts/activity.cjs http://127.0.0.1:4471/ --shot` ->
  `PASS activity at 390 and 1280`, including the bundle count and the live
  `api.github.com/orgs/…` listing assertion, plus the recaptured card.
- `python3 scripts/film.py --bloodstack` -> `feature.json` has
  `+34 NEW REPOSITORIES` and `BLOOD-STACK / ORG`, 1800 frames; `bloodshot project
  validate --preflight` passes. Gameplay media is absent from this checkout, so
  the layout was rendered from a stripped copy: `.blood/stack/check2.mp4` frame
  1440 shows the stat clear of the wordmark, and `.blood/stack/rank.mp4` frame
  290 shows the org line above the ranking.

## Risks

- GitHub's 60-per-hour unauthenticated budget. The page fetches at most one
  listing per owner, stops paging when the oldest row precedes the range, and
  drops the stat instead of showing a wrong number when the request fails.
- `web/activity.png` is the live card, so it was recaptured after the summary
  gained text; `scripts/check-preview.mjs` guards the deployed bytes.
- The gameplay segments were not re-rendered here; their capture pipeline is
  unchanged by this task.

## Delivery

`2f179b6` pushed to `github.com:blood-stack/beat` main. `scripts/publish.mjs`
copied 32 release files into the bloodstack checkout, whose beat paths alone
were committed there as `4fa5952` and pushed; Vercel served the new
`activity.js` on the first check.

- `node scripts/check-preview.mjs` -> `PASS https://bloodstack.dev/beat/ serves
  web/activity.png (77965 bytes)` and the 1280 x 640 card is 93,027 bytes.
- Live `/beat/` in Chrome at 1280 x 900 rendered
  `3,115 public commits in 44 repositories · 36 new in blood-stack`, so the
  count works from the published bundle as well as the fixtures.
