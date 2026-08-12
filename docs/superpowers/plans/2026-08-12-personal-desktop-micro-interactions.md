# Personal Desktop Micro-interactions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the homepage feel responsive through restrained interactions, add real music and calendar controls, and remove article masthead overlap.

**Architecture:** Keep the CommonJS homepage template and vanilla browser controller. Extend the existing native Audio and calendar controllers without new dependencies, and fix article layout through the existing AnZhiYu override stylesheet.

**Tech Stack:** Hexo 8, vanilla JavaScript, native Audio, CSS Grid, Phosphor Icons, Node test runner.

## Global Constraints

- Do not add an animation library or continuous decorative motion.
- Keep all controls keyboard accessible and honor `prefers-reduced-motion`.
- Do not modify or commit `_config.butterfly.yml`.
- Preserve current colors, routes, data contracts and Cloudflare Functions.

---

### Task 1: Identity card and music controls

**Files:**
- Modify: `test/personal-desktop-template.test.js`
- Modify: `scripts/lib/personal-desktop-template.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`

**Interfaces:**
- Produces `.identity-link[href="/about/"]`, `.identity-more`, `.music-previous`, and `.music-next`.
- Music buttons reuse the existing playlist array and `setTrack(index)` controller.

- [ ] Write failing template assertions for the full identity link and three music buttons.
- [ ] Run the focused template test and confirm the new selectors are missing.
- [ ] Implement the semantic markup and previous/next playback behavior.
- [ ] Add reduced-motion-safe hover, focus, pressed, and playing states.
- [ ] Run focused tests until green.

### Task 2: Interactive embedded calendar

**Files:**
- Modify: `test/personal-desktop-template.test.js`
- Modify: `source/js/personal-desktop.js`
- Modify: `source/css/personal-desktop.css`

**Interfaces:**
- Produces `.calendar-previous`, `.calendar-next`, `.calendar-today`, and `.calendar-day` buttons with `aria-pressed`.
- `initCalendarCard()` keeps `visibleYear`, `visibleMonth`, and the selected date in session memory.

- [ ] Write failing markup assertions for month navigation and the today action.
- [ ] Confirm the template test fails for missing calendar controls.
- [ ] Render the selected month with day buttons and today/selected states.
- [ ] Add compact calendar control and date hover/focus styling.
- [ ] Run focused tests until green.

### Task 3: Article masthead overlap regression

**Files:**
- Modify: `test/generator-contract.test.js`
- Modify: `source/css/anzhiyu-custom.css`

**Interfaces:**
- Produces static-flow overrides for `#post-firstinfo`, `.post-title`, and `#post-meta`.

- [ ] Add a failing stylesheet contract test for independent masthead rows and wrapping metadata.
- [ ] Confirm the contract fails against the current CSS.
- [ ] Implement the minimal desktop and mobile layout overrides.
- [ ] Run the contract test and full test suite.

### Task 4: Browser and visual verification

**Files:**
- Modify: `design-qa.md`
- Update: `docs/design-qa/`

**Interfaces:**
- Produces desktop/mobile homepage and article screenshots plus a passed Product Design QA record.

- [ ] Run `npm test`, `npm run build`, and task-scoped `git diff --check`.
- [ ] Verify about navigation, previous/play/next, calendar navigation/selection/today, hover/focus, theme, and reduced-motion behavior.
- [ ] Capture homepage and real article at desktop/mobile viewports.
- [ ] Compare source and implementation together, fix every P0/P1/P2 issue, and record `final result: passed`.
- [ ] Commit only task files, leaving `_config.butterfly.yml` untouched.
