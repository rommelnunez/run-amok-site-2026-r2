# Run Amok — R3

Independent revision of the four-design R1 project, based on client correspondence dated October 29, 2026.

Run `python3 preview.py` and open http://localhost:8768. Automatic reload is enabled. R3 continues R2 on branch r3; R2 remains at ../run-amok-site-2026-R2 (http://localhost:8766) and R1 at ../run-amok-site-2026 (http://localhost:8765).

R2 uses Design 2, the portal trailer interaction, continuous page scrolling, section navigation with browser history, and the client-supplied review pulls. Display type is Balboa Condensed (Adobe Fonts), matching the poster. The local Git baseline preserves all four original variants. The site is published at https://rommelnunez.github.io/run-amok-site-2026-r2/. The Pages workflow deploys the dist directory when the r3 branch is pushed; R2 stays on the r2 branch.

The client edits section switches, screenings, press quotes, and behind-the-scenes photos in Pages CMS (https://app.pagescms.org), configured by `.pages.yml` on the r3 branch. Content lives in `dist/content/*.json`; uploads are converted to AVIF by the Pages workflow before publishing.

Trailer/teaser files, newsletter integration, confirmed screenings, and partner details still need production content. Requested organization blocks are retained from R1. Do not claim functional ticketing, subscription, or video playback until connected.
