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
