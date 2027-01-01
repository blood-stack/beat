# Changelog

All notable changes to Beat. Versions follow the released site generation, not
the Blood compiler version.

## 0.6.1 — 2027-01-01

- Report how many public repositories were created inside a selected range on
  `/beat/`: the range summary gains ` · N new in <owner>`, counted from
  `assets/blood-stack-repos.json` for the bundled account and from one GitHub
  repository listing per owner for a live account. A failed listing drops the
  count rather than guessing.
- Add `scripts/repo-created.mjs` to snapshot an owner's creation dates, with
  `--check`, `--window`, `--expect` and `--dry-run`, and refresh it from the
  15-minute activity timer.
- Add `+34 NEW REPOSITORIES` and a `BLOOD-STACK / ORG` line to the 30-second
  Bloodstack cut, asserted against the same creation snapshot so the film and
  page cannot disagree.

## 0.6.0 — 2027-01-01

- Add `/beat/?embed`, the calendar without the page frame: no header, form,
  range controls or feed, plus `{type: 'beat-embed-height'}` messages so a host
  frame fits the heatmap exactly. Unchanged pages keep the full experience.
- Accept a bare `#username` hash, so an embedded frame opens any public account's
  rolling calendar without a date range.
- Version the favicon link (`beat.svg?v=2`) so browsers that cached the earlier
  mark pick up the shipped app icon; poster and timeline pages match.
- Mount the heatmap inline on bloodstack.dev's `#beat` section: the catalog owns
  the username field and frames the real `/beat/` page instead of a screenshot.

## 0.5.0 — 2027-01-01

- Roll both heatmaps to the last 365 loaded days. The activity calendar now
  opens on `Last 365 days` (JAN 2, 2026 – JAN 1, 2027 today) and spans two years
  when it must; the year picker keeps every public year for historical
  browsing, and month buttons carry their own year.
- Move the poster sample and form default to the same rolling window and
  refresh `assets/kevin-mok.json`, `web/example.png` and `web/example.mp4` from
  it: @Kevin-Mok's 6,050 contributions over JAN 2, 2026 – JAN 1, 2027.
- Refresh `web/activity.png` and `assets/social-preview.png` from the rolling
  calendar, and match the browser checks, README and smoke tests to the new
  summary and sample.

## 0.4.0 — 2027-01-01

- Render the header lockup at 105 px, 2.5x the previous 42 px, and let the
  header wrap so the nav drops below the mark on phones.
- Name the account in the activity summary: `@Kevin-Mok · 5,923 contributions
  in 2026 · …`, so the calendar on screen states whose data it shows; another
  account reads its own handle.
- Match the checks and docs to the new summary text, and measure the social
  card's hero cut from the legend instead of a fixed 468 px so the taller
  header no longer slices the range buttons.
- Refresh `web/activity.png`, `assets/social-preview.png` and
  `docs/logo-prototypes/applied.png`.

## 0.3.0 — 2027-01-01

- Rebuild `web/beat.svg` from the delivered app icon: 60 px blocks with 15 px
  gaps, tile `#0c0d11` with a `#2d2f3b` border and a 100 px radius, row fills
  `#ff5973`, `#fe425b`, `#ff2246`, `#c81228`, `#620e1e`.
- Add `web/beat-lockup.svg`, the app icon plus the delivered octagonal `Beat`
  wordmark traced to paths by `scripts/trace-wordmark.py` and filled with the
  reference red-to-white gradient. The header on all three pages is that one
  image, 42 px tall, with alt text `Beat`; the Hack gradient text is gone.
- Publish the new asset (`scripts/publish.mjs`, 32 assets) and refresh
  `web/activity.png`, `web/timeline.png` and `assets/social-preview.png`.
- Record the delivered geometry, colours and viewBox in the README and the
  prototypes README, and refresh `docs/logo-prototypes/applied.png`.

## 0.2.0 — 2027-01-01

- Replace `web/beat.svg` with the Gemini variant 01 heatmap mark: five columns
  of square blocks, heights 3, 4, 2, 5, 3, fading from `#ff667c` to `#78121c`
  on a `#0b0c11` rounded tile. It stays the one favicon and header file, so
  the published asset list is unchanged.
- Paint the header wordmark with the reference gradient (`#8a1226` through
  `#ff344d` to white) using `background-clip: text`, with a `forced-colors`
  fallback, across the activity, timeline and poster pages.
- Add `docs/logo-prototypes/applied-sheet.html` and its render `applied.png`
  (256/64/32/16 px plus the header lockup), and record the applied geometry in
  the prototypes README and the site README.
- Regenerate the header-bearing screenshots: `web/activity.png`,
  `web/timeline.png` and `assets/social-preview.png`.

## 0.1.0 — 2027-01-01

- Add `assets/social-preview.png`, a 1280 × 640 card composed from the real
  `/beat/` page by `scripts/social-preview.mjs`.
- Add `scripts/check-preview.mjs`, which proves the live `og:image` serves
  bytes equal to `web/activity.png` and that the card stays 1280 × 640 under
  1 MB.
- Document the card, its GitHub Settings upload route and the publish checks
  in the README.
- Publish the repository card as `blood-stack/beat`, with the About line,
  topics and homepage set from tracked evidence.
