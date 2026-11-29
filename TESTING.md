# Verification record · 28 November 2026

## Published Android crew pilot

**29 November 2026 · Updating an older installation.** Tested the crew link against the actual pin-only release from commit `149caf3`. Desktop Chromium opened the updated viewer with all five tools and recovered the old practice sheet and its named pin. The test also covered an older tab holding the library open, a repeat online visit, an offline reopen and a first visit with empty storage. Run `node crew-upgrade-test.cjs` in a clone containing that commit, with Playwright and Chromium installed.

The [field pilot checks for d39d223](https://github.com/TomorrowsForestsAI/planting-maps/actions/runs/46175243810) passed on GitHub's Ubuntu runner. The service-worker test imported a georeferenced PDF offline, displayed a simulated position, saved a named pin, stopped the server and restarted Chromium offline using the same profile. The original sheet and pin returned. The suite also passed British National Grid, measurements and data exchange checks.

After [deployment](https://github.com/TomorrowsForestsAI/planting-maps/actions/runs/46175243240), an existing desktop Chrome installation opened its saved practice sheet with the updated field tools and showed **Ready offline** in Library. Physical Android installation, real GPS accuracy and a flight-mode restart remain for the crew to record in the [field test](FIELD-TEST.md).

## Local review build

| Test | Observed result |
|---|---|
| Import and PDF frame | Node tests parsed compressed PDF objects. The inset frame, centre, opposite corners, axis order and off-sheet rejection passed. A plain PDF, unsupported CRS and warped fourth control were rejected. |
| Distance and area mathematics | Compared two independent polygons against Python GeographicLib 2.1 on WGS84. Its Dorset reference measured 400.070833071 m around 10,003.541965 m². A Scottish irregular polygon measured 3,636.886899 m around 805,147.349714 m². In these examples the app differed by less than 0.001 m in perimeter and 0.02 m² in area. Tests also covered reversed winding, duplicate line points, crossing boundaries, circle geometry and track timestamps. These checks cover computation on known coordinates. |
| Real screen input | At a 480 × 950 desktop Chrome viewport, taps on the four corners of the synthetic 100 × 100 m reference returned **1.023 ha, 2.53 acres and 404.5 m perimeter** in the reviewed layout. Pointer placement and zoom affect results. Undoing a misplaced corner, naming and saving succeeded. |
| Offline standalone | Started the generated HTML offline, placed features, mocked two GPS fixes, saved a distance, circle, area and track, closed the browser process, then reopened it offline with the same profile. All four features returned. No external HTTP requests or page exceptions were observed. |
| Library and exchange | Passed create/hide/show layer, pin symbol choice, dark/light persistence, Discover filtering, folder filtering and footprint selection. Actual downloads in GeoJSON, KML and GPX each held four named features. The app imported each file, rejected duplicate file bytes on the same sheet, and rejected an off-sheet feature without partially importing the batch. GDAL ogrinfo independently opened all three downloads and reported four features in the GeoJSON/KML layers and four GPX tracks. |
| Service-worker offline app | Fresh desktop Chrome context reached Ready offline. Disabled network, imported a local PDF, checked a simulated blue GPS dot against the centre, saved a named pin, closed the tab, stopped the HTTP server, and opened a new tab in the same context. The app, sheet and pin returned from storage/cache. |
| Full process restart with an HTTP origin | The alternate intercepted-asset test passed process restart with the original map and pin. This Windows profile reported an internal CacheStorage error when opening its persistent disk cache. The published-build CI check above exercised a full browser restart with a real service worker and the server stopped. |
| Desktop PDF preparation | The synthetic WGS84 UTM zone 30N test passed. Strict EPSG:27700 conversion stopped when OSTN15 was absent. Subsequent tests used the official grid, SHA-256 checked against the PROJ catalogue, with network transformations disabled. Two real single-page EPSG:27700 sheets converted and imported offline. Field data and original client drawings are held outside the repository. |
| Real-sheet rendering and position | Corrected horizontal stretching in the desktop conversion. At an 850-pixel preview width, image matches around six source points on two sheets lay within 1.12 pixels of their predicted positions. Both map keys remained visible. These are comparisons with the source drawings, not independent ground surveys. |
| Real-sheet offline workflow | Both original BNG PDFs and their prepared WGS84 versions imported offline. Across six original-sheet controls, the maximum drawing offset at an 850-pixel preview width was 0.332 px. The original-sheet line readouts were 200.7 m and 362.5 m against 201.76 m and 362.71 m references. All four sheets, named pins and saved lines returned after closing the browser tab, stopping the server and reopening offline. A PNG and two single-page image PDFs with no geographic frame were rejected. |
| Local serving | Opened the localhost app in the user-facing browser and selected the Area tool on the reference sheet. The HTTPS server also returned HTTP 200 to a client that verified the temporary test certificate on loopback. |
| REA | Called `mcp__rea__analyze_javascript_application` in directory mode with summary detail on field-tools.mjs, measure.mjs, exchange.mjs, read-exchange.mjs, import-features.mjs and footprints.mjs. REA parsed all six, read 25,901 bytes, visited 5,914 syntax-tree nodes, reported 32 findings and zero parse failures. This was static coverage of selected TF code. Runtime behaviour was checked separately. |

The [current code review](CODE-REVIEW.md) also records the forced pin-write failure, direct BNG search, fit controls, updated REA inspection and regression commands.

## Checks for the crew pilot

| Check | Physical iPhone | Physical Android |
|---|---|---|
| Install from trusted origin, import a genuine site PDF, fly offline and obtain a first precise fix | Pending | Pending |
| Independently check two site landmarks in open ground and under canopy | Pending | Pending |
| Force-close, reopen in flight mode and recover the original PDF, pin, shape and track | Pending | Pending |
| Long field session, low memory, battery use, file export and storage pressure | Pending | Pending |
| Locked-screen or background recording | Native implementation needed | Native implementation needed |
| Direct BNG datum-grid accuracy at surveyed landmarks | Pending | Pending |

Use the [handset run sheet](FIELD-TEST.md). Testing recorded simulated GPS. Physical GNSS and handset behaviour cannot be inferred from these desktop results.
