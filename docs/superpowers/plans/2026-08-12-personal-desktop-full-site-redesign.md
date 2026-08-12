# Personal Desktop Full-Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebalance the Personal Desktop homepage, restore a QQ Music playlist component and an interactive calendar, and unify all public blog routes under the same restrained green desktop design language.

**Architecture:** Keep Hexo as the content and permalink engine. Extend the existing standalone homepage generator for homepage behavior, add a focused static inner-page generator for collection/content pages, and use a shared injected stylesheet/script to restyle theme-rendered post, archive, category, and tag routes without replacing Hexo's post pipeline.

**Tech Stack:** Hexo 8, CommonJS generators, YAML data, vanilla JavaScript, CSS, Node test runner, Phosphor icon font.

## Global Constraints

- Preserve every existing article permalink.
- Use QQ Music playlist ID `4641294751` and the public share URL supplied by the user.
- QQ Music must never autoplay and must provide an explicit official-playlist fallback.
- Use the exact Juejin and ResearchGate URLs from the approved design spec.
- Do not implement YYsuni's editor, settings panel, Live2D, timer, or backend.
- Do not add a frontend framework or a database.
- Do not stage or commit `_config.butterfly.yml`.
- Keep Node.js 22 as the production runtime.

---

### Task 1: Lock homepage data and pure interaction contracts

**Files:**
- Modify: `test/personal-desktop-model.test.js`
- Modify: `test/personal-desktop-core.test.js`
- Modify: `scripts/lib/personal-desktop-model.js`
- Modify: `source/js/personal-desktop-core.js`
- Modify: `source/_data/personal-desktop.yml`

**Interfaces:**
- Produces `model.music` with `provider`, `playlistId`, `shareUrl`, `title`, `artist`, `cover`, and `songTitle`.
- Produces `sceneForDate(scenes, dateKey)` for stable daily scene selection.
- Produces `buildMonthCalendar(year, monthIndex, today)` returning a 42-cell month grid.

- [ ] **Step 1: Write failing model tests** for an enabled QQ playlist, exact social URLs, and local scene validation.
- [ ] **Step 2: Run `node --test test/personal-desktop-model.test.js`** and confirm failures are caused by the missing QQ model contract.
- [ ] **Step 3: Implement the minimal model normalization** without accepting arbitrary provider names or unsafe URLs.
- [ ] **Step 4: Write failing core tests** for stable date-based scene selection and a Monday-first 42-cell month calendar.
- [ ] **Step 5: Run `node --test test/personal-desktop-core.test.js`** and confirm the new functions are absent.
- [ ] **Step 6: Implement the two pure core helpers** and export them for browser and Node use.
- [ ] **Step 7: Update homepage YAML** with QQ playlist `4641294751`, its public cover/title metadata, and the two exact profile URLs.
- [ ] **Step 8: Run both test files** and confirm green.
- [ ] **Step 9: Commit** with `feat: add qq music and calendar data contracts`.

### Task 2: Rebuild the homepage hierarchy and interactions

**Files:**
- Modify: `test/personal-desktop-template.test.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`

**Interfaces:**
- Consumes `model.music`, `sceneForDate`, and `buildMonthCalendar` from Task 1.
- Produces semantic `.music-capsule`, `.date-disc`, `#home-calendar`, `.identity-object`, `.wander-button`, and `.moments-object` UI.

- [ ] **Step 1: Write failing template tests** that require music fallback markup, a calendar dialog, no scene shuffle button, no identity location pill, no article arrow, and no wander label/arrow.
- [ ] **Step 2: Run `node --test test/personal-desktop-template.test.js`** and confirm expected failures.
- [ ] **Step 3: Update the template** so the shortened Today View, restored music capsule, elevated date button, enlarged identity, smaller article, compass-only wander, and smaller moment stack match the approved hierarchy.
- [ ] **Step 4: Implement browser behavior** for stable daily scene selection, month navigation, today reset, dialog focus return, and music fallback. Keep search, theme, mobile navigation, and random article behavior working.
- [ ] **Step 5: Rewrite only the affected CSS regions** and responsive rules; keep the existing color and asset system.
- [ ] **Step 6: Run all homepage tests** and `git diff --check` excluding `_config.butterfly.yml`.
- [ ] **Step 7: Build and capture the homepage** at 1486×1058, 1024px tablet, and 390px mobile; fix overflow before proceeding.
- [ ] **Step 8: Commit** with `feat: rebalance personal desktop homepage`.

### Task 3: Add the shared Personal Desktop inner-page renderer

**Files:**
- Create: `scripts/lib/personal-inner-template.js`
- Create: `scripts/personal-inner-pages.js`
- Create: `test/personal-inner-template.test.js`
- Create: `source/css/personal-inner.css`
- Create: `source/js/personal-inner.js`
- Modify: `_config.anzhiyu.yml`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `_config.yml`

**Interfaces:**
- Consumes Hexo `locals.posts`, `locals.data`, and the existing page content data.
- Generates `/writing/`, `/about/`, `/projects/`, `/moments/`, `/recommendations/`, and `/links/` as standalone Personal Desktop pages.
- Leaves post, archive, category, and tag routes to Hexo/AnZhiYu with the shared CSS/script injected.

- [ ] **Step 1: Write failing renderer tests** for the floating navigation, writing view tabs, external-link safety, and route-specific content landmarks.
- [ ] **Step 2: Run `node --test test/personal-inner-template.test.js`** and confirm the renderer does not exist.
- [ ] **Step 3: Implement a small shared document shell** with one navigation renderer and focused route renderers; escape all text and validate links.
- [ ] **Step 4: Register the six static routes** and remove `hexo-generator-index`, which would otherwise race for `/writing/`.
- [ ] **Step 5: Add inner-page CSS and interaction script** for tabs, search dialog, theme persistence, mobile navigation, and route highlighting.
- [ ] **Step 6: Inject the shared Phosphor font, inner stylesheet, and inner script into theme-rendered article/archive/category/tag pages.**
- [ ] **Step 7: Disable default visual noise** in AnZhiYu configuration: large post wave, unused music/right controls, announcements, reward placeholders, and redundant side widgets.
- [ ] **Step 8: Run renderer tests and a clean build**; verify each of the six generated routes exists exactly once.
- [ ] **Step 9: Commit** with `feat: add personal desktop inner pages`.

### Task 4: Replace sparse page content with truthful structured content

**Files:**
- Create: `source/_data/personal-pages.yml`
- Delete: `source/about/index.md`
- Delete: `source/projects/index.md`
- Delete: `source/moments/index.md`
- Delete: `source/recommendations/index.md`
- Delete: `source/links/index.md`
- Modify: `source/_data/link.yml`
- Modify: `scripts/lib/personal-inner-template.js`
- Modify: `test/personal-inner-template.test.js`

**Interfaces:**
- Provides structured data for about sections, two truthful project cards, two moment images, recommendation groups, and existing friend links.

- [ ] **Step 1: Add failing content assertions** for full profile names/links and no fabricated credentials or project claims.
- [ ] **Step 2: Run the inner template tests** and confirm missing structured content.
- [ ] **Step 3: Add the minimal structured YAML** using only facts already established in the repository or supplied by the user.
- [ ] **Step 4: Remove old Markdown routes** to prevent duplicate output and render the structured data in the six custom routes.
- [ ] **Step 5: Run tests and build**; verify sitemap/canonical routes remain correct.
- [ ] **Step 6: Commit** with `content: unify personal desktop inner pages`.

### Task 5: Restyle theme-rendered article and taxonomy routes

**Files:**
- Modify: `source/css/anzhiyu-custom.css`
- Modify: `source/js/personal-inner.js`
- Modify: `_config.anzhiyu.yml`
- Modify: `test/generator-contract.test.js`

**Interfaces:**
- Applies `.personal-inner-theme` state to non-home AnZhiYu pages.
- Keeps article markup, TOC anchors, code blocks, images, tags, category links, and previous/next links intact.

- [ ] **Step 1: Add failing contract checks** for required injected assets and removed conflicting generator/config states.
- [ ] **Step 2: Run the contract test** and confirm the new requirements fail.
- [ ] **Step 3: Implement the visual shell**: compact floating navigation, restrained post hero, 720–780px reading column, light sticky TOC, simplified footer, and quiet pagination.
- [ ] **Step 4: Add route-aware classes** without rewriting article content or intercepting article links.
- [ ] **Step 5: Build and inspect** article, archive, category, and tag pages at desktop and mobile widths.
- [ ] **Step 6: Run the full test suite and clean build.**
- [ ] **Step 7: Commit** with `style: unify article and taxonomy pages`.

### Task 6: Run Product Design QA and finish the local branch

**Files:**
- Modify: `design-qa.md`
- Create/Update: `artifacts/personal-desktop-v2-*.png`

**Interfaces:**
- Compares the marked homepage screenshot and ZIP references with browser-rendered homepage and representative inner pages.

- [ ] **Step 1: Start the local Hexo preview** on port 4173 and open it in the in-app browser.
- [ ] **Step 2: Test primary interactions**: search, theme persistence, mobile navigation, calendar open/navigation/close, QQ playlist fallback, random article, and all main routes.
- [ ] **Step 3: Capture homepage desktop/tablet/mobile plus writing/article/about desktop and mobile evidence.**
- [ ] **Step 4: Create combined source/implementation comparison sheets** and inspect them.
- [ ] **Step 5: Record every P0/P1/P2 issue, fix it, recapture, and repeat until none remain.**
- [ ] **Step 6: Update `design-qa.md`** with exact viewport/density, comparison history, console checks, interaction checks, and `final result: passed`.
- [ ] **Step 7: Run `npm test`, a clean Node 22-compatible build, route checks, and scoped `git diff --check`.**
- [ ] **Step 8: Commit** with `test: verify personal desktop full-site redesign`.
- [ ] **Step 9: Keep the verified local preview open** and preserve `_config.butterfly.yml` untouched.
