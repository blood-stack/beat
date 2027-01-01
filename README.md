# Beat

**Turn a year of public GitHub activity into a 1920 × 1080 poster and a four-second loop, rendered and encoded in your browser by Blood compiled to WebAssembly.**

[Make your poster](https://bloodstack.dev/beat/) · [Watch the loop](https://bloodstack.dev/beat/example.mp4) · [7-second film](https://bloodstack.dev/beat/highlight-2x.mp4) · [14-second film](https://bloodstack.dev/beat/highlight.mp4) · [Browser checks](docs/smoke-tests.md) · [Plan](plans/beat.md)

![Beat poster showing Kevin-Mok's 5,662 contributions](web/example.png)

*The shipped sample poster: @Kevin-Mok's 5,662 contributions over Dec 28, 2025 – Dec 31, 2026, rendered from the saved public response in [assets/kevin-mok.json](assets/kevin-mok.json). Peak days carry a bloom; the rest of the calendar uses a logarithmic scarlet ramp.*

GitHub's green grid answers "did I commit?" but not "what did the year look like". Beat makes that second question a single image you can post. Enter a handle, and Beat sums the returned daily counts, lines up Sundays, maps activity to scarlet on a logarithmic scale, and composites the whole poster — glyphs, bloom, heatmap — into one RGBA buffer before encoding a PNG. In the recorded real data the busiest day had 344 contributions and the median active day had eight, which is exactly why the scale is logarithmic.

The site is a static page: the poster, the PNG encoder and the animation all run in the browser from one WASM build. No account, no access token, no server-side rendering.

## What you can do today

| Try it | What happens |
|---|---|
| Enter a handle, press **Generate** | A new poster appears for that account and the previous render is cancelled |
| **Download PNG** | A 1920 × 1080 PNG that matches the preview pixel for pixel |
| **Download MP4** | A silent four-second loop, 1920 × 1080 at 60 fps, 240 frames |
| **Pause** | Freezes the loop in place; reduced-motion settings disable autoplay |
| **Copy prompt** | Copies instructions that adapt the 14-second example film for your account |

## Tech stack

| Layer | Evidence in this repo | Why chosen |
|---|---|---|
| Blood 0.0.26 | [Calendar](core/calendar.blood), [palette](core/palette.blood), [state](app/state.blood) | Validate the feed and drive UI state without a JavaScript application framework. |
| Blood image | [Poster](app/poster.blood), [text](app/text.blood), [ABI](app/abi.blood) | Composite Hack glyphs, bloom and heatmap pixels directly into an RGBA buffer and encode one PNG. |
| WebAssembly | [Host](web/host.js), [memory bridge](web/bridge.js) | Connect the browser's form, HTTP and download APIs to the same renderer used in tests. |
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
```

With Python 3 and Pillow installed, this checks and lints Blood, runs sibling tests, builds WASM, and independently decodes both a two-pixel fixture and the real poster. See [browser checks](docs/smoke-tests.md) for the phone, download and cancellation checks; `node scripts/chrome.cjs URL` drives them with Chrome when `playwright-core` is on `NODE_PATH`.

To publish, run `node scripts/publish.mjs`, which tests and copies the release into the sibling Bloodstack checkout; review and commit the site changes there. After deployment, `node scripts/publish.mjs --verify` compares all 20 assets against production.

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

The [daily snapshot](assets/bloodstack-commits.json) counts @Kevin-Mok’s 1,552 GitHub commit contributions in Blood Stack during 2026. The red scene ranks Brightwick, Bloodstack and Bond by commits. The dark chart labels each day from December 24–31 once. December 28 peaked at 278 commits. The calendar includes one additional contribution. The organization-filtered GitHub GraphQL contributionsCollection includes private activity visible to the account. Only public repositories appear by name. Public commit search can show a different total.

To rebuild, run `scripts/render-bloodstack` with the film dependencies above, FFmpeg with librsvg and libx264, and [Bloodstack](https://github.com/blood-stack/bloodstack) checked out at `../bloodstack` for the wordmark. The editable Bloodshot projects are `.blood/stack/beat.json` and `.blood/stack/visit.json`. Use `--dry-run` to validate the timelines without encoding. The script checks both cuts before copying each to `assets/`.

## Data and privacy

The initial example uses a [saved public response](assets/kevin-mok.json) from December 31, 2026. Generating a poster sends the entered username to the [GitHub Contributions API](https://github-contributions-api.jogruber.de/). Its cache, rate limits and GitHub visibility settings affect the result. Beat uses no access token or storage. Failed requests never substitute the example.

Video export needs a secure context and a browser with WebCodecs H.264 encoding, so use the HTTPS site or localhost. A plain HTTP Tailscale address supports the example and PNG export.

## Limits

- The poster reflects the API's answer for public contributions, not your local commits; private or hidden activity will not appear.
- The four-second loop is silent by design, and export depends on WebCodecs being available.
- The bundled example is a saved response, so it can differ from the account's current calendar.
- The browser bridge and encoder are JavaScript; Blood owns the calendar, palette, layout and pixels.

## License

[Bloodstack's Airlock module](web/LICENSE-blood) is MIT, [mp4-muxer](web/LICENSE-mp4-muxer) ships under its own notice, and [Hack Bold](web/LICENSE-Hack.md) ships with its own licence terms. No repository-wide licence file is declared yet.

The original highlight uses Git LFS. Run `git lfs pull` before publishing.

The 7-second 2× highlight plays once when half visible unless reduced motion is enabled.
