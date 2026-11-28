# Tomorrow’s Forests Maps · delivery plan

The target is a planter being able to complete the same field tasks on both mobile platforms. Use the [platform and tier inventory](FEATURES.md) for individual Avenza capabilities and [field test](TESTING.md) for evidence. Admission to a release requires a named OS version, input dataset and reproducible result.

| Order | Work and completion criteria |
|---|---|
| 1. Local field demo | Import embedded coordinates, locate an on-sheet point, mark and restore a named pin. Draw distances, boundaries and circles, undo vertices, save by name, record a foreground walk and export geographic features. Check a known shape independently and cold-open with connectivity disabled. |
| 2. Real UK sheets | Compare embedded positions with independent controls on cleared Forestry England, QGIS and ArcGIS sheets. Package GDAL and PROJ offline on iOS and Android, including the required datum grids. Cover British National Grid, UTM, GeoTIFF, TerraGo, rotated sheets, page selection and insets. Reject ambiguous coordinates. Measure errors, memory use and import latency. |
| 3. Field navigation | Native MapLibre display with local tiles, usable detail at full zoom, sheet footprints, folders and adjacent-sheet switching. Add bearings, course-and-distance entry, navigation, field search, photos, track editing, speed/elevation, locked-screen recording and interruption recovery. Test a measured walk and a real compartment on both phones. |
| 4. GIS exchange | Check crew-to-QGIS-to-crew round trips. Expand basic file exchange to KMZ, GPX, CSV, shapefiles, GeoPackage, original-map sharing, attachments, attribute schemas and styles. Validate data retained by each format. |
| 5. Specialist tools | Test geofences and map-boundary alerts in flight mode, averaging, external receivers, grid references, coordinate formats and units on specifically supported devices. |
| 6. Distribution and catalogue | Establish redistribution rights and attribution for UK offline coverage, including Northern Ireland. Add catalogue search and entitlement handling where needed. Keep import, GPS and capture available to guests offline. Add optional accounts for cross-device restore or team sharing when those services exist. Verify accessibility, updates with existing data, store builds, enterprise features and remaining checklist entries. |

Compare observed positions at two identifiable landmarks per sheet. Record the map source, datum, phone accuracy estimate, independently observed offset and pass threshold agreed for that job. A centred marker on a synthetic map cannot certify field accuracy.

## Crew pilot status on 28 November 2026

Stage 1 is ready for supervised handset testing. Saved pins, line/area/circle measurements, foreground tracks, named layers, folder search and clickable map footprints are implemented. The app imports and exports simple GeoJSON, KML and GPX features. The local UK catalogue contains three TF practice sheets. The phone run sheet and measurements are in [FIELD-TEST.md](FIELD-TEST.md) and [TESTING.md](TESTING.md).

The crew pilot reads both of the original QGIS British National Grid PDFs used in testing using the bundled OSTN15 grid, searches saved field features offline and displays numeric BNG coordinates on their pins. See the [code review and site results](CODE-REVIEW.md).

The next release decision is whether an iPhone and an Android phone both recover a real site sheet and captures in flight mode, and whether a British National Grid sheet places two independent controls within the agreed tolerance. Record these results before wider operational use. Stages 2–6 remain open. For Great Britain, OS OpenMap Local offers an open source of map data for an attributed offline catalogue. Data preparation, handset packaging and a separate Northern Ireland source remain outstanding. [Ordnance Survey product](https://www.ordnancesurvey.co.uk/products/os-open-map-local)

[Official Avenza measurement guide](https://support.avenzamaps.com/hc/en-us/articles/4961482570260-Draw-and-Measure-Tool) · [Track recording](https://support.avenzamaps.com/hc/en-us/articles/4961518859540-Record-GPS-Tracks-Tool) · [Subscription comparison](https://store.avenza.com/pages/pricing)
