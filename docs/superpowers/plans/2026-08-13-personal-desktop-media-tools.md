# Personal Desktop Media And Tools Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the confirmed Personal Desktop homepage layout with a persistent cross-page music dock, five-day Wikimedia scene navigation, labelled random walk, and a three-tool `/tools/` workspace without changing frameworks.

**Architecture:** Keep Hexo generators as the document source, extract shared music markup/state into focused CommonJS and browser modules, and inject one dock into the homepage plus every custom inner page. Extend the existing Cloudflare Functions for playlist and exchange-rate data, keep scene metadata date-addressable, and keep image/date tools local to the browser. Each network-facing function validates inputs, uses one bounded request lifecycle, and returns a small normalized contract.

**Tech Stack:** Hexo 8, CommonJS generator helpers, native browser JavaScript, CSS, Phosphor Icons, Cloudflare Pages Functions/Cache API, Node's built-in test runner, Wikimedia Commons POTD, Frankfurter v2.

## Global Constraints

- Visual source of truth: `docs/superpowers/specs/assets/2026-08-13-personal-desktop-media-tools-final.png`.
- Functional source of truth: `docs/superpowers/specs/2026-08-13-personal-desktop-media-tools-design.md`.
- Continue on `codex/wikimedia-daily-scene`; preserve the user's uncommitted `_config.butterfly.yml` in the main checkout.
- Do not migrate to Astro, Next.js, React, Three.js, or another theme framework.
- Do not add dependencies; use the installed Phosphor Icons and browser/Cloudflare primitives.
- Do not bypass music membership, DRM, region, or copyright restrictions; unavailable tracks are visibly skipped.
- Do not commit unknown-copyright audio. `轻音乐` ships with the three exact Wikimedia Commons OGG tracks named in Task 1, each with a non-empty `sourceUrl`, `licenseName`, `mime`, and artist; browsers that report an empty `canPlayType(mime)` result skip that track truthfully.
- File conversion is local-only PNG/JPEG/WebP, maximum 20 MB; no PDF, Office, audio, video, archive, or server upload.
- Exchange currencies are exactly `CNY`, `USD`, `EUR`, `GBP`, `JPY`, `HKD`, `SGD`, `AUD`, `CAD`, `CHF`.
- All remote requests have bounded fetch-and-body deadlines; no API keys, cookies, tokens, or account state are stored.
- Primary controls are at least `44 × 44 px`; light/dark, keyboard focus, mobile, and `prefers-reduced-motion` states are first-class.

---

## File Map

- `scripts/lib/personal-music-template.js`: one shared dock plus homepage summary renderer.
- `source/js/personal-music-core.js`: pure playlist/state/skip helpers usable from Node tests and browsers.
- `source/js/personal-music.js`: the only `<audio>` controller; storage, controls, queue, failure skipping, and DOM synchronization.
- `source/css/personal-music.css`: shared dock/summary/queue styling across homepage and inner pages.
- `source/_data/personal-desktop.yml`: three playlist definitions and optional licensed direct tracks.
- `functions/api/music/playlist.js`: bounded QQ normalization plus source selector.
- `scripts/lib/personal-desktop-template.js`, `source/js/personal-desktop.js`, `source/css/personal-desktop.css`: confirmed homepage structure, scene carousel, random walk, project/tools/calendar/moment placement.
- `source/js/personal-scene.js`, `scripts/lib/personal-inner-template.js`, `source/css/personal-inner.css`: five-day scene detail navigation and shared dock injection.
- `source/js/personal-tools-core.js`: pure date, currency, file validation, and query-selection helpers.
- `source/js/personal-tools.js`: `/tools/` DOM, local conversion lifecycle, and exchange request orchestration.
- `source/css/personal-tools.css`: tools-specific responsive workspace.
- `functions/api/exchange-rate.js`: Frankfurter proxy, validation, timeout, and edge cache.
- `test/*.test.js`: executable contracts before each implementation.
- `design-qa.md`, `docs/design-qa/media-tools-*`: final in-app Browser evidence and combined comparisons.

---

### Task 1: Shared Music Contracts, Markup, And Data

**Files:**
- Create: `scripts/lib/personal-music-template.js`
- Create: `source/js/personal-music-core.js`
- Modify: `source/_data/personal-desktop.yml`
- Modify: `scripts/lib/personal-desktop-model.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `scripts/lib/personal-inner-template.js`
- Test: `test/personal-music-core.test.js`
- Test: `test/personal-desktop-model.test.js`
- Test: `test/personal-desktop-template.test.js`
- Test: `test/personal-inner-template.test.js`

**Interfaces:**
- Produces `normalizeMusicSources(value) -> Array<{ id, label, kind, playlistId, shareUrl, tracks }>` where direct tracks are `{ id, title, artist, url, cover, mime, sourceUrl, licenseName }`; direct `cover` accepts a safe local `/img/` asset or HTTPS URL.
- Produces `normalizeMusicState(value, sourceLengths) -> { sourceId, trackIndex, mode, volume, currentTime, minimized, closed, wantsPlayback }`.
- Produces `adjacentPlayableIndex(current, length, direction, unavailableSet) -> number` and `nextPlaybackIndex(state, length, unavailableSet, randomValue) -> number`.
- Produces `renderMusicDock(music)` and `renderMusicSummary(music)`, each using `data-music-*` hooks and no duplicate `<audio>` in the summary.
- Later tasks consume the exact source/state fields above.

- [ ] **Step 1: Write failing pure-contract and template tests**

```js
test('normalizes three music sources without accepting unlicensed direct audio', () => {
  const sources = core.normalizeMusicSources({ sources: [
    { id: 'qq', label: 'QQ音乐', kind: 'qq', playlistId: '4641294751', shareUrl: 'https://y.qq.com/n/ryqq/playlist/4641294751' },
    { id: 'playable', label: '可播放精选', kind: 'history' },
    { id: 'ambient', label: '轻音乐', kind: 'direct', tracks: [
      { id: 'allowed', title: 'Allowed', artist: 'Artist', url: 'https://media.example/a.ogg', cover: '/img/personal-desktop/music-live.jpg', mime: 'audio/ogg', sourceUrl: 'https://example.com/a', licenseName: 'CC BY 4.0' },
      { title: 'Rejected', artist: 'Artist', url: 'https://media.example/b.mp3', cover: 'https://media.example/b.jpg' }
    ] }
  ] });
  assert.deepEqual(sources.map(source => source.id), ['qq', 'playable', 'ambient']);
  assert.equal(sources[2].tracks.length, 1);
});

test('shared dock owns audio while homepage summary only mirrors controls', () => {
  const html = renderHome(homeModel());
  assert.equal((html.match(/<audio/g) || []).length, 1);
  assert.match(html, /data-music-dock/);
  assert.match(html, /data-music-summary/);
  assert.match(html, /正在播放[\s\S]*data-music-title[\s\S]*music-summary-controls/);
});

test('inner pages include the shared dock and tools navigation', () => {
  const html = renderInnerPage({ ...innerContext(), route: 'about' });
  assert.match(html, /data-music-dock/);
  assert.match(html, /href="\/tools\/"[^>]*>[^<]*|工具箱/);
});
```

- [ ] **Step 2: Run the focused tests and verify RED**

Run: `node --test test/personal-music-core.test.js test/personal-desktop-model.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js`

Expected: FAIL because `personal-music-core.js`, shared renderers, three-source data, and tools navigation do not exist.

- [ ] **Step 3: Implement the pure contracts and shared renderers**

Create a UMD-style `PersonalMusicCore` module matching `personal-desktop-core.js`. Validate `qq`, `history`, and `direct` source kinds; reject unsafe URLs and direct tracks without attribution. Render one dock with one `<audio preload="none">`, queue/status regions, source tabs, close/minimize/mute/mode controls, and a separate homepage summary whose previous/play/next buttons use the same `data-music-action` values.

Update YAML to:

```yaml
music:
  sources:
    - id: qq
      label: QQ音乐
      kind: qq
      playlist_id: '4641294751'
      share_url: https://c6.y.qq.com/base/fcgi-bin/u?__=sgk12msraVev
    - id: playable
      label: 可播放精选
      kind: history
    - id: ambient
      label: 轻音乐
      kind: direct
      tracks:
        - id: etherea
          title: Etherea
          artist: Colin Ross
          url: https://upload.wikimedia.org/wikipedia/commons/5/58/Colin_Ross_-_Etherea.ogg
          cover: /img/personal-desktop/music-live.jpg
          mime: audio/ogg
          source_url: https://commons.wikimedia.org/wiki/File:Colin_Ross_-_Etherea.ogg
          license_name: CC BY-SA 3.0
        - id: seelenlachen
          title: Seelenlachen
          artist: SourBeatCream
          url: https://upload.wikimedia.org/wikipedia/commons/f/fa/Sbc_seelenlachen.ogg
          cover: /img/personal-desktop/music-live.jpg
          mime: audio/ogg
          source_url: https://commons.wikimedia.org/wiki/File:Sbc_seelenlachen.ogg
          license_name: CC BY-SA 3.0
        - id: bp-et-minor
          title: BP ET minor
          artist: Sciurid
          url: https://upload.wikimedia.org/wikipedia/commons/4/43/BP_ET_minor.ogg
          cover: /img/personal-desktop/music-live.jpg
          mime: audio/ogg
          source_url: https://commons.wikimedia.org/wiki/File:BP_ET_minor.ogg
          license_name: CC0
  fallback_cover: /img/personal-desktop/music-live.jpg
```

These three initial tracks were selected from Wikimedia Commons metadata on 2026-08-13. The player exposes each source/license link in the queue and uses `audio.canPlayType(track.mime)` before selection; an unsupported OGG track is marked “当前浏览器不支持” and skipped without a network attempt.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `node --test test/personal-music-core.test.js test/personal-desktop-model.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js`

Expected: PASS, including exactly one audio element per generated page.

- [ ] **Step 5: Commit Task 1**

```bash
git add source/_data/personal-desktop.yml scripts/lib/personal-music-template.js scripts/lib/personal-desktop-model.js scripts/lib/personal-desktop-template.js scripts/lib/personal-inner-template.js source/js/personal-music-core.js test/personal-music-core.test.js test/personal-desktop-model.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
git commit -m "feat: define shared music experience"
```

---

### Task 2: Bounded Playlist Function And Persistent Player Controller

**Files:**
- Modify: `functions/api/music/playlist.js`
- Create: `source/js/personal-music.js`
- Create: `source/css/personal-music.css`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `scripts/lib/personal-inner-template.js`
- Modify: `source/css/personal-desktop.css`
- Modify: `source/css/personal-inner.css`
- Modify: `source/js/personal-desktop.js`
- Test: `test/music-playlist-function.test.js`
- Test: `test/personal-music-client.test.js`
- Test: `test/personal-desktop-template.test.js`
- Test: `test/personal-inner-template.test.js`

**Interfaces:**
- Consumes the Task 1 sources and `data-music-*` markup.
- `GET /api/music/playlist?source=qq&id=<digits>` returns `{ sourceId, tracks }`; each track is `{ id, title, artist, url, cover, mime, sourceUrl, licenseName }`, with QQ metadata fields empty when the upstream does not provide them.
- `createMusicController(root, options)` returns `{ init(), destroy(), snapshot(), selectSource(id), selectTrack(index), play(), pause() }` for executable DOM tests; `snapshot()` returns the Task 1 `normalizeMusicState` shape.
- Storage key is `uriosh-music-state-v1`; playable-history key is `uriosh-playable-track-ids-v1`.

- [ ] **Step 1: Write failing function and controller tests**

```js
test('rejects unsupported sources and bounds a stalled playlist body', async () => {
  assert.equal((await onRequestGet(context('?source=ambient&id=1'))).status, 400);
  const response = await onRequestGet(context('?source=qq&id=4641294751', stalledJsonFetch(), 15));
  assert.equal(response.status, 504);
});

test('persists source track volume mode progress and user playback intent', async () => {
  const harness = musicHarness();
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  controller.init();
  controller.selectSource('qq');
  controller.selectTrack(2);
  harness.audio.currentTime = 38;
  harness.audio.volume = 0.4;
  harness.audio.dispatch('timeupdate');
  assert.deepEqual(JSON.parse(harness.storage.getItem('uriosh-music-state-v1')), assert.objectContaining({ sourceId: 'qq', trackIndex: 2, currentTime: 38, volume: 0.4 }));
});

test('marks failed tracks and stops after every queue entry fails once', async () => {
  const harness = musicHarness({ trackCount: 3 });
  const controller = client.createMusicController(harness.window);
  controller.init();
  for (let index = 0; index < 3; index += 1) harness.audio.dispatch('error');
  assert.equal(harness.status.textContent, '当前歌单没有可播放曲目，请切换歌单');
  assert.equal(harness.unavailable.size, 3);
});

test('skips a direct track when the browser cannot play its declared MIME', async () => {
  const harness = musicHarness({ canPlayType: mime => mime === 'audio/ogg' ? '' : 'probably' });
  const controller = client.createMusicController(harness.window);
  controller.init();
  controller.selectSource('ambient');
  assert.equal(harness.audio.src, '');
  assert.match(harness.status.textContent, /当前浏览器不支持/);
});
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/music-playlist-function.test.js test/personal-music-client.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js`

Expected: FAIL because the source-aware bounded contract and shared controller are absent.

- [ ] **Step 3: Implement one bounded function and one audio controller**

Use an abort controller whose deadline stays armed through `response.json()`. Normalize only HTTPS media. Return `504` for timeout, `502` for upstream/malformed/empty data, and `400` for invalid source/id, all with `nosniff` and `no-store` on failures.

In `personal-music.js`, delegate all `[data-music-action]` clicks to the one dock audio element. Restore state, seek only after `loadedmetadata`, catch `NotAllowedError` as “点击继续播放”, mark `MediaError` tracks unavailable, and advance using `PersonalMusicCore.nextPlaybackIndex`. Add successfully started track IDs to the local `可播放精选` history. On full page load, use storage restoration; do not claim seamless playback during a hard navigation.

Before assigning a direct track URL, call `audio.canPlayType(track.mime)`. An empty result records a compatibility failure distinct from a remote/VIP media error, preserves the source/license row, and advances without fetching that URL.

Remove the old homepage-only `initMusic()` implementation from `personal-desktop.js`; that script may call `window.PersonalMusic?.init()` but must not create its own audio state.

- [ ] **Step 4: Implement the confirmed shared styling**

Load `/css/personal-music.css` and `/js/personal-music-core.js`, `/js/personal-music.js` from both templates. Style:

- fixed desktop dock with bottom safe-area clearance and page padding;
- mobile compact dock with no horizontal overflow;
- homepage summary and random-walk as a horizontal pair;
- summary cover/text on the first level and previous/play/next beneath the text;
- source sheet with `QQ音乐`, `可播放精选`, `轻音乐` and unavailable rows;
- minimized record and closed restore affordance;
- no rotating/wave animations under reduced motion.

- [ ] **Step 5: Run focused tests and the full suite**

Run: `node --test test/music-playlist-function.test.js test/personal-music-client.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js && npm test`

Expected: PASS; the legacy homepage controller tests are updated to assert the shared controller instead of duplicated behavior.

- [ ] **Step 6: Commit Task 2**

```bash
git add functions/api/music/playlist.js source/js/personal-music.js source/css/personal-music.css scripts/lib/personal-desktop-template.js scripts/lib/personal-inner-template.js source/css/personal-desktop.css source/css/personal-inner.css source/js/personal-desktop.js test/music-playlist-function.test.js test/personal-music-client.test.js test/personal-desktop-template.test.js test/personal-inner-template.test.js
git commit -m "feat: add persistent music dock"
```

---

### Task 3: Five-Day Scene Navigation On Home And Detail

**Files:**
- Modify: `source/js/personal-desktop-core.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`
- Modify: `scripts/lib/personal-inner-template.js`
- Modify: `source/js/personal-scene.js`
- Modify: `source/css/personal-inner.css`
- Test: `test/personal-desktop-core.test.js`
- Test: `test/personal-desktop-template.test.js`
- Test: `test/personal-scene-client.test.js`
- Test: `test/personal-inner-template.test.js`

**Interfaces:**
- Produces `recentDateKeys(anchorDate, count, timeZone) -> string[]`, newest first.
- Produces `createSceneNavigator(dateKeys, initialDate) -> { current(), position(), previous(), next(), hasPrevious(), hasNext() }` with no wrap.
- Both homepage and detail use the existing `/api/daily-scene?date=` and `/api/daily-scene/download?date=` contracts.

- [ ] **Step 1: Write failing date and atomic-swap tests**

```js
test('builds today plus four prior Beijing date keys without wrapping', () => {
  assert.deepEqual(core.recentDateKeys(new Date('2026-08-13T03:00:00Z'), 5, 'Asia/Shanghai'), [
    '2026-08-13', '2026-08-12', '2026-08-11', '2026-08-10', '2026-08-09'
  ]);
  const nav = core.createSceneNavigator(['2026-08-13', '2026-08-12'], '2026-08-13');
  assert.equal(nav.previous(), '2026-08-12');
  assert.equal(nav.previous(), '2026-08-12');
});

test('detail next scene keeps the current image when fetch or decode fails', async () => {
  const harness = sceneHarness({ requested: '2026-08-12', nextFetchRejects: true });
  await client.init(harness.window);
  await harness.next.click();
  assert.equal(harness.image.src, harness.initialSuccessfulSrc);
  assert.match(harness.status.textContent, /未能载入/);
});
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/personal-desktop-core.test.js test/personal-desktop-template.test.js test/personal-scene-client.test.js test/personal-inner-template.test.js`

Expected: FAIL because five-date navigation and controls are absent.

- [ ] **Step 3: Add the organic carousel markup and controller**

Homepage scene markup must include left/right buttons, `data-scene-position`, current date, image, and detail/download link. The buttons are disabled at the ends. Cache successful contracts by date in a `Map`; do not refetch a previously loaded date during the page lifetime.

Refactor scene swap into `loadAndDecode(dateKey)` followed by one `renderScene(scene, assetState)`. Until both finish, preserve all current visible fields. Detail-page URL is updated with `history.replaceState` after a successful switch so reload/download/source remain date-consistent.

- [ ] **Step 4: Match the confirmed shape and responsive states**

Implement the cloud-like border radius/clip path without hand-drawn SVG. Keep the desktop controls integrated into the image, `1 / 5` at lower left, and 44 px download at lower right. On mobile controls are always visible, scene is first in document order, and no horizontal scroll appears.

- [ ] **Step 5: Run focused and full tests**

Run: `node --test test/personal-desktop-core.test.js test/personal-desktop-template.test.js test/personal-scene-client.test.js test/personal-inner-template.test.js && npm test`

Expected: PASS, including date/download/source atomicity and failure preservation.

- [ ] **Step 6: Commit Task 3**

```bash
git add source/js/personal-desktop-core.js scripts/lib/personal-desktop-template.js source/js/personal-desktop.js source/css/personal-desktop.css scripts/lib/personal-inner-template.js source/js/personal-scene.js source/css/personal-inner.css test/personal-desktop-core.test.js test/personal-desktop-template.test.js test/personal-scene-client.test.js test/personal-inner-template.test.js
git commit -m "feat: browse five daily scenes"
```

---

### Task 4: Tools Route, Local Image/Date Utilities, And Navigation

**Files:**
- Create: `source/js/personal-tools-core.js`
- Create: `source/js/personal-tools.js`
- Create: `source/css/personal-tools.css`
- Modify: `scripts/personal-inner-pages.js`
- Modify: `scripts/lib/personal-inner-template.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/css/personal-desktop.css`
- Modify: `source/_data/personal-desktop.yml`
- Test: `test/personal-tools-core.test.js`
- Test: `test/personal-tools-client.test.js`
- Test: `test/personal-inner-template.test.js`
- Test: `test/personal-desktop-template.test.js`

**Interfaces:**
- Produces `normalizeToolName(value) -> 'convert'|'date'|'currency'` with `convert` fallback.
- Produces `validateImageFile({ type, size }) -> { ok, error }`, accepting `image/png`, `image/jpeg`, `image/webp` up to `20 * 1024 * 1024`.
- Produces `calendarDayDifference(start, end, includeStart, includeEnd) -> number` using UTC calendar dates.
- Produces `shiftIsoDate(dateKey, days) -> string`.
- Produces `/tools/?tool=convert|date|currency` markup; currency client is connected in Task 5.

- [ ] **Step 1: Write failing route and pure utility tests**

```js
test('validates local image conversion inputs', () => {
  assert.deepEqual(core.validateImageFile({ type: 'image/webp', size: 20 * 1024 * 1024 }), { ok: true, error: '' });
  assert.equal(core.validateImageFile({ type: 'application/pdf', size: 10 }).ok, false);
  assert.equal(core.validateImageFile({ type: 'image/png', size: 20 * 1024 * 1024 + 1 }).error, '文件不能超过 20 MB');
});

test('calculates calendar days without DST drift', () => {
  assert.equal(core.calendarDayDifference('2026-03-07', '2026-03-09', false, true), 2);
  assert.equal(core.shiftIsoDate('2026-12-31', 1), '2027-01-01');
});

test('generates a tools route and homepage circular portal', () => {
  assert.match(renderInnerPage({ ...innerContext(), route: 'tools' }), /data-tools-workspace/);
  assert.match(renderHome(homeModel()), /工具箱[\s\S]*文件转换[\s\S]*日期计算[\s\S]*汇率换算/);
});
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/personal-tools-core.test.js test/personal-tools-client.test.js test/personal-inner-template.test.js test/personal-desktop-template.test.js`

Expected: FAIL because the route and utility modules are absent.

- [ ] **Step 3: Implement the tools generator and local-only clients**

Add `tools` to `PAGE_ROUTES`, route defaults, desktop/sidebar nav, and inner nav. Render one tool picker plus one active panel; query selection changes with `history.replaceState`.

Conversion flow:

```js
const bitmap = await createImageBitmap(file);
canvas.width = bitmap.width;
canvas.height = bitmap.height;
canvas.getContext('2d').drawImage(bitmap, 0, 0);
const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('encode_failed')), mime, quality));
```

Revoke the previous object URL before replacing it and on `pagehide`. Never call `fetch` for conversion. The date panel renders both range and add/subtract modes from pure helpers.

- [ ] **Step 4: Add the circular homepage portal and responsive tools workspace**

Homepage lower row is project card, circular tools portal, calendar, moment. Tools portal is one anchor to `/tools/`, with three labels/icons inside and no forms. Inner tools page uses the existing floating nav/background/tokens and adds only one large active workspace surface.

- [ ] **Step 5: Run focused tests**

Run: `node --test test/personal-tools-core.test.js test/personal-tools-client.test.js test/personal-inner-template.test.js test/personal-desktop-template.test.js`

Expected: PASS, including object URL revocation, 20 MB boundary, query restoration, leap year, and no-upload assertion.

- [ ] **Step 6: Commit Task 4**

```bash
git add source/js/personal-tools-core.js source/js/personal-tools.js source/css/personal-tools.css scripts/personal-inner-pages.js scripts/lib/personal-inner-template.js scripts/lib/personal-desktop-template.js source/css/personal-desktop.css source/_data/personal-desktop.yml test/personal-tools-core.test.js test/personal-tools-client.test.js test/personal-inner-template.test.js test/personal-desktop-template.test.js
git commit -m "feat: add local personal tools"
```

---

### Task 5: Exchange Rate Function And Currency Tool

**Files:**
- Create: `functions/api/exchange-rate.js`
- Modify: `source/js/personal-tools-core.js`
- Modify: `source/js/personal-tools.js`
- Test: `test/exchange-rate-function.test.js`
- Test: `test/personal-tools-core.test.js`
- Test: `test/personal-tools-client.test.js`

**Interfaces:**
- `GET /api/exchange-rate?base=CNY&quote=USD` returns `{ date, base, quote, rate }`.
- Produces `normalizeExchangePayload(value, base, quote) -> { date, base, quote, rate } | null`.
- Uses Cache API key `/api/exchange-rate?base=<BASE>&quote=<QUOTE>` and `Cache-Control: public, max-age=3600`.

- [ ] **Step 1: Write failing function and UI tests**

```js
test('rejects currencies outside the exact allowlist without fetch', async () => {
  let calls = 0;
  const response = await onRequestGet(exchangeContext('?base=BTC&quote=USD', async () => { calls += 1; }));
  assert.equal(response.status, 400);
  assert.equal(calls, 0);
});

test('caches a normalized dated Frankfurter rate and times out a stalled body', async () => {
  const first = await onRequestGet(exchangeContext('?base=CNY&quote=USD', successfulRateFetch(), cache));
  assert.deepEqual(await first.json(), { date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0.1392 });
  assert.equal((await onRequestGet(exchangeContext('?base=CNY&quote=USD', throwingFetch(), cache))).status, 200);
  assert.equal((await onRequestGet(exchangeContext('?base=CNY&quote=EUR', stalledJsonFetch(), cache, 15))).status, 504);
});

test('currency failure preserves the amount and clears any stale quoted result', async () => {
  const harness = currencyHarness({ fetchRejects: true, amount: '100' });
  await harness.submit();
  assert.equal(harness.amount.value, '100');
  assert.equal(harness.result.textContent, '');
  assert.match(harness.status.textContent, /暂时不可用/);
});
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/exchange-rate-function.test.js test/personal-tools-core.test.js test/personal-tools-client.test.js`

Expected: FAIL because the rate route and normalized currency client do not exist.

- [ ] **Step 3: Implement the bounded cached proxy**

Validate exact three-letter allowlist values and require `base !== quote`; same-currency conversion is handled locally at rate `1`. Fetch `https://api.frankfurter.dev/v2/rates?base=<BASE>&quotes=<QUOTE>`, keep the abort deadline active through JSON parsing, select the matching record, and cache only a successful normalized payload. Add `content-type`, `cache-control`, and `x-content-type-options: nosniff` to every response.

- [ ] **Step 4: Connect the currency panel**

Debounce only user typing; explicit submit runs immediately. Disable the swap/submit controls while pending, retain inputs on failure, remove prior result before a failed response, and render the API date with “仅供参考”. Use `Intl.NumberFormat` without implying trading precision.

- [ ] **Step 5: Run focused and full tests**

Run: `node --test test/exchange-rate-function.test.js test/personal-tools-core.test.js test/personal-tools-client.test.js && npm test`

Expected: PASS, including same-currency local behavior, cache hit, next pair miss, invalid parameters, non-OK, malformed, throw, pre-header timeout, and post-header stalled JSON timeout.

- [ ] **Step 6: Commit Task 5**

```bash
git add functions/api/exchange-rate.js source/js/personal-tools-core.js source/js/personal-tools.js test/exchange-rate-function.test.js test/personal-tools-core.test.js test/personal-tools-client.test.js
git commit -m "feat: add dated exchange conversion"
```

---

### Task 6: Confirmed Homepage Composition, Accessibility, And Responsive Polish

**Files:**
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/css/personal-desktop.css`
- Modify: `source/css/personal-music.css`
- Modify: `source/css/personal-tools.css`
- Modify: `source/css/personal-inner.css`
- Modify: `source/js/personal-desktop.js`
- Test: `test/personal-desktop-template.test.js`
- Test: `test/personal-inner-template.test.js`
- Test: `test/personal-desktop-core.test.js`

**Interfaces:**
- Consumes all prior task markup and controllers; produces no new network contract.
- Desktop order is scene; music-summary + random walk; identity + latest; project + circular tools + calendar + moment; fixed dock.
- Mobile DOM order is scene, identity, latest, project, tools, calendar, moment, with the dock outside the content flow.

- [ ] **Step 1: Write failing structural and accessibility assertions**

```js
test('renders the confirmed lower row and upper media pair in semantic order', () => {
  const html = renderHome(homeModel());
  assert.ok(html.indexOf('data-music-summary') < html.indexOf('随机漫游'));
  assert.ok(html.indexOf('项目与实验') < html.indexOf('工具箱'));
  assert.ok(html.indexOf('工具箱') < html.indexOf('CALENDAR'));
  assert.ok(html.indexOf('CALENDAR') < html.indexOf('查看片刻'));
});

test('all persistent music and scene controls have labels and 44px styling hooks', () => {
  const html = renderHome(homeModel());
  for (const label of ['上一首', '播放音乐', '下一首', '上一张图片', '下一张图片', '查看并下载高清图']) assert.match(html, new RegExp(`aria-label="${label}`));
});
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/personal-desktop-template.test.js test/personal-inner-template.test.js test/personal-desktop-core.test.js`

Expected: FAIL until final semantic order and labels match the locked design.

- [ ] **Step 3: Apply the locked desktop and mobile composition**

Use CSS Grid areas at `>=1280px` rather than absolute positioning for the four lower objects and upper media pair. Preserve unequal silhouettes. Add page bottom padding equal to dock height plus `env(safe-area-inset-bottom)`.

At `<768px`, use the specified order, keep scene first, make the dock compact, keep source sheet within `calc(100vw - 24px)`, and leave every content section fully visible above it. At `768–1279px`, use a two-column flow.

- [ ] **Step 4: Add restrained life and accessibility fallbacks**

Use the existing ambient image plus one low-opacity branch pseudo-element. Bind any pointer parallax to one requestAnimationFrame loop, maximum translate `6px`, and skip initialization when reduced motion matches. Hover/focus lifts are `2–4px`; no continuous animation except the playing record/waveform.

- [ ] **Step 5: Run static tests, build, and diff checks**

Run: `node --test test/personal-desktop-template.test.js test/personal-inner-template.test.js test/personal-desktop-core.test.js && npm test && npm run build && git diff --check`

Expected: PASS; build may show only the existing unrelated Hexo `No layout` warnings already recorded by the previous plan.

- [ ] **Step 6: Commit Task 6**

```bash
git add scripts/lib/personal-desktop-template.js source/css/personal-desktop.css source/css/personal-music.css source/css/personal-tools.css source/css/personal-inner.css source/js/personal-desktop.js test/personal-desktop-template.test.js test/personal-inner-template.test.js test/personal-desktop-core.test.js
git commit -m "style: match confirmed personal desktop"
```

---

### Task 7: In-App Browser Functional And Visual QA

**Files:**
- Modify: `design-qa.md`
- Create: `docs/design-qa/media-tools-home-desktop.png`
- Create: `docs/design-qa/media-tools-home-mobile.png`
- Create: `docs/design-qa/media-tools-tools-desktop.png`
- Create: `docs/design-qa/media-tools-tools-mobile.png`
- Create: `docs/design-qa/media-tools-scene-five-day.png`
- Create: `docs/design-qa/media-tools-source-vs-home.png`
- Create: `docs/design-qa/media-tools-source-vs-mobile.png`
- Create: `.superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-7-report.md`

**Interfaces:**
- Consumes the complete built site and locked source PNG.
- Produces `design-qa.md` whose last line is exactly `final result: passed` only if no P0/P1/P2 remains.

- [ ] **Step 1: Start a Functions-capable local preview**

Run `npm run build`, then use Cloudflare Pages local runtime if already available. Otherwise create a temporary `/tmp` Node preview that serves `public/` unchanged and delegates only `/api/music/playlist`, `/api/daily-scene*`, `/api/exchange-rate`, and existing stats routes to the real Function modules. Do not add a production dependency.

- [ ] **Step 2: Verify core music journeys in the Codex in-app Browser**

At desktop and mobile widths:

- play, pause, previous, next;
- open/close/minimize/restore Dock;
- change all three source tabs;
- confirm unavailable track mark and auto-skip;
- navigate home → about → tools and verify restored song/source/progress without a second audio element;
- reload during a previously user-started song and verify either permitted continuation or explicit “点击继续播放”.

Use visible DOM, computed rectangles, network responses, and console logs. Do not use standalone Playwright.

- [ ] **Step 3: Verify scene and tool journeys**

- switch all five scene dates, verify `1 / 5` endpoints, no duplicate fetch for a revisited date, consistent detail URL/download/source;
- force one scene failure and verify the prior complete scene stays visible;
- convert a small local PNG to WebP and verify no upload request plus object URL cleanup;
- verify 20 MB rejection and unsupported PDF rejection;
- verify date difference and add/subtract across leap year;
- verify CNY→USD exchange date, same-currency local result, invalid currency rejection, and upstream failure clearing stale output.

- [ ] **Step 4: Capture and combine visual evidence**

Capture the implementation at the same `1487 × 1058` desktop proportion as the locked source and exact `390 × 844` mobile viewport. Create readable side-by-side combined PNGs—never tiny strips—with source and implementation occupying equal panels. Inspect combined images at original detail for hierarchy, typography, spacing, radii, shadows, organic scene shape, horizontal media pair, lower row, dock, focus, and dark theme.

- [ ] **Step 5: Fix P0/P1/P2 findings and repeat**

Record severity, location, evidence, impact, and exact fix in `design-qa.md`. Apply only fixes tied to findings, rerun affected tests, recapture the same state, and repeat until no P0/P1/P2 remains. P3 containment bars for unusual Wikimedia ratios may remain if documented.

- [ ] **Step 6: Run final verification and commit QA**

Run: `npm test && npm run build && git diff --check && git status --short`

Expected: all tests pass, build exits `0`, diff check is clean, and only intentional QA/report files are uncommitted. Read `design-qa.md` back and confirm its exact final line.

```bash
git add design-qa.md docs/design-qa/media-tools-*.png .superpowers/sdd/2026-08-13-personal-desktop-media-tools/task-7-report.md
git commit -m "test: verify personal media and tools"
```

---

## Plan Self-Review

- **Spec coverage:** Task 1 owns source contracts/markup; Task 2 owns one persistent player, storage, skip/close/minimize/modes; Task 3 owns five-day scene navigation and atomicity; Tasks 4–5 own the three tools and rate proxy; Task 6 owns the locked composition, responsive order, motion, focus, and Dock clearance; Task 7 owns all browser and visual acceptance criteria.
- **Scope:** The feature spans three subsystems, but each task yields a working independently reviewable layer on the same locked homepage. No separate framework or deployment migration is included.
- **Placeholder scan:** The plan contains no `TBD`, `TODO`, “implement later”, or undefined hand-waving step. `轻音乐` has three exact attributed Commons tracks plus an explicit browser-MIME fallback.
- **Type consistency:** Music source/state fields, route query values, scene date keys, and exchange response fields are declared once in the task that produces them and reused verbatim by later tasks.
- **Security:** Every external request, file boundary, URL validation, and storage exclusion from the spec has a named executable test.
