# Product Design QA — Wikimedia Daily Scene final fix pass

**Findings**

No actionable P0/P1/P2 findings remain after the mandatory whole-branch fix pass. The prior P1/P2 acceptance defect was real: the checked-in fallback capture attributed a local asset to Wikimedia and the prior QA record lacked date-stability and mobile-affordance evidence. The corrected implementation and fresh browser evidence below resolve both the visible defect and the incomplete evidence matrix.

**Source and implementation evidence**

- Source visual truth:
  - homepage desktop: `docs/design-qa/micro-home-desktop-current.png`
  - shared inner page desktop: `docs/design-qa/daily-scene-about-desktop-1486x1058-source.png`
  - shared inner page mobile: `docs/design-qa/daily-scene-about-mobile-source.png`
- Fresh in-app Browser implementation captures:
  - scene desktop remote: `docs/design-qa/daily-scene-scene-desktop-1486x1058.png`
  - scene mobile remote: `docs/design-qa/daily-scene-scene-mobile-remote.png`
  - scene desktop truthful fallback: `docs/design-qa/daily-scene-scene-desktop-fallback-fixed.png`
  - homepage mobile affordance: `docs/design-qa/daily-scene-home-mobile-affordance-fixed.png`
  - homepage keyboard focus/lift: `docs/design-qa/daily-scene-home-desktop-focus-lift-fixed.png`
- Regenerated same-state comparisons opened together and inspected at original detail:
  - desktop inner source vs scene: `docs/design-qa/daily-scene-inner-source-vs-scene-fixed.png`
  - mobile inner source vs scene: `docs/design-qa/daily-scene-mobile-source-vs-scene-fixed.png`
  - desktop inner source vs fallback scene: `docs/design-qa/daily-scene-fallback-source-vs-scene-fixed.png`

**Viewport and normalization**

- Desktop application state: 1486 × 1058 CSS px at device scale factor 1. The readable remote comparison uses the existing matched 996 × 709 source and implementation captures at 1:1 scale in a 2020 × 737 composite. The fallback comparison uses the same 996 × 709 source beside the cropped application surface, proportionally contained in the same-size panel.
- Mobile application state: exact 390 × 844 CSS px at device scale factor 1. The readable comparison uses matched 332 × 718 content captures at 1:1 scale in a 692 × 746 composite.
- All three regenerated comparison artifacts are correctly encoded RGB PNGs. They show two genuine page states side by side at a useful readable scale; surrounding QA canvas is excluded from the mobile comparison and the fallback panel is cropped to the application surface.
- State, route, date, theme, and deterministic Wikimedia fixture were matched before judgment.

**Primary interactions and behavioral evidence**

- Cache/date stability: after an isolated cache reset, two browser requests for `2026-08-13` returned byte-identical `JPEG example flower` contracts while the upstream counter remained at two total API calls. The normalized cache contained only `/api/daily-scene?date=2026-08-13`. A `2026-08-14` request returned `Example`, made its own two upstream API calls, and created a second date-keyed entry.
- Layout stability: a delayed remote response measured `.scene-gallery-figure` at `{ x: 191.5, y: 387.3984375, width: 1002, height: 626.25 }` before loading and the identical rectangle after remote success. Desktop uses an 8:5 reserved stage; mobile measured 325 × 243.75 px at 4:3. Images remain `object-fit: contain`.
- Mobile affordance: at 390 × 844 the homepage control measured 44 × 44 px, opacity `.76`, `display: grid`, label `查看并下载高清图`, and dated `/scene/?date=2026-08-13`; document width remained within the viewport.
- Keyboard affordance: focusing `.scene-detail-link` changed the control from opacity `0` to `1` and the scene from no transform to `matrix(1.006, 0, 0, 1.006, 0, -4)`, proving focus-within reveal and lift.
- Remote gallery: the exact eyebrow `WIKIMEDIA COMMONS · PICTURE OF THE DAY` and date are above the image. The desktop image decoded, source/license links were present, and the mobile primary/secondary actions each measured 301 × 44 px.
- Truthful fallback: the `2026-08-15` fallback showed title/description `薄雾中的松林溪流`, author and license `本地备用图片`, dimensions `—`, no license URL, no source URL, and `下载备用原图` targeting `/img/personal-desktop/today-scene-forest.webp`. The local image completed without a broken state.
- Download: the remote route returned 200, `image/jpeg`, `attachment; filename="uriosh-daily-scene-2026-08-13-jpeg-example-flower.jpg"`, `public, max-age=3600`, `X-Content-Type-Options: nosniff`, and the streamed fixture body.
- Theme/console/motion: a fresh direct scene tab changed from light to dark tokens and updated the toggle label to `切换浅色模式`; it recorded zero warnings/errors. The active stylesheet exposes the existing `prefers-reduced-motion: reduce` rule that forces transition/animation duration to `.001ms` and disables smooth scrolling.

**Required fidelity surfaces**

- Fonts and typography: the existing SF Pro/PingFang/system stack, display/body hierarchy, weights, line heights, and wrapping remain consistent. The exact POTD eyebrow is legible above the stage at desktop and mobile.
- Spacing and layout rhythm: existing nav, heading, surface, radius, shadow, and action spacing are preserved. The new reserved stage prevents metadata/actions from moving when image ratios change; no mobile horizontal overflow or clipped persistent control was observed.
- Colors and visual tokens: fog-white, charcoal, sage, border, surface, shadow, and dark-theme tokens remain the existing inner-page tokens with coherent contrast.
- Image quality and asset fidelity: real Wikimedia and repository raster assets are used. Remote and fallback images decode successfully, remain contained, and are neither cropped nor replaced with generated/CSS art.
- Copy and content: remote attribution remains source-grounded; local fallback author/license/source/dimensions/download fields are now atomically local and truthful.
- Icons and accessibility: the existing Phosphor icons, 44 px touch targets, visible focus ring, semantic links, accessible label, and reduced-motion override remain intact.

**Comparison history**

1. The original pass claimed no P0/P1/P2 findings, but its fallback screenshot visibly retained `Wikimedia Commons contributor` for a local asset and it omitted same-date, next-date, and focused mobile-affordance evidence. Final review correctly blocked the pass.
2. The fix pass made fallback attribution/state atomic, reserved responsive image geometry, restored the exact image eyebrow and focus lift, and added the missing server security/reliability behavior.
3. The first `*-fixed.png` composites were invalid evidence: they were JPEG-encoded despite the extension, and their page panels were blank or unreadably compressed. They were replaced with visually inspected, readable, true-PNG composites at matched state and scale.
4. The corrected desktop/mobile/remote/fallback comparisons found no remaining P0/P1/P2 mismatch. The gallery is intentionally taller than `/about/` because the credited image is the route's primary content; containment bars for unusual aspect ratios are an expected product constraint, not an actionable defect.

**Open Questions**

- None blocking. Live availability still depends on Wikimedia networking; bounded timeouts and the deterministic local fallback are the specified constraint response.

**Implementation Checklist**

- [x] Same-date repeat and next-date change verified against real route/cache code.
- [x] Desktop loading-to-loaded geometry measured and stable.
- [x] Mobile homepage affordance and scene actions measured at exact CSS viewports.
- [x] Corrected local fallback attribution/source/dimensions/download verified visibly.
- [x] Remote download headers/body, dark theme, focus, reduced motion, and a clean direct-page console verified.
- [x] Required source/implementation comparisons opened together and inspected.
- [x] Comparison files verified as readable, correctly encoded PNGs at useful matched scale.

final result: passed
