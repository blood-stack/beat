# Instant activity data and a 15-minute systemd refresh

## Purpose

The activity page must change date ranges with no waiting: bars animate into
place, the feed paints on the next frame, and no GitHub commit search request
runs for the bundled account. A user systemd timer refreshes the snapshot every
15 minutes from local git history first and GitHub second, then publishes only
the changed data files.

## Measured facts (2027-01-01)

| Fact | Evidence |
|---|---|
| Search is the bottleneck | `author:Kevin-Mok author-date:2026-01-01..2026-12-31` returned 5,577 commits across 100 repositories; the live page hit the 10-search/minute cap after 6 pages. |
| GraphQL exposes repository counts | One `contributionsCollection` query for 2026 listed 100 repositories and their contribution totals. |
| The REST commits endpoint is not search-limited | `/repos/{owner}/{repo}/commits?author=…&since=…&until=…` uses the 5,000/hour core quota and pages past 1,000 results. |
| Local clones cover most work | `/home/kevin/coding/**/.git` holds the Blood repos; local commits can fill repo/day data without any GitHub request. |
| Private names must stay out | The calendar counts private activity, but the published bundle carries repository names, so every repository is resolved through `/repos/{owner}/{repo}` and skipped when `private` is true. |

## Decisions

- **Snapshot shape:** `assets/commits-all.json` is the raw reduced commit
  snapshot (sha, repo, url, title, ISO day, time) and is git-ignored because a
  timer rewrites it. `scripts/activity-data.mjs` compacts it into
  `web/activity.json` with one object per day and its repository counts.
  `web/activity.json` is git-ignored too; the published copy in Bloodstack is
  the site's data.
- **Page load:** `web/activity.js` fetches `./activity.json` once at boot. If the
  author matches, every date, month and year change filters that bundle in
  memory and paints immediately with no request, no debounce and no loading
  state. Other accounts keep the live commit search path.
- **Motion:** calendar cells transition their ring and scale over 140 ms, feed
  day cards rise in over 180 ms, repository bars grow from zero over 220 ms,
  and date typing paints on the next animation frame. Reduced motion removes
  every transition.
- **Full seed:** GraphQL `commitContributionsByRepository` per calendar quarter
  (max 100 repositories per window), REST commits for repository windows whose
  local commit count is below GitHub's contribution count. Empty or fully local
  windows skip the REST call.
- **Incremental refresh:** scan local git history for the last two days, query
  GraphQL for the same window, and fetch REST commits only for repositories the
  local scan does not cover. Merge by short SHA into the existing snapshot.
- **Publishing:** the refresh copies `activity.json` and `timeline.json` into
  `~/coding/blood/bloodstack/plans/prototype/beat/`, commits only those paths,
  fetch/merges `origin/main` and pushes `HEAD:main`. A missing token or site
  checkout leaves the local data refreshed and says so.
- **Timer:** user-scope `beat-activity.service` (`Type=oneshot`,
  `TimeoutStartSec=20min`) plus `beat-activity.timer`
  (`OnCalendar=*:0/15`, `Persistent=true`). Units live in `deploy/` and are
  linked by `scripts/install-activity-timer`.
- **Failure mode:** no GitHub token falls back to local git plus the keyless
  contributions API, so the timer still refreshes local work.

## Work

- [x] Seed once: `node scripts/refresh-activity.mjs --full --no-publish`.
- [x] Verify `scripts/activity-data.mjs --check` and the browser page with no
  commit-search request for Kevin-Mok.
- [x] Add the snapshot/bundle ignores and the systemd units.
- [x] `scripts/install-activity-timer --check`, install, start once, read the
  journal, `list-timers`, and confirm linger.
- [ ] Publish the bundle to Bloodstack and verify the live page.
- [x] Update README, smoke tests and release list.

## Evidence (2027-01-01)

- Seed: `local git: 87 repositories, 2,852 commits`, then
  `github: fetched 3,048 commits, skipped 76 repo windows covered locally`;
  `wrote assets/commits-all.json (5,891 commits)` and
  `web/activity.json: 5,829 commits over 650 days`. An incremental dedupe pass
  removed 62 duplicate short SHAs, leaving 5,830 commits over 650 days.
- `node scripts/activity-data.mjs --check` printed
  `PASS activity bundle Kevin-Mok: 5,830 commits over 650 days`.
- `pnpm test` passed every Blood test and the timeline fixture.
- Browser checks printed `PASS activity at 390 and 1280`, including zero
  commit-search requests for the bundled account, no loading state, a sub-second
  month change and non-zero bar/cell transition durations.
- `scripts/install-activity-timer --check` verified the units;
  `install` printed `enabled`, the next run at the quarter hour and
  `Linger=yes`.
- The installed timer fired on its own at 11:00:07, stayed six seconds in local
  git and eight in GitHub, wrote 5,840 commits and published them; the next run
  is 11:15. This is the timer proof, not only a manual start.
- `systemctl --user start beat-activity.service` finished in six seconds and
  wrote 5,832 commits; a second start published new local work. The journal
  shows the local and GitHub phases and `published refreshed activity data`.
- The first loop bug was found and fixed: generated
  `chore(beat): refresh activity data` commits in the site checkout fed back
  into the next snapshot. The scan now skips that checkout and the filter drops
  those titles.

## Verification

- `node scripts/activity-data.mjs --check` prints the commit and day totals.
- `node scripts/refresh-activity.mjs --full --dry-run` reports the configured
  author, token, roots and snapshot size without network work.
- Browser check asserts changing a day/month/year paints the feed and sends
  zero search requests for the bundled author.
- `systemctl --user is-enabled beat-activity.timer`, `list-timers` and
  `loginctl show-user kevin -p Linger` prove the timer is installed and survives
  logout.
- Live `node scripts/publish.mjs --verify` printed
  `matches all 31 release files`; the live `activity.json` reports 5,840 commits
  over 650 days. Live `node scripts/activity.cjs` printed `PASS activity at 390
  and 1280` with zero search requests.
- Live `node scripts/publish.mjs --verify` still matches every release file;
  `git -C ../bloodstack log -1` shows the data refresh commit.

## Risks

- A 15-minute push cadence adds data commits to the Bloodstack repository; only
  the two data files are committed and only when their bytes change.
- Local commits may not be pushed to GitHub, so the site can momentarily show
  work before GitHub does.
- The GitHub token is optional; without it REST windows are skipped and only
  local/calendar data refreshes.
- The snapshot grows with every commit; it is a plain JSON file and the bundle
  only stores day/repository counts.
