# Wikimedia Daily Scene Design

## Goal

Replace the homepage's three-image local rotation with Wikimedia Commons Picture of the Day, add a restrained hover affordance, and provide a dedicated page for viewing and downloading the credited high-resolution original.

The experience must keep the existing Personal Desktop composition, work without API keys, change once per Beijing calendar day, and fall back to the current local scene images when Wikimedia is unavailable.

## Confirmed Product Decisions

- Data source: Wikimedia Commons Picture of the Day (POTD).
- Detail route: `/scene/`.
- Day boundary: `Asia/Shanghai`.
- Homepage interaction: a circular download-style icon appears on hover/focus; on touch layouts it remains subtly visible.
- Icon action: navigate to the scene detail page rather than downloading immediately.
- Detail-page primary action: download the high-resolution original.
- Failure behavior: use a dated local fallback image and clearly label it as a local fallback; never show a broken image.
- Scope: no gallery history, favorites, accounts, image search, or manual category filtering.
- Brand avatar: replace every Uriosh identity avatar with the supplied square portrait at `/Users/uriosh/Downloads/6db678ce-49b7-4452-ac79-157030e93a8f.jpeg`.

## Uriosh Avatar Asset

- Copy the supplied 400 × 400 JPEG into the site asset pipeline and export a 400 × 400 WebP at `/img/personal-desktop/avatar-uriosh.webp`.
- Preserve the complete square composition during conversion; do not crop or retouch the source file.
- Render the WebP with the existing circular masks and `object-fit: cover`, centered at `50% 50%`.
- Replace only identity-avatar uses: homepage sidebar, mobile brand, homepage identity card, and shared inner-page brand.
- Keep all landscape, article, project, music, moment, and daily-scene assets unchanged.
- The source JPEG remains untouched in Downloads and is not copied into the repository after the WebP derivative is generated.

## Source Contract

The server reads two public Wikimedia Commons Action API resources:

1. Resolve the file used by `Template:Potd/YYYY-MM-DD` with `prop=images`.
2. Resolve that file with `prop=imageinfo`, requesting `url`, `size`, and selected `extmetadata` fields.

The normalized response is:

```json
{
  "date": "2026-08-12",
  "title": "Baya Weaver in Bhigwan…",
  "description": "Baya Weaver in Bhigwan, Maharashtra, India.",
  "artist": "Tisha Mukherjee",
  "licenseName": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
  "sourcePage": "https://commons.wikimedia.org/wiki/File:…",
  "previewUrl": "https://upload.wikimedia.org/…/1920px-….jpg",
  "originalUrl": "https://upload.wikimedia.org/….jpg",
  "width": 3162,
  "height": 2108,
  "isFallback": false
}
```

Only HTTPS URLs from `upload.wikimedia.org`, `commons.wikimedia.org`, and `creativecommons.org` are accepted. HTML-formatted Wikimedia metadata is converted to plain text before returning it to the browser. A requested date must match `YYYY-MM-DD`; an omitted date resolves to the current Beijing date.

The Cloudflare response is cached by date. The current-day client request includes the Beijing date so one day's image remains stable across refreshes and a new date naturally produces a new cache key.

## Architecture

### Cloudflare Pages Functions

- `GET /api/daily-scene?date=YYYY-MM-DD`
  - Fetches and normalizes POTD metadata.
  - Returns the local fallback contract when Wikimedia is unavailable, the POTD template is missing, or the selected media is not a raster image.
  - Uses a bounded request timeout and date-keyed edge caching.

- `GET /api/daily-scene/download?date=YYYY-MM-DD`
  - Resolves the same dated scene on the server.
  - Streams the Wikimedia original without buffering the whole file.
  - Sets a safe `Content-Disposition: attachment` filename.
  - Redirects to the local fallback asset when the remote original cannot be streamed.

The Wikimedia resolver lives in one small shared function module so metadata and download routes cannot select different images for the same date.

### Homepage Client

- Keep the existing local image in the generated HTML as the immediate placeholder and no-network fallback.
- On load, request `/api/daily-scene?date=<Beijing date>`.
- Replace the image, alt text, and `/scene/?date=…` destination only after the preview image is successfully decoded.
- Do not continue cycling local images. The local list is used only for deterministic fallback.
- If the request fails, leave the local image in place and keep the detail route usable with the same fallback date.

### Scene Detail Page

- Generate `/scene/` using the existing inner-page shell and navigation language.
- Read the optional date query parameter, validate it, then fetch the normalized scene endpoint.
- The page shows loading, loaded, and fallback states without layout shift.
- The download button uses the same selected date and points to the streaming download route.

## Visual Design

### Homepage Affordance

- Place a 44 px circular glass button inside the image frame at the lower-right edge.
- Use the existing Phosphor `download-simple` icon; do not draw a custom icon.
- Default desktop state: translated down by 6 px and visually hidden.
- Hover or keyboard-focus state: fade in, return to neutral position, and raise the image frame by the same restrained motion language used elsewhere.
- Add the tooltip copy `查看并下载高清图` and an explicit accessible label.
- Touch/mobile state: keep the control visible at reduced opacity and increase it on focus/press.
- Respect the existing `prefers-reduced-motion` override.

### `/scene/` Gallery

- Use the existing fog-white textured background, floating navigation, sage accents, organic radii, and soft elevation.
- Center one large image stage with a maximum readable width rather than filling the entire screen.
- Preserve the original aspect ratio with `object-fit: contain`; never crop the high-resolution view.
- Place the date and `WIKIMEDIA COMMONS · PICTURE OF THE DAY` as a quiet eyebrow above the image.
- Put title, description, author, license link, source link, dimensions, and download action below the image in a two-column desktop footer that collapses to one column on mobile.
- Primary action: sage-filled `下载高清原图` with a download icon.
- Secondary action: text-style `查看 Wikimedia 来源` with an external-link icon.
- If a local fallback is shown, replace attribution with `本地备用图片` and label the download action `下载备用原图`.

## State And Error Behavior

- Loading: retain the local placeholder and show a subtle `正在获取今日图片` status on the detail page.
- Remote success: swap only after the image has decoded, preventing flashes of broken content.
- Metadata gaps: display `Wikimedia Commons contributor` or `许可信息请见来源页`; never invent attribution.
- Unsupported media: fall back instead of trying to render video, PDF, SVG, TIFF, or animated media in the homepage slot.
- Network failure: keep the dated local fallback and allow its download.
- Download failure: return the user to the original Wikimedia URL rather than presenting a dead control.

## Accessibility

- The homepage image retains descriptive alt text from the normalized caption or filename.
- The hover control is a real link available by keyboard and visible on `:focus-visible`.
- The detail image, author, license, source, and download controls are available without hover.
- Status updates use polite live regions only when content changes after initial load.
- Color contrast and focus rings reuse the existing accessible sage/charcoal tokens.

## Verification

- Unit tests verify Beijing date keys, date validation, URL allowlisting, metadata sanitization, fallback selection, and download filenames.
- Function tests mock both Wikimedia API calls and cover success, missing template, unsupported media, upstream failure, and download streaming.
- Template tests verify the homepage affordance and semantic `/scene/` route.
- Browser verification covers:
  - the supplied Uriosh portrait in the sidebar, mobile brand, identity card, and inner-page brand;
  - centered circular crops without clipping the hat, hair, or shoulders at the accepted desktop and mobile sizes;
  - desktop hover/focus visibility;
  - mobile always-visible affordance;
  - homepage-to-detail navigation;
  - same date producing the same image;
  - next date requesting a different POTD contract;
  - source and license links;
  - download response;
  - local fallback with no broken image;
  - light/dark and reduced-motion states.
- Product Design QA captures desktop and mobile homepage/detail views and records `final result: passed` only after all P0/P1/P2 findings are resolved.

## Official References

- Wikimedia Commons Picture of the Day: `https://commons.wikimedia.org/wiki/Commons:Picture_of_the_day`
- MediaWiki Imageinfo API: `https://www.mediawiki.org/wiki/API:Imageinfo`
