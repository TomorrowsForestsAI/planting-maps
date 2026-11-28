# Verification record � 28 November 2026

| Check | Result |
|---|---|
| Node PDF and coordinate regression | Passed. Real compressed PDF objects, inset page margins, centre and opposing corners, GPS outside sheet. Plain PDF, unsupported CRS and inconsistent fourth control rejected. |
| Independent GDAL read | GDAL recognised sample.pdf as EPSG:4326 and reported a neatline from -2.355 to -2.345 longitude and 50.745 to 50.755 latitude. |
| Independent writer | GDAL reprojected the practice sheet to a WGS84 GeoTIFF and exported a new ISO geospatial PDF. The TF importer read its control points and inset viewport. GDAL reported two display-font warnings during rasterisation. |
| Desktop Chromium, 390 � 844 viewport | Passed the real file picker input, PDF rendering, simulated GPS at the centre, named pin write, full browser process close, fresh process with the same profile, map and pin restoration. Asset responses were supplied by the test runner. This run does not establish service-worker cache behaviour. |
| Normal loopback browser test | Runner provided in browser-test.cjs. Local network policy denied Chromium's connection to the loopback test server. The alternate run above used TF_ASSET_FIXTURE=1. |
| Static inspection | mcp__rea__analyze_javascript_application, directory mode, summary, selected app.mjs, geo.mjs and sw.js. Three files parsed, 2,523 syntax nodes, zero parse failures, 14 findings. The partial graph retained one request relationship and three timer relationships. Vendored libraries were outside the selected scope. |
| Independent CI on Ubuntu 24.04 | Passed the default browser test with real service-worker cache, simulated GPS, server stopped and full browser process restart. See [workflow history](https://github.com/TomorrowsForestsAI/planting-maps/actions/workflows/field-pilot.yml). |
| iPhone Safari / installed home-screen app | Pending physical test. Record exact OS/browser and whether the same map and pin survive force-close in flight mode. |
| Android Chrome / installed home-screen app | Pending the same physical test. |
| Real site accuracy and storage | Pending two independent control points, first fix in flight mode, open sky versus canopy, real site PDF labels, low-memory import and device storage pressure. |

The centre of the supplied sheet is inset in page coordinates. A parser that stretches the geographic extent across the whole page fails the corner checks. For release, add rotated/cropped sheets, independent interior controls, legacy encodings and representative UK projected site PDFs. Reproduce anomalies with a public synthetic fixture before attaching anything to an issue.
