# WTT No. 54 stop-time import batch: Ekota Express 705/706

This CSV contains a first verified stop-time batch for:

- Train 705, Dhaka → Panchagarh: 24 station rows.
- Train 706, Panchagarh → Dhaka: 22 station rows.

## Primary source

Bangladesh Railway, Working Time Table No. 54, West Zone, effective 10 March 2025:

https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-railway/2024/12/59b5aa56840546f1a05b0741b8cca044.pdf

The train 705/706 stop-time tables are on printed pages XX and XXI (PDF pages 10 and 11). The CSV's 46 rows were cross-checked against the station columns and time pairs visible in those two official PDF page images. The summary departure/arrival times are also listed on printed page V. Station display labels use the official Bengali station labels where shown; English labels are normalized transliterations, not a claim that the PDF supplies English names.

## Import instructions

1. Sign in to the site's authorized Admin account.
2. Open `/admin/timetable/stops`.
3. Choose **Bangladesh Railway WTT-54 · West Zone**.
4. Set the source reference to the official PDF URL above and identify the printed pages XX–XXI.
5. Upload `wtt54-west-705-706-stops.csv` and inspect the preview.
6. Import as drafts. Do not publish until the route, station spellings, sequence, and time pairs have been reviewed.

The CSV intentionally leaves distance fields blank. No route-distance or ETA claim should be generated from this batch. Train 706 uses `day_offset=1` from the first after-midnight stop onward. The station codes are internal identifiers; station codes absent from the current station catalogue will be created as unpublished station drafts during import.

## Important scope and freshness note

This is a WTT-54 snapshot effective 10 March 2025, not a confirmation that no later railway amendment exists or that a train is operating today. Check for later Bangladesh Railway notices before publication. The CSV is not live GPS/TTMS data.
