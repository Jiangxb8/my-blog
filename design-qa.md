# Product Design QA — Personal Desktop media and tools

**Conclusion**

The locked media/tools design and required journeys pass after one P1 music-dock repair; no actionable P0/P1/P2 finding remains.

**Source and implementation evidence**

- Source visual truth: `docs/superpowers/specs/assets/2026-08-13-personal-desktop-media-tools-final.png` (1487 × 1058 RGB PNG).
- Browser-rendered captures: `docs/design-qa/media-tools-home-desktop.png`, `media-tools-home-mobile.png`, `media-tools-tools-desktop.png`, `media-tools-tools-mobile.png`, and `media-tools-scene-five-day.png`.
- Equal-panel comparisons opened together and inspected at original detail: `docs/design-qa/media-tools-source-vs-home.png` (2974 × 1058) and `media-tools-source-vs-mobile.png` (976 × 1058). Source and implementation occupy equal panels; these are not screenshot strips.

**Viewport and normalization**

- Desktop browser override: 1487 × 1058 CSS px, device scale factor 1. In-app Browser content pixels were 1472 × 1047 because browser scrollbars/chrome consume 15 × 11 CSS px; the implementation was proportionally contained in a 1487 × 1058 panel beside the 1:1 source.
- Mobile browser override: exact 390 × 844 CSS px, device scale factor 1. Browser content pixels were 375 × 812 because the vertical scrollbar/browser surface consumes the remainder. The implementation was proportionally contained in a 488 × 1058 panel beside a readable source crop at the same panel size.
- States: light homepage and tools, open dock, five-day scene detail/fallback; dark, focus, reduced-motion, error, minimized, closed, and restore states were measured separately.

**Findings and comparison history**

1. [P1, fixed] Minimized Dock could not be expanded. Location: `source/js/personal-music.js`, restore action. Evidence: live browser sequence left `.music-dock` as `is-minimized`; close and full controls measured 0 × 0 after activating “恢复音乐播放器”. Impact: a required core journey was impossible. Fix: restore now clears both `closed` and `minimized`; a RED regression failed on the prior code, then the focused 16-test suite passed and browser evidence showed a visible 44 × 44 close control after minimize → restore, plus close → reopen.
2. [P3, accepted] Local Wikimedia fallbacks can show containment bars/unused stage space for unusual source ratios. Location: homepage/detail scene media stages. Evidence: the fallback remains fully visible and undistorted instead of cropping. Impact: minor aesthetic space only; attribution, dated links, navigation, and actions remain correct. Fix: none; containment is the specified product constraint.

**Functional evidence**

- Music: one `<audio>` on home/about/tools; previous, next, play, pause, three source tabs, unavailable marks/automatic skip, minimize/restore, close/reopen all exercised. A direct Commons OGG played (`Etherea`, advancing currentTime); failing QQ URLs were marked unavailable and skipped. Home → about → tools retained source/title and a single audio element. A hard navigation restored the selected track; explicit click continued it when autoplay was not permitted.
- Scenes: five positions reached both `1 / 5` and `5 / 5`; each state kept detail and download dates aligned. Revisiting an already loaded state changed from cache without duplicating its network acquisition. The Functions-capable preview delegated to the real scene modules; current network conditions yielded truthful local fallbacks. Detail download/image remained identical and prior complete imagery remained present on failure/fallback.
- Image conversion: a real local PNG converted to WebP with a blob download named `media-tools-real.webp`; no upload API exists or was requested. Changing tools removed the blob href. A >20 MB input returned `文件不能超过 20 MB`; PDF returned `仅支持 PNG、JPEG 和 WebP 图片`.
- Date: 2024-02-28 → 2024-03-01 returned 2 days; +2 returned 2024-03-01 and −2 returned 2024-02-28.
- Currency: CNY → USD returned a real result dated 2026-08-13; same-currency used local 1:1. Invalid/negative input was rejected by the form/controller contract. A forced uncached upstream failure showed `汇率服务暂时不可用，请稍后再试` and cleared the result.

**Required fidelity surfaces**

- Typography: the SF Pro/PingFang/system stack, display/body weight hierarchy, compact labels, wrapping, and truncation match the soft desktop source without clipped copy.
- Spacing/layout: scene, identity, latest article, horizontal media pair, and unequal lower-row silhouettes preserve the locked hierarchy, radii, and shadow rhythm. Mobile order is scene → identity → latest → projects → tools → calendar → moments. No horizontal overflow appeared at desktop or exact mobile viewport.
- Colors/tokens: fog white, muted sage, charcoal, translucent glass, border opacity, and soft shadows are coherent with the source. Dark mode changed to `#15221e`-family background and light text without console errors.
- Image quality/assets: repository raster imagery and Phosphor icons are used; no fake SVG/CSS illustration substitutes. Organic masks and source crops remain sharp and undistorted.
- Copy/content: `随机漫游`, `项目与实验`, three tools, three music sources, local-only language, exchange data date/reference notice, and fallback attribution are present and truthful.
- Accessibility/states: visible keyboard focus measured a 3 px outline; utility, scene, dock, and calendar header controls measured at least 44 × 44 px. Reduced-motion styles disable translations/rotation. Dock clearance/body padding prevents persistent controls from hiding the end of the page. No browser console warning/error was recorded on the final fresh mobile state.

**Implementation checklist**

- [x] Repair and reverify the only P1 interaction defect.
- [x] Exercise desktop/mobile music, scene, conversion, date, and currency journeys.
- [x] Inspect visible DOM, computed rectangles, source/date URLs, browser logs, overflow, focus, dark, and reduced-motion states.
- [x] Produce and inspect readable equal-panel comparison PNGs.
- [x] Preserve `_config.butterfly.yml` and avoid preview-only production dependencies.

final result: passed
