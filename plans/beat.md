# Beat — GitHub heatmap built in Blood


## 1. Product

Build a public GitHub contribution poster generator at **bloodstack.dev/beat/**.

Enter a GitHub username, generate a dramatic red-and-black heatmap, download a 1920 × 1080 PNG for AI Twitter.

**All application logic, rendering, and PNG encoding written in Blood.** Compile to WebAssembly using the same approach as Bullet.

## 2. Visual direction

| Element | Treatment |
|---|---|
| Background | Near-black `#0a0a0a` |
| Contribution total | Massive Hack Bold typography with red bloom |
| Empty days | `#1b1718` |
| Low activity | `#650b19` |
| Medium activity | `#b51029` |
| High activity | `#ea2a43` |
| Peak activity | Electric scarlet `#ff2438` with luminous edges |
| Supporting text | Warm white `#f4f2ee` |

- Oversized **5,662** as the focal point.
- Full-width, seven-row contribution calendar.
- Logarithmic brightness scaling to preserve everyday activity.
- Concentrated glow around exceptionally productive days.
- GitHub handle and date range.
- No watermark, legend, settings, or promotional text in the export.

Verified your real GitHub data matches the screenshot. The busiest day had 344 contributions, while the median active day had eight.

## 3. Blood architecture

| Capability | Implementation |
|---|---|
| Language | Blood 0.0.26 |
| Compilation | `wasm32-unknown-unknown` |
| JSON parsing | Blood `std.json` |
| Calendar calculations | Pure Blood |
| Color interpolation | Pure Blood |
| Pixel rasterization | Pure Blood RGBA framebuffer |
| Typography | Blood-rendered, precomputed Hack glyph atlas |
| Glow and bloom | Blood pixel compositing |
| PNG encoding | Blood `image.png_encode` |
| Application state | Blood |
| Browser integration | Minimal WebAssembly host |

Blood's [image package](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/image/README.md) already provides PNG encoding. Its [web runtime](https://github.com/anomalyco/blood/blob/v0.0.26/pkg/ui/web/README.md) uses JavaScript for browser integration.

The default assumption permits a minimal browser bridge for WebAssembly initialization, browser events, HTTP transport and downloading bytes. No JavaScript application logic, Canvas drawing, chart libraries, React or TypeScript.

### Repository structure

```text
beat/
├── workspace.blood
├── package.lock
├── core/
│   ├── package.blood
│   ├── calendar.blood
│   ├── calendar_tests.blood
│   ├── palette.blood
│   └── palette_tests.blood
├── app/
│   ├── package.blood
│   ├── poster.blood
│   ├── poster_tests.blood
│   ├── text.blood
│   ├── state.blood
│   └── abi.blood
├── assets/
├── web/
│   ├── index.html
│   ├── host.js
│   └── beat.wasm
├── scripts/
├── plans/beat.md
├── prompts/beat.md
└── README.md
```

## 4. Implementation cards

| Card | Goal | Acceptance |
|---|---|---|
| `wasm-proof` | Compile Blood's PNG encoder to WASM | Encode and independently decode a known pixel fixture |
| `calendar` | Parse real GitHub contributions | Correct dates, totals and weekday alignment |
| `palette` | Calculate Blood intensity | Monotonic brightness and correct peak treatment |
| `raster` | Draw heatmap and glow | Pixel-level regression tests |
| `typography` | Render Hack glyphs | Accurate numbers, handles and date ranges |
| `poster` | Compose complete poster | Valid 1920 × 1080 PNG |
| `browser` | Connect browser to Blood | Username input, generation and identical PNG download |
| `publish` | Ship through Bloodstack | Live assets match the tested release |

Each card starts with failing sibling Blood tests. Finish with `blood check`, `blood lint`, the focused tests, and a release WASM build.

The first card establishes that the installed compiler and image package work together on WebAssembly before further implementation.

## 5. Worker metaprompt

**Target** — 1214-eco, one card per invocation.

**External context** — Beat's plan, Blood compiler guide, Bullet's WASM build and ABI, Bloodstack's existing design tokens.

**Success criteria** — Each card satisfies its executable checks while keeping the application implementation in Blood.

**Optimized prompt**

```prompt
Read plans/beat.md. Execute only card {{card}}.

Beat is a Blood application compiled to WebAssembly.

Write all application logic, validation, calendar processing,
state management, rendering, typography, color computation,
pixel effects and PNG encoding in Blood.

Use Blood's standard library and first-party packages first.
Verify signatures against the pinned compiler.

Keep browser glue restricted to platform operations that
WebAssembly cannot perform directly. Never move application
logic or drawing into JavaScript.

Write sibling Blood tests first. Demonstrate RED, implement
the smallest GREEN change, then run the card's done-check.

Preserve real GitHub contribution data and the specified
red-and-black visual direction. Never fabricate activity.

Update plan evidence and commit only scoped changes.
Report files, commands, exit codes and remaining risks.
```

**Adapter notes** — One shared template across all eight cards.

**Eval set** — Real Kevin-Mok data, empty calendar, extreme activity spike, uniform activity, long handle, invalid account, malformed API response and repeated exports.

**Optimization log** — Prioritize Blood ownership, visual impact, truthful data and reproducible PNG output.

**Residual risks** — WASM compatibility of PNG encoding, browser memory usage, third-party API caching and font rendering quality.

## 6. Delivery

- Initialize the standalone Beat repository.
- Save and commit `plans/beat.md` and `prompts/beat.md`.
- Follow Bullet's release-copy workflow into Bloodstack.
- Verify desktop, mobile, Tailscale and production.
- Confirm the exported poster contains exactly the same pixels as the preview.
- Preserve the existing Bloodstack featured order.

**Decision:** Minimal browser glue is acceptable. A strictly JavaScript-free deployment would require a Blood server and a different hosting architecture.

## 7. Execution record

Start from an empty checkout. Preserve unrelated Bloodstack files and the featured order.
Use the public last-year feed and sum only the returned consecutive dates. Keep the live
preview and download on one PNG URL. Roll back the site by reverting the Beat release.

- [x] Prove the image encoder in release WASM with an independent decoder.
- [x] Validate real calendar data and activity scaling.
- [x] Render pixels, type and the complete poster.
- [x] Connect the browser and verify downloads at desktop and phone widths.
- [x] Copy the release to Bloodstack. Track deployment and live verification in the site plan.
Proof RED (unbound encode), then blood check, blood lint, blood test app/abi_tests.blood, node scripts/build.mjs and node scripts/verify.mjs passed. Pillow decoded the exact dark and scarlet pixels from release WASM.
Calendar and palette RED on missing parse and color. Three calendar and two palette tests passed, including leap years, gaps, zero activity, a spike and uniform counts. Each passed check, lint and release build. The standard logarithm removes the math dependency.

Raster, text, poster and state tests first failed on missing definitions. The focused
tests then passed (1, 2, 2, 2), along with workspace check, lint and WASM build.
Pillow independently confirmed the 1920 × 1080 output and actual peak position.
The example comes from assets/kevin-mok.json, fetched from the public last-year
API on 2026-12-31. It is never a fallback for an entered account.

## Release review

The browser card failed first with missing begin and finish. The publish
checks in Bloodstack failed on the absent redirect and inventory entry.
`pnpm test` passed with 13 sibling tests, zero lint findings, a frozen
release build and both independent PNG checks. `node scripts/publish.mjs`
repeated that gate and copied ten files. `node scripts/chrome.cjs URL`
passed against the local preview at widths 390, 768, 1280 and 1440.
Kevin-Mok and octocat downloads exactly matched their preview bytes. The
Tailscale index returned 200 and matched the local index. See
[manual checks](../docs/smoke-tests.md). Physical mobile hardware remains untested.

Blood owns the calendar, application states and every exported pixel.
The two JavaScript modules expose browser and memory operations. HTML
and CSS use native form controls and Bloodstack's tokens. Blood UI web,
Switchblade and PoraUI have broader scene or component hosts than this
single form requires. Python precomputes glyph coverage from the licensed
Hack webfont and independently checks PNGs. FontTools, Brotli and Pillow
are development tools only. Node scripts follow Bullet's build, preview,
Chrome and release-copy workflows. The pinned image package is the only
Blood dependency. The browser instantiates WASM per request so scratch
memory can be reclaimed. External feed availability and caching remain
outside the renderer's control.

Milestone `feat: generate GitHub contribution posters in Blood` delivers
the source and reproducible release. Production deployment belongs to
Bloodstack's matching plan and release commit.

## Animated export

- [x] Test halos at low and peak intensity. Keep empty days dark and counts unchanged.
- [x] Use Bloodstack's MIT Airlock simulation and Blood compositing for 240 frames.
- [x] Verify 1920 × 1080, 60 fps, repeat seam, and both downloads in Chrome.
- [x] Prepare the existing site route for publication. Roll back by reverting the release.

The uploaded GIF guides the glow. Use a silent four-second MP4 for the loop.
WebCodecs provides H.264 encoding, with the MIT mp4-muxer 5.2.2 package for
container output because the pinned Blood packages lack MP4 support. Keep PNG
available when hardware, browser or secure-context restrictions prevent encoding.

The focused raster test failed on missing pulse, then passed all three cases.
The npm archive matched its published SHA-512. The local Chrome check saved
a 240-frame four-second H.264 clip and verified both PNGs. FFmpeg decoded
240 distinct downscaled frames. Mean luma change at the seam was 0.20/255.
The Tailscale sample matched the source. The site release uses 17 files.

## Bloodshot short film

Create a 14-second, 840-frame cut from the real saved calendar and existing
loop. Keep reference clips private. Use the signed Linux Bloodshot CLI
0.1.2 for editing and rendering. Python generates an editable timeline
from the fixture and converts the existing font. No app or site changes.

- [x] Validate totals and project bounds and inspect frames before rendering.
- [x] Render, decode and verify the cut. Keep output outside version control.

A longer final shot was interrupted at frame 170 of 240 even after splitting.
Run the final render independently of the terminal's command lifetime and verify
its completion receipt before joining. No partial file is a delivery artifact.

The first joined render had four flash violations. Per-shot QA located
three in the calendar scan and one during the final zoom. Slow the scan
from 2,500 to 250 pixels, darken it, and ease the reveal from 1.045×
over 90 frames. The initial shot now passes with zero flash warnings.
The portable revision includes the revised motion.

Bloodshot 0.1.2 preflight passed for 52 clips. The four renders joined
without re-encoding. ffprobe counted 840 H.264 frames at 60/1, 1920 × 1080
and 14.000 seconds. Picture QA passed with no flash violations or warnings.
A four-frame contact sheet confirmed the intended numbers. The final MP4
copy matched byte-for-byte and project verify-package passed for the
editable timeline, its movie and font. Delivery is local and silent.

## Publish the film

- [x] Confirm Chrome fails on the missing highlight before adding it.
- [x] Keep local PNG and loop generation. Serve a compressed example and a selectable coding-agent prompt as static files.
- [x] Local Chrome passed clipboard and byte-identical PNG downloads for two handles. Check production parity after deployment. The public feed must remain reachable. Revert the paired source and site commits to roll back.

- [x] Replace the compressed highlight beside the prompt with the original 14-second MP4. Verify the live bytes with publish --verify. Revert to restore the compressed example.

- [x] Use the 13.6-second frame for the video poster and social preview. Verify 20 static assets. Revert to restore the PNG preview.

- [x] Start the film once when half visible. Respect reduced motion and keep pause controls. Revert the host change for manual playback.

- [x] Preserve the original LFS film and show the separate 2× copy on both pages. Verify 420 frames at 1080p60 and retain both downloads. Revert to restore original playback.
