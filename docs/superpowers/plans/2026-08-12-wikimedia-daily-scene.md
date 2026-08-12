# Wikimedia Daily Scene Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage's local image rotation with Wikimedia Commons Picture of the Day, add a hover/focus entry point, and build a credited high-resolution `/scene/` page with a working download action.

**Architecture:** A shared Cloudflare Pages Function resolver converts a Beijing date into one normalized POTD contract and deterministic local fallback. The homepage and a dedicated scene-page client consume the same dated JSON endpoint, while a second Function streams the selected original as an attachment. Existing Hexo templates, Phosphor icons, Personal Desktop tokens, and inner-page navigation remain the visual system.

**Tech Stack:** Hexo 8, CommonJS templates, vanilla browser JavaScript, Cloudflare Pages Functions (ES modules), MediaWiki Action API, Node test runner, CSS Grid/Flexbox, Phosphor Icons.

## Global Constraints

- Use Wikimedia Commons Picture of the Day without an API key.
- Resolve day boundaries in `Asia/Shanghai`; one date must always produce the same scene contract.
- Accept remote HTTPS URLs only from `upload.wikimedia.org`, `commons.wikimedia.org`, and `creativecommons.org`.
- Keep the current local scene assets as deterministic dated fallbacks and never render a broken image.
- Do not add a gallery history, favorites, accounts, search, category filtering, framework, or animation dependency.
- Keep `_config.butterfly.yml` untouched and uncommitted.
- Preserve the current homepage composition, inner-page navigation, colors, typography, organic radii, and reduced-motion behavior.
- Replace only Uriosh identity avatars with the supplied 400 × 400 portrait; do not alter content imagery.

---

### Task 0: Replace the Uriosh identity avatar

**Files:**
- Source input: `/Users/uriosh/Downloads/6db678ce-49b7-4452-ac79-157030e93a8f.jpeg`
- Create: `source/img/personal-desktop/avatar-uriosh.webp`
- Modify: `test/personal-desktop-template.test.js`
- Modify: `test/personal-inner-template.test.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `scripts/lib/personal-inner-template.js`

**Interfaces:**
- Produces: `/img/personal-desktop/avatar-uriosh.webp`, exactly 400 × 400 pixels.
- Consumed by: homepage mobile brand, homepage sidebar brand, homepage identity card, and shared inner-page brand.
- Preserves: all existing circular masks, dimensions, shadows, hover motion, and alt-text semantics.

- [ ] **Step 1: Add failing template assertions for the new asset path**

Append to `test/personal-desktop-template.test.js`:

```js
test('uses the supplied Uriosh portrait for every homepage identity avatar', () => {
  const html = renderHome(model);
  const matches = html.match(/\/img\/personal-desktop\/avatar-uriosh\.webp/g) || [];
  assert.equal(matches.length, 3);
  assert.doesNotMatch(html, /avatar-mountain\.webp/);
});
```

Append to `test/personal-inner-template.test.js`:

```js
test('uses the supplied Uriosh portrait in the shared inner-page brand', () => {
  const html = render('about');
  assert.match(html, /class="inner-brand"[\s\S]*avatar-uriosh\.webp/);
  assert.doesNotMatch(html, /avatar-mountain\.webp/);
});
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/personal-desktop-template.test.js test/personal-inner-template.test.js`

Expected: FAIL because templates still reference `avatar-mountain.webp`.

- [ ] **Step 3: Generate the WebP derivative without changing the source**

Use the installed image tool to convert the supplied JPEG directly to a 400 × 400 WebP at quality 88:

```bash
sips -s format webp -s formatOptions 88 /Users/uriosh/Downloads/6db678ce-49b7-4452-ac79-157030e93a8f.jpeg --out source/img/personal-desktop/avatar-uriosh.webp
sips -g pixelWidth -g pixelHeight -g format source/img/personal-desktop/avatar-uriosh.webp
```

Expected: `pixelWidth: 400`, `pixelHeight: 400`, `format: webp`. Do not copy the JPEG into the repository.

- [ ] **Step 4: Replace the four template asset references**

In `scripts/lib/personal-desktop-template.js`, replace all three identity-only occurrences of `/img/personal-desktop/avatar-mountain.webp` with `/img/personal-desktop/avatar-uriosh.webp`.

In `scripts/lib/personal-inner-template.js`, replace the shared `.inner-brand` occurrence with the same new path.

Do not change `identity-avatar-frame`, `.mobile-brand img`, `.brand-profile img`, or `.inner-brand img` styling unless browser QA demonstrates a crop defect.

- [ ] **Step 5: Run focused tests and verify GREEN**

Run: `node --test test/personal-desktop-template.test.js test/personal-inner-template.test.js`

Expected: both template suites pass.

- [ ] **Step 6: Visually inspect the generated asset before committing**

Open `source/img/personal-desktop/avatar-uriosh.webp` at original detail. Confirm the portrait remains centered, the hat and both shoulders are visible, and no conversion artifact or unexpected crop was introduced.

- [ ] **Step 7: Commit the avatar replacement**

```bash
git add source/img/personal-desktop/avatar-uriosh.webp test/personal-desktop-template.test.js test/personal-inner-template.test.js scripts/lib/personal-desktop-template.js scripts/lib/personal-inner-template.js
git commit -m "feat: update Uriosh avatar"
```

---

### Task 1: Normalize Wikimedia Picture of the Day

**Files:**
- Create: `functions/api/_daily-scene.js`
- Create: `test/daily-scene-resolver.test.js`

**Interfaces:**
- Produces: `beijingDateKey(date?: Date): string`.
- Produces: `isValidDateKey(value: string): boolean` with real-calendar validation.
- Produces: `fallbackScene(dateKey: string): DailyScene`.
- Produces: `resolveDailyScene(dateKey: string, fetcher: typeof fetch): Promise<DailyScene>`.
- Produces: `downloadFilename(scene: DailyScene): string`.
- `DailyScene` has exactly `date`, `title`, `description`, `artist`, `licenseName`, `licenseUrl`, `sourcePage`, `previewUrl`, `originalUrl`, `width`, `height`, and `isFallback`.

- [ ] **Step 1: Write failing resolver tests**

Create `test/daily-scene-resolver.test.js` with fixed responses for both Wikimedia calls:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const resolver = import('../functions/api/_daily-scene.js');

test('formats and validates Beijing calendar dates', async () => {
  const { beijingDateKey, isValidDateKey } = await resolver;
  assert.equal(beijingDateKey(new Date('2026-08-11T16:30:00Z')), '2026-08-12');
  assert.equal(isValidDateKey('2026-08-12'), true);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(isValidDateKey('javascript:alert(1)'), false);
});

test('resolves a Wikimedia POTD into a plain safe scene contract', async () => {
  const { resolveDailyScene } = await resolver;
  const calls = [];
  const fetcher = async url => {
    calls.push(String(url));
    if (calls.length === 1) {
      return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
    }
    return Response.json({ query: { pages: [{
      title: 'File:Lake.jpg',
      imageinfo: [{
        width: 4000,
        height: 2500,
        thumburl: 'https://upload.wikimedia.org/thumb/lake.jpg',
        url: 'https://upload.wikimedia.org/lake.jpg',
        descriptionurl: 'https://commons.wikimedia.org/wiki/File:Lake.jpg',
        extmetadata: {
          ImageDescription: { value: '<b>Misty lake</b> &amp; pines' },
          Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:Lin">Lin</a>' },
          LicenseShortName: { value: 'CC BY-SA 4.0' },
          LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' }
        }
      }]
    }] } });
  };

  const scene = await resolveDailyScene('2026-08-12', fetcher);
  assert.equal(scene.title, 'Lake');
  assert.equal(scene.description, 'Misty lake & pines');
  assert.equal(scene.artist, 'Lin');
  assert.equal(scene.previewUrl, 'https://upload.wikimedia.org/thumb/lake.jpg');
  assert.equal(scene.originalUrl, 'https://upload.wikimedia.org/lake.jpg');
  assert.equal(scene.isFallback, false);
  assert.match(calls[0], /Template%3APotd%2F2026-08-12/);
  assert.match(calls[1], /prop=imageinfo/);
});

test('rejects unsupported or unsafe remote media with a dated local fallback', async () => {
  const { resolveDailyScene, fallbackScene } = await resolver;
  const svgFetcher = async () => Response.json({
    query: { pages: [{ images: [{ title: 'File:Poster.svg' }] }] }
  });
  assert.deepEqual(await resolveDailyScene('2026-08-12', svgFetcher), fallbackScene('2026-08-12'));

  const failingFetcher = async () => { throw new Error('offline'); };
  assert.deepEqual(await resolveDailyScene('2026-08-13', failingFetcher), fallbackScene('2026-08-13'));
});

test('creates a safe dated download filename', async () => {
  const { downloadFilename } = await resolver;
  assert.equal(downloadFilename({ date: '2026-08-12', title: 'Lake / 雾', originalUrl: 'https://upload.wikimedia.org/lake.jpg' }), 'uriosh-daily-scene-2026-08-12-lake.jpg');
});
```

- [ ] **Step 2: Run the resolver tests and verify RED**

Run: `node --test test/daily-scene-resolver.test.js`

Expected: FAIL because `functions/api/_daily-scene.js` does not exist.

- [ ] **Step 3: Implement the minimal resolver**

Create `functions/api/_daily-scene.js` with:

```js
const API = 'https://commons.wikimedia.org/w/api.php';
const RASTER_FILE = /\.(?:jpe?g|png|webp)$/i;
const REMOTE_HOSTS = new Set(['upload.wikimedia.org', 'commons.wikimedia.org', 'creativecommons.org']);
const FALLBACKS = [
  ['/img/personal-desktop/today-scene.webp', '雾色山湖与松林'],
  ['/img/personal-desktop/today-scene-forest.webp', '薄雾中的松林溪流'],
  ['/img/personal-desktop/today-scene-valley.webp', '通往山谷的安静小路']
];

export function beijingDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const value = type => parts.find(part => part.type === type)?.value || '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
```

Complete the file with small helpers that:

- strip HTML tags, collapse whitespace, and decode `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`, decimal numeric entities, and hexadecimal numeric entities;
- accept only the three allowlisted remote hosts;
- derive a readable title from `File:…` by removing the namespace, extension, and underscores;
- select `FALLBACKS[daysSinceEpoch % FALLBACKS.length]` for stable daily fallback rotation;
- call `Template:Potd/<date>` with `prop=images`, then the returned raster file with `prop=imageinfo`, `iiprop=url|size|extmetadata`, `iiurlwidth=1600`, and only the six required metadata fields;
- return `fallbackScene(dateKey)` for a non-OK response, malformed data, unsupported extension, unsafe URL, or thrown error;
- use `Wikimedia Commons contributor` and `许可信息请见来源页` only when metadata fields are absent;
- produce `uriosh-daily-scene-<date>-<lowercase-ascii-slug>.<source-extension>` and fall back to `image` for an empty slug.

- [ ] **Step 4: Run the resolver tests and verify GREEN**

Run: `node --test test/daily-scene-resolver.test.js`

Expected: 4 tests pass.

- [ ] **Step 5: Commit the resolver**

```bash
git add functions/api/_daily-scene.js test/daily-scene-resolver.test.js
git commit -m "feat: resolve Wikimedia daily scenes"
```

---

### Task 2: Expose metadata and high-resolution download routes

**Files:**
- Create: `functions/api/daily-scene.js`
- Create: `functions/api/daily-scene/download.js`
- Create: `test/daily-scene-function.test.js`
- Create: `test/daily-scene-download-function.test.js`

**Interfaces:**
- Consumes: `beijingDateKey`, `isValidDateKey`, `resolveDailyScene`, and `downloadFilename` from `functions/api/_daily-scene.js`.
- Produces: `GET /api/daily-scene?date=YYYY-MM-DD`.
- Produces: `GET /api/daily-scene/download?date=YYYY-MM-DD`.
- Test injection: both handlers use `data?.fetch || fetch`; the download route may also use `env?.ASSETS?.fetch` for local files.

- [ ] **Step 1: Write failing metadata-route tests**

Create `test/daily-scene-function.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const route = import('../functions/api/daily-scene.js');

test('rejects an invalid requested date without contacting Wikimedia', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene?date=2026-02-30'),
    data: { fetch: () => { throw new Error('must not fetch'); } }
  });
  assert.equal(response.status, 400);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('returns a dated scene contract with public daily caching', async () => {
  const { onRequestGet } = await route;
  let call = 0;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene?date=2026-08-12'),
    data: { fetch: async () => ++call === 1
      ? Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } })
      : Response.json({ query: { pages: [{ title: 'File:Lake.jpg', imageinfo: [{ width: 4000, height: 2500, thumburl: 'https://upload.wikimedia.org/thumb/lake.jpg', url: 'https://upload.wikimedia.org/lake.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Lake.jpg', extmetadata: {} }] }] } }) }
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400');
  assert.equal((await response.json()).date, '2026-08-12');
});
```

- [ ] **Step 2: Write failing download-route tests**

Create `test/daily-scene-download-function.test.js` with one remote and one local case:

```js
test('streams the remote original as a safe attachment', async () => {
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-08-12'),
    data: { fetch: sequencedWikimediaAndImageFetcher },
    env: {}
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-disposition'), /^attachment; filename="uriosh-daily-scene-2026-08-12-/);
  assert.equal(await response.text(), 'image-bytes');
});

test('redirects to the dated local fallback when Wikimedia fails', async () => {
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-08-13'),
    data: { fetch: async () => { throw new Error('offline'); } },
    env: {}
  });
  assert.equal(response.status, 302);
  assert.match(response.headers.get('location'), /^https:\/\/uriosh\.com\/img\/personal-desktop\/today-scene/);
});
```

The test file must define `sequencedWikimediaAndImageFetcher` as a real async function returning the template JSON, imageinfo JSON, then `new Response('image-bytes', { headers: { 'content-type': 'image/jpeg' } })` in that order.

- [ ] **Step 3: Run both route tests and verify RED**

Run: `node --test test/daily-scene-function.test.js test/daily-scene-download-function.test.js`

Expected: FAIL because both route modules are missing.

- [ ] **Step 4: Implement the metadata route**

Create `functions/api/daily-scene.js`:

```js
import { beijingDateKey, isValidDateKey, resolveDailyScene } from './_daily-scene.js';

const headers = cacheControl => ({
  'content-type': 'application/json; charset=utf-8',
  'cache-control': cacheControl,
  'x-content-type-options': 'nosniff'
});

export async function onRequestGet({ request, data }) {
  const requested = new URL(request.url).searchParams.get('date');
  const date = requested || beijingDateKey();
  if (!isValidDateKey(date)) return new Response(JSON.stringify({ error: 'invalid_date' }), { status: 400, headers: headers('no-store') });
  const scene = await resolveDailyScene(date, data?.fetch || fetch);
  return new Response(JSON.stringify(scene), { status: 200, headers: headers('public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400') });
}
```

- [ ] **Step 5: Implement the streaming download route**

Create `functions/api/daily-scene/download.js`. It must:

- reject invalid dates with status 400 and `cache-control: no-store`;
- call `resolveDailyScene(date, data?.fetch || fetch)`;
- return a 302 redirect to `new URL(scene.originalUrl, request.url)` for a local fallback;
- fetch only the already-allowlisted remote `scene.originalUrl` for a remote scene;
- on a successful response, reuse its body stream and safe `content-type`, add `Content-Disposition`, `Cache-Control: public, max-age=3600`, and `X-Content-Type-Options: nosniff`;
- redirect to the original Wikimedia URL when the final image fetch is not OK or throws.

- [ ] **Step 6: Run route and resolver tests and verify GREEN**

Run: `node --test test/daily-scene-resolver.test.js test/daily-scene-function.test.js test/daily-scene-download-function.test.js`

Expected: all daily-scene tests pass.

- [ ] **Step 7: Commit the API routes**

```bash
git add functions/api/daily-scene.js functions/api/daily-scene/download.js test/daily-scene-function.test.js test/daily-scene-download-function.test.js
git commit -m "feat: serve and download daily scenes"
```

---

### Task 3: Add the homepage hover/focus entry point and remote scene swap

**Files:**
- Modify: `test/personal-desktop-template.test.js`
- Modify: `test/personal-desktop-core.test.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/js/personal-desktop-core.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`

**Interfaces:**
- Consumes: `/api/daily-scene?date=<Beijing date>` and the normalized `DailyScene` contract.
- Produces: `.scene-detail-link[href^="/scene/?date="]` with `ph-download-simple` and label `查看并下载高清图`.
- Produces: `formatDateKey(date, timeZone)` and `normalizeDailyScenePayload(payload)` in `PersonalDesktopCore`.
- The generated local image remains the no-JavaScript fallback.

- [ ] **Step 1: Add failing template and core tests**

Append to `test/personal-desktop-template.test.js`:

```js
test('renders a keyboard-accessible scene detail affordance', () => {
  const html = renderHome(model);
  assert.match(html, /class="scene-detail-link"[^>]+href="\/scene\/"[^>]+aria-label="查看并下载高清图"/);
  assert.match(html, /class="scene-detail-link"[\s\S]*ph-download-simple/);
  assert.match(html, /class="scene-image"[^>]+data-scene-image/);
});
```

Append to `test/personal-desktop-core.test.js`:

```js
test('formats a stable Beijing date key across UTC day boundaries', () => {
  assert.equal(formatDateKey(new Date('2026-08-11T16:30:00Z'), 'Asia/Shanghai'), '2026-08-12');
});

test('accepts only complete daily scene payloads', () => {
  assert.equal(normalizeDailyScenePayload({ date: '2026-08-12', title: 'Lake', previewUrl: 'https://upload.wikimedia.org/lake.jpg', originalUrl: 'https://upload.wikimedia.org/lake.jpg' }).title, 'Lake');
  assert.equal(normalizeDailyScenePayload({ date: 'bad', previewUrl: 'javascript:alert(1)' }), null);
});
```

Add both new functions to the existing destructuring import in that test file.

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/personal-desktop-template.test.js test/personal-desktop-core.test.js`

Expected: FAIL because the new markup and core exports do not exist.

- [ ] **Step 3: Implement semantic scene markup**

In `scripts/lib/personal-desktop-template.js`, keep the image and add a link inside `.scene-frame`:

```html
<img class="scene-image" data-scene-image …>
<a class="scene-detail-link" href="/scene/" aria-label="查看并下载高清图" title="查看并下载高清图">
  ${icon('download-simple')}
  <span>高清查看</span>
</a>
```

Do not add a direct `download` attribute on the homepage; the link owns navigation to the attributed detail page.

- [ ] **Step 4: Implement core date and payload helpers**

In `source/js/personal-desktop-core.js`:

- make `formatDateKey` use `Intl.DateTimeFormat(...).formatToParts()` and return `YYYY-MM-DD`;
- make `normalizeDailyScenePayload` require a valid date, non-empty title, and either a safe local `/img/` URL or HTTPS URL for `previewUrl` and `originalUrl`;
- return a new plain object containing only the documented scene fields;
- export both functions.

- [ ] **Step 5: Replace local rotation with dated remote loading**

Rewrite `initScenes(scenes)` in `source/js/personal-desktop.js` to:

1. calculate `dateKey = core.formatDateKey(new Date(), 'Asia/Shanghai')`;
2. select and render the deterministic local `core.sceneForDate(scenes, dateKey)` immediately;
3. set `.scene-detail-link` to `/scene/?date=${encodeURIComponent(dateKey)}`;
4. fetch `/api/daily-scene?date=${encodeURIComponent(dateKey)}`;
5. normalize the JSON and preload `scene.previewUrl` using `const nextImage = new Image()`;
6. await `nextImage.decode()` when available, then swap `src`, `alt`, and `data-scene-source`;
7. catch all errors and leave the local image untouched.

Do not add a timer, manual shuffle, or repeat fetch on the same page visit.

- [ ] **Step 6: Add the restrained hover and touch treatment**

In `source/css/personal-desktop.css`:

- make `.scene-frame` positioned and keep overflow hidden;
- add a 44 px circular glass `.scene-detail-link` at `right: 18px; bottom: 18px` with the existing surface, border, blur, shadow, sage text, and Phosphor icon;
- hide its text visually at rest but expose `title` and `aria-label`;
- on desktop default to `opacity: 0; transform: translateY(6px) scale(.96)`;
- reveal it on `.today-scene:hover`, `.today-scene:focus-within`, and `.scene-detail-link:focus-visible`;
- under `@media (hover: none)` and the existing mobile breakpoint, keep it visible at opacity `.76`;
- rely on the existing global reduced-motion media query instead of adding a separate animation system.

- [ ] **Step 7: Run focused and full tests**

Run: `node --test test/personal-desktop-template.test.js test/personal-desktop-core.test.js`

Expected: focused tests pass.

Run: `npm test`

Expected: the full suite passes.

- [ ] **Step 8: Commit the homepage integration**

```bash
git add test/personal-desktop-template.test.js test/personal-desktop-core.test.js scripts/lib/personal-desktop-template.js source/js/personal-desktop-core.js source/js/personal-desktop.js source/css/personal-desktop.css
git commit -m "feat: link homepage to daily scene"
```

---

### Task 4: Build the credited `/scene/` high-resolution gallery

**Files:**
- Modify: `test/personal-inner-template.test.js`
- Modify: `test/generator-contract.test.js`
- Modify: `scripts/personal-inner-pages.js`
- Modify: `scripts/lib/personal-inner-template.js`
- Create: `source/js/personal-scene.js`
- Modify: `source/css/personal-inner.css`

**Interfaces:**
- Consumes: `/api/daily-scene?date=YYYY-MM-DD` and `/api/daily-scene/download?date=YYYY-MM-DD`.
- Produces: `/scene/index.html`.
- Produces: `[data-scene-gallery]` with loading, remote, and fallback states.
- Produces: `下载高清原图`, `查看 Wikimedia 来源`, author, license, dimensions, title, description, and date fields.

- [ ] **Step 1: Write failing template and generator tests**

Extend the `routes` fixture in `test/personal-inner-template.test.js` with `scene: '/scene/'`, then add:

```js
test('renders the daily scene gallery with truthful attribution and download controls', () => {
  const html = render('scene');
  assert.match(html, /data-scene-gallery/);
  assert.match(html, /data-scene-full/);
  assert.match(html, /data-scene-title/);
  assert.match(html, /data-scene-artist/);
  assert.match(html, /data-scene-license/);
  assert.match(html, /data-scene-source/);
  assert.match(html, /data-scene-download/);
  assert.match(html, /\/js\/personal-scene\.js/);
  assert.match(html, /正在获取今日图片/);
});
```

Append to `test/generator-contract.test.js`:

```js
test('the inner page generator owns the scene route', () => {
  const source = fs.readFileSync(path.join(path.resolve(__dirname, '..'), 'scripts/personal-inner-pages.js'), 'utf8');
  assert.match(source, /PAGE_ROUTES\s*=\s*\[[^\]]*'scene'/s);
});
```

- [ ] **Step 2: Run focused tests and verify RED**

Run: `node --test test/personal-inner-template.test.js test/generator-contract.test.js`

Expected: FAIL because the scene route and gallery markup are absent.

- [ ] **Step 3: Generate the scene route**

In `scripts/personal-inner-pages.js`, append `'scene'` to `PAGE_ROUTES`.

In `scripts/lib/personal-inner-template.js`:

- add `scene: '/scene/'` to `ROUTES` but do not add it to the visible primary `NAV` list;
- add `renderScene()` returning semantic gallery markup with the existing local scene as the initial image;
- route `scene` through `renderContent`;
- set title `今日一景`, summary `每天从 Wikimedia Commons 打开一幅新的高清图像。`, and kicker `URIOSH · DAILY SCENE`;
- include `<script src="/js/personal-scene.js" defer></script>` only when `route === 'scene'`.

The gallery markup must include:

```html
<section class="scene-gallery" data-scene-gallery aria-busy="true">
  <div class="scene-gallery-status" role="status" aria-live="polite">正在获取今日图片</div>
  <figure class="scene-gallery-figure">
    <img data-scene-full src="/img/personal-desktop/today-scene.webp" alt="雾色山湖与松林">
  </figure>
  <div class="scene-gallery-meta">
    <div class="scene-gallery-copy">
      <time data-scene-date></time>
      <h2 data-scene-title>今日一景</h2>
      <p data-scene-description>正在读取图片说明。</p>
      <dl><div><dt>作者</dt><dd data-scene-artist>—</dd></div><div><dt>许可</dt><dd><a data-scene-license>—</a></dd></div><div><dt>尺寸</dt><dd data-scene-dimensions>—</dd></div></dl>
    </div>
    <div class="scene-gallery-actions">
      <a class="scene-download" data-scene-download href="/api/daily-scene/download">${icon('download-simple')}<span>下载高清原图</span></a>
      <a class="scene-source" data-scene-source hidden target="_blank" rel="noopener noreferrer">${icon('arrow-up-right')}<span>查看 Wikimedia 来源</span></a>
    </div>
  </div>
</section>
```

- [ ] **Step 4: Implement the scene-page client**

Create `source/js/personal-scene.js` as one IIFE. It must:

- return immediately unless `[data-scene-gallery]` and `window.PersonalDesktopCore` exist;
- validate `?date=` with the core helper and otherwise use today's Beijing key;
- set both API and download URLs with the same date;
- fetch and normalize the scene contract;
- preload and decode the preview before swapping the image;
- populate title, plain description, author, dimensions, license, source, and date;
- show the source link only for a safe remote `sourcePage`;
- change the license text to `本地备用图片` and the button to `下载备用原图` for a fallback;
- set `aria-busy="false"` and update the live status to `已载入 Wikimedia 每日图片` or `网络不可用，已显示本地备用图片`;
- preserve the initial local image and expose the fallback download URL when fetch or decode fails.

- [ ] **Step 5: Style the gallery in the existing inner-page system**

In `source/css/personal-inner.css`, add:

- `.scene-gallery` as a max-width 1040 px surface with organic 36–52 px radii, the existing line, shadow, and translucent surface;
- a quiet uppercase status/eyebrow;
- `.scene-gallery-figure` with zero margin, a dark-neutral inset canvas, and `img { width: 100%; max-height: 68vh; object-fit: contain; }` so the full image is never cropped;
- `.scene-gallery-meta` as `grid-template-columns: minmax(0, 1fr) auto` with 28 px gap;
- semantic `dl` rows and muted labels;
- a sage-filled pill `.scene-download` and surface `.scene-source`, both at least 44 px high;
- desktop hover/focus lift matching the current inner cards;
- a mobile media rule that makes metadata one column, actions full width, and limits image height without cropping;
- dark-theme values through existing CSS variables, not new hard-coded colors;
- reduced-motion through the file's existing reduced-motion section.

- [ ] **Step 6: Run focused tests and build**

Run: `node --test test/personal-inner-template.test.js test/generator-contract.test.js`

Expected: focused tests pass.

Run: `npm test && npm run build`

Expected: all tests pass and `public/scene/index.html` is generated.

- [ ] **Step 7: Commit the scene gallery**

```bash
git add test/personal-inner-template.test.js test/generator-contract.test.js scripts/personal-inner-pages.js scripts/lib/personal-inner-template.js source/js/personal-scene.js source/css/personal-inner.css
git commit -m "feat: add daily scene gallery"
```

---

### Task 5: Browser verification and Product Design QA

**Files:**
- Modify: `design-qa.md`
- Add: `docs/design-qa/daily-scene-*.png`
- Modify: `docs/superpowers/plans/2026-08-12-wikimedia-daily-scene.md`

**Interfaces:**
- Produces: a local preview left open in the in-app Browser.
- Produces: desktop/mobile homepage and `/scene/` screenshots plus combined source/implementation comparisons.
- Produces: `design-qa.md` ending exactly `final result: passed` or `final result: blocked`.

- [x] **Step 1: Capture the existing inner-page visual source before judging the new route**

Use the in-app Browser at the same desktop and mobile viewports to capture the existing `/about/` page as the source for shared navigation, background, typography, radii, shadows, and spacing. Use the accepted homepage screenshot `docs/design-qa/micro-home-desktop-current.png` as the source for homepage composition preservation.

- [x] **Step 2: Run a local preview that exposes both static files and Functions**

Run `npm run build`, then serve `public/` together with `functions/` using the available Cloudflare Pages local runtime. If Wrangler is unavailable, use a temporary non-repository Node preview process that delegates `/api/daily-scene*` requests to the real Function modules and serves `public/` unchanged. Do not add a production dependency solely for QA.

- [x] **Step 3: Verify the homepage interaction at 1486 × 1058**

In the in-app Browser:

- confirm no horizontal overflow and no homepage object shifts relative to the accepted source;
- move the pointer over `.today-scene` and verify the download icon becomes visible;
- move away and verify it returns to its restrained default state;
- focus the link with keyboard and verify the same visible affordance;
- verify the image source is `upload.wikimedia.org` when the API is available;
- click the link and verify navigation to `/scene/?date=<today>`.
- verify the new Uriosh portrait appears in the sidebar and identity card with centered circular crops and no clipped subject.

- [x] **Step 4: Verify the `/scene/` route and download**

At desktop and 390 × 844 mobile:

- verify the full image is contained rather than cropped;
- verify date, title, description, author, license, dimensions, source link, and download action;
- verify the mobile action is visible without hover;
- verify the new Uriosh portrait appears in the mobile brand and the shared inner-page brand without changing their layout dimensions;
- activate the download link and assert a response with `Content-Disposition: attachment` for a remote image;
- test an injected upstream failure and verify the page labels the local fallback and shows no broken image;
- verify light/dark toggles, focus states, console errors, and reduced-motion CSS.

- [x] **Step 5: Run visual comparison and fix every P0/P1/P2 finding**

Create combined images that place:

- accepted homepage source next to the new homepage capture;
- existing `/about/` source next to the new `/scene/` capture.

Inspect both combined images. Record every finding with severity, location, evidence, impact, and fix. Apply fixes, recapture at the same viewport/state, and repeat until no actionable P0/P1/P2 remains.

- [x] **Step 6: Write the QA record**

Update `design-qa.md` with source paths, implementation paths, viewport and density, primary interactions tested, console results, full-view evidence, focused-region evidence, five required fidelity surfaces, comparison history, remaining P3 constraints, and exactly one final line:

```text
final result: passed
```

- [x] **Step 7: Run final verification**

Run:

```bash
npm test
npm run build
git diff --check -- . ':(exclude)_config.butterfly.yml'
git status --short
```

Expected: all tests pass, build exits 0, diff check is clean, and `_config.butterfly.yml` is the only unrelated unstaged file.

- [x] **Step 8: Commit QA evidence without the user config**

```bash
git add design-qa.md docs/design-qa/daily-scene-*.png docs/superpowers/plans/2026-08-12-wikimedia-daily-scene.md
git commit -m "test: verify Wikimedia daily scene"
```

Do not stage `_config.butterfly.yml`.

## Final whole-branch fix pass — 2026-08-13

- [x] Bound and abort every Wikimedia upstream fetch, with independent timeout tests.
- [x] Cache metadata by normalized Beijing date through `caches.default` and `context.waitUntil`, with same-date and next-date tests.
- [x] Make local fallback attribution and UI state truthful and atomic.
- [x] Reserve responsive gallery geometry and prove no delayed-load layout shift.
- [x] Reject animated, unsupported, and extension/MIME-inconsistent media from actual metadata.
- [x] Reject or redirect non-image 2xx downloads and cover failure/security branches.
- [x] Add focus-within lift, the exact POTD eyebrow, and the previously deferred homepage orchestration coverage.
- [x] Re-run browser QA for same-date reuse, next-date change, mobile affordance, and corrected fallback.
- [x] Run the focused/full suites, production build, and whitespace/config diff checks.
- [x] Extend the 8-second deadline through Wikimedia JSON parsing and streamed download completion, with post-header stall regressions.
- [x] Replace the three malformed comparison artifacts with readable, visually inspected, true-PNG side-by-side evidence.
