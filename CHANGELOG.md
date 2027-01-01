# Changelog

All notable changes to Beat. Versions follow the released site generation, not
the Blood compiler version.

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
