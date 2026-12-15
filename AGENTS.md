# Site development rules

- Keep styling clean, adaptable, and CSS driven. Use CSS for layout, responsive behavior, colors, typography, and visual effects.
- Edit the existing component rules instead of appending overriding patches. Consolidate superseded declarations during each change.
- Keep styles in `dist/styles.css`, markup in `dist/index.html`, and interaction logic in `dist/app.js`.
- Use shared CSS custom properties for recurring colors, typography, radii, and glass effects. Scope selectors to components; avoid broad selectors that couple unrelated UI.
- Use JavaScript only for interaction state and behavior. Toggle classes, data attributes, or accessibility attributes; do not assign inline visual styles. For continuous pointer tracking and native-scroll progress only, JavaScript may supply coordinate custom properties; CSS must still own geometry, appearance, and transitions.
- Preserve desktop and mobile behavior, keyboard focus, and reduced-motion support when editing styles.
- Keep this buildless site simple; do not introduce a framework or styling dependency for ordinary UI changes.
- Current workflow is local preview with automatic reload at http://localhost:8768 via `preview.py`. Do not publish local iterations unless the user asks.

- Write all visible copy as finished product language. Never expose development labels such as "sample", "placeholder", "demo", or "pending" to visitors. Identify mock data in source comments instead. Describe unavailable features honestly; do not imply signups, tickets, or playback work before they are connected.

- R2 follows the October 29 client feedback: Design 2 only, portal trailer interaction, and native document scrolling. Do not restore the bullet/paper effect or design switcher.
- Navigation must use section anchors, support browser history, and reflect the visible section. Never intercept wheel/touch scrolling or hide entire content sections for navigation.
- R3 continues R2 on branch `r3` in this folder. R2 stays preserved at ../run-amok-site-2026-R2 and the original four-design project at ../run-amok-site-2026. Never edit either as part of R3 work.
- Editable content lives in `dist/content/*.json` (sections, screenings, press, behind-the-scenes) and is edited by the client in Pages CMS, configured by `.pages.yml`. The page renders these files at runtime; do not hard-code that content back into `index.html`.
- Press wording in `dist/content/press.json` is the approved source. Do not invent or paraphrase quoted reviews.
- The Pages workflow converts CMS uploads to AVIF (`.github/scripts/optimize-images.mjs`): BTS photos get a display copy in `assets/bts/` and a full-screen copy in `assets/bts-full/`. Encode AVIFs as single images in sRGB; tiled (grid) AVIFs from macOS `sips` do not paint in Chromium.
- Display type is Balboa Condensed from the Adobe Fonts kit `lrk8pdo` (linked in `index.html`), matching the poster. Fonts added to that kit become available as `balboa`, `balboa-condensed` and `balboa-extra-condensed`.
- Newsletter signups post to the Cloudflare Worker in `signup-worker/`, which saves Resend contacts. Its URL goes in `data-endpoint` on `#newsletter-form`; empty means the form stays simulated. Never put the Resend API key in this repository: it is a Wrangler secret.
