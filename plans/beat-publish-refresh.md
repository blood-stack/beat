# Beat publish refresh

Slug: `beat-publish-refresh`. Scope: full blood-publish pass for
`blood-stack/beat`.

## Scope

Surfaces: Blink audit before/after, GitHub repo About/topics/homepage, a
`assets/social-preview.png` 1280 × 640 card generated from the real page,
README presentation, first `CHANGELOG.md`, live og:image byte check, and the
bloodstack inventory check.

Not in scope: the uncommitted film work (`plans/bloodstack-film.md`,
`scripts/film.py`, `scripts/game-capture.cjs`, `docs/postmortem/2026-12-31-epic-capture.md`,
new `assets/*.mp4`), the featured-three set, and the profile showcase GIF: Beat
is not one of the first three projects in `bloodstack/plans/prototype/index.html`
(`bullet`, `brightwick`, `bvid`).

## Assumptions

- Beat stays out of the featured three, so no inventory, TOC, edition or
  profile GIF change is needed. `inventory.test.mjs` stays green as evidence.
- The GitHub Social preview upload has no API, so the tracked card plus the
  Settings route is the deliverable and the site's own `og:image` carries the
  verifiable live check.
- `package.json` has no version and the repo has no tags, so the CHANGELOG
  opens at `0.1.0` as the first publish-era entry.

## Steps

- [x] Audit GitHub and the live page with Blink.
- [x] Add `scripts/social-preview.mjs`: screenshot the real `/beat/` page, compose a 1280 × 640 card in Beat's own palette, write `assets/social-preview.png`.
- [x] Add `scripts/check-preview.mjs`: fetch the live page, assert the `og:image` names the PNG and serves bytes equal to the local file.
- [x] Reference the card in `README.md` and record the Settings upload route.
- [x] Write `CHANGELOG.md` at `0.1.0`.
- [x] Set About, topics and homepage; verify from the API.
- [x] Rerun Blink audit, `node plans/prototype-checks/inventory.test.mjs`, and the byte check.
- [x] Commit and push.

## Risks

- Headless capture of a canvas + WASM page can race the first paint; the
  script waits on the rendered summary and feed before the shot.
- GitHub caches the served card; prove bytes rather than the rendered card.

## Verification evidence

Recorded after each step in the section below.

- `node scripts/social-preview.mjs` → `wrote assets/social-preview.png (82604 bytes)`, PNG 1280 × 640.
- `node scripts/check-preview.mjs` → both PASS lines: 76,131-byte `web/activity.png` served live, card 1280 × 640 at 82,604 bytes.
- `node plans/prototype-checks/inventory.test.mjs` (in `/home/kevin/coding/blood/bloodstack`) → `# fail 0`.
- `node scripts/publish.mjs --verify` → one mismatch, `timeline.json`, the 15-minute timer file; every other of the 31 release assets matched.
- Blink after: `https://github.com/blood-stack/beat` title and description now name the new About line; the repository card stays GitHub's generated 1200 × 600 until the Settings upload.
- `gh repo view --json description,homepageUrl` → 142-character About line, homepage `https://bloodstack.dev/beat/`; `gh api repos/blood-stack/beat/topics` → 12 topics.
- Pushed to `origin/main`; `raw.githubusercontent.com/blood-stack/beat/main/README.md` and `.../assets/social-preview.png` both answer 200.

Remaining manual step: upload `assets/social-preview.png` at Settings → General →
Social preview → Edit → Upload. GitHub exposes no API for that setting.
