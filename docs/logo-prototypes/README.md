# Beat logo prototypes

Four equalizer-mark directions for the Beat favicon and wordmark lockup, made
before the shipped mark was chosen. These four files stay as the comparison
record; the site now loads the Gemini variant 01 direction described below.

## Applied: heatmap fade, red to white

Gemini answered the four-direction prompt with variant 01, and that answer is
now the shipped logo. The reference art is
`assets/beat-logo-gemini.webp`; the shipped SVG is `web/beat.svg`, serving as
the favicon and the header icon on all three pages.

- Five columns of square blocks, block 61 px, gap 15 px on a 512 px canvas
  (the same 25 % gap ratio as the reference's 44/11 px), heights 3, 4, 2, 5, 3.
- Row fills, top to bottom: `#ff667c`, `#fe4d66`, `#fe2c4c`, `#c61429`,
  `#78121c`.
- Tile: `#0b0c11` with a `#2c2b31` border and a 120 px corner radius.
- Wordmark: real `Beat` text in Hack Bold, gradient `#8a1226` → `#ff344d` →
  white, painted with `background-clip: text` in `web/style.css`.

`applied.png` shows the shipped mark at 256/64/32/16 px and the header lockup.
Regenerate it from `applied-sheet.html`:

```bash
google-chrome --headless --disable-gpu --no-sandbox --hide-scrollbars \
  --force-device-scale-factor=2 --window-size=900,600 \
  --screenshot=applied.png "file://$PWD/applied-sheet.html"
```

| # | Name | Direction | Tile | Bars | Wordmark |
| --- | --- | --- | --- | --- | --- |
| 1 | Pulse | The shipped mark rebuilt with rounded capsules and uneven heights | `#0d1117` | Flat `#ff344d` | Comfortaa 700 |
| 2 | Spectrum | Same silhouette, five hues | `#12121a` | red, orange, gold, mint, blue | Inter Display 900 |
| 3 | Encore | Original pixel-block language rearranged as a crescendo | `#0b1512` | mint to gold gradient, ghost blocks | Comfortaa 700 |
| 4 | Press | Letterpress inversion, one gold bar | `#f4ece0` | ink, gold | Inter Display 900 |

Each direction has an icon master (favicon, bars only) and a lockup master
(icon plus the `Beat` wordmark inside the tile). Wordmarks in the masters use
Comfortaa and Inter Display because those are the installed stand-ins; the
Gemini prompt asks for the musical display faces and licence-safe fallbacks.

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
