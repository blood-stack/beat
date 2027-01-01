# Check a Beat release

Open the printed preview address in Chrome. Run these checks again on the deployed URL.

## Contribution activity

- **Action** Open `/beat/` at 390, 768, 1280 and 1440 pixels wide.
  **Expected** The 105 px Beat lockup sits over the nav (the nav wraps below it at 390 pixels) and the summary names the account and the rolling window: `@Kevin-Mok · N contributions in the last 365 days…`. The black-and-red calendar fills its card; at 390 pixels the year stacks as two half-year grids with no horizontal scroll, the year picker opens on `Last 365 days` and lists every public year, and the default calendar runs from JAN 2, 2026 to JAN 1, 2027.
- **Action** Click a calendar day, a month label, a different year, `Last 365 days` and a typed From/To date.
  **Expected** The feed paints on the next frame with no loading message, repository bars grow into place, and the browser address carries `#NAME/START/END`. A month at either end of the rolling window titles itself with its own year; `Last 365 days` returns to the rolling grid.
- **Action** Watch the Network panel while changing dates for the bundled account.
  **Expected** No request to `api.github.com/search/commits`; the saved snapshot answers locally.
- **Action** Open `/beat/` for the bundled account and read the line under the feed title, then pick a single old day.
  **Expected** The range sentence ends with ` · 34 new in blood-stack` for DEC 2–31, 2026 and drops the suffix for a day with no creation dates. The owner name links to its GitHub profile.
- **Action** Enter a second public account and watch the Network panel.
  **Expected** One `api.github.com/orgs/…/repos` or `/users/…/repos` listing per owner named in the feed, sorted by creation, and the same ` · N new in <owner>` suffix. A rate-limited or failed listing leaves the commit sentence unchanged.
- **Action** Scroll to the feed.
  **Expected** Each day says how many commits and repositories it contains. Repository rows show plain names, a count and a red bar. A wide range says it shows the first 1,000 commits when the API total is larger.
- **Action** Force a rate limit by loading several ranges quickly.
  **Expected** “GitHub's search limit is reached. Try again in N seconds.” replaces the rows and no request retries automatically.
- **Action** Submit an invalid or missing login.
  **Expected** The message names the problem and the previous activity stays visible.

Run `NODE_PATH=… node scripts/activity.cjs URL` with Chrome and playwright-core; it answers both APIs from `assets/`, so it needs no network. It checks the calendar, day/month/year selection, arrow keys, rate limits, hostile repository text and page overflow at 390 and 1280. `--shot` writes `web/activity.png`.

## Poster

- **Action** Open `/beat/poster.html` at 390, 768, 1280 and 1440 pixels wide.
  **Expected** All controls fit. The initial example shows @Kevin-Mok and 6,050 contributions over Jan 2, 2026 – Jan 1, 2027, the last 365 days.
- **Action** Choose 30 days, 90 days or a manual From/To range, then Generate.
  **Expected** The preview dates and total change to that range. Dates under 140 days get larger cells and month/weekday labels; longer ranges stay the year grid.
- **Action** Submit a public GitHub login and click Download PNG.
  **Expected** The new handle and dates appear. The downloaded PNG matches the preview at 1920 × 1080.
- **Action** Enter a reversed range and Generate.
  **Expected** “Start date must be on or before the end date.” appears and the previous poster stays downloadable.
- **Action** Submit a second account, then an invalid login such as a/b.
  **Expected** The file name changes with the second poster. An error replaces the loading message and disables download for the invalid login.
- **Action** Open the printed phone address through Tailscale on mobile data.
  **Expected** The same form loads and creates a downloadable image.

Run `node scripts/chrome.cjs URL` with Chrome installed and playwright-core
available via NODE_PATH to exercise the responsive layout, invalid input, the
chosen range, the contribution API answered from the saved sample, and exact
preview/download equality.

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

## Embed

- **Action** Open `/beat/?embed=1#Kevin-Mok` at 390 and 1280 pixels wide.
  **Expected** The header, handle field, range controls, feed, note and footer are gone; the calendar, its summary, the year picker and the legend remain, with no horizontal scroll. The page posts `{type: "beat-embed-height", height}` to its parent on load and after a resize.
- **Action** Open `/beat/#octocat` without a date range.
  **Expected** A bare `#username` hash opens that account's rolling 365-day calendar, the same as `/beat/` with the handle typed in.
- **Action** Open `https://bloodstack.dev/#beat` and scroll to the section.
  **Expected** The frame reports its height and the calendar appears without a scrollbar; typing `octocat` and pressing **Show heatmap** reloads the frame with that account. `Read the full feed ↗` opens `/beat/`.

## Snapshot refresh

- **Action** Run `node scripts/activity-data.mjs --check`.
  **Expected** It prints the author, commit total and day count.
- **Action** Run `systemctl --user list-timers beat-activity.timer` and `systemctl --user start beat-activity.service`, then read `journalctl --user -u beat-activity.service -n 20`.
  **Expected** The timer is active every 15 minutes and the service finishes with the refreshed commit and day totals.
- **Action** Change a local repository with a commit, then start the service again.
  **Expected** The new local commit appears in `web/activity.json` and the Bloodstack data commit follows.

## Timeline

- **Action** Open `/beat/timeline.html`, drag both handles and click a bar.
  **Expected** The focus chart and readout follow the window, Back zooms out and the commit feed follows the dates.

Run `NODE_PATH=… node scripts/timeline.cjs URL` to check the slider at 390 and 1280 with both APIs answered from `assets/`. `--shot` writes `web/timeline.png`.

## Link preview

- **Action** Run `node scripts/social-preview.mjs` after a `pnpm build`.
  **Expected** It writes `assets/social-preview.png` at 1280 × 640 under 1 MB, showing the real header, handle field, rolling 365-day calendar and current contribution summary over the caption band.
- **Action** Run `node scripts/check-preview.mjs`.
  **Expected** It passes: `/beat/` names `activity.png` in `og:image` and serves bytes equal to `web/activity.png`.
- **Action** Open the repository on GitHub and read the shared link.
  **Expected** The uploaded card appears once it is set at Settings → General → Social preview → Edit → Upload; the API cannot set it.

## Bloodstack commit highlight

- **Action** Play both Bloodstack films linked in the README.
  **Expected** Hack Bold titles show eight active days, 1,548 commits and 278 on December 28. The calendar lights only the last eight dates. The red ranking names `BLOOD-STACK / ORG`, and the dark chart adds `+34 NEW REPOSITORIES`. The logo and “Explore bloodstack.dev” close both cuts at normal speed.
