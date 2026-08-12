# Final fixes report — Wikimedia Daily Scene

## Conclusion

The mandatory whole-branch fix pass plus the scoped re-review correction resolve all findings from `final-review.md` and `final-rereview.md`; automated, build, browser, and readable-composite evidence support approval, with no known residual P0/P1/P2 defect.

## Assumptions and decisions

- The approved design spec remains authoritative; the fix did not expand product scope or add dependencies.
- One explicit upstream timeout policy (`8000ms` in production, injectable in tests) applies to both Wikimedia Action API requests and the final original-image request. It aborts the underlying request, then uses the existing fallback/redirect path.
- Metadata cache keys are canonical same-origin requests containing only the validated Beijing date. Cache writes use `context.waitUntil(cache.put(...))`; request noise cannot fragment the key.
- Supported media must be a MediaWiki `BITMAP`, have a MIME matching the selected filename (`image/jpeg`, `image/png`, or `image/webp`), and have no raw animation metadata (`frameCount > 1` or `animated === true`). MediaWiki documents `mime`, `mediatype`, and `metadata` as `imageinfo` properties; its PNG/WebP handlers expose the animation fields used here.

## Fixes by final-review finding

1. **Bounded upstream failures** — `fetchWithTimeout` now retains one abort deadline from request start through response-body completion. JSON parsing remains bounded and falls back if either successful API body stalls. Original-image bytes remain streamed rather than buffered; a post-header stall aborts/cancels upstream and errors the outward attachment stream within the deadline. Timers clear on EOF, downstream cancel, read error, or pre-header failure.
2. **Actual edge cache** — metadata route now uses `caches.default` (or the injected cache), a normalized date-only `Request`, cache `match`, and deferred cloned `put`. Two-call tests prove same-date reuse; next-date tests prove a new contract/key.
3. **Truthful atomic fallback** — the server contract now uses `本地备用图片` for both author and license. The client resets image, title, description, artist, license/href, dimensions, source/href, status, and local download together for normalized fallback and request/decode failure.
4. **Reserved gallery geometry** — the template supplies intrinsic dimensions and CSS reserves an 8:5 desktop / 4:3 mobile stage, with every asset fully contained. Browser measurement proved identical geometry before and after delayed remote success.
5. **Actual media validation** — the resolver requests `mime|mediatype|metadata`, enforces extension/MIME consistency and bitmap type, and rejects APNG and animated WebP metadata.
6. **Download failure/security branches** — the download route accepts only a successful image MIME consistent with the resolved original extension. Non-OK, throw, HTML/JSON 2xx, mismatched image MIME, and timeout all redirect to the original URL. Invalid-date and success security headers are asserted.
7. **Corrected QA evidence** — fresh in-app Browser evidence covers same-date repeat, next-date change, exact mobile affordance, truthful fallback, stable geometry, download response, dark theme, reduced motion, and clean console. `design-qa.md` now records the original contradicted pass and the corrected evidence.
8. **Focus lift** — `.today-scene:focus-within` now shares the restrained hover lift. Browser focus changed the surface to `matrix(1.006, 0, 0, 1.006, 0, -4)` while revealing the control.
9. **Exact image eyebrow** — date plus `WIKIMEDIA COMMONS · PICTURE OF THE DAY` now appear immediately above the image stage.
10. **Deferred coverage** — homepage one-fetch/decode/failure orchestration and all previously deferred route failure/security branches now have executable behavior tests; the progress ledger no longer labels them deferred.

## TDD record

- RED command: `node --test test/daily-scene-resolver.test.js test/daily-scene-function.test.js test/daily-scene-download-function.test.js test/personal-inner-template.test.js test/personal-scene-client.test.js`
  - Result before production changes: 17 passed, 10 failed for the intended missing behaviors.
- First GREEN command: same focused command.
  - Result: 27 passed, 0 failed.
- Deferred homepage coverage RED: `node --test test/daily-scene-resolver.test.js test/personal-desktop-core.test.js`
  - Result: 19 passed, 3 failed for extension/MIME mismatch and absent orchestration helper.
- Deferred homepage coverage GREEN: same focused command.
  - Result: 22 passed, 0 failed.

## Final automated verification

- Focused post-header RED: 12 passed, 2 failed because both successful stalled bodies remained unsettled past 120 ms.
- Focused post-header GREEN: 14 passed, 0 failed; both API-body positions fall back, and the attachment stream terminates with `upstream_timeout` while cancelling upstream.
- `npm test`: 72 passed, 0 failed.
- `npm run build`: exit 0; generated `/scene/` and revised JS/CSS assets. Existing Hexo `No layout` warnings for legacy archive/tag/category/article routes remain unchanged.
- `git diff --check -- . ':(exclude)_config.butterfly.yml'`: clean.
- No dependency was added; `_config.butterfly.yml` was not modified.

## Browser verification

- Tool constraint: only the Codex in-app Browser controlled the browser; the temporary preview delegates APIs to the real Function modules and serves the built `public/` output unchanged.
- Same-date repeat: byte-identical `2026-08-13` contract, exactly two upstream API calls total, one normalized cache key.
- Next date: `2026-08-14` returned a different title/contract and created a second cache key.
- Stable stage: before and after delayed remote success both measured 1002 × 626.25 px at the same coordinates.
- Mobile: exact 390 × 844 CSS viewport; 44 × 44 homepage control at opacity `.76`; 325 × 243.75 contained stage; both actions 301 × 44.
- Fallback: only local attribution/state remained, with no source link and a direct local download.
- Download: 200 `image/jpeg`, safe attachment filename, public cache header, `nosniff`, streamed body.
- Fresh direct scene tab: light/dark toggle worked and console had zero warnings/errors. Reduced-motion media rule was present and applied to all inner-page transitions/animations when requested.

## QA evidence

- `design-qa.md`
- `docs/design-qa/daily-scene-home-desktop-focus-lift-fixed.png`
- `docs/design-qa/daily-scene-home-mobile-affordance-fixed.png`
- `docs/design-qa/daily-scene-scene-desktop-1486x1058.png`
- `docs/design-qa/daily-scene-scene-desktop-fallback-fixed.png`
- `docs/design-qa/daily-scene-scene-mobile-remote.png`
- `docs/design-qa/daily-scene-inner-source-vs-scene-fixed.png`
- `docs/design-qa/daily-scene-mobile-source-vs-scene-fixed.png`
- `docs/design-qa/daily-scene-fallback-source-vs-scene-fixed.png`

The three `*-source-vs-scene-fixed.png` files were regenerated after the scoped re-review. Desktop remote and fallback are 2020 × 737; mobile is 692 × 746. All are RGB PNGs, use genuine matched page states in readable side-by-side panels, and were opened at original detail for visual inspection.

## External validation basis

- MediaWiki `imageinfo` documents the requested `mime`, `mediatype`, `metadata`, and `extmetadata` fields: <https://www.mediawiki.org/wiki/API:Imageinfo>.
- MediaWiki's PNG handler uses `frameCount > 1` for animation and its WebP handler uses the raw `animated` flag; these are the metadata checks covered by the new fixtures.

## Residual concerns

- Live POTD availability and metadata completeness remain external Wikimedia constraints, mitigated by the bounded deterministic fallback.
- Unusual image ratios intentionally show containment bars instead of cropping; this is an accepted P3 product constraint.
- The legacy Hexo no-layout warnings remain outside this task and were not changed.
