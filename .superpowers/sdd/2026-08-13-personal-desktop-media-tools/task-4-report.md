# Task 4 Implementer Report

## Status

DONE — Task 4 is implemented on `codex/wikimedia-daily-scene` from base `534389396509abfd0a598300fe43cc302d27af7e`.

## Requirements implemented

- Added the generated `/tools/` route, route-aware floating navigation, tools-only CSS/JS assets, and one three-choice picker that exposes only one active workspace panel.
- Added `normalizeToolName`, exact PNG/JPEG/WebP and 20 MB validation, UTC calendar-date difference, and UTC add/subtract date shifting.
- Added local bitmap/canvas conversion with JPEG/WebP quality, recoverable errors, download naming, and object URL revocation before replacement, after download starts, when leaving conversion, and on `pagehide`.
- Conversion contains no `fetch`, XHR, beacon, form upload, or server path; the UI states `仅在本机处理`.
- Added query restoration from `?tool=` and `history.replaceState` updates for picker changes.
- Added both date modes to the same panel: date-range difference with explicit inclusion controls, and integer-day add/subtract.
- Added currency allowlist markup and selection fields only. The submit control remains disabled and there is no network/client conversion logic; Task 5 owns that connection.
- Added the confirmed circular homepage portal as one `/tools/` anchor with `文件转换`, `日期计算`, and `汇率换算` labels, between projects and calendar in the lower row.
- Preserved all existing scene, music, and request-security code; `_config.butterfly.yml` was untouched.

## TDD evidence

### RED

Command:

```text
node --test test/personal-tools-core.test.js test/personal-tools-client.test.js test/personal-inner-template.test.js test/personal-desktop-template.test.js
```

Pre-implementation result: exit `1`; `23` passed and `4` failed. Relevant expected failures:

```text
Error: Cannot find module '../source/js/personal-tools-core'
✖ renders the confirmed circular tools portal as one link with three labels
✖ renders one active tools workspace with local conversion, date modes, and currency selection markup
```

These failures were expected because both tools modules, the tools workspace, and the homepage portal did not exist.

### GREEN

Final focused command:

```text
node --test test/personal-tools-core.test.js test/personal-tools-client.test.js test/personal-inner-template.test.js test/personal-desktop-template.test.js
```

Result: exit `0`; `34/34` passed, `0` failed. Coverage includes the exact 20 MB boundary, unsupported PDF rejection, DST-independent and leap-year date behavior, add/subtract modes, query restoration/replaceState, bitmap/canvas conversion without upload, and URL cleanup on replacement, download, and pagehide.

One intermediate run passed `32/33`: the production portal was correct, but the negative test greedily scanned beyond `</a>` into the page's search form. The assertion was narrowed to the extracted portal fragment, after which focused tests passed. During self-review, download-start cleanup was added with a regression test, raising the focused count to `34`.

## Verification

- `npm test` — exit `0`; `121/121` passed, `0` failed.
- `npm run build` — exit `0`; generated `tools/index.html`, `css/personal-tools.css`, `js/personal-tools-core.js`, `js/personal-tools.js`, and the updated homepage. Existing unrelated Hexo `No layout` warnings remained for archive/tag/post routes.
- Generated artifact inspection — `public/tools/index.html` contains one `data-tools-workspace`, one selector for each tool, and all three Task 4 assets; `public/index.html` contains one `tools-portal desktop-object`.
- Static network scan — no `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, or `FormData` in `source/js/personal-tools.js`.
- `git diff --check` — exit `0`, no output.
- `git status --short -- _config.butterfly.yml` — no output.

## Files changed

- `source/js/personal-tools-core.js` (new)
- `source/js/personal-tools.js` (new)
- `source/css/personal-tools.css` (new)
- `scripts/personal-inner-pages.js`
- `scripts/lib/personal-inner-template.js`
- `scripts/lib/personal-desktop-template.js`
- `source/css/personal-desktop.css`
- `source/_data/personal-desktop.yml`
- `test/personal-tools-core.test.js` (new)
- `test/personal-tools-client.test.js` (new)
- `test/personal-inner-template.test.js`
- `test/personal-desktop-template.test.js`
- `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-4-report.md` (this report)

## Self-review, risks, and cleanliness

- Scope review: currency is deliberately markup/selection only; no Task 5 exchange function or request orchestration was added.
- Security review: image conversion never leaves the browser and object URL ownership is explicit.
- Behavior review: tool changes revoke conversion output before hiding the panel; invalid tool query values fall back to `convert` without silently rewriting the initial URL.
- Visual review was limited to the locked source image and structural/CSS comparison; interactive in-app Browser QA remains Task 7.
- No dependencies were added, no unrelated refactor was performed, and no known Task 4 correctness concern remains.

## Commits

- Implementation commit: `2945896` (`feat: add local personal tools`).
- Report commit: this report will be committed separately so the implementation hash remains exact.

## Review fix round 1 — keyboard-operable tool tabs

### Finding addressed

The task reviewer found that the picker used `role="tablist"` with roving `tabindex`, but only click listeners existed. A keyboard-only user could focus the selected tab but could not reach the two inactive tabs.

### Change

- Added the standard automatic-activation tab keyboard pattern in `source/js/personal-tools.js`.
- `ArrowLeft` and `ArrowRight` move with wraparound; `Home` selects the first tab; `End` selects the last tab.
- Each keyboard move calls the existing `selectTool` path, then focuses the destination. This keeps focus, roving `tabindex`, `aria-selected`, panel visibility, query `replaceState`, and conversion-output cleanup synchronized.
- Added a production-client regression that starts from the restored `date` query, exercises forward navigation, forward and backward wrapping, Home, and End, and verifies focus, ARIA state, panel visibility, and query history.

### TDD evidence

RED command:

```text
node --test test/personal-tools-client.test.js
```

Pre-fix result: exit `1`; `5/6` passed and the new keyboard test failed because ArrowRight left the destination tab's focus count at `0` instead of `1`.

GREEN command:

```text
node --test test/personal-tools-client.test.js
```

Post-fix result: exit `0`; `6/6` passed, `0` failed.

### Final verification after fix

- Focused Task 4 suite: `35/35` passed, `0` failed.
- Full `npm test`: `122/122` passed, `0` failed.
- `npm run build`: exit `0`; regenerated only `js/personal-tools.js`. Existing unrelated Hexo missing-layout warnings remained.
- `git diff --check`: exit `0`, no output.
- Static scan found no `fetch`, XHR, beacon, WebSocket, or FormData path in `source/js/personal-tools.js`.
- `_config.butterfly.yml` status remained clean.

### Fix files

- `source/js/personal-tools.js`
- `test/personal-tools-client.test.js`
- `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-4-report.md`

### Fix commit

- Pending at report update; the final response records the exact hash.
