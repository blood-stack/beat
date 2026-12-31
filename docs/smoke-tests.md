# Check a Beat release

Open the printed preview address in Chrome. Run these checks again on the deployed URL.

- **Action** Open the page at 390, 768, 1280 and 1440 pixels wide.
  **Expected** All controls fit. The initial example shows @Kevin-Mok and 5,662 contributions.
- **Action** Submit a public GitHub login and click Download PNG.
  **Expected** The new handle and dates appear. The downloaded PNG matches the preview at 1920 × 1080.
- **Action** Submit a second account, then an invalid login such as a/b.
  **Expected** The file name changes with the second poster. An error replaces the loading message and disables download for the invalid login.
- **Action** Open the printed phone address through Tailscale on mobile data.
  **Expected** The same form loads and creates a downloadable image.

Run `node scripts/chrome.cjs URL` with Chrome installed and playwright-core
available via NODE_PATH to exercise the responsive layout, invalid input,
two live submissions and exact preview/download equality.

- **Action** Generate a poster on HTTPS in Chrome. Wait for Download MP4, play, pause and save the loop.
  **Expected** Fluid moves behind the poster, every active cell glows, and peak cells pulse. ffprobe reports 240 frames over four seconds at 1920 × 1080.
- **Action** Start a second render before the first finishes.
  **Expected** The old video disappears immediately and only the new handle becomes downloadable.

## Bloodshot example

- **Action** Render the example from the README. Inspect frames 90, 335, 510 and 724.
  **Expected** The numbers read 266, 2,750, 344 and 5,662. No cropped digits or competing labels.
- **Action** Probe the MP4 with ffprobe and run `bloodshot qa --video .blood/beat-highlight.mp4`.
  **Expected** All 840 frames decode at 1920 × 1080, 60 fps. Check the three cuts and the final poster hold.
- **Action** Play the 7-second 2× example, check the 14-second original download and copy the prompt after generating two different posters.
  **Expected** Each copy includes the corresponding handle. If clipboard access is blocked, the text is selected for manual copying. Only GET requests are needed.

## Bloodstack commit highlight

- **Action** Play both Bloodstack films linked in the README.
  **Expected** Hack Bold titles show eight active days, 1,548 commits and 278 on December 28. The calendar lights only the last eight dates. The logo and “Explore bloodstack.dev” close both cuts at normal speed.
