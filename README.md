# Beat

[Make a GitHub contribution poster](https://bloodstack.dev/beat/). Enter a GitHub username, choose **Generate**, then **Download PNG**. The preview and download use the same 1920 × 1080 image.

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

Run `node scripts/publish.mjs` to test and copy the release into the sibling Bloodstack checkout. Review and commit the site changes there. After deployment run `node scripts/publish.mjs --verify` here to compare all ten assets against production.
