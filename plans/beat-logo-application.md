# Apply the Gemini heatmap logo

Status: done · 2027-01-01

## Goal

Ship the chosen logo direction — Gemini variant 01, "heatmap fade, red to white"
— as Beat's favicon, header mark and wordmark, replacing the symmetric
`web/beat.svg` glyph. Reference art: `assets/beat-logo-gemini.webp`.

## Reference geometry (measured from the 1024 px image)

- App icon: 5 columns × 5 rows of square blocks, block 44 px, gap 11 px (gap
  is 25 % of a block), mark 263 px wide inside a ~370 px rounded tile.
- Bar heights, bottom-anchored, per column: 3, 4, 2, 5, 3 blocks.
- Row colours, top to bottom: `#ff667c`, `#fe4d66`, `#fe2c4c`, `#c61429`,
  `#78121c` — light pink at the top of the tallest bar fading to deep red.
- Tile: near-black fill with a 1 px cool-grey border, corner radius ~24 %.
- Wordmark: `Beat`, heavy, with a left-to-right gradient from deep red through
  logo red `#ff344d` to white.

## Scope

- [x] Measure the reference image; record geometry above.
- [x] Rewrite `web/beat.svg` as the new icon-only mark (tile + heatmap bars);
      it stays the single favicon and header file so `scripts/publish.mjs`
      needs no new asset.
- [x] Header lockup: keep the real `Beat` text (accessible, selectable) and
      paint the reference gradient with `background-clip: text` in
      `web/style.css`; update all three pages.
- [x] Update `docs/logo-prototypes/README.md` to say which direction shipped.
- [x] Render proof images at 512 / 64 / 32 / 16 px into
      `docs/logo-prototypes/`.
- [x] Regenerate the header screenshots the site ships: `web/activity.png`,
      `web/timeline.png`, `assets/social-preview.png`.
- [x] CHANGELOG 0.2.0 entry.

## Verification

- `pnpm test` green: check, lint, 40/40 Blood tests, build, `verify.mjs`, `timeline.mjs`.
- Chrome screenshots of the header at 390 and 1280 px show the gradient
  wordmark and the new mark, with no overflow.
- A 16 px favicon render still reads as an equalizer.

## Evidence

- `pnpm test`: `ok: check`, `ok: 0 lint findings`, `40 executed, 40 passed`, `PASS WASM PNG pixels`, `PASS 1920×1080 PNG`, `PASS timeline 3,604 days`.
- `scripts/activity.cjs URL --shot`: `PASS 390`, `PASS 1280`, `PASS shot web/activity.png at 1200 by 630`.
- Header at 390 and 1280 on `/`, `/timeline.html`, `/poster.html`: computed `background-image` is the gradient, `color: rgba(0,0,0,0)`, page overflow 0.
- `docs/logo-prototypes/applied.png` shows 256/64/32/16 px and the lockup.
- Note: `scripts/timeline.cjs` asserts a stale `5,691 contributions` headline while the timer-refreshed `web/timeline.json` now reports 5,947; that drift predates this change.

## Risks

- The fade bottoms out near the tile colour; at 16 px the darkest row is
  low-contrast. The silhouette carries the read; no extra outline is added.
- Gradient text needs a `forced-colors` fallback and must not clip the
  final `t`.

## Revision 2 — delivered art, 2027-01-01

The delivered files `assets/beat-app-icon.jpeg` and
`assets/beat-logo-site.jpeg` replaced the reconstructed mark:

- [x] Re-measure the app icon (tile 1536, block 177, gap ~50, radius ~300,
      rows `#ff5973`/`#fe425b`/`#ff2246`/`#c81228`/`#620e1e`) and rebuild
      `web/beat.svg` at 60/15 px on 512.
- [x] Trace the delivered octagonal wordmark with `scripts/trace-wordmark.py`
      (OpenCV contours → polygons, eight contours) into `web/beat-lockup.svg`
      with one userSpaceOnUse gradient sampled across the word.
- [x] Replace the Hack gradient text with the lockup image at 42 px tall and
      alt text `Beat` on all three pages.
- [x] Publish `beat-lockup.svg` (32 assets) and refresh the three screenshots.

Evidence: rendered at 2852 × 1000, traced letters match the reference at IoU
0.973–0.988 against the source crop; headers at 390/1280 px show a 121 × 42
image with page overflow 0; `pnpm test` green.

## Revision 3 — bigger lockup, named account, 2027-01-01

- [x] Header lockup 42 → 105 px (2.5x); `header` wraps and keeps a 16/24 gap.
- [x] Activity summary names the account (`@Kevin-Mok · …`) from `state.name`,
      and follows a different handle once one loads.
- [x] Checks updated: `scripts/activity.cjs` expects the prefixed summary; the
      smoke test records the 105 px lockup and the named summary.
- [x] `scripts/social-preview.mjs` measures the hero cut from the legend and
      refuses to slice the range controls; card stays 1280 × 640.

Evidence: activity check passes at 390 and 1280 (`@octocat · 5,691 …` after the
account switch); headers at 390/768/1280 report overflow 0 and a 302 × 105
lockup; card bytes 90,933 under 1 MB.
