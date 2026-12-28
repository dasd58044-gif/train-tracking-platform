# Bangladesh Railway source status

**Reviewed:** 29 December 2026  
**Purpose:** Keep the public timetable and live-tracking implementation tied to traceable official sources.

## Official source observations

- Bangladesh Railway's homepage was updated on 28 December 2026 and lists the official train-tracking and monitoring system among its internal e-services.
- The official all-train timetable landing page was last content-updated on 11 June 2026. It links to the East and West timetable pages.
- The linked East and West pages still identify Working Timetable No. 54, effective 10 March 2025; both page contents show a last content update of 12 March 2025.
- The East and West PDFs contain intercity, mail/commuter and local service tables. They include directional train numbers, weekly off-days, stop times and overnight services. The source PDFs must be treated as a dated timetable edition, not as a live operational feed.
- Bangladesh Railway lists TTMS as an internal e-service. The public TTMS PDF found during research is historical (2014) and describes the system/SMS service; it is not a current third-party API specification or permission to access the live feed.
- A Bangladesh Railway notice published 24 December 2026 says the advance ticket sales window changes from 10 days to 7 days from 1 January 2027. The platform should link to the official ticket portal rather than replicate booking until an authorized integration exists.

## Import rules

1. Preserve source document, page number, source edition/effective date, import batch and verification status for every imported schedule row.
2. Keep East/West and each direction as distinct service/route records.
3. Keep intercity, mail/commuter and local services; exclude goods/freight services from passenger search.
4. Treat blank weekly-off-day cells as unknown, not as daily operation.
5. Preserve overnight day offsets and the original local times.
6. Do not publish a schedule until the complete stop sequence and source provenance have been reviewed.
7. Recheck current notices before publishing schedule/fare changes. A page's last-updated timestamp does not prove the PDF itself is a new timetable edition.
8. Do not scrape or reverse-engineer private TTMS endpoints. Obtain written Bangladesh Railway authorization and a documented provider feed contract before enabling live ingestion.

## Current platform data status

The connected database currently contains source metadata and demo rows only. It does not yet contain a verified production station/train/timetable import, and no authorized GPS/TTMS provider is connected. The passenger tracking API therefore returns no live trains until these prerequisites are met.
