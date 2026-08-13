# Task 7 Report — In-App Browser Functional And Visual QA

## Status

DONE

## What was verified

- Built the generated site and ran a temporary Functions-capable preview that served `public/` unchanged and delegated the real music, scene, exchange, and stats Function modules. No production dependency or preview file was added to the repository.
- Used only the Codex in-app Browser for application interaction, visible DOM, computed geometry, screenshots, console inspection, file chooser input, and responsive QA.
- Completed the browser-observable music, five-day scene, local conversion, leap/date, exchange, dark/focus/reduced-motion, overflow, and dock-clearance journeys at desktop and exact mobile contexts. Object-URL revocation and deterministic cached-pair exchange failure clearing are explicitly test-only evidence, not claimed as browser-observed.
- Produced seven required RGB PNG evidence artifacts, including two readable equal-panel source/implementation comparisons, and inspected both comparisons at original detail.

## P1 fix and TDD evidence

Finding: after minimizing, the restore affordance only cleared `closed` and left `minimized` set; the visible dock therefore remained compact and its close/full controls stayed unreachable.

RED command:

`node --test test/personal-music-client.test.js`

Observed: 16 tests, 15 passed, 1 failed. The amended restore assertion expected `is-minimized` false and received true.

GREEN command:

`node --test test/personal-music-client.test.js`

Observed: 16 tests, 16 passed, 0 failed. The restore action now clears both `closed` and `minimized`.

Browser re-verification: minimize → restore produced `.music-dock music-capsule` and a visible 44 × 44 close control; close produced `is-closed`, paused audio, and a visible restore control; reopen returned the full dock.

## Review fix round 1

The first task review rejected the saved QA evidence and found a second real P1: the expanded desktop Dock obscured calendar/moments. The following corrections were completed:

- Added a standalone direct minimize → restore regression and retained the correct state fix.
- At `>=1280px`, changed the expanded Dock to a low full-width grid and capped the queue at `86px`, while preserving `156px + safe-area` page reservation. Focused Task 7 CSS/music tests passed `38/38`.
- Re-measured at `innerWidth=1487`, `innerHeight=1058`: Dock `{x:20,y:840.5,width:1432,height:199.5}`, calendar bottom `837.8`, moments bottom `825.3`; both overlap areas are `0`.
- Replaced the dark desktop comparison with a light/open-Dock implementation capture matched to the light locked source. The CSS viewport measured `1487×1058`; the natural screenshot is `1472×1047` because the browser surface consumes 15×11 pixels, and it is proportionally contained in a 1487×1058 panel. The equal-panel comparison is a true PNG at `2974×1058`.
- Because the in-app Browser viewport backend became unstable during re-review, exact mobile evidence was rendered through a same-origin iframe with browsing-context `innerWidth=390`, `innerHeight=844`, mobile media query true, then clipped at exactly `390×844`. The mobile source panel is a documented corresponding derivation of the scene/identity/lower objects/Dock, not an unrelated crop. The equal-panel comparison is `780×844`.
- Added an auditable observation table to `design-qa.md`, including DOM values, rectangles, dated URLs, exact request counts, cross-page audio count, isolated scene failure state, conversion request log, and honest separation between observed browser behavior and test-only cleanup/failure coverage.
- Five-day request log contained exactly one request for each requested 08.12/08.11/08.10/08.09 date; revisiting 08.09 did not add a duplicate request.
- Isolated port `4178` forced `/api/daily-scene?date=2026-08-12` to fail: position/date/image/detail/download stayed at the 08.13 committed state and only the status changed to `未能载入这一天的景象`.
- Local PNG→WebP produced a blob download and tool switching removed the href; the preview log contained no upload/POST/conversion endpoint. Object-URL revocation remains asserted by the production-client regression rather than inferred from href removal.
- Browser-observed currency states include local CNY→CNY 1:1 and invalid negative amount. The previously cached CNY→USD pair prevented a deterministic live re-failure, so stale-result clearing is attributed only to the production-client test and no stronger browser claim remains.

## Browser results

- Music: real Commons OGG playback advanced; QQ failures were visibly marked/skipped; all source tabs and controls worked; home/about/tools retained source/title and one audio; explicit click resumed after hard navigation.
- Scene: `1 / 5` and `5 / 5` endpoints and dated detail/download alignment passed. Network-unavailable Commons states remained complete truthful local fallbacks. P3-only containment bars for unusual ratios remain documented.
- Tools: PNG → WebP succeeded locally with a blob URL and `.webp` download; leaving the tool cleared the href; >20 MB and PDF were rejected. Leap difference/add/subtract passed. Browser-observed currency states include a dated CNY → USD result, local same-currency 1:1, and negative-input rejection. Forced upstream stale-result clearing remains production-client test evidence only because browser HTTP caching prevented deterministic re-failure.
- Visual/accessibility: no desktop/mobile horizontal overflow; source hierarchy, soft glass/sage tokens, organic shapes, horizontal media pair, unequal lower row, mobile sequence, focus outline, dark theme, reduced motion, and fixed-dock clearance passed. Final fresh browser console had no warnings/errors.

## Review fix round 2

- The first fix diff accidentally created a two-row `199.5px` desktop Dock. Root cause: six direct Grid children but five declared columns. At `>=1280px` the Dock now declares six columns, has explicit `112px` height, keeps source tabs on one line, caps the queue at `82px`, and keeps the existing `156px + safe-area` reservation.
- TDD: the new six-column/112px CSS contract failed before the change (`37/38`) and passed afterward (`38/38`); full suite remained `139/139` and build succeeded.
- Live 1487×1058 iframe measurement: Dock `{x:20,y:928,width:1432,height:112}`, page-end moments bottom `669.3`, overlap `0`; reservation exceeds Dock + 18px offset by 26px. Queue remained scrollable (`82/3659` client/scroll height); source and transport regions were each 44px tall.
- `media-tools-tools-desktop.png` was regenerated from an actual 1487×1058 same-origin desktop context and encoded as a true 1487×1058 PNG.
- `media-tools-source-vs-mobile.png` was rebuilt as a documented stacked derivation because the locked source has no native mobile state: corresponding scene/identity, an enlarged identity typography focus, and Dock appear at readable scale and in the right implementation's visible order.
- Desktop/mobile music evidence was split into auditable rows in `design-qa.md`: exact component rectangles, one-audio count, source/title/status, queue reachability, cross-page state, and overflow are now recorded separately. Object-URL revocation and currency stale-result clearing remain honestly labeled as production-client test evidence where the Browser sandbox/cache prevented direct proof.

## Evidence files

- `docs/design-qa/media-tools-home-desktop.png`
- `docs/design-qa/media-tools-home-mobile.png`
- `docs/design-qa/media-tools-tools-desktop.png`
- `docs/design-qa/media-tools-tools-mobile.png`
- `docs/design-qa/media-tools-scene-five-day.png`
- `docs/design-qa/media-tools-source-vs-home.png`
- `docs/design-qa/media-tools-source-vs-mobile.png`
- `design-qa.md`

## Files changed

- `source/js/personal-music.js`
- `source/css/personal-music.css`
- `test/personal-music-client.test.js`
- `test/personal-desktop-template.test.js`
- `design-qa.md`
- seven `docs/design-qa/media-tools-*.png` files
- `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-7-report.md`

## Self-review

- The code change is the minimum state correction tied to browser evidence; no unrelated refactor or production preview dependency was introduced.
- `_config.butterfly.yml` was not touched.
- The current network environment returned real exchange data but Commons fallback imagery; this is a truthful supported product state and does not weaken the resolver/function unit coverage.
- Post-commit `npm test`: 139/139 passed with no failures.
- Post-commit `npm run build`: exit 0; only the repository's pre-existing Hexo `No layout` warnings were emitted.
- Post-commit `git diff --check`: clean. `design-qa.md` was read back with the exact final line `final result: passed`.
- Post-commit `git status --short`: produced no output; the worktree was clean and `_config.butterfly.yml` remained untouched.
