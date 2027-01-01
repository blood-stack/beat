# Beat logo prototypes — Gemini image prompt

> Superseded: this prompt has already run. Gemini's variant 01, "heatmap fade,
> red to white", shipped as `web/beat.svg`; see
> [logo-prototypes/README.md](logo-prototypes/README.md). The setup table below
> describes the symmetric mark this prompt replaced.

Paste this whole message into Gemini and attach the nine images named under
**Files to attach**. Ask for the four images in one reply, no follow-up.

## Question

1. Which of the four equalizer-bar directions below survives at 16 px as a
   favicon and reads unmistakably as "Beat", with a musical display wordmark
   beside it, and what exact art should each of the four final icons use?

## Constraints

- The mark is an equalizer: five vertical bars, deliberately uneven heights,
  readable at 16 px. Never six or more bars, never a flat row.
- Two deliverables per direction, in one image: a square rounded-tile app icon
  and a horizontal lockup where the icon sits left of the wordmark.
- The wordmark is exactly `Beat`, one word, capital B, lowercase `eat`, set in
  a display face with musical character. No tagline, no year, no extra words,
  no lettering inside the icon.
- The icon must contain the bars only. No musical notes, no staves, no vinyl
  groove rings, no waveforms, no 3D bevels, no drop shadows, no outline glow.
- Where a tile background is used it stays a solid fill; gradients are allowed
  only inside the bars, never across the tile.
- Text must render clean: one word, four letters, no kerning artefacts, no
  duplicated letters.
- Output: four separate 1024 × 1024 PNG images, one per direction, on a
  transparent or flat background, each showing the app icon at large size and
  the icon-plus-wordmark lockup, plus a 16 px, 32 px and 64 px strip of the
  icon across the bottom so small-size legibility is visible.

## Current setup

Measured from the repository at 2027-01-01 12:50 America/Toronto.

| Item | Value |
| --- | --- |
| Shipped favicon | `web/beat.svg`, 42 × 42 grid, blocky bars in a 6-unit pixel lattice |
| Shipped bar heights | 1, 3, 5, 3, 1 blocks of a 7-block grid — a symmetric arch, not varied |
| Logo red | `#ff344d` |
| UI accent red | `#ff4056`, hover `#ff6375` |
| Canvas | `#101011`, panels `#1a191a`, borders `#423d3e` |
| Text | `#f4f2ee` on dark; button text `#100608` |
| Site type | Hack Bold mono (bundled `hack-bold.woff2`), 700 |
| Context | GitHub activity calendar for developers, black-and-red, terminal-adjacent |

The shipped mark is symmetric, and symmetry is the problem: it reads as a
decorative glyph at 16 px rather than an audio meter. The four directions
replace symmetry with uneven bar heights and four different colour answers.

### The four directions

| # | Name | Bars | Colour | Wordmark |
| --- | --- | --- | --- | --- |
| 1 | Pulse | Five rounded capsules, heights 200/270/140/230/110 px on a 512 canvas, equal 28 px radius, gaps 28 px | Flat `#ff344d` on `#0d1117` tile | White, soft rounded geometric |
| 2 | Spectrum | Same capsule geometry as Pulse | Five hues left to right: `#ff344d`, `#ff7a3d`, `#ffb703`, `#3ddc97`, `#5aa9ff` on `#12121a` tile | White, heavy tight-tracked grotesque |
| 3 | Encore | Square pixel blocks 46 px with 10 px gaps, heights 4/6/2/7/4 blocks, some blocks a 32 % ghost | Vertical gradient mint `#2ee6a8` to gold `#ffcf5c` on `#0b1512` tile | Off-white, soft rounded geometric |
| 4 | Press | Hard-edged ink rectangles, widths 50 px, heights 200/260/144/216/114 px | Ink `#191a1f` with one gold `#d9a441` bar on cream `#f4ece0` tile | Black, heavy tight-tracked grotesque |

## Files to attach for context

1. `01-beat-logo-prototype-prompt.md` — this prompt.
2. `02-icon-pulse.png` — direction 1 favicon master, 512 px.
3. `03-icon-spectrum.png` — direction 2 favicon master, 512 px.
4. `04-icon-encore.png` — direction 3 favicon master, 512 px.
5. `05-icon-press.png` — direction 4 favicon master, 512 px.
6. `06-lockup-pulse.png` — direction 1 icon with the wordmark inside the tile.
7. `07-lockup-spectrum.png` — direction 2 icon with the wordmark inside the tile.
8. `08-lockup-encore.png` — direction 3 icon with the wordmark inside the tile.
9. `09-lockup-press.png` — direction 4 icon with the wordmark inside the tile.
10. `10-preview.png` — all four directions side by side with 16/32/64 px checks and a browser-tab mockup.

Ready-made attachment folder:
[`/tmp/web-handoff-beat-logo-7NZ0LS`](file:///tmp/web-handoff-beat-logo-7NZ0LS) —
ten files, the prompt first, in the order listed above.

Treat the SVGs those PNGs came from as authoritative geometry: bars are on a
512 canvas, five bars, widths 46–56 px, and the tallest bar is never the first.

## What to calculate

- Contrast ratio of each bar colour against its tile, and the lowest ratio of
  any direction; flag anything under 3:1.
- At 16 px, the rendered bar width in device pixels for each direction, and
  whether the 10 px Encore gaps survive downsampling.
- Whether five bars at 16 px still read as five bars rather than noise.
- Per-direction glyph weight of the wordmark versus the mark's visual weight.
- Which single direction loses the least when downsampled to 16 and 32 px.

Verify current font licensing and available mirrored files for the display
faces you propose, cite URLs with the date read, and mark anything you cannot
verify as unverified rather than filling it from memory.

## Ask

1. Produce the four 1024 × 1024 PNG images described in **Constraints**, one
   per direction, in a single reply.
2. Rank the four for 16 px favicon legibility and say which one should ship.
3. For each direction, restate the final hex colours and exact bar heights and
   widths you used.
4. Name the display face you set `Beat` in for each direction, with two
   licence-safe fallbacks per face, and say why it reads as musical.
5. For the winning direction, describe the exact icon-only 16 px raster: bar
   count, bar widths in pixels, minimum gap, and one colour decision.
6. Say which single number above would have to be wrong for your ranking to
   flip.

## Reuse boundaries

- The measured table is a snapshot; append a new dated block instead of editing
  the old one when the brand tokens change.
- If a direction is approved, this doc stops at the direction and the SVG
  masters in `docs/logo-prototypes/` become the source of truth.
- Do not treat Gemini's colour or font claims as authority until checked
  against the SVGs here and against the licence pages it cites.
