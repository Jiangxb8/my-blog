# Personal Desktop V2 · Design QA

Date: 2026-08-12
Result: Passed

## Visual truth

- Homepage source: the user's annotated Personal Desktop screenshot from 2026-08-12.
- Inner-page source: `YYsuni 操作流程-AI轨迹包.zip`, especially the writing, project and about layouts.
- Color truth: the approved warm ivory, mist blue and sage-green palette; reference-site colors were intentionally not copied.

## Homepage comparison

- Preserved the long left rail, wide scene, large identity theme, compact latest article, date, projects, compass and moment stack.
- Restored the QQ Music component using playlist `4641294751`; it links to the approved official QQ Music share page because stable cross-origin in-page playback is not available.
- Removed the identity location pill, scene shuffle button and the redundant arrow controls.
- Reduced the scene width, increased the identity component, moved the calendar higher and kept the compass as the only random-walk graphic.
- Final comparison: `artifacts/personal-desktop-v2-home-comparison.png`.

## Inner pages

- Writing: month/year/category views; article route remains encoded and valid.
- About: modular biography cards and the four approved personal profiles.
- Projects, moments, recommendations and links: dedicated route-specific layouts using truthful local content only.
- Article: asymmetric editorial masthead, 820 px reading surface, desktop-only sticky TOC, simplified ownership block and no theme-promotional footer.

## Responsive and interaction checks

- Desktop screenshots: 1486 × 1058 for homepage, writing, about and article.
- Mobile article was emulated at exactly 390 × 844; `innerWidth`, client width and scroll width were all 390 px.
- Homepage calendar: 42-day Monday-first grid, correct current day, previous/next/today/close controls.
- Theme: light and dark states verified.
- Writing tabs and inner-page search dialog verified in-browser.
- QQ Music, GitHub, email, Juejin and ResearchGate destinations match approved URLs.

## Automated verification

- `npm test`: 26/26 passing.
- `npm run clean && npm run build`: 69 files generated.
- `git diff --check` on task-owned files: clean.

## Artifacts

- `artifacts/personal-desktop-v2-home-final.png`
- `artifacts/personal-desktop-v2-home-mobile-final.png`
- `artifacts/personal-desktop-v2-article-final.png`
- `artifacts/personal-desktop-v2-article-mobile-final.png`
- `artifacts/personal-desktop-v2-writing-final.png`
- `artifacts/personal-desktop-v2-writing-mobile-final.png`
- `artifacts/personal-desktop-v2-about-final.png`
