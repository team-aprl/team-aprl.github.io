# Team APRL Website

Static GitHub Pages site for the Autonomy and Perceptual Robotics Lab (APRL),
Department of Robotics and Mechatronics Engineering, DGIST.

Published at: https://team-aprl.github.io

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

## Country-level page views

The site loads pageviews.js once in the shared layout and once in the standalone
CV viewer. Each HTML document loaded on the production origin sends one empty
POST without credentials or referrer to https://aprl-pageviews.vercel.app/api/views.
Local previews and tab focus refreshes use GET only. The contact globe displays
cumulative page loads, including reloads. Script blockers, offline requests,
storage limits and automated traffic affect the count. Origin checks prevent
casual cross-site browser writes but cannot authenticate arbitrary HTTP clients.

The separately deployed Vercel project aprl-pageviews uses the files in
_counter/ as its project root. Connect a private Blob store via the project's
storage settings before deployment. Keep BLOB_READ_WRITE_TOKEN in Vercel.
The handler reads the platform country header and stores only a map of country
codes to counts in countries.json, using conditional writes to avoid lost updates.
ZZ represents unknown locations. No raw IP, cookie, page URL or visitor record
is persisted by the counter. Hosting providers have their own operational logs.
Monitor the Blob operation quota since each successful POST uses one write.

Build with bundle exec jekyll build. Check that each generated HTML file has
one pageviews.js reference and no room number. Compare GET totals before and
after opening a production page, then test rotation and country selection on
contact.html#visitors. The Jekyll build excludes _counter/ from the public site.
GitHub Pages publishes from main. Deploy backend changes separately.

Map data comes from world-atlas 2.0.2 (Natural Earth). geo.min.js bundles
d3-geo and topojson-client, with notices in geo-licenses.txt. globe-points.json
contains country IDs and fallback centroids adapted from
[world-countries 5.1.0](https://github.com/mledoze/countries) under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
