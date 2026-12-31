# Beat

[Make a GitHub contribution poster](https://bloodstack.dev/beat/). Enter a GitHub username, choose **Generate**, then **Download MP4** for a silent four-second loop at 1920 × 1080 and 60 fps. **Download PNG** saves the still heatmap immediately.

[Watch the loop](https://bloodstack.dev/beat/example.mp4). Every active day glows. The strongest days pulse against Bloodstack’s Airlock fluid. Use Pause to freeze playback. Reduced-motion settings disable autoplay.

Video export needs a secure context and a browser with WebCodecs H.264 encoding. Use the HTTPS site or localhost. A plain HTTP Tailscale address supports the example and PNG export. Rendering runs in a worker, and submitting another handle cancels it.

![Beat poster showing Kevin-Mok’s 5,662 contributions](web/example.png)

Beat renders a year of public GitHub activity in your browser. It sums the returned daily counts, lines up Sundays, and maps activity to scarlet on a logarithmic scale. The image contains only the total, calendar, handle and dates.

| Layer | Evidence in this repo | Why chosen |
|---|---|---|
| Blood 0.0.26 | [Calendar](core/calendar.blood), [palette](core/palette.blood), [state](app/state.blood) | Validate the feed and drive UI state without a JavaScript application framework. |
| Blood image | [Poster](app/poster.blood), [text](app/text.blood), [ABI](app/abi.blood) | Composite Hack glyphs, bloom and heatmap pixels directly into an RGBA buffer and encode one PNG. |
| WebAssembly | [Host](web/host.js), [memory bridge](web/bridge.js) | Connect the browser’s form, HTTP and download APIs to the same renderer used in tests. |

## Data and privacy

The initial example uses a [saved public response](assets/kevin-mok.json) from December 31, 2026. Generating a poster sends the entered username to [GitHub Contributions API](https://github-contributions-api.jogruber.de/). Its cache, rate limits and GitHub visibility settings affect the result. Beat uses no access token or storage. Failed requests never substitute the example.

## Run locally

Install Blood 0.0.26, wasm-ld-19, Node 22 and pnpm. Run `pnpm dev` or `pnpm start` in this checkout. The wrapper builds the release and serves only `web/` on an available port. Set BLOOD_WASM_LD to use another linker.

## Verify and publish

Run `pnpm test` with Python 3 and Pillow installed. This checks and lints Blood, runs sibling tests, builds WASM, and independently decodes the pixel fixture and real poster. See [browser checks](docs/smoke-tests.md) for phone and download verification.

[Hack Bold](web/LICENSE-Hack.md) and its precomputed atlas ship with the app. To rebuild the atlas, install Pillow, fontTools and Brotli and run `python3 scripts/atlas.py`. After an intentional rendering change, rebuild WASM and run `node scripts/verify.mjs --example` to update the sample. Review the image before publishing.

Run `node scripts/publish.mjs` to test and copy the release into the sibling Bloodstack checkout. Review and commit the site changes there. After deployment run `node scripts/publish.mjs --verify` here to compare all 19 assets against production.

## Animation sources

[Blood](app/motion.blood) shades the surface and composites frames. The [browser bridge](web/frames.js) advances Bloodstack’s [MIT Airlock module](web/LICENSE-blood). The [worker](web/encode.js) feeds frames to WebCodecs and packages H.264 with [mp4-muxer 5.2.2](web/LICENSE-mp4-muxer), copied from the npm release. Rebuild the sample after the PNG with `node scripts/movie.mjs` and FFmpeg with libx264. The browser check uses ffprobe.

## Make the 14-second Bloodshot example

Use Bloodshot CLI 0.1.2, Python 3, fontTools and Brotli. Generate the editable
timeline from the bundled sample, validate the typography and render the
silent 1080p60 cut from the repository root.

```sh
scripts/render-film
```

The four shots show active days, December contributions, the busiest day
and the complete poster. The December bars use the real daily counts.
To edit elsewhere, use `bloodshot project package .blood/beat.json -o beat-film`
and include the Hack and Airlock notices from web/ when sharing the source assets.

[Watch the 14-second example](https://bloodstack.dev/beat/highlight.mp4).
For another account, generate its poster and choose **Copy prompt**. Paste the
[personalized instructions](prompts/beat-film.md) into a local coding agent
to adapt the sample timeline. The site serves a static film and never runs
the agent. Publishing requires ffprobe to check all 840 frames.
