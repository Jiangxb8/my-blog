# Task 2 report — Bounded Playlist Function And Persistent Player Controller

## Outcome

Implemented the source-aware QQ playlist endpoint, one shared persistent controller for the fixed dock and homepage summary, and the responsive shared music styling. The Task 1 source/state/track shapes remain unchanged.

## Files changed

- `functions/api/music/playlist.js` — validates `source=qq` and numeric IDs, keeps one abort deadline armed through `response.json()`, normalizes HTTPS tracks, and returns source-aware 400/502/504 responses with `nosniff` and `no-store` failures.
- `source/js/personal-music.js` — owns the single audio element, delegated controls, source loading, restoration, metadata-delayed seeking, playback intent, unavailable-track traversal, MIME compatibility checks, playable history, modes, mute, minimize, close, and restore.
- `source/css/personal-music.css` — fixed safe-area dock, mobile compact state, source/queue presentation, minimized/closed affordances, homepage summary, and reduced-motion rules.
- `scripts/lib/personal-music-template.js` — adds the summary cover/text hierarchy and closed-player restore control while preserving the Task 1 `data-music-*` hooks.
- `scripts/lib/personal-desktop-template.js` — loads shared CSS/controller assets and renders the summary/random-walk horizontal pair.
- `scripts/lib/personal-inner-template.js` — loads shared CSS/controller assets on every generated inner page.
- `source/css/personal-desktop.css` — integrates the summary/random-walk pair and removes obsolete homepage-only music styles that competed with the fixed dock.
- `source/js/personal-desktop.js` — removes the duplicate homepage audio state machine and delegates initialization to `window.PersonalMusic`.
- `test/music-playlist-function.test.js` — covers invalid sources, stalled bodies, abort classification, normalized output, unsafe URLs, and malformed upstream data.
- `test/personal-music-client.test.js` — executable DOM/audio coverage for persistence, restoration, seeking, failed-track bounds, MIME gating, playable history, modes, mute, minimize, close, and restore.
- `test/personal-desktop-template.test.js`, `test/personal-inner-template.test.js` — shared asset, one-audio, pair, source-label, and restore-markup coverage.
- `test/personal-music-core.test.js` — adds the requested reordered-input regression without changing core production scope.

## TDD evidence

RED command:

```sh
node --test test/music-playlist-function.test.js test/personal-music-client.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
```

The initial run stalled against the old endpoint's never-resolving `response.json()`, demonstrating that the response-body deadline was absent. The new client module and shared template assets were also absent. A later focused mute regression failed with restored volume `1` instead of `0.4`, then passed after preserving the pre-mute volume.

GREEN and final verification:

```sh
node --test test/music-playlist-function.test.js test/personal-music-client.test.js test/personal-music-core.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
# 40 passing, 0 failing

npm test
# 90 passing, 0 failing

npm run build
# exit 0

git diff --check
# clean
```

The build retains the repository's existing warnings for generated pages without layouts.

## Contract and behavior audit

- `GET /api/music/playlist?source=qq&id=<digits>` returns `{ sourceId: 'qq', tracks }`; timeout remains active through full JSON parsing and a deadline-triggered `AbortError` is classified as 504.
- All endpoint failures use `cache-control: no-store` and `x-content-type-options: nosniff`; successful non-empty playlists cache for five minutes.
- `createMusicController(root, options)` returns exactly `init`, `destroy`, `snapshot`, `selectSource`, `selectTrack`, `play`, and `pause`; snapshots retain the Task 1 normalized state shape.
- Storage uses `uriosh-music-state-v1`; successful `play` events alone update `uriosh-playable-track-ids-v1`.
- Hard navigation restores state and defers seeking until `loadedmetadata`, but never auto-plays or claims seamless playback.
- Direct tracks are checked with `canPlayType` before assigning `audio.src`; compatibility failures preserve track attribution and remain distinct from media errors.
- Media errors mark one source/index unavailable and advance through `PersonalMusicCore.nextPlaybackIndex`; traversal stops after every entry has failed once.
- Dock and homepage controls share document-level delegation and one audio element. The old homepage controller is removed.
- Desktop/mobile docks reserve page padding and safe-area clearance; reduced motion disables record rotation and transitions.
- Task 1 input ordering now has a regression proving output remains `qq`, `playable`, `ambient` for reordered input.

## Concerns

- QQ playback availability still depends on the configured third-party playlist metadata service and the media URLs it returns; the endpoint bounds failures and exposes truthful unavailable states but cannot guarantee upstream availability.

## Review fix round 1

Addressed every Important and Minor finding from `task-2-review.md`:

- Source switches now pause and explicitly clear/persist `wantsPlayback`; the selected source remains paused with truthful `点击播放` status.
- Queue rows are rebuilt with safe DOM creation and `textContent` for the selected QQ, playable-history, or direct source. Remote/history failures mark their current rendered rows unavailable, and old ambient rows cannot remain visible after a source switch.
- `uriosh-playable-track-ids-v1` now stores a bounded array of `{ version: 1, track }` entries with replayable normalized fields. Every stored URL/MIME is validated on read; legacy ID arrays and malformed records are safely ignored. QQ-backed history restores on a fresh page without first fetching or selecting QQ, including tracks whose optional cover/source/license metadata is empty.
- `destroy()` is terminal before or after initialization. It aborts the active QQ fetch, detaches listeners, pauses audio, clears its source, calls `load()` when available, and all awaited continuations check destruction before changing state, DOM, audio, or storage.
- Source controls now expose `role="tab"`, `aria-selected`, roving `tabindex`, and a labeled `tabpanel`.
- Root minimized/closed classes reduce desktop and mobile body reservation while preserving safe-area clearance.

RED evidence:

```sh
node --test test/personal-music-client.test.js test/personal-desktop-template.test.js
# 18 passing, 7 failing
```

The failures independently demonstrated stale playback intent, missing QQ queue rows, ID-only history storage, non-restorable QQ history, active playback after destroy, late pending-fetch mutation, and incomplete tab semantics. A strengthened terminal-before-init regression then failed on leaked listeners before the final lifecycle guard.

Final verification:

```sh
node --test test/music-playlist-function.test.js test/personal-music-client.test.js test/personal-music-core.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
# 48 passing, 0 failing

npm test
# 98 passing, 0 failing

npm run build
# exit 0; existing no-layout warnings only

git diff --check
# clean
```

## Review fix round 2

Addressed both remaining Important findings from `task-2-rereview-1.md`:

- Interactive `selectSource(id)` now immediately pauses, clears `wantsPlayback`, switches and normalizes state, unloads the previous media source, renders the selected source's current queue, and persists the cleared state before awaiting QQ acquisition. A rejected QQ request therefore leaves QQ selected with an empty QQ queue, no stale media URL, false intent, and a truthful failure status.
- Explicit `play()` now acquires an empty/current source through a separate `ensureCurrentSourceForPlayback()` path rather than calling intent-clearing interactive selection. A successful retry assigns and starts the track with snapshot/storage `wantsPlayback: true`; acquisition, assignment, or `audio.play()` failure resets and persists false intent.

RED evidence:

```sh
node --test --test-name-pattern='failed QQ switch|explicit play retries' test/personal-music-client.test.js
# 0 passing, 2 failing
```

The deferred switch retained the ambient URL instead of clearing it, and the successful explicit retry returned false because it passed through `selectSource()` and lost its play intent.

Final verification:

```sh
node --test test/music-playlist-function.test.js test/personal-music-client.test.js test/personal-music-core.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
# 50 passing, 0 failing

npm test
# 100 passing, 0 failing

npm run build
# exit 0; existing no-layout warnings only

git diff --check
# clean
```
