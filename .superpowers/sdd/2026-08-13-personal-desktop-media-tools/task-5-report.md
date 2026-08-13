# Task 5 Report — Exchange Rate Function And Currency Tool

## Status

DONE. Task 5 is implemented and the required focused, full-suite, build, security, and diff checks pass.

## Requirements implemented

- Added `GET /api/exchange-rate?base=<BASE>&quote=<QUOTE>` with the exact ten-currency allowlist and rejection of missing, lowercase, unsupported, or same-currency pairs before any upstream request.
- Proxied the Frankfurter v2 rates endpoint and normalized one matching record into `{ date, base, quote, rate }`.
- Kept one abort deadline armed across both response-header acquisition and JSON-body parsing; pre-header and post-header stalls return `504`.
- Normalized cache keys to `/api/exchange-rate?base=<BASE>&quote=<QUOTE>`, cached only successful normalized responses, and used `public, max-age=3600`.
- Added JSON content type, cache control, and `x-content-type-options: nosniff` to every route response.
- Added `normalizeExchangePayload(value, base, quote)` with exact pair, real date, finite, and positive-rate validation.
- Connected the currency form with same-currency local rate `1`, explicit immediate submit, amount-input-only debounce, immediate swap, pending control locks, stale-result clearing, input preservation, dated results, and “仅供参考”.
- Used `Intl.NumberFormat` with at most four fractional digits rather than displaying false trading precision.
- Preserved Task 4 image conversion and date calculation behavior and did not change scene, music, dependencies, or `_config.butterfly.yml`.

## Plan ambiguity and resolution

The Task 5 file list omitted `scripts/lib/personal-inner-template.js`, but the binding client requirement named real swap and submit controls while the Task 4 markup had no swap control and shipped its submit disabled without a stable hook. The controller approved the minimal in-scope dependency change: add `data-currency-swap` and `data-currency-submit`, enable submit, update truthful copy, and add a focused template assertion. No layout/CSS polish was added because Task 6 owns that scope.

## TDD evidence

### RED

Command:

`node --test test/exchange-rate-function.test.js test/personal-tools-core.test.js test/personal-tools-client.test.js`

Result: exit 1; 10 passed, 11 failed. The expected failures were `ERR_MODULE_NOT_FOUND` for `functions/api/exchange-rate.js`, `TypeError: core.normalizeExchangePayload is not a function`, empty same-currency output, no fetch on submit, unlocked pending controls, retained stale output after failure, and an inert swap control. The existing query selection, keyboard tabs, local conversion, object URL cleanup, and date tests remained green.

### GREEN

Command:

`node --test test/exchange-rate-function.test.js test/personal-tools-core.test.js test/personal-tools-client.test.js test/personal-inner-template.test.js`

Result: exit 0; 30 passed, 0 failed, no warnings.

## Final verification

- Exact required focused command: `node --test test/exchange-rate-function.test.js test/personal-tools-core.test.js test/personal-tools-client.test.js` — 21/21 passed, exit 0.
- `npm test` — 133/133 passed, exit 0, no test warnings.
- `npm run build` — exit 0. Hexo emitted only the pre-existing `No layout` warnings for theme-owned archive/tag/category/post routes.
- `git diff --check 746ce9c3f8ca3705ec33df9058a4bcc7020c7494 HEAD` — exit 0.
- `_config.butterfly.yml` diff from Task 5 base — empty.
- Final pre-report status after the code commit — clean.

## Files changed

- `functions/api/exchange-rate.js`
- `scripts/lib/personal-inner-template.js`
- `source/js/personal-tools-core.js`
- `source/js/personal-tools.js`
- `test/exchange-rate-function.test.js`
- `test/personal-inner-template.test.js`
- `test/personal-tools-client.test.js`
- `test/personal-tools-core.test.js`
- `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-5-report.md`

## Self-review

- Confirmed route validation occurs before cache or fetch operations.
- Confirmed cache writes occur only after a valid normalized payload and cached responses retain all required headers.
- Confirmed the deadline is cleared only after body parsing or terminal failure.
- Confirmed explicit submit cancels pending debounce work, stale async client responses cannot overwrite newer results, and pending locks are released only by the current request.
- Confirmed same-currency conversion does not fetch and failures do not mutate amount/base/quote.
- No unrelated refactoring or styling was introduced.

## Commits

- `b0d68bb feat: add dated exchange conversion` — production code and tests.
- Report commit: recorded by the subsequent report-only commit.

## Risks and concerns

- No known correctness concerns within Task 5 scope.
- Full in-browser visual and interaction QA remains owned by Task 7; automated tests exercise the production route, core, client, and generated markup contracts.

## Worktree cleanliness

After the production commit, the worktree was clean. After the report-only commit, the expected final state is clean.
