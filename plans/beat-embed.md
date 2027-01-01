# Beat embed mode and inline heatmap

Slug: `beat-embed`. Scope: `blood-stack/beat` plus the `bloodstack` catalog
section that mounts it.

## Goal

Ship the delivered Beat icon on `https://bloodstack.dev/beat/` and make the
catalog's `#beat` section a working heatmap for any GitHub user, the way the
`#blink` section mounts Blink's real viewer instead of a screenshot.

## Decisions

- Embed with `/beat/?embed`: the standalone page keeps one source of truth and
  the frame draws the same WASM calendar and saved snapshot. A copy of the
  calendar renderer in the catalog would drift the colours and totals.
- The iframe is acceptable here, unlike Blink's inline viewer, because the
  catalog already frames static WebAssembly pages (`#bullet`, `#brightwick`):
  the embedded page owns a nested document by design and hides its own shell.
- The child reports `{type: 'beat-embed-height', height}` so the host sizes the
  frame to the calendar instead of guessing; a fixed 360 px box would clip the
  two half-year grids at 390 px.
- The catalog owns the username field. Beat keeps its own form on `/beat/` and
  hides it in embed mode, so input validation lives in one place per surface.
- A bare `#username` hash opens that account's rolling calendar. Without it an
  embedded frame could only ever open the bundled sample.
- The favicon link is versioned (`beat.svg?v=2`): the live bytes already match
  `web/beat.svg`, so a browser showing the old mark was reading a cached URL.

## Steps

- [x] Add the embed bootstrap and `beat.svg?v=2` to `web/index.html`.
- [x] Match the versioned icon on `poster.html` and `timeline.html`.
- [x] Add embed rules to `web/activity.css` and height reporting plus bare-hash
      parsing to `web/activity.js`.
- [x] Update README, `docs/smoke-tests.md` and `CHANGELOG.md`; bump
      `package.json` to 0.6.0.
- [x] Mount `beat/inline.js` + `beat/inline.css` in the Bloodstack catalog.
- [x] Run `pnpm test`, the browser activity check and the catalog check.
- [x] Publish with `scripts/publish.mjs`, deploy Bloodstack, verify live bytes.

## Verification evidence

- `pnpm test` → check, lint, 41/41 Blood tests, WASM build, poster PNG, timeline.
- `NODE_PATH=… node scripts/activity.cjs http://127.0.0.1:4411/` → PASS at 390 and
  1280.
- Local embed check: header, form, controls, feed, note and footer hidden;
  365 cells; reported heights 306 px at 1280 and 431 px at 390; no horizontal
  overflow; standalone `/beat/#Kevin-Mok` still shows its header and
  `./beat.svg?v=2`.
- `node scripts/publish.mjs` → 32 files copied; `--verify` → `✅
  https://bloodstack.dev/beat/ matches all 32 release files` after deploy.
- Live `https://bloodstack.dev/beat/` carries `beat.svg?v=2` and the embed
  bootstrap; `https://bloodstack.dev/beat/?embed=1#torvalds` paints
  `@torvalds · 4,075 contributions in the last 365 days · 354 active days`
  with its header hidden, while `/beat/` keeps its full frame.

## Risks and rollback

- `?embed` reuses the live page; a change to `activity.js` touches both surfaces.
  The smoke tests cover both, and the catalog check stubs the frame.
- A cross-origin embed would need its own origin check; the catalog mounts the
  page same-origin.
- Revert this change to hide the embed rules and restore the static screenshot.
