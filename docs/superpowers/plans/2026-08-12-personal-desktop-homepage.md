# Personal Desktop Homepage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the root page of `uriosh.com` with the approved responsive Personal Desktop design while preserving the existing Hexo/AnZhiYu article system and stable article URL.

**Architecture:** A project-local Hexo generator will render a complete standalone `index.html` from real post data and `source/_data/personal-desktop.yml`; the standard AnZhiYu index moves to `/writing/`, and all inner pages continue using the installed theme. Homepage behavior is split into a testable pure core module and a small DOM adapter, while all visual styles and raster assets are local to the repository.

**Tech Stack:** Hexo 8, Node.js 22.x, CommonJS, Node built-in test runner, semantic HTML, scoped CSS, vanilla JavaScript, Phosphor Icons Web, local WebP/AVIF assets.

## Global Constraints

- The approved visual truth is `docs/superpowers/specs/assets/2026-08-12-personal-desktop-homepage.png` at 1486 × 1058.
- Do not edit `node_modules/hexo-theme-anzhiyu`; inner pages remain AnZhiYu-rendered.
- Do not modify or include the user's existing uncommitted `_config.butterfly.yml` change.
- The root homepage must not depend on remote random images, remote fonts, or unlicensed audio.
- Keep the stable article route `/2026/05/21/我的第一篇博客/` even when its display title changes.
- Omit the music capsule when no authorized local audio source is configured.
- Render 稀土掘金 and ResearchGate as visibly disabled until real URLs are supplied.
- Respect `prefers-reduced-motion`, keyboard navigation, visible focus, and system theme preference.
- Cloudflare build environment uses Node 22.x, `npm ci && npm run build`, and output directory `public`.

---

## File Map

- `.node-version`: pins the local and Cloudflare Node major.
- `package.json`: adds test and preview commands plus the pinned icon dependency.
- `_config.yml`: moves the standard post index to `/writing/`.
- `_config.anzhiyu.yml`: aligns inner-page navigation and injects only the retained inner-page custom stylesheet.
- `scripts/lib/personal-desktop-model.js`: normalizes YAML and Hexo locals into a safe homepage view model.
- `scripts/lib/personal-desktop-template.js`: renders the complete semantic root document.
- `scripts/personal-desktop.js`: registers the root generator.
- `test/personal-desktop-model.test.js`: verifies post selection, link states, and fallback behavior.
- `test/personal-desktop-template.test.js`: verifies rendered navigation, content, disabled states, and asset references.
- `source/_data/personal-desktop.yml`: owns homepage labels, routes, scenes, projects, moments, and social links.
- `source/css/personal-desktop.css`: implements the approved desktop, tablet, mobile, dark, and reduced-motion visuals.
- `source/css/anzhiyu-custom.css`: simplifies inner-page colors to match the new homepage without redesigning layouts.
- `source/js/personal-desktop-core.js`: exports deterministic pure interaction helpers for browser and tests.
- `source/js/personal-desktop.js`: wires scene shuffle, date, search, theme, menu, and random article interactions.
- `test/personal-desktop-core.test.js`: verifies interaction behavior with literal fixtures.
- `source/vendor/phosphor/`: contains the pinned icon CSS, font files, and license copied from the npm package.
- `source/img/personal-desktop/`: contains generated and optimized homepage raster assets.
- `source/projects/index.md`, `source/moments/index.md`, `source/recommendations/index.md`: create the three requested content destinations.
- `source/about/index.md`: replaces placeholder biography text with concise real copy already established in the design.
- `source/_posts/我的第一篇博客.md`: aligns the display title and local cover while preserving its permalink.
- `design-qa.md`: records source/implementation evidence, iteration history, and final QA result.

---

### Task 1: Establish the Node and test baseline

**Files:**
- Create: `.node-version`
- Modify: `package.json`
- Create: `test/personal-desktop-model.test.js`
- Create: `scripts/lib/personal-desktop-model.js`

**Interfaces:**
- Consumes: Hexo `locals.posts` entries and the parsed `personal-desktop` data object.
- Produces: `buildHomeModel({ posts, config, data, now }): HomeModel` and `normalizeExternalLink(link): ExternalLink`.

- [ ] **Step 1: Pin Node and add the test commands**

Set `.node-version` to:

```text
22
```

Add these scripts to `package.json` without changing the existing build/deploy commands:

```json
{
  "test": "node --test test/*.test.js",
  "dev": "hexo server"
}
```

- [ ] **Step 2: Write the failing model tests**

Create literal fixtures that prove:

```js
test('selects the newest published post and keeps its encoded path', () => {
  const model = buildHomeModel({
    posts: [olderPost, newestPost],
    config: { title: 'Uriosh', url: 'https://uriosh.com' },
    data: homeData,
    now: new Date('2026-08-12T08:00:00+08:00')
  });

  assert.equal(model.latest.title, '给互联网留下一点痕迹');
  assert.equal(model.latest.path, '/2026/05/21/%E6%88%91%E7%9A%84%E7%AC%AC%E4%B8%80%E7%AF%87%E5%8D%9A%E5%AE%A2/');
});

test('marks an external profile disabled when its URL is empty', () => {
  assert.deepEqual(normalizeExternalLink({ label: 'ResearchGate', url: '' }), {
    label: 'ResearchGate',
    url: '',
    enabled: false
  });
});

test('hides optional music when no local source is configured', () => {
  const model = buildHomeModel({ posts: [newestPost], config, data: homeData, now });
  assert.equal(model.music, null);
});
```

- [ ] **Step 3: Run the model test and verify RED**

Run: `npm test -- test/personal-desktop-model.test.js`

Expected: FAIL because `scripts/lib/personal-desktop-model.js` does not exist.

- [ ] **Step 4: Implement the minimal model**

Implement `normalizeExternalLink` and `buildHomeModel` so they:

- convert Hexo collections with `toArray()` or ordinary arrays into one sorted array;
- exclude drafts and entries with `published === false`;
- map title, encoded path, `YYYY.MM.DD`, first category, and local/fallback cover;
- copy only known homepage fields from YAML;
- make missing external URLs disabled;
- return `music: null` unless both a local `src` and local `cover` begin with `/`;
- expose all published article paths for Random Walk.

- [ ] **Step 5: Run the tests and verify GREEN**

Run: `npm test -- test/personal-desktop-model.test.js`

Expected: all model tests PASS with zero warnings.

- [ ] **Step 6: Commit the baseline**

```bash
git add .node-version package.json scripts/lib/personal-desktop-model.js test/personal-desktop-model.test.js
git commit -m "test: define personal desktop home model"
```

---

### Task 2: Render a real root homepage from Hexo data

**Files:**
- Create: `scripts/lib/personal-desktop-template.js`
- Create: `scripts/personal-desktop.js`
- Create: `source/_data/personal-desktop.yml`
- Create: `test/personal-desktop-template.test.js`
- Modify: `_config.yml`

**Interfaces:**
- Consumes: `HomeModel` from `buildHomeModel`.
- Produces: `renderHome(model): string` and the Hexo route `{ path: 'index.html', data: html }`.

- [ ] **Step 1: Write the failing template tests**

Use one literal `HomeModel` and assert observable output:

```js
test('renders the approved content hierarchy as semantic landmarks', () => {
  const html = renderHome(model);
  assert.match(html, /<aside[^>]+class="desktop-sidebar"/);
  assert.match(html, /<main[^>]+class="desktop-canvas"/);
  assert.match(html, /给互联网留下一点痕迹/);
  assert.match(html, /href="\/writing\/"/);
});

test('renders missing profile URLs as disabled controls without fake links', () => {
  const html = renderHome(model);
  assert.match(html, /ResearchGate[\s\S]+aria-disabled="true"/);
  assert.doesNotMatch(html, /javascript:void\(0\)/);
});

test('does not render the music capsule when music is null', () => {
  assert.doesNotMatch(renderHome({ ...model, music: null }), /class="music-capsule"/);
});
```

- [ ] **Step 2: Run the template test and verify RED**

Run: `npm test -- test/personal-desktop-template.test.js`

Expected: FAIL because `personal-desktop-template.js` does not exist.

- [ ] **Step 3: Add the homepage data file**

Create YAML with these concrete values:

```yaml
identity:
  name: Uriosh
  status: 持续记录中
  heading: 你好，我是 Uriosh。
  summary: 记录研究、构建与生活。
  location: 北京
routes:
  writing: /writing/
  projects: /projects/
  moments: /moments/
  recommendations: /recommendations/
  links: /links/
  about: /about/
social:
  - label: GitHub
    url: https://github.com/Jiangxb8
    icon: github-logo
  - label: 邮箱
    url: mailto:jiangxb0504@gmail.com
    icon: envelope-simple
  - label: 稀土掘金
    url: ''
    icon: stack
  - label: ResearchGate
    url: ''
    icon: graduation-cap
music:
  src: ''
  cover: ''
scenes:
  - src: /img/personal-desktop/today-scene.webp
    alt: 雾色山湖与松林
projects:
  - name: 研究札记
    href: /projects/#research-notes
    image: /img/personal-desktop/project-botanical.webp
  - name: 数据实验
    href: /projects/#data-experiments
    image: /img/personal-desktop/project-layers.webp
moments:
  - src: /img/personal-desktop/moment-botanical.webp
    alt: 柔光中的枝叶
  - src: /img/personal-desktop/moment-lake.webp
    alt: 湖边的安静片刻
```

- [ ] **Step 4: Implement the semantic document renderer**

Render a complete document containing:

- canonical metadata, local favicon, local CSS, icon CSS, and deferred scripts;
- desktop sidebar with full labels and disabled external profiles;
- top search/theme buttons, Today View, optional music, and date disc;
- open identity composition, latest article, projects, compass Random Walk, and Moments prints;
- a closed search dialog with an accessible label and result region;
- JSON data attributes for scenes and random article paths using HTML-safe serialization;
- no inline event handlers and no fake `href` values.

Use an `escapeHtml` helper on all content and attributes derived from posts or YAML.

- [ ] **Step 5: Register the generator and move the article index**

Register `personal-desktop-home` in `scripts/personal-desktop.js`, returning the standalone HTML at `index.html`. Change `_config.yml`:

```yaml
index_generator:
  path: writing
  per_page: 10
  order_by: -date
```

- [ ] **Step 6: Run all unit tests and verify GREEN**

Run: `npm test`

Expected: all model and template tests PASS.

- [ ] **Step 7: Commit the generator**

```bash
git add _config.yml scripts/personal-desktop.js scripts/lib/personal-desktop-template.js source/_data/personal-desktop.yml test/personal-desktop-template.test.js
git commit -m "feat: generate personal desktop homepage"
```

---

### Task 3: Produce and install the visual assets and icon system

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `source/vendor/phosphor/regular/style.css`
- Create: `source/vendor/phosphor/regular/*.woff2`
- Create: `source/vendor/phosphor/LICENSE`
- Create: `source/img/personal-desktop/today-scene.webp`
- Create: `source/img/personal-desktop/article-pen.webp`
- Create: `source/img/personal-desktop/avatar-mountain.webp`
- Create: `source/img/personal-desktop/project-botanical.webp`
- Create: `source/img/personal-desktop/project-layers.webp`
- Create: `source/img/personal-desktop/compass.webp`
- Create: `source/img/personal-desktop/moment-botanical.webp`
- Create: `source/img/personal-desktop/moment-lake.webp`

**Interfaces:**
- Consumes: exact slots and crop direction from the approved mock.
- Produces: local, compressed raster assets and a pinned real icon library used by the template.

- [ ] **Step 1: Install and vendor the pinned icon package**

Run: `npm install @phosphor-icons/web@2.1.1 --save-exact`

Copy only the regular font CSS/font plus the package license into `source/vendor/phosphor/`. Rewrite font URLs in the copied CSS so they resolve under `/vendor/phosphor/regular/`.

- [ ] **Step 2: Generate the individual raster assets**

Use ImageGen separately for the eight visible assets. Keep one coherent art direction: quiet editorial photography/illustration, foggy blue-gray mountains, muted sage, warm ivory, soft natural light, no text, no logos. Match these slots:

- Today View: wide 3:2 mountain lake, subject centered low enough for an organic crop.
- Article cover: horizontal fountain pen on warm paper, pen entering from the upper right.
- Avatar: square layered mountains with a low-contrast valley center.
- Project botanical: square dark teal botanical sprout illustration.
- Project layers: square ivory stacked translucent research layers.
- Compass: centered brass-and-sage compass on a uniform warm-white background.
- Moment botanical: vertical warm botanical photograph.
- Moment lake: vertical pale lake-and-reeds photograph.

- [ ] **Step 3: Inspect, crop, and optimize the assets**

Open each generated source before processing. Crop to its consuming slot without stretching, convert to WebP at a visually lossless setting, and ensure:

```text
today-scene.webp       1400 × 820 or larger, < 450 KB
article-pen.webp       1200 × 700 or larger, < 400 KB
avatar-mountain.webp    600 × 600 or larger, < 220 KB
project-*.webp          512 × 512 or larger, < 180 KB each
compass.webp            700 × 700 or larger, < 260 KB
moment-*.webp           700 × 900 or larger, < 260 KB each
```

- [ ] **Step 4: Verify assets and icon references**

Run:

```bash
file source/img/personal-desktop/*.webp source/vendor/phosphor/regular/*.woff2
du -h source/img/personal-desktop/*
```

Expected: every file is a valid WebP/WOFF2 and each raster asset stays below its stated ceiling.

- [ ] **Step 5: Commit the local asset system**

```bash
git add package.json package-lock.json source/vendor/phosphor source/img/personal-desktop
git commit -m "feat: add personal desktop visual assets"
```

---

### Task 4: Implement the approved layout and responsive visual system

**Files:**
- Create: `source/css/personal-desktop.css`
- Modify: `source/css/anzhiyu-custom.css`
- Modify: `_config.anzhiyu.yml`

**Interfaces:**
- Consumes: template class names and local assets from Tasks 2–3.
- Produces: approved desktop composition, two-column tablet layout, single-column mobile layout, and matching inner-page palette.

- [ ] **Step 1: Add scoped design tokens and the wide-screen grid**

Under `.personal-desktop`, define light/dark tokens for fog white, pale gray-blue, warm ivory, sage, charcoal, borders, and three shadow levels. Implement:

- viewport-filling layered background with cool upper-left and sage lower-right light;
- a `1486 / 1058` composition ratio with sidebar at approximately 20%;
- the wide organic Today View, open identity cluster, dominant article surface, and smaller bottom objects;
- differing radii and `clip-path` polygons/ellipses only as masks for real image/card content, not as substitute imagery;
- `object-fit: cover`, explicit aspect ratios, and image dimensions to prevent layout shift.

- [ ] **Step 2: Match type, spacing, elevations, and interaction states**

Use the system Chinese sans stack and optical weights close to the mock. Add hover/focus/active/disabled states, keeping movement within 2–4 px and using visible `outline` for keyboard focus.

- [ ] **Step 3: Add tablet and mobile breakpoints**

At `max-width: 1279px`, collapse the sidebar into a compact header/menu and use a two-column canvas. At `max-width: 767px`, use the specified single-column order, remove decorative overlap, make controls at least 44 px, and prevent horizontal overflow.

- [ ] **Step 4: Add dark and reduced-motion modes**

Use `[data-theme='dark']` tokens for ink-green surfaces and warm-gray text. Under `@media (prefers-reduced-motion: reduce)`, remove transforms, smooth scrolling, and transition durations.

- [ ] **Step 5: Simplify the inner-page custom CSS**

Replace duplicated legacy green overrides with a concise AnZhiYu palette bridge for body, nav, cards, links, focus, and dark mode. Do not change inner-page layout. In `_config.anzhiyu.yml`, keep only `/css/anzhiyu-custom.css` in the custom head and remove the redundant custom dark-mode script injection because AnZhiYu already supplies the inner-page theme control.

- [ ] **Step 6: Verify stylesheet boundaries**

Run: `npm test`

Then inspect generated selectors in the source to confirm all homepage layout rules begin with `.personal-desktop` or target `html[data-personal-desktop]`; inner-page bridge rules remain limited to known AnZhiYu selectors.

- [ ] **Step 7: Commit the visual system**

```bash
git add source/css/personal-desktop.css source/css/anzhiyu-custom.css _config.anzhiyu.yml
git commit -m "feat: style personal desktop experience"
```

---

### Task 5: Implement and test homepage interactions

**Files:**
- Create: `source/js/personal-desktop-core.js`
- Create: `source/js/personal-desktop.js`
- Create: `test/personal-desktop-core.test.js`

**Interfaces:**
- Consumes: rendered JSON datasets, local search XML, theme storage, and homepage DOM selectors.
- Produces: `nextSceneIndex`, `chooseRandomPath`, `formatCalendar`, `resolveTheme`, and `filterSearchEntries` plus browser event wiring.

- [ ] **Step 1: Write the failing core behavior tests**

```js
test('scene shuffle wraps without repeating the current scene', () => {
  assert.equal(nextSceneIndex(2, 3), 0);
  assert.equal(nextSceneIndex(0, 1), 0);
});

test('calendar formats a Beijing date with two-digit month and day', () => {
  assert.deepEqual(formatCalendar(new Date('2026-08-12T08:00:00+08:00'), 'Asia/Shanghai'), {
    month: '08',
    day: '12',
    weekday: 'WED'
  });
});

test('search filters title and plain-text content case-insensitively', () => {
  const results = filterSearchEntries(entries, '互联网');
  assert.deepEqual(results.map(item => item.title), ['给互联网留下一点痕迹']);
});
```

- [ ] **Step 2: Run the core test and verify RED**

Run: `npm test -- test/personal-desktop-core.test.js`

Expected: FAIL because `source/js/personal-desktop-core.js` does not exist.

- [ ] **Step 3: Implement the pure UMD core**

Export the five functions through `module.exports` in Node and `window.PersonalDesktopCore` in the browser. Keep random choice injectable in `chooseRandomPath(paths, randomValue)` so tests use literal values.

- [ ] **Step 4: Run the core test and verify GREEN**

Run: `npm test -- test/personal-desktop-core.test.js`

Expected: all core tests PASS.

- [ ] **Step 5: Wire browser behavior**

Implement one guarded initializer that:

- sets the date disc for `Asia/Shanghai`;
- rotates Today View scenes and updates alt text;
- opens/closes the local-search dialog, fetches `/search.xml`, parses entries, and renders safe DOM text nodes;
- persists light/dark choice under `uriosh-theme` and respects system preference initially;
- opens/closes the compact mobile menu and restores focus;
- sends Random Walk to a deterministic random published route;
- never autoplays audio and only wires the music control if the renderer supplied it.

- [ ] **Step 6: Run all tests and commit**

Run: `npm test`

Expected: all model, template, and core tests PASS.

```bash
git add source/js/personal-desktop-core.js source/js/personal-desktop.js test/personal-desktop-core.test.js
git commit -m "feat: add personal desktop interactions"
```

---

### Task 6: Complete routes and real site content

**Files:**
- Create: `source/projects/index.md`
- Create: `source/moments/index.md`
- Create: `source/recommendations/index.md`
- Modify: `source/about/index.md`
- Modify: `source/_posts/我的第一篇博客.md`
- Modify: `_config.anzhiyu.yml`

**Interfaces:**
- Consumes: local homepage routes and images.
- Produces: non-empty destinations for every enabled homepage navigation item and the approved latest-article title/cover.

- [ ] **Step 1: Add concise destination pages**

Create AnZhiYu-rendered pages with comments disabled:

- Projects: `研究札记` and `数据实验`, each stating that entries will be collected as they are published.
- Moments: the two local moment photos with one-sentence captions.
- Recommendations: sections for tools, reading, and websites, explicitly labeled as a growing list.

- [ ] **Step 2: Replace placeholder about copy**

Use only established facts: Uriosh, Beijing, research/building/life records, GitHub, and email. Remove template instructions and emoji-heavy placeholder bullets.

- [ ] **Step 3: Align the first article without breaking its URL**

Set:

```yaml
title: 给互联网留下一点痕迹
permalink: 2026/05/21/我的第一篇博客/
cover: /img/personal-desktop/article-pen.webp
```

Keep the article body intact except for removing the final decorative emoji.

- [ ] **Step 4: Align the inner-page navigation**

Set the AnZhiYu menu to 首页, 近期文章, 项目, 片刻, 友链, 关于, using the same routes as the homepage.

- [ ] **Step 5: Run unit and content-route verification**

Run: `npm test`

With Node 22 active, run: `npm run clean && npm run build`.

Expected: build exits 0 and creates `public/index.html`, `public/writing/index.html`, `public/projects/index.html`, `public/moments/index.html`, `public/recommendations/index.html`, and the preserved article route.

- [ ] **Step 6: Commit the content integration**

```bash
git add source/projects source/moments source/recommendations source/about/index.md source/_posts/我的第一篇博客.md _config.anzhiyu.yml
git commit -m "content: complete personal desktop destinations"
```

---

### Task 7: Browser verification and blocking design QA

**Files:**
- Create: `design-qa.md`
- Create: `artifacts/personal-desktop-home-light.png`
- Create: `artifacts/personal-desktop-home-mobile.png`
- Create: `artifacts/personal-desktop-home-dark.png`
- Create: `artifacts/personal-desktop-comparison.png`
- Modify: homepage files only when a P0/P1/P2 finding requires a fix.

**Interfaces:**
- Consumes: approved source mock and locally served build.
- Produces: browser evidence and `design-qa.md` with `final result: passed` or a plainly documented blocker.

- [ ] **Step 1: Start the verified local site**

Run the Node 22 server on a fixed local port and keep it alive:

```bash
npm run dev -- --host 0.0.0.0 --port 4173
```

Open the site using the Codex in-app Browser, not Chrome, unless the in-app surface is unavailable.

- [ ] **Step 2: Test the primary interactions and console**

Verify Today View shuffle, search open/query/close, theme persistence, mobile menu, Random Walk, article link, navigation links, and disabled profile states. Record any browser console error; zero errors is required to pass.

- [ ] **Step 3: Capture matching visual evidence**

Capture light mode at 1486 × 1058, plus 1024 px tablet and 390 px mobile states. Capture dark mode at the desktop viewport. Use the same root route and closed-dialog state as the mock.

- [ ] **Step 4: Build a same-canvas comparison and run design QA**

Place the approved source and the 1486 × 1058 implementation screenshot together in `artifacts/personal-desktop-comparison.png`. Inspect full view and focused regions for typography, spacing, colors, image crop/quality, icons, copy, and interaction affordances.

- [ ] **Step 5: Fix and repeat for every P0/P1/P2**

Record each finding, exact fix, and replacement screenshot in `design-qa.md`. Repeat capture and comparison until no actionable P0/P1/P2 finding remains. P3 polish may remain listed.

- [ ] **Step 6: Run final verification**

Run fresh:

```bash
npm test
npm run clean && npm run build
git diff --check
```

Confirm all expected `public/` routes exist and `design-qa.md` says exactly `final result: passed`. If Node 22 or browser capture is unavailable, set `final result: blocked` and name the missing evidence instead of claiming completion.

- [ ] **Step 7: Commit the verified implementation evidence**

```bash
git add design-qa.md artifacts
git commit -m "test: verify personal desktop homepage design"
```

