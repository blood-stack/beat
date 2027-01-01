# Beat logo prototypes

Four equalizer-mark directions for the Beat favicon and wordmark lockup, made
before the shipped mark was chosen. These four files stay as the comparison
record; the site now loads the Gemini variant 01 direction described below.

## Applied: heatmap fade, red to white

Gemini's direction won, then the delivered art refined it: the icon comes from
`assets/beat-app-icon.jpeg`, the lockup and wordmark from
`assets/beat-logo-site.jpeg`. Shipped files are `web/beat.svg` (favicon and
header icon) and `web/beat-lockup.svg` (header lockup on all three pages).

- App icon: five columns of square blocks, block 60 px, gap 15 px on a 512 px
  canvas, heights 3, 4, 2, 5, 3. Tile `#0c0d11`, border `#2d2f3b` at 4 px,
  100 px corner radius.
- Row fills, top to bottom: `#ff5973`, `#fe425b`, `#ff2246`, `#c81228`,
  `#620e1e`.
- Wordmark: the octagonal `Beat` letterforms traced from the JPEG into SVG
  path data by `scripts/trace-wordmark.py`, filled with one horizontal
  gradient `#8e0b21` → `#c6152f` → `#fe3451` → `#fd8f9e` → `#f5efeb`.
- Lockup viewBox `0 0 287.2 100`: icon 0–100, wordmark 125.7–285.1, right
  padding 2.1. The header renders it at 105 px tall, 2.5x the earlier 42 px.

`applied.png` shows the shipped icon at 256/64/32/16 px and both lockup sizes.
Regenerate it from `applied-sheet.html`:

```bash
google-chrome --headless --disable-gpu --no-sandbox --hide-scrollbars \
  --force-device-scale-factor=2 --window-size=900,700 \
  --screenshot=applied.png "file://$PWD/applied-sheet.html"
```

Files:

- `01-pulse.svg` … `04-*.svg` — lockup masters, 512 × 512.
- `icon-01-pulse.svg` … `icon-04-*.svg` — favicon masters, 512 × 512.
- `lockup-*.png`, `icon-*.png` — the same masters rasterised for the Gemini handoff.
- `sheet.html` — the contact sheet, including 64/32/16 px checks and a tab mockup.
- `preview.png` — rendered contact sheet.

Regenerate the raster set from this directory:

```bash
for f in icon-01-pulse icon-02-spectrum icon-03-encore icon-04-press 01-pulse 02-spectrum 03-encore 04-press; do
  out=$f; case $f in icon-*) ;; *) out=lockup-$f ;; esac
  google-chrome --headless --disable-gpu --no-sandbox --hide-scrollbars \
    --default-background-color=00000000 --window-size=512,512 \
    --screenshot="$out.png" "file://$PWD/$f.svg"
done
google-chrome --headless --disable-gpu --no-sandbox --hide-scrollbars \
  --window-size=1600,940 --screenshot=preview.png "file://$PWD/sheet.html"
```

Brand tokens used: logo red `#ff344d`, UI accent `#ff4056`, canvas `#101011`,
text `#f4f2ee`, site type Hack Bold mono.
