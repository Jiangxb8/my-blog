# Task 3 Report — Five-Day Scene Navigation

## Status

DONE. Task 3 is implemented and all required focused, full-suite, build, and diff checks pass.

## Requirements implemented

- Added `recentDateKeys(anchorDate, count, timeZone)` with newest-first Beijing date keys.
- Added bounded, non-wrapping `createSceneNavigator(...)` with one-based position reporting.
- Added five-day previous/next controls, position, dated detail links, and 44 px touch targets to home and `/scene/`.
- Made the homepage scene image itself a dated detail link.
- Cached each successfully fetched and decoded scene by date for the page lifetime.
- Preserved the current complete scene when a later fetch or image decode fails; failed navigation rolls the logical position back and shows a brief status.
- Kept image/date/title/author/license/dimensions/source/download changes atomic on the detail page.
- Updated `/scene/?date=YYYY-MM-DD` with `history.replaceState` only after a successful switch.
- Preserved initial local-fallback behavior and all existing Wikimedia validation, timeout, cache, and download contracts.
- Kept scene first in the mobile homepage order and retained the existing persistent music controller unchanged.

## Files changed

- `source/js/personal-desktop-core.js`
- `scripts/lib/personal-desktop-template.js`
- `source/js/personal-desktop.js`
- `source/css/personal-desktop.css`
- `scripts/lib/personal-inner-template.js`
- `source/js/personal-scene.js`
- `source/css/personal-inner.css`
- `test/personal-desktop-core.test.js`
- `test/personal-desktop-template.test.js`
- `test/personal-scene-client.test.js`
- `test/personal-inner-template.test.js`

## TDD evidence

### RED

Command:

`node --test test/personal-desktop-core.test.js test/personal-desktop-template.test.js test/personal-scene-client.test.js test/personal-inner-template.test.js`

Result: exit 1; 41 passed, 7 failed. Expected failures included `TypeError: recentDateKeys is not a function`, `TypeError: createSceneNavigator is not a function`, missing `data-scene-action="previous"` template controls, and client assertions showing that dated navigation/cache/failure preservation were absent.

### GREEN

Command:

`node --test test/personal-desktop-core.test.js test/personal-desktop-template.test.js test/personal-scene-client.test.js test/personal-inner-template.test.js`

Result: exit 0; 48 passed, 0 failed, no warnings.

## Full verification

- Focused Task 3 tests: 48/48 passed.
- `npm test`: 106/106 passed, exit 0.
- `npm run build`: exit 0. Hexo emitted only the pre-existing `No layout` warnings for theme-owned archive/tag/category/post paths; generation completed successfully.
- `git diff --check`: exit 0.

## Self-review

- Corrected mobile ordering so the scene is first rather than third.
- Made homepage failure status visible instead of screen-reader-only.
- Added the required whole-image detail link in addition to the dated download/detail control.
- Removed an unused local variable from homepage navigation.
- Confirmed no change to `_config.butterfly.yml`, music controller files, Cloudflare scene functions, dependencies, or unrelated formatting.

## Commits

- `3c4acad feat: browse five daily scenes` — production code and tests.
- Report commit: recorded in the subsequent report-only commit.

## Risks and concerns

- No known correctness concerns within Task 3 scope.
- Full browser interaction and visual comparison remain owned by Task 7; automated DOM/client coverage verifies bounded navigation, atomicity, cache reuse, URL updates, and failure preservation.

## Worktree cleanliness

After the production commit, only this required report file remained untracked. After the report-only commit, the worktree was clean.

## Review fix round 1

The Task 3 review identified two behavioral gaps and one coverage gap. All Important and Minor findings were addressed:

- Replaced the homepage lower-right detail affordance with a real 44 px `data-scene-download` link using `/api/daily-scene/download?date=YYYY-MM-DD`; retained the scene image as the separate dated detail link.
- Deferred navigator mutation on both home and detail until the target scene has fetched and decoded successfully. While pending, the displayed scene, `N / 5`, dated links, and endpoint state remain committed to the current scene; failure requires no rollback because no visible/navigation commit occurred.
- Added `test/personal-desktop-scene-client.test.js`, a real VM/DOM controller harness covering success-after-decode, complete preservation on fetch and decode failures, loading-disabled controls, both bounded endpoints, all five dates, dated detail/download/source consistency, and revisit cache reuse.
- Extended detail failure coverage to assert image, title, description, author, license text/link, dimensions, date, download, source, position, and history; added a held/rejected decode case that verifies pending atomicity and unchanged history.

### Review RED evidence

Command:

`node --test test/personal-desktop-template.test.js test/personal-desktop-scene-client.test.js test/personal-scene-client.test.js`

Result: exit 1; 24 passed, 3 failed. The failures proved the three review defects: homepage `2 / 5` appeared before target decode, detail `3 / 5` appeared before target decode, and the template lacked `data-scene-download` with `/api/daily-scene/download`.

### Review GREEN evidence

Command:

`node --test test/personal-desktop-core.test.js test/personal-desktop-template.test.js test/personal-desktop-scene-client.test.js test/personal-scene-client.test.js test/personal-inner-template.test.js`

Result: exit 0; 52 passed, 0 failed, no warnings.

### Review final verification

- `npm test`: 110/110 passed, exit 0.
- `npm run build`: exit 0; only the pre-existing Hexo `No layout` warnings appeared.
- `git diff --check`: exit 0.
- `79519f9 fix: make scene navigation atomic` — review fixes, expanded detail coverage, and homepage client harness.
- Remaining risk: in-app visual and network journey validation remains assigned to Task 7; the review's behavioral contracts are now executable in Node tests.
