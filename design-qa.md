# Product Design QA — Personal Desktop media and tools

**Conclusion**

The locked media/tools design and required journeys pass after two P1 music-dock repairs (restore state and desktop clearance); no actionable P0/P1/P2 finding remains.

**Source and implementation evidence**

- Source visual truth: `docs/superpowers/specs/assets/2026-08-13-personal-desktop-media-tools-final.png` (1487 × 1058 RGB PNG).
- Browser-rendered captures: `docs/design-qa/media-tools-home-desktop.png`, `media-tools-home-mobile.png`, `media-tools-tools-desktop.png`, `media-tools-tools-mobile.png`, and `media-tools-scene-five-day.png`.
- Equal-panel comparisons opened together and inspected at original detail: `docs/design-qa/media-tools-source-vs-home.png` (2974 × 1058) and `media-tools-source-vs-mobile.png` (780 × 844). Source and implementation occupy equal panels; these are not screenshot strips.

**Viewport and normalization**

- Desktop in-app Browser context was measured at `innerWidth=1487`, `innerHeight=1058`. For deterministic evidence, the same page was loaded in a same-origin 1487×1058 iframe rendered at 0.8 scale, captured without browser chrome, and losslessly normalized to 1487×1058 beside the locked source. Desktop media queries remained active inside the iframe.
- The backend viewport override became unstable during re-review, so the mobile implementation was rendered in a same-origin iframe whose browsing context measured `innerWidth=390`, `innerHeight=844`, `matchMedia('(max-width:767px)')=true`; its frame boundary was captured exactly at 390 × 844. Because the locked source has no authored mobile state, the left comparison panel is a documented stacked derivation: the corresponding source scene/identity crop, an enlarged identity focus for readable typography, and the source Dock in the implementation's visible order. It is not presented as a literal native-mobile mock.
- States: light homepage and tools, open dock, five-day scene detail/fallback; dark, focus, reduced-motion, error, minimized, closed, and restore states were measured separately.

**Findings and comparison history**

1. [P1, fixed] Minimized Dock could not be expanded. Location: `source/js/personal-music.js`, restore action. Evidence: live browser sequence left `.music-dock` as `is-minimized`; close and full controls measured 0 × 0 after activating “恢复音乐播放器”. Impact: a required core journey was impossible. Fix: restore now clears both `closed` and `minimized`; a RED regression failed on the prior code, then the focused 16-test suite passed and browser evidence showed a visible 44 × 44 close control after minimize → restore, plus close → reopen.
2. [P1, fixed] Expanded desktop Dock obscured the calendar/moments in the saved evidence. Location: `source/css/personal-music.css`. Fix: at ≥1280px the Dock is one six-column row, `112px` high, with an `82px` scrollable queue and `156px + safe-area` page reservation. Re-measured at the page end in a 1487×1058 context: Dock `{x:20,y:928,w:1432,h:112}`, final moments bottom `669.3`, overlap area `0`; reservation exceeds the Dock plus its 18px bottom offset by 26px.
3. [P3, accepted] Local Wikimedia fallbacks can show containment bars/unused stage space for unusual source ratios. Location: homepage/detail scene media stages. Evidence: the fallback remains fully visible and undistorted instead of cropping. Impact: minor aesthetic space only; attribution, dated links, navigation, and actions remain correct. Fix: none; containment is the specified product constraint.

**Auditable in-app Browser observations**

| Journey | Observed DOM / geometry | Request / console evidence |
| --- | --- | --- |
| Desktop home + Dock | 1487×1058; one `<audio>`; scene `1 / 5`; dated detail/download aligned; direct minimize produced `is-minimized`, direct restore produced full Dock and a 44×44 close control. Compact Dock `112px`, queue `82px`, final-content overlap `0`. | Final same-state light screenshot saved; no fresh-tab application warning/error. |
| Desktop music matrix | Source tabs QQ音乐 / 可播放精选 / 轻音乐 occupied a 266×44 region; prev/play/next a 144×44 region; queue was scrollable (`clientHeight=82`, `scrollHeight=3659`), keeping loaded rows reachable. Home → about → tools each showed source `QQ音乐`, title `晴天`, exactly one `<audio>`, and `点击播放` when autoplay was unavailable. | QQ playlist endpoint requested once per hard document; unavailable rows were visibly marked/skipped during the first pass; explicit click remained required after navigation. |
| Mobile music matrix | Same-origin context 390×844; one `<audio>`; Dock `{x:12,y:632.5,w:351,h:201.5,bottom:834}`; tabs 325×44; transport 144×44; source `QQ音乐`, title `晴天`, status `点击播放`; no horizontal overflow (`375/375`). | Compact Dock retained visible source switching and transport controls; autoplay remained user-gated after hard navigation. |
| Five scenes | Positions `1 / 5` through `5 / 5`; each date matched its `/scene/?date=` and `/api/daily-scene/download?date=`. A revisit of 08.09 generated no second `/api/daily-scene?date=2026-08-09` request. | Request log contains exactly one request for each of 08.12, 08.11, 08.10, 08.09. |
| Forced scene failure | Before/after remained `1 / 5`, `08.13`, identical image/detail/download; only status changed to `未能载入这一天的景象`. | Isolated 4178 preview returned a forced 502 for `/api/daily-scene?date=2026-08-12`. |
| Local image conversion | Exact mobile context 390×844; PNG → WebP produced `micro-home-390x844.webp` and a blob href; switching tools removed href and hid download. | Preview request log contains no POST/upload request and no conversion API request. Direct `URL.revokeObjectURL` visibility was unavailable in the browser sandbox; actual revocation is covered by the production-client regression `revokes replaced conversion URLs...` rather than inferred from href removal. |
| Currency | Same CNY→CNY: `¥100.00 ≈ ¥100.00`, `同币种按 1:1`; negative amount: empty result and `请输入有效的非负金额`. | CNY→USD live result carried data date `2026-08-13`. Forced-failure stale-result clearing is covered by the production-client test because browser HTTP cache prevented deterministic re-failure of the already cached pair; no stronger browser claim is made. |
| Mobile / accessibility | Same-origin frame `390×844`, mobile media query true, one audio, no horizontal overflow (`scrollWidth=375`, `clientWidth=375`), fixed Dock within frame. | 3px focus, dark theme, and reduced-motion transform removal were separately inspected; static CSS regressions cover 44px targets and transform-neutralizing fallback. |

**Functional evidence**

- Music: one `<audio>` on home/about/tools; previous, next, play, pause, three source tabs, unavailable marks/automatic skip, minimize/restore, close/reopen all exercised. A direct Commons OGG played (`Etherea`, advancing currentTime); failing QQ URLs were marked unavailable and skipped. Home → about → tools retained source/title and a single audio element. A hard navigation restored the selected track; explicit click continued it when autoplay was not permitted.
- Scenes: five positions reached both `1 / 5` and `5 / 5`; each state kept detail and download dates aligned. Revisiting an already loaded state changed from cache without duplicating its network acquisition. The Functions-capable preview delegated to the real scene modules; current network conditions yielded truthful local fallbacks. Detail download/image remained identical and prior complete imagery remained present on failure/fallback.
- Image conversion: a real local PNG converted to WebP with a blob download named `media-tools-real.webp`; no upload API exists or was requested. Changing tools removed the blob href. A >20 MB input returned `文件不能超过 20 MB`; PDF returned `仅支持 PNG、JPEG 和 WebP 图片`.
- Date: 2024-02-28 → 2024-03-01 returned 2 days; +2 returned 2024-03-01 and −2 returned 2024-02-28.
- Currency: CNY → USD returned a real browser result dated 2026-08-13; same-currency used local 1:1; a browser-entered negative amount cleared the result and showed `请输入有效的非负金额`. The forced upstream stale-result clearing is covered by the production-client regression only because browser HTTP caching prevented a deterministic repeat of that pair; no live-browser claim is made.

**Required fidelity surfaces**

- Typography: the SF Pro/PingFang/system stack, display/body weight hierarchy, compact labels, wrapping, and truncation match the soft desktop source without clipped copy.
- Spacing/layout: scene, identity, latest article, horizontal media pair, and unequal lower-row silhouettes preserve the locked hierarchy, radii, and shadow rhythm. Mobile order is scene → identity → latest → projects → tools → calendar → moments. No horizontal overflow appeared at desktop or exact mobile viewport.
- Colors/tokens: fog white, muted sage, charcoal, translucent glass, border opacity, and soft shadows are coherent with the source. Dark mode changed to `#15221e`-family background and light text without console errors.
- Image quality/assets: repository raster imagery and Phosphor icons are used; no fake SVG/CSS illustration substitutes. Organic masks and source crops remain sharp and undistorted.
- Copy/content: `随机漫游`, `项目与实验`, three tools, three music sources, local-only language, exchange data date/reference notice, and fallback attribution are present and truthful.
- Accessibility/states: visible keyboard focus measured a 3 px outline; utility, scene, dock, and calendar header controls measured at least 44 × 44 px. Reduced-motion styles disable translations/rotation. Dock clearance/body padding prevents persistent controls from hiding the end of the page. No browser console warning/error was recorded on the final fresh mobile state.
- Focused comparison evidence: the mobile source derivation intentionally enlarges the identity region so title/body type, avatar treatment, organic radius, and spacing remain readable alongside the exact implementation capture; the full desktop composite covers overall hierarchy and density.

**Implementation checklist**

- [x] Repair and reverify both P1 defects: Dock restore state and expanded desktop clearance.
- [x] Exercise desktop/mobile music, scene, conversion, date, and currency journeys.
- [x] Inspect visible DOM, computed rectangles, source/date URLs, browser logs, overflow, focus, dark, and reduced-motion states.
- [x] Produce and inspect readable equal-panel comparison PNGs.
- [x] Preserve `_config.butterfly.yml` and avoid preview-only production dependencies.

final result: passed
