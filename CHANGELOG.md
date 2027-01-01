# Changelog

All notable changes to Beat. Versions follow the released site generation, not
the Blood compiler version.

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
