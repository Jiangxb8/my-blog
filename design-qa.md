# Product Design QA — Wikimedia Daily Scene

**Findings**

No actionable P0/P1/P2 findings remain. The first visual comparison found no production defect, so no QA-driven code fix or second design-QA iteration was required.

**Evidence**

- Source visual truth:
  - accepted homepage composition: `docs/design-qa/micro-home-desktop-current.png`
  - existing inner-page desktop: `docs/design-qa/daily-scene-about-desktop-1486x1058-source.png`
  - existing inner-page mobile: `docs/design-qa/daily-scene-about-mobile-source.png`
- Browser-rendered implementation:
  - homepage desktop/default: `docs/design-qa/daily-scene-home-desktop-1486x1058.png`
  - homepage desktop/hover: `docs/design-qa/daily-scene-home-desktop-hover.png`
  - homepage mobile: `docs/design-qa/daily-scene-home-mobile-390x844.png`
  - scene desktop/remote: `docs/design-qa/daily-scene-scene-desktop-1486x1058.png`
  - scene mobile/remote: `docs/design-qa/daily-scene-scene-mobile-remote.png`
  - scene desktop/fallback: `docs/design-qa/daily-scene-scene-desktop-fallback.png`
  - scene desktop/dark: `docs/design-qa/daily-scene-scene-desktop-dark-fallback.png`
  - scene desktop/focus: `docs/design-qa/daily-scene-scene-desktop-focus.png`
- Combined full-view comparisons:
  - homepage: `docs/design-qa/daily-scene-home-source-vs-implementation.png`
  - inner page desktop: `docs/design-qa/daily-scene-inner-source-vs-scene.png`
  - inner page mobile: `docs/design-qa/daily-scene-mobile-source-vs-scene.png`
- Focused regions:
  - shared portrait crop: `docs/design-qa/daily-scene-inner-brand-focus-region.png`
  - scene actions/focus: `docs/design-qa/daily-scene-actions-focus-region.png`

**Viewport and normalization**

- Desktop source and implementation state: 1486 × 1058 CSS px, device scale factor 1. The in-app Browser's outer canvas stayed 1280 × 720, so a temporary non-repository same-origin QA frame rendered the application at the exact CSS viewport and scaled the capture to 996 × 709 px. The source and implementation were then fit into equal 740 × 527 px panels for comparison.
- Mobile source and implementation state: 390 × 844 CSS px, device scale factor 1. The same QA frame scaled both captures equally to 332 × 718 px before comparison.
- Content, route, date, theme and interaction states were matched before judging. The remote visual fixture was deterministic and returned a real `upload.wikimedia.org` JPEG URL through the real Function/client code paths.

**Primary interactions and functional evidence**

- Homepage at 1486 × 1058: document width equals viewport width; the existing grid, object positions and above-the-fold hierarchy remain intact. `.today-scene` hover changes the affordance from opacity `0` and translated scale to opacity `1` at its resting transform; moving away restores the restrained state. Keyboard focus produces the same visible affordance plus a 3 px focus ring after its 220 ms transition.
- The homepage image resolved to `https://upload.wikimedia.org/.../JPEG_example_flower.jpg`; the dated link navigated to `/scene/?date=2026-08-13`.
- Sidebar and identity portraits use `avatar-uriosh.webp`, `object-fit: cover` and centered `50% 50%` positioning. The desktop identity crop remains 128 × 128 px; the inner-page crop remains 42 × 42 px; the mobile brand keeps its existing slot.
- `/scene/` remote state shows date, title, plain description, author, CC BY-SA 4.0 link, 10109 × 4542 px dimensions, Wikimedia source, and download action. The image uses `object-fit: contain` at desktop and 390 × 844 mobile, with no horizontal overflow.
- The mobile download action is a visible full-width 44 px control without hover.
- The deterministic remote download route returned status 200, `Content-Type: image/jpeg`, and `Content-Disposition: attachment; filename="uriosh-daily-scene-2026-08-13-jpeg-example-flower.jpg"`.
- Injected upstream failure shows a complete 1400 × 700 local image, `网络不可用，已显示本地备用图片`, `本地备用图片`, a local download with filename, and no source link or broken image.
- Light/dark toggles changed theme, button label, foreground and background tokens. Download focus showed a visible 3 px outline. The stylesheet contains the existing `prefers-reduced-motion: reduce` rule, reducing transitions and animations to `.001ms` and disabling smooth scrolling.
- A fresh isolated `/scene/` tab reported no application console warnings or errors. Earlier MutationObserver messages came from reusing the instrumented QA frame and did not reproduce in the direct page tab.

**Full-view comparison evidence**

- Homepage: the accepted fog-white desktop composition, asymmetric grid, relative object proportions, organic silhouettes, and whitespace remain unchanged. Expected content changes are the user-supplied Uriosh portrait, the live date, and the Wikimedia image; they do not shift the layout.
- Inner page: `/scene/` preserves `/about/` navigation dimensions, atmospheric background, centered heading system, SF/PingFang typography, sage/charcoal palette, organic card radii, border/shadow strength, and footer language. The gallery is deliberately taller because a full, credited image is the route's primary content.
- Mobile: the `/about/` and `/scene/` captures share the same compact brand/nav bar, centered page heading and horizontal margins. The image, metadata and actions stack without clipping or overlap.

**Required fidelity surfaces**

- Fonts and typography: existing SF Pro/PingFang/system families, weights, line heights and compact letter spacing are preserved. Dynamic English metadata wraps without collision; headings and small uppercase status text retain the established hierarchy.
- Spacing and layout rhythm: desktop and mobile margins, navigation height, gallery padding, card gaps, organic radii, borders and shadows align with the inner-page system. No horizontal overflow, overlap or persistent-control clipping was found.
- Colors and visual tokens: the gallery uses existing fog, charcoal, sage, line and surface variables in light and dark themes; contrast and semantic affordances remain coherent.
- Image quality and asset fidelity: the real Wikimedia raster loads sharply and is contained rather than cropped; fallback and Uriosh portrait assets are complete, centered and free of broken-image states. No placeholder, CSS art, emoji or handcrafted replacement asset was introduced.
- Copy and content: route heading, loading/remote/fallback status, download label, metadata labels and Wikimedia attribution are truthful and understandable as standalone content.

**Comparison history**

1. Pass 1 compared the accepted homepage source with the exact-viewport homepage implementation, and the existing `/about/` page with desktop/mobile `/scene/` captures. No P0/P1/P2 mismatch was found, so no production visual fix was applied.

**Open Questions**

- None blocking. Live Picture-of-the-Day availability still depends on Wikimedia networking; the verified local fallback is the intended constraint response.

**Follow-up Polish**

- P3: unusually low-resolution upstream images may show empty containment bars. This is preferable to cropping and preserves the full-image requirement.

**Implementation Checklist**

- [x] Desktop and mobile source captures opened and compared with rendered implementation.
- [x] Homepage hover, pointer-away, keyboard focus, remote source, dated navigation and portraits verified.
- [x] Scene metadata, contained image, mobile actions, download headers, fallback, themes, focus, console and reduced motion verified.
- [x] No actionable P0/P1/P2 finding remains.

final result: passed
