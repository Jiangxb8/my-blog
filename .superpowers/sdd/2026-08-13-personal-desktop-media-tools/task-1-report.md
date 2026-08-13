# Task 1 report — Shared Music Contracts, Markup, And Data

## Files changed

- `source/js/personal-music-core.js` — UMD pure contracts for source/state normalization and playable-track navigation.
- `scripts/lib/personal-music-template.js` — shared music dock and homepage-summary renderers.
- `source/_data/personal-desktop.yml` — three configured music sources, Wikimedia attribution, fallback cover, and `/tools/` route.
- `scripts/lib/personal-desktop-model.js` — normalized shared music model.
- `scripts/lib/personal-desktop-template.js` — homepage summary, shared dock, and tools navigation.
- `scripts/lib/personal-inner-template.js` — inner-page dock and tools navigation.
- `scripts/personal-inner-pages.js` — supplies normalized music data to every generated inner page.
- `test/personal-music-core.test.js` — focused pure-contract tests.
- `test/personal-desktop-model.test.js`, `test/personal-desktop-template.test.js`, `test/personal-inner-template.test.js` — normalized-data, one-audio-element, shared-dock, and navigation coverage.

## RED

Command:

```sh
node --test test/personal-music-core.test.js test/personal-desktop-model.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
```

Result: failed as intended: `personal-music-core` was missing; the old model returned `null` for source arrays; existing templates had no `data-music-dock`, `data-music-summary`, or tools navigation.

## GREEN

Commands:

```sh
node --test test/personal-music-core.test.js test/personal-desktop-model.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
npm test
npm run build
```

Results:

- Focused suite: 30 passing, 0 failing.
- Full suite: 76 passing, 0 failing.
- Static build: succeeded. Existing Hexo warnings about pages without layouts remain unchanged.

## Commit

Pending at report creation; commit hash will be recorded after staging the task files.

## Self-review

- Direct tracks require an HTTPS audio URL, a safe `/img/` or HTTPS cover, `audio/*` MIME, HTTPS source URL, and a non-empty license name.
- The shared dock is the only renderer that emits `<audio preload="none">`; the homepage summary only mirrors control hooks.
- No controller behavior or CSS was introduced; the existing controller does not activate against the new dock hooks and is intentionally left for later tasks.
- Changes are limited to Task 1 files plus `scripts/personal-inner-pages.js`, which is necessary to provide the shared normalized music model to generated inner pages.

## Concerns

- `/tools/` is now a navigation destination but this task intentionally does not generate that page; its implementation belongs to a later task.
