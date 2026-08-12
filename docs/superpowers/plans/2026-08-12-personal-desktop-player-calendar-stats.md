# Personal Desktop Player, Calendar And Stats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the homepage with in-page QQ playlist playback, a relocated random-walk compass, an embedded month calendar, and truthful visit/like statistics.

**Architecture:** Keep the static Hexo homepage renderer and add small browser controllers around native `Audio`, the existing pure calendar builder, and a same-origin stats client. Use Cloudflare Functions with KV-compatible bindings for production sharing; local preview uses visibly labeled localStorage fallback and the same response shape.

**Tech Stack:** Hexo 8, CommonJS templates, vanilla JavaScript, native Audio, CSS Grid, Cloudflare Pages Functions, Node test runner.

## Global Constraints

- Music never autoplays; the primary control never navigates away.
- Use QQ playlist ID `4641294751` and expose the QQ URL only as a secondary fallback.
- Do not fabricate playable URLs, view counts, likes, or production API success.
- The embedded calendar is Monday-first and highlights today.
- Do not stage or commit `_config.butterfly.yml`.
- Do not add a frontend framework or a client analytics SDK.

---

### Task 1: Define audio and statistics contracts

**Files:**
- Modify: `test/personal-desktop-core.test.js`
- Modify: `source/js/personal-desktop-core.js`
- Create: `test/site-stats-function.test.js`
- Create: `functions/api/site-stats.js`
- Create: `functions/api/site-stats/like.js`

**Interfaces:**
- Produces `normalizePlaylistPayload(payload)` returning safe `{ title, artist, cover, url }` tracks.
- Produces stats JSON `{ views: number|null, likes: number|null, liked: boolean, mode: "cloud"|"local"|"unavailable" }`.

- [x] Write failing pure tests for valid/invalid playlist payloads and nonnegative statistics.
- [x] Run the focused tests and confirm missing helpers/routes are the failure reason.
- [x] Implement minimal payload validation and Cloudflare handlers with anonymous cookie deduplication.
- [x] Run focused tests until green and commit `feat: add music and site stats contracts`.

### Task 2: Replace homepage music fallback with native playback

**Files:**
- Modify: `test/personal-desktop-template.test.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`

**Interfaces:**
- Renders one `<audio class="music-audio" preload="none">` and one `<button class="music-toggle">`.
- Fetches `/api/music/playlist?id=4641294751`; optional static `source/_data` fallback follows the same schema.

- [x] Write failing template assertions for audio, button, progress, error copy, and a secondary QQ link.
- [x] Run the template test and verify red.
- [x] Implement `initMusic()` with loading, playing, paused, ended and error states; never fake progress.
- [x] Style all states and keep the control reachable by keyboard.
- [x] Run tests and commit `feat: enable in-page qq music playback`.

### Task 3: Recompose the desktop grid and embedded calendar

**Files:**
- Modify: `test/personal-desktop-template.test.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`

**Interfaces:**
- Renders `.wander-object` in grid column 4/row 1 with visible `随机漫游`.
- Renders `.calendar-card` in the bottom center and `.moments-object` at its right.

- [x] Add failing assertions for component order, visible copy and removal of the date dialog/disc.
- [x] Run the template test and verify red.
- [x] Replace the dialog with an always-visible month card powered by `buildMonthCalendar()`.
- [x] Move the content canvas up 28–40px; move Find Me up and add Site Data below it.
- [x] Implement responsive order and no-overflow rules; commit `feat: recompose homepage desktop objects`.

### Task 4: Add truthful visits and likes UI

**Files:**
- Modify: `test/personal-desktop-template.test.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`

**Interfaces:**
- Renders `.site-stats`, `[data-stat="views"]`, `[data-stat="likes"]`, and `.site-like-toggle`.
- Uses Cloudflare API when available; uses labeled local preview storage only on localhost.

- [x] Write failing HTML contract tests for non-fabricated loading text and accessible like state.
- [x] Run tests and verify red.
- [x] Implement fetch/toggle/local fallback with `Intl.NumberFormat` formatting.
- [x] Style loading, cloud, local and unavailable states; commit `feat: add personal desktop site stats`.

### Task 5: Verify against the selected references

**Files:**
- Modify: `artifacts/design-qa-v2.md`
- Create/Update: `artifacts/personal-desktop-v3-*.png`

**Interfaces:**
- Provides same-viewport comparison evidence for the annotated current page, yysuni calendar/player reference and the final implementation.

- [x] Run `npm test`, clean build and task-scoped `git diff --check`.
- [x] Verify play/pause/error, embedded calendar, random walk, likes, theme, search and mobile menu in-browser.
- [x] Capture 1486×1058 and 390×844 light/dark evidence and a combined comparison.
- [x] Fix all P0/P1/P2 mismatches; record `final result: passed`.
- [x] Commit `test: verify player calendar and stats redesign` and keep the local preview open.
