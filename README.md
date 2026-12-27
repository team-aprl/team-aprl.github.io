# Team APRL Website

Static GitHub Pages site for the Autonomy and Perceptual Robotics Lab (APRL),
Department of Robotics and Mechatronics Engineering, DGIST.

Published at: https://team-aprl.github.io

## Primary navigation

Each URL is a standalone Jekyll page. After the first render, the shared
[navigation script](_includes/navigation.js) fetches up to three menu documents
at a time at low priority. The ten other pages together cost about 100 KB
compressed when starting at Contact. Templates keep images, videos and maps
inactive. Browsers reporting Save-Data or 2G skip this step.

For ten minutes, plain menu clicks on ready pages from the same build can reuse
the header and footer. Cache misses, modified clicks and links outside the
primary menu use normal browser navigation. Leaving an active globe or an open
lightbox also uses a full page load. The visitor globe starts on scroll into view.

Keep page-specific styles in `extra_styles` and put page scripts in
`extra_scripts` as local, repository-relative paths without query strings.
[site.js](site.js) bundles each script once and runs it when its page opens.
Use the provided `signal` for global listeners and fetches, and stop timers and
observers on abort. Keep script tags outside the main content. The layout
places page styles between [site-base.css](site-base.css) and
[site-theme.css](site-theme.css) to preserve the cascade.

Run `bundle exec jekyll build --safe` and `node --check _site/site.js`.
With Google Chrome and Playwright for Python installed,
`python _tests/navigation.py` runs two desktop and touch tours against the
local build, including the language controls, gallery, video grid and history.
The test blocks third-party requests. Check the live visitor map separately.

## Content guidelines

Keep the year range and venue filters visible on desktop and mobile.
Venue buttons follow their HTML order. Only venues with at least one paper
in the full list appear. Use `data-venue="cvpr"` for CVPR papers.
Clearing the last venue restores the filters active before the first venue
selection. Default and All discard that saved selection.

In `publications.html`, prefer the published DOI. Place the DOI link after
Bib in the action row with `target="_blank"` and `rel="noopener"`. Generated
Bib buttons are inserted before this link. Omit the Info row from
publication cards. Keep existing citation details in BibTeX. For arXiv preprints, use
the DataCite DOI in the BibTeX `doi` field. When only the preprint DOI is
verified for a conference or workshop paper, label it "arXiv DOI" in
the BibTeX `note` field. Keep explicit `data-bibtex` entries aligned with the page and
check the exported .bib file after edits.

The shared header's city scenery turns its streetlights on in dark mode and off
in light mode. Lamp lighting follows the theme and scenery switches automatically.
The garden scenery also shows subtle stars in dark mode, away from the header text.

The news archive automatically counts news entries by category for each year.
Year summaries use muted gray tags when expanded and category colors when collapsed.
Tutorial and workshop organization belongs to Service (학술봉사); general events
remain under Event. Keep the English entries in `news.html` and their Korean
translations in `news-language.js` aligned by `data-news-id`.


The gallery keeps the IROS 2026 Best Paper Award (September 30) separate from
the conference attendance photos. The March 17, 2025 lab renovation and
August 14, 2025 first Research Day galleries include all five and four photos,
respectively, from the original Google Sites gallery:
https://sites.google.com/view/aprl-dgist/gallery . Source photos are kept in
assets/gallery; WebP thumbnails and bounded lightbox previews are stored in
assets/gallery/thumbs and assets/gallery/previews. Image generation and
validation guidance is in skills/aprl-site-images/SKILL.md.

The gallery opens the newest year with photos by default. The 2027 section
remains selectable while empty. Add its first event as a figure in the
2027 grid and update the static tab counts and total in `gallery.html`.

The 2026 gallery includes a photo from the joint i-SAIRAS and iSpaRo conference
in Cologne (November 3–6).

Conference attendance galleries also include member-provided photos: ICRA 2026
(four photos), IFAC 2026 (two), ICROS 2026 (two), and IROS 2025 (four). Each
carousel retains its existing first photo, date, and caption.

The LT-Mem IROS 2026 news links explicitly label the award certificate and
finalist certificates. The original Best Paper Award and Best Student Paper
Award finalist PDFs are preserved in `assets/news/` as
`lt-mem-iros2026-best-paper-finalist-certificate.pdf` and
`lt-mem-iros2026-best-student-paper-finalist-certificate.pdf`. These two PDFs
certify finalist selection; the separate award news links to the winning certificate.

The winning Best Paper Award and WiRA finalist certificate photos are cropped
and rotated from the original photographs without generated content. Their
full-resolution PNG edits and bounded WebP previews are kept in `assets/news/`;
both English and Korean news entries link to the corresponding preview.

## Unique browser visits

The shared layout and CV viewer load pageviews.js. The first visit on the
production origin creates a random UUID in localStorage. After a successful
POST the browser saves a permanent counted flag. Web Locks serialize tabs.
Contact reads the aggregate via GET. Local builds never register visits.
The endpoint is https://aprl-pageviews.gskim-webbooks-gateway.workers.dev/api/visitors.

The Worker stores only SHA-256 digests in seen_browsers. A single D1 batch
increments visitor_totals for a new digest and inserts that digest. Country
comes from request.cf.country on first registration (ZZ if unknown). Neither
table stores IP, URL or timestamps. Worker logs are disabled. Hosts have
independent operational logs. Legacy page views remain frozen in totals.

This counts persistent browser profiles. Clearing storage, using private windows
or switching browsers can yield extra visits. Blocked storage skips registration.
The public endpoint cannot authenticate people or prevent forged requests.

Run node test.mjs inside _counter/ with Node 24. Initialize new D1 instances
with schema.sql and set the binding in wrangler.toml. Run npx wrangler deploy
in _counter/ to update the Worker. Keep the production database intact.

Build with bundle exec jekyll build. Check that each generated HTML file has
one pageviews.js reference and no room number. Compare GET totals before and
after a first visit and a reload in the same profile, then test rotation on
contact.html#visitors. The Jekyll build excludes _counter/ from the public site.
GitHub Pages publishes from main. Deploy backend changes separately.

Map data comes from world-atlas 2.0.2 (Natural Earth). geo.min.js bundles
d3-geo and topojson-client, with notices in geo-licenses.txt. globe-points.json
contains country IDs and fallback centroids adapted from
[world-countries 5.1.0](https://github.com/mledoze/countries) under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
