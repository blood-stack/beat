# Beat

**Read any GitHub user's contribution activity as a black-and-red calendar, then turn any date range into a 1920 × 1080 poster and a four-second loop, all rendered in your browser by Blood compiled to WebAssembly.**

[Read the activity](https://bloodstack.dev/beat/) · [Make a poster](https://bloodstack.dev/beat/poster.html) · [Explore the timeline](https://bloodstack.dev/beat/timeline.html) · [Watch the loop](https://bloodstack.dev/beat/example.mp4) · [7-second film](https://bloodstack.dev/beat/highlight-2x.mp4) · [14-second film](https://bloodstack.dev/beat/highlight.mp4) · [Browser checks](docs/smoke-tests.md) · [Range and activity plan](plans/beat-range-activity.md)

![Beat poster showing Kevin-Mok's 6,050 contributions](web/example.png)

*The shipped sample poster: @Kevin-Mok's 6,050 contributions over Jan 2, 2026 – Jan 1, 2027, the last 365 days rendered from the saved public response in [assets/kevin-mok.json](assets/kevin-mok.json). Peak days carry a bloom; the rest of the calendar uses a logarithmic scarlet ramp.*

GitHub's green grid answers "did I commit?" but not "what did this stretch look like". Beat answers three ways. `/beat/` reads a GitHub user's contribution activity with a rolling 365-day calendar, a year picker and a commit feed grouped by repository. `/beat/poster.html` creates a 1920 × 1080 poster for any public date range, and the calendar zooms: a month gets large cells, month labels and weekday labels; a year stays a 53-week grid that splits into two stacked half-year grids when a phone would otherwise shrink every cell below 10 px. `/beat/timeline.html` keeps the slider across the whole public history.

Enter a handle and Beat sums the returned daily counts, lines up Sundays, maps activity to scarlet on a logarithmic scale, and composites the whole poster — glyphs, bloom, heatmap — into one RGBA buffer before encoding a PNG. In the recorded real data the busiest day had 344 contributions and the median active day had eight, which is exactly why the scale is logarithmic.

The site is static: the calendar, poster, PNG encoder, commit feed and animation all run in the browser from one WASM build. No account, no access token, no server-side rendering.

## What you can do today

| Try it | What happens |
|---|---|
| **Read the activity** page | Open the last 365 days, pick a year, click a day or month, and read the repository commit feed for that range, including how many repositories were created in it |
| Enter a handle and dates, press **Generate** | A new poster appears for that account and range, and the heatmap zooms to the chosen days |
| **Download PNG** | A 1920 × 1080 PNG that matches the preview pixel for pixel |
| **Download MP4** | A silent four-second loop, 1920 × 1080 at 60 fps, 240 frames |
| **Pause** | Freezes the loop in place; reduced-motion settings disable autoplay |
| **Copy prompt** | Copies instructions that adapt the 14-second example film for your account |
| **Timeline** | Drags a slider across every public year, zooms into a bar and lists the commits from that period |

## Embed the heatmap

`/beat/?embed` serves the calendar alone: no header, form, range controls or feed. It paints the same WASM cells and saved snapshot, then reports its own height so the host page can size the frame exactly. A bare `#username` hash opens that account's rolling calendar.

The catalog at [bloodstack.dev](https://bloodstack.dev/#beat) mounts it inline with `beat/inline.js`. A host page needs only an iframe plus a height listener:

```html
<iframe src="/beat/?embed=1#Kevin-Mok" title="Beat contribution heatmap"></iframe>
<script>
  addEventListener('message', event => {
    if (event.data?.type !== 'beat-embed-height') return
    document.querySelector('iframe').style.height = event.data.height + 'px'
  })
</script>
```

The embedded page posts `{type: 'beat-embed-height', height}` on load and whenever the calendar resizes, so the frame never scrolls.

## Tech stack

| Layer | Evidence in this repo | Why chosen |
|---|---|---|
| Blood 0.0.26 | [Calendar](core/calendar.blood), [range slice](core/history.blood), [palette](core/palette.blood), [state](app/state.blood) | Validate the feed, slice any date range and drive UI state without a JavaScript application framework. |
| Blood timeline exports | [Timeline](app/timeline.blood), [selection](core/timeline.blood) | Supply calendar cells, colours, totals, labels and commit-search URLs to both interactive pages. |
| Blood image | [Poster](app/poster.blood), [text](app/text.blood), [ABI](app/abi.blood) | Composite Hack glyphs, bloom and heatmap pixels directly into an RGBA buffer and encode one PNG. |
| WebAssembly | [Poster host](web/host.js), [poster bridge](web/bridge.js), [activity](web/activity.js), [timeline](web/timeline.js) | Connect the browser's forms, HTTP and download APIs to the same renderers used in tests. |
| Bloodstack Airlock fluid | [Browser bridge](web/frames.js), [MIT notice](web/LICENSE-blood) | Advances the same fluid module Bloodstack ships, so peak days pulse against real motion rather than a canned clip. |
| WebCodecs and mp4-muxer 5.2.2 | [Worker](web/encode.js), [licence](web/LICENSE-mp4-muxer) | Encode H.264 in a worker and package it as MP4 without a server. |

## Run locally

Install Blood 0.0.26, `wasm-ld-19`, Node 22 and pnpm. In this checkout:

```sh
pnpm dev
```

The wrapper builds the release and serves only `web/` on an available port. `pnpm start` does the same. Set `BLOOD_WASM_LD` to use another linker.

## Verify and publish

```sh
pnpm test
node scripts/social-preview.mjs    # compose assets/social-preview.png at 1280 × 640
node scripts/check-preview.mjs     # compare the live card bytes
```

With Python 3 and Pillow installed, this checks and lints Blood, runs sibling tests, builds WASM, decodes both a two-pixel fixture and the real poster, and exercises every timeline and calendar export. See [browser checks](docs/smoke-tests.md) for the interactive, range, download and phone checks. With `playwright-core` on `NODE_PATH`, `node scripts/chrome.cjs URL` drives the poster, `node scripts/activity.cjs URL` the activity page and `node scripts/timeline.cjs URL` the slider. `social-preview.mjs` needs the same `playwright-core` plus a built `web/`, because it screenshots the real page rather than drawing a card.

To publish, run `node scripts/publish.mjs`, which tests and copies the release into the sibling Bloodstack checkout; review and commit the site changes there. After deployment, `node scripts/publish.mjs --verify` compares all 32 assets against production. The activity timer rewrites `timeline.json` every 15 minutes, so that one file can differ between runs; every other asset must match.

## Link preview

![Beat card: header, handle field, rolling 365-day calendar and the real contribution summary over a caption band](assets/social-preview.png)

`assets/social-preview.png` is the GitHub card, composed by `scripts/social-preview.mjs` from a screenshot of the local build's `/beat/` page: the header, handle field, the rolling 365-day calendar and the real contribution summary, over a caption band in Beat's own palette. Upload it at **Settings → General → Social preview → Edit → Upload** in the repository; GitHub has no API for that setting. The live `/beat/` page carries its own card, `web/activity.png` at 1200 × 630, and `node scripts/check-preview.mjs` proves the served bytes equal the local file.

## Refresh the activity snapshot

The activity page reads a saved public commit snapshot for the bundled account, so date, month and year changes paint instantly and send no GitHub commit search request. Build it once and refresh it every 15 minutes:

```sh
node scripts/refresh-activity.mjs --full --no-publish   # first seed
node scripts/refresh-activity.mjs                       # last two days, then publish data
scripts/install-activity-timer                          # systemd user timer, every 15 minutes
```

`refresh-activity.mjs` walks local git history first, then GraphQL
`commitContributionsByRepository` per quarter and REST commits for windows local
history does not cover. It resolves every repository through `/repos/{owner}/{repo}`
and skips private repositories, so only public names reach the bundle. A missing
token falls back to local git plus the keyless contributions API. The raw
`assets/commits-all.json` and generated `web/activity.json` are ignored; the timer
copies `activity.json` and `timeline.json` into the sibling Bloodstack checkout,
commits only those paths when their bytes change, and pushes them for deployment.
Inspect the timer with `systemctl --user list-timers beat-activity.timer` and
`journalctl --user -u beat-activity.service`.

`scripts/repo-created.mjs` snapshots one owner's public repository creation
dates into `assets/blood-stack-repos.json`, newest first. The refresh runs it
before the bundle, so a new repository updates the created count on both the
page and the film:

```sh
node scripts/repo-created.mjs --check --expect 34   # 2026-12-24..2026-12-31
node scripts/repo-created.mjs --owner Kevin-Mok --kind user
```

The page counts only owners whose creation dates it has, so a partial answer
still reads true. A live feed asks GitHub once per owner, stops paging when the
oldest page is older than the selected range, and omits the count when the
listing fails or hits the rate limit.

## Logo

Two SVGs carry the brand, both measured from the delivered art
`assets/beat-app-icon.jpeg` and `assets/beat-logo-site.jpeg`.

- `web/beat.svg` is the app icon and the favicon: five columns of 60 px square
  blocks with 15 px gaps on a 512 canvas, heights 3, 4, 2, 5, 3, rows fading
  `#ff5973`, `#fe425b`, `#ff2246`, `#c81228`, `#620e1e`, on a `#0c0d11` tile
  with a `#2d2f3b` border and a 100 px radius.
- `web/beat-lockup.svg` is the header lockup: the same icon plus the octagonal
  `Beat` wordmark as traced paths on a `#8e0b21` → `#f5efeb` horizontal
  gradient. The header is one image at 105 px tall (2.5x the original 42 px
  mark, wrapping under the nav on phones), and its alt text is `Beat`.

The wordmark is traced from the reference JPEG by `scripts/trace-wordmark.py`
(eight contours: four letters and four counters), which keeps the delivered letter
shapes instead of substituting a system font. Rendered at 10 px per unit, the
traced letters match the reference at IoU 0.97–0.99.

The proof strip at 256/64/32/16 px plus both lockup sizes is
`docs/logo-prototypes/applied.png`, rendered from `applied-sheet.html`:

```sh
google-chrome --headless --disable-gpu --no-sandbox --hide-scrollbars \
  --force-device-scale-factor=2 --window-size=900,700 \
  --screenshot=docs/logo-prototypes/applied.png \
  "file://$PWD/docs/logo-prototypes/applied-sheet.html"
```

## Font and sample assets

[Hack Bold](web/LICENSE-Hack.md) and its precomputed atlas ship with the app. To rebuild the atlas, install Pillow, fontTools and Brotli and run `python3 scripts/atlas.py`. After an intentional rendering change, rebuild WASM and run `node scripts/verify.mjs --example` to update the sample — review the image before publishing. Rebuild the sample movie after the PNG with `node scripts/movie.mjs` and FFmpeg with libx264; the browser check uses ffprobe.

## Make the 14-second Bloodshot example

Use Bloodshot CLI 0.1.2, Python 3, fontTools and Brotli, then render the silent 1080p60 cut from the repository root:

```sh
scripts/render-film
```

The four shots show active days, December contributions, the busiest day and the complete poster, and the December bars use the real daily counts. To edit elsewhere, use `bloodshot project package .blood/beat.json -o beat-film` and include the Hack and Airlock notices from `web/` when sharing the source assets.

For another account, generate its poster and choose **Copy prompt**, then paste the [personalized instructions](prompts/beat-film.md) into a local coding agent to adapt the sample timeline. The site serves a static film and never runs the agent. Publishing requires ffprobe to check both films for 840 and 420 frames.

## Bloodstack commit highlight

Watch the [10-second cut](assets/bloodstack-2x.mp4) or the [17-second cut](assets/bloodstack.mp4).
Both end with a three-second invitation to [bloodstack.dev](https://bloodstack.dev/).

The [daily snapshot](assets/bloodstack-commits.json) counts @Kevin-Mok’s 1,552 GitHub commit contributions in Blood Stack during 2026. The red scene names the organization and ranks Brightwick, Bloodstack and Bond by commits. The dark chart labels each day from December 24–31 once and adds `+34 NEW REPOSITORIES`, the public repositories [assets/blood-stack-repos.json](assets/blood-stack-repos.json) records as created in those eight days. December 28 peaked at 278 commits. The calendar includes one additional contribution. The organization-filtered GitHub GraphQL contributionsCollection includes private activity visible to the account. Only public repositories appear by name. Public commit search can show a different total.

To rebuild, run `scripts/render-bloodstack` with the film dependencies above, FFmpeg with librsvg and libx264, and [Bloodstack](https://github.com/blood-stack/bloodstack) checked out at `../bloodstack` for the wordmark. The editable Bloodshot projects are `.blood/stack/beat.json` and `.blood/stack/visit.json`. Use `--dry-run` to validate the timelines without encoding. The script checks both cuts before copying each to `assets/`.

## Data and privacy

The saved test fixture is [assets/timeline-test.json](assets/timeline-test.json), frozen at December 31, 2026. The live `/beat/` page reads the generated `activity.json` snapshot for its bundled account, so its date changes send no commit search request. Other accounts send the entered username to the [GitHub Contributions API](https://github-contributions-api.jogruber.de/) and the selected range to [GitHub commit search](https://docs.github.com/en/search-github/searching-on-github/searching-commits). Their caches, rate limits and GitHub visibility settings affect the result. The public site needs no access token; the local refresh timer uses the maintainer's token and publishes only public repository names. Failed requests never substitute the example.

Video export needs a secure context and a browser with WebCodecs H.264 encoding, so use the HTTPS site or localhost. A plain HTTP Tailscale address supports the example and PNG export.

## Limits

- The poster reflects the API's answer for public contributions, not your local commits; private or hidden activity will not appear.
- A poster fetches the account's whole public feed, because any date can be chosen; long-lived accounts send a larger response, capped at 524,288 bytes and 8,036 days by Blood.
- The activity feed counts public commits from the default branches of public repositories. GitHub commit search allows about 10 requests a minute and caps a result set at 1,000 commits, so a wide range may show the first 1,000 and say so.
- The created-repository count reads public repository creation dates for the owners the feed names, so a private repository never appears in it and an unreadable owner drops out instead of guessing.
- Cells zoom with the range: up to 140 days use large cells and a compact caption, longer ranges use the 53-week year grid.
- The four-second loop is silent by design, and export depends on WebCodecs being available.
- The bundled example is a saved response, so it can differ from the account's current calendar.
- The browser bridge, activity feed and encoder are JavaScript; Blood owns the calendar, palette, layout and pixels.

## License

[Bloodstack's Airlock module](web/LICENSE-blood) is MIT, [mp4-muxer](web/LICENSE-mp4-muxer) ships under its own notice, and [Hack Bold](web/LICENSE-Hack.md) ships with its own licence terms. No repository-wide licence file is declared yet.

The original highlight uses Git LFS. Run `git lfs pull` before publishing.

The 7-second 2× highlight plays once when half visible unless reduced motion is enabled.
