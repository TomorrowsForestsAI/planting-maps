# Field app code review · 28 November 2026

The local demo can import a supported UK site PDF offline, plot a fresh GPS fix, save a named pin, measure a line or block, and restore saved work. Two original single-page QGIS British National Grid PDFs passed the desktop field workflow. Physical iPhone and Android acceptance is pending. Avenza parity remains incomplete.

## Findings and changes

| Priority | Finding from the review | Change and evidence |
|---|---|---|
| High | The two original UK sheets required desktop conversion. Treating their geographic-looking control points as GPS coordinates would use the wrong datum. | Read the embedded EPSG:27700 viewport, project its OSGB36 controls onto the British grid and fit the sheet in metres. The bundled OSTN15 offsets convert between that grid and geographic fixes. The app stores the small grid section with the sheet. Independent GDAL controls verified placement after import and after serialisation. |
| High | A pin save cleared the selected point and GPS watch before its database write succeeded. | Wait for the transaction to commit before clearing the form. Force-aborted a real IndexedDB write, observed zero saved pins, retried with the same name and fix, and restored exactly one pin offline. |
| High | A track could appear in the map or export before storage accepted its fix. Future or malformed fixes also had different acceptance rules across the two GPS tools. | Serialize writes in observation order, expose committed points, and use a shared validity/30-second freshness rule. Exercised the foreground two-fix recording and unit-tested invalid readings. Power loss during a physical walk still needs testing. |
| Medium | The map-tap, pin, shape and footprint code implemented overlapping coordinate transforms. A projected sheet would put different tools in different coordinate systems. | Share the page, raster and geographic conversions. A rotated raster with an inset synthetic BNG viewport round-tripped through a known interior point and rejected a margin tap. |
| Medium | At a 390 × 844 viewport the fitted landscape sheet left empty space below it and the measurement buttons fell below the bottom navigation. Zoom moved the point of interest. | The viewport follows the page aspect ratio, zoom keeps its centre, and Fit sheet restores the full page. Verified Save distance, Undo point and Clear on a landscape site sheet at phone width. |
| Medium | Crews could search sheet names but had to scan lists to find a saved gate or measurement. | Search visible features by name or layer on the current sheet. Selecting a result zooms to the pin or the first point of a measurement or track. A ring identifies the selected point. BNG pins also show numeric eastings and northings. |
| Medium | Restoring a library repeatedly rebuilt its entire list and read settings one at a time. Live GPS fixes also redrew saved polygons and their measurements. | Batch the initial list render and settings read, separate GPS marker updates, cache saved measurement summaries and store import dates for new maps. Existing undated sheets stay accessible. Large-library timings remain unmeasured. |
| Medium | An asynchronous feature import could read another sheet's selected layer or assign reloaded pins to the wrong active sheet. The offline shell and standalone pack had separate module lists. | Capture the sheet and layer before reading the file, guard post-commit updates by sheet, and share one asset manifest for both builds. Exercised both packs with networking disabled. |

## What the site tests establish

References came from the source PDF through GDAL/PROJ with the OSTN15 grid, independently of the browser implementation. The drawing checks used three distinct points on each original at an 850-pixel preview width. The line readouts include screen input rounding.

| Input | Largest drawing offset | App line | Independent length |
|---|---:|---:|---:|
| UK site A, original BNG PDF | 0.332 px | 200.7 m | 201.76 m |
| UK site B, original BNG PDF | 0.303 px | 362.5 m | 362.71 m |

Both originals and both desktop-prepared counterparts imported with the browser offline. All four reopened with their named pin and line after closing the tab and stopping the server. An image and two image-only PDFs were rejected. This measures software agreement with the drawings. Physical site accuracy also depends on the source survey, handset fix and canopy.

The independent synthetic control E400350 N300700 lies inside a fictional 1 km square. GDAL supplied its WGS84 coordinates. The public regression checks the projected position, displayed grid reference and inverse map tap. Private client files are outside the repository.

## Reproduce

Run from the repository root with Node 22+, Playwright and Chromium available. Set `CHROMIUM_PATH` when using a system browser.

```sh
node --test test.cjs measure-test.mjs review-test.cjs
node browser-test.cjs
node review-browser.cjs
node review-build.cjs ../TF-Maps-Local.html
node field-test.cjs ../TF-Maps-Local.html
node review-browser.cjs ../TF-Maps-Local.html
```

Desktop Chrome passed the real service-worker test with the server stopped and the tab reopened in the same browser process. The standalone build also passed full process restart. The combined persistent-profile HTTP test remains open on this Windows host. A separate minimal cache probe reproduced an internal CacheStorage error on opening the persistent disk cache. To reproduce the server-stopped tab test alone, set `TF_TEST_EPHEMERAL=1` for `browser-test.cjs`.

REA's `mcp__rea__analyze_javascript_application` parsed 12 selected first-party JavaScript files with zero parse failures and reported 93 static findings. It observed 76 promise-ownership relationships and reported partial coverage. Runtime checks supplied the evidence for transaction failure handling, geometry and offline persistence.

## Outstanding release gates

1. **iPhone and Android field acceptance.** Install the same build on both. Use a local original PDF, disable both radios, acquire precise GPS at two known landmarks, save a pin and measurement, force-close, and reopen. Record device, OS, reported accuracy, observed offset and first-fix time. Repeat under canopy. [Handset instructions](FIELD-TEST.md)
2. **Map compatibility and scale.** The direct reader supports a small single-page site with one rectangular four-control ISO frame, explicit EPSG:4326 or EPSG:27700, and an affine fit. Test additional exporters, crop/rotation examples, memory pressure and long sessions. The 30 MiB file limit and 2,300-pixel display raster limit detail on large sheets.
3. **Other Avenza workflows.** UK-wide offline basemaps and catalogue, photos and attributes, editing saved geometry, coordinate/OSM search, navigation, locked-screen recording, geofences, richer GIS formats, external receivers and enterprise management remain open. See the platform/tier checklist for individual gates and unknowns. [Checklist](FEATURES.md) · [Avenza search](https://support.avenzamaps.com/hc/en-us/articles/4961751660820-Searching-a-Map) · [Avenza plans](https://store.avenza.com/pages/pricing)
