# Technical search readiness and editorial policy

## Implemented technical foundations

- Server-rendered public pages with meaningful page titles and descriptions.
- Canonical metadata base is configured only from NEXT_PUBLIC_SITE_URL; no guessed production domain is embedded.
- Open Graph and X/Twitter card metadata.
- WebSite and Organization JSON-LD with safe serialization. SearchAction points to the actual train search query parameter.
- robots.txt allows public routes and disallows admin, API, auth and framework internals.
- XML sitemap includes only the four public routes that currently exist.
- Web app manifest for installable-browser metadata.
- Train, station and tracking pages are temporarily noindex while their real verified datasets are empty. Remove noindex only when each page provides useful, complete, current content.
- Admin routes and data are not included in the sitemap.

## Search, GEO and AI answer engines

There is no supported way to guarantee a number-one position or guaranteed AI citations. Structured data is a machine-readable description, not a ranking shortcut. The platform should earn visibility by publishing useful and accurate first-party information.

For every public train, station, route and schedule page, include:
- A unique human-written title and summary.
- Stable canonical URL and correct language/locale.
- Verified source attribution, source document/version, effective date and last-verified timestamp.
- Clear distinctions between scheduled, estimated, user-reported, stale and live verified data.
- Human-readable tables plus accessible labels and headings.
- A correction/reporting path and an editorial review record.
- No fabricated reviews, ratings, delay claims, operational facts or unsupported FAQs.

## Voice and accessible search

- Keep visible labels on origin, destination, date and station search fields.
- Use semantic forms, buttons and headings; support keyboard operation and screen readers.
- Voice input should be an explicit opt-in browser capability with a visible microphone state and a text fallback. Do not record or retain audio.
- Search terms must be normalized and validated server-side. Never expose personal location or precise user coordinates in public URLs.

## Editorial and crawl controls

- Do not publish empty or near-empty train/station pages just to create keyword landing pages.
- Do not generate thousands of thin route pages, keyword-stuffed text, doorway pages, cloaking or fake freshness timestamps.
- Publish only routes that exist in the verified dataset.
- Update lastModified only when a meaningful source-backed record changes.
- Keep language variants connected with correct hreflang/canonical rules when translated pages are actually available.
- Submit sitemap to Google Search Console and Bing Webmaster Tools after the production domain is configured and verified.
- Monitor crawl errors, index coverage, Core Web Vitals, structured-data validation and real user search queries.

## Global expansion

Each railway operator/country needs its own source registry, timezone, language, station identifiers, route geometry, timetable edition, service calendar, fare currency and licensing record. Do not reuse Bangladesh assumptions globally. Use GTFS/GTFS-Realtime or the operator's documented authorized API where available; otherwise support reviewed timetable imports and clearly mark live tracking unavailable.
