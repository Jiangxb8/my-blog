# Product Design QA

- source visual truth: `/var/folders/_w/f3ynkrt52v1f2zg1c4bd1k400000gn/T/codex-clipboard-880c3f32-79a4-4962-bbe0-e3a56137a6c5.png`
- implementation screenshot: `/Users/uriosh/D/Myself/blog/my-blog/docs/design-qa/home-1894x1093.png`
- combined comparison: `/Users/uriosh/D/Myself/blog/my-blog/docs/design-qa/source-vs-implementation.png`
- responsive evidence: `/Users/uriosh/D/Myself/blog/my-blog/docs/design-qa/home-390x844.png`
- viewport: 1894 × 1093 CSS px desktop; 390 × 844 CSS px mobile
- source pixels: 3788 × 2186 (`@2x`, normalized to 1894 × 1093)
- implementation pixels: 1894 × 1093 at device scale factor 1
- state: homepage, light theme, loaded QQ playlist, local-preview stats

## Full-view comparison evidence

The normalized comparison confirms the intended hierarchy and asymmetry: persistent left rail; daily scene, music and random-walk objects on top; larger identity/latest regions in the middle; projects, permanent calendar and moments on the bottom. The implementation intentionally raises the content stage and adds the requested stats panel, so its sidebar is taller and the right group is slightly higher than the source annotation.

## Focused region evidence

- Music: native button remains on-page; test playback reached `readyState: 4` and advanced past 35 seconds. The official QQ link remains secondary. Third-party cover failures fall back to the checked-in local cover.
- Calendar: Monday-first headers, all current-month days and the highlighted current day are visible without opening a dialog.
- Sidebar: Find Me sits directly after navigation, followed by visible local/cloud data mode, visits and an accessible like button.
- Mobile: no horizontal document overflow; identity, latest, scene, player, random walk, projects, calendar and moments preserve a readable single-column order.

## Required fidelity surfaces

- Fonts and typography: system SF/PingFang stack, restrained weights and readable UI hierarchy match the selected Mac-like direction. No blocking wrapping or truncation remains.
- Spacing and layout rhythm: desktop canvas is raised, scene width is restrained, and the lower row has distinct project/calendar/moments silhouettes with sufficient whitespace.
- Colors and visual tokens: existing fog-white, charcoal and sage tokens remain consistent in light and dark states; no source-blue palette was introduced.
- Image quality and asset fidelity: supplied local landscape, pen, compass, project and moment imagery remain sharp and correctly masked; no placeholder or code-drawn replacement is present.
- Copy and content: `随机漫游`, `QQ 音乐`, `CALENDAR`, `SITE DATA`, full social names and explicit player/stat states are truthful and visible.

## Comparison history

1. Earlier P1: music control navigated to QQ instead of playing. Fixed with native `<audio>`, playlist loading, play/pause/progress/error states and a secondary QQ link. Post-fix playback advanced in the local browser without navigation.
2. Earlier P2: date disc occupied the top-right and the calendar required a dialog. Fixed by moving random walk into that slot and embedding the month calendar in the lower center.
3. Earlier P2: Find Me was pinned too low and no statistics were present. Fixed by moving it upward and adding shared Cloudflare/local-preview stats below it.
4. Earlier P2: remote album art could render broken. Fixed with a local-cover error fallback; post-fix combined evidence shows a complete music capsule.

No actionable P0/P1/P2 findings remain. A P3 constraint remains: QQ playback depends on regional rights and the third-party parser; the UI exposes a truthful error state and official fallback for that condition.

final result: passed
