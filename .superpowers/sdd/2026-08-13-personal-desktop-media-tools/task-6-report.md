# Task 6 Report — Confirmed Homepage Composition, Accessibility, And Responsive Polish

## Status

DONE

## What changed

- Reordered the homepage DOM so its mobile content sequence is scene, identity, latest, projects, tools, calendar, and moments; the desktop-only music-summary/random-walk pair remains summary-first and is placed upper-right through named grid areas.
- Added the locked `>=1280px` CSS Grid areas for scene/media, identity/latest, and the unequal project/tools/calendar/moments lower row.
- Kept the `768–1279px` two-column layout and made the `<768px` content sequence single-column with the fixed dock outside flow.
- Raised persistent music controls to 44 px targets and added a semantic styling hook to all six previous/play/next controls.
- Constrained dock/queue/search/tool surfaces against the viewport and retained dock-height plus safe-area body padding.
- Restrained hover/focus lifts to 2–4 px and kept the record spin as the only continuous animation, disabled by the existing reduced-motion rule.
- Added one low-opacity ambient botanical pseudo-element over the existing ambient image. Optional pointer parallax was intentionally omitted.
- Added rendered-markup regression coverage for semantic ordering, labels, and music-control hooks.

## TDD evidence

### RED

Command:

`node --test test/personal-desktop-template.test.js test/personal-inner-template.test.js test/personal-desktop-core.test.js`

Observed before implementation: 45 tests, 42 passed, 3 failed.

- The lower-row order assertion failed because sidebar “工具箱” text preceded the homepage projects object; this was narrowed to the real `<main>` boundary.
- The music CSS exposed 31–34 px controls rather than 44 px targets.
- The stylesheet had no named desktop grid areas and mobile still placed the media pair within the content sequence.

The failures were expected because those Task 6 contracts were absent.

### GREEN

Focused command:

`node --test test/personal-desktop-template.test.js test/personal-inner-template.test.js test/personal-desktop-core.test.js`

Observed after implementation and test-quality cleanup: 44 tests, 44 passed, 0 failed.

Full command:

`npm test`

Observed: 135 tests, 135 passed, 0 failed.

Build command:

`npm run build`

Observed: exit 0; 13 files generated. The only warnings were the previously recorded unrelated Hexo `No layout` warnings for theme-owned archive/tag/category/article routes.

Additional verification:

- Generated `public/index.html` object ordering and generated responsive CSS contracts were checked successfully.
- `git diff --check` passed.
- Search of touched files found no new fetch/XHR/network implementation.
- `_config.butterfly.yml` was not modified.

## Files changed

- `scripts/lib/personal-desktop-template.js`
- `scripts/lib/personal-music-template.js`
- `source/css/personal-desktop.css`
- `source/css/personal-music.css`
- `source/css/personal-tools.css`
- `source/css/personal-inner.css`
- `test/personal-desktop-template.test.js`
- `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-6-report.md`

No production JavaScript change was needed because optional parallax was omitted and all existing controllers remain intact.

## Commits

- `81948e3 style: match confirmed personal desktop`
- Report commit: recorded separately after this file was written.

## Self-review and risks

- The implementation is surgical and introduces no dependency or network-contract change.
- Unequal desktop silhouettes are preserved; only placement changed to named areas.
- The media pair is hidden below 768 px so the required mobile content order is exact; music remains available through the fixed compact dock.
- Browser visual QA is intentionally deferred to Task 7, so this task provides structural/CSS/build verification only.
- The only deferred ledger item in nearby code is Task 5's redundant amount-timer possibility; Task 6 did not touch that controller.

## Review fix round 1

Review source: `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-6-review.md`

### Findings addressed

- Restored `44 × 44 px` responsive hit areas for the mobile navigation button and search/theme utility controls; calendar previous/today/next now use `min-width` and `min-height` of 44 px while retaining small glyphs.
- Added reduced-motion overrides for desktop and music hover/focus translations. Structural centering on scene navigation/status is deliberately excluded, while identity/moment base rotations are preserved without their interaction translations.
- Replaced hook-only confidence with static CSS contract assertions for both target sizes and reduced-motion fallbacks.

### RED

Command:

`node --test test/personal-desktop-template.test.js test/personal-inner-template.test.js test/personal-desktop-core.test.js`

Observed on `f89018c`: 46 tests, 44 passed, 2 failed.

- Responsive utility target assertion found `40px × 40px` instead of `44px × 44px`.
- Reduced-motion assertion found no transform-neutralizing fallback.

### GREEN and verification

- Focused command above: 46 tests, 46 passed, 0 failed.
- `npm test`: 137 tests, 137 passed, 0 failed.
- `npm run build`: exit 0; generated the two changed CSS files, with only the previously recorded unrelated Hexo `No layout` warnings.
- `git diff --check`: passed.
- `_config.butterfly.yml`: unchanged.
- Network/config contracts: unchanged; fix is CSS plus static regression coverage only.

### Review-fix files

- `source/css/personal-desktop.css`
- `source/css/personal-music.css`
- `test/personal-desktop-template.test.js`
- `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-6-report.md`

Review-fix commit: recorded after this report update.
