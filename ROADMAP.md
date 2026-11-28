# Development stages

| Stage | Deliverable | Evidence to close stage |
|---|---|---|
| 1 · Field pilot | Install once, import a supported PDF, locate, name a pin, reopen offline | Two known landmarks on an iPhone and an Android phone. Record error and a cold restart on each. Open. |
| 2 · UK site compatibility | Add GDAL's PDF driver with a PDF reader backend, PROJ and locally bundled transformation grids; test an on-device build on each OS. Support OSGB36/BNG and UTM, legacy encoding, rotation, insets and multipage selection. | Compare independently surveyed controls on representative, permission-cleared PDFs from multiple exporters. Test negative cases, peak RAM, import time and cropped/rotated sheets. |
| 3 · Daily field use | Native MapLibre map view, scale-dependent sheet detail, footprints on an offline overview, folders, GPS tracks, distances/hectares, photos and navigation | Open the correct compartment from an overview offline. Walk a loop with screen locked and recover it after interruption on both platforms. |
| 4 · Exchange | KML/GPX/GeoJSON first, then GeoPackage and shapefile, forms, styles and map packages | QGIS round trip retaining coordinates, names, attributes and attachments. Test backup and restore to another device. |
| 5 · Specialist field tools | Averaging, external receivers, geofencing and coordinate search | Receiver-specific tests, notification permissions, background battery use and documented precision. |
| 6 · Distribution and wider parity | Accessible store builds, catalogue, licensed basemaps, release process and optional organisation administration | Validate each [checklist](FEATURES.md) row by OS and version. Catalogue rights, commercial imagery and third-party services need independent agreements where applicable. |

## Library decision

The pilot uses the MIT-licensed pdf-lib 1.17.1 to resolve PDF dictionaries, including compressed objects, and Mozilla PDF.js 5.6.205 (Apache-2.0) to rasterise the page. Our adapter reads the geographic frame from the same page and applies PDF.js's viewport matrix to GPS and pins. IndexedDB holds the original PDF, raster and pins; a service worker holds the application. No tile service, API key or user account is needed. [pdf-lib](https://pdf-lib.js.org/) · [PDF.js](https://mozilla.github.io/pdf.js/examples/)

For production use **GDAL + PROJ** for import, datum conversion and warping, **MapLibre Native** for interactive local raster/vector rendering and **SQLite/GeoPackage** for durable feature storage and interchange. Build a small native import spike before choosing a mobile wrapper. GDAL's PDF read capability depends on its build configuration. Confirm the reader, redistribution terms, transformation data and offline behaviour on both architectures. MapLibre consumes prepared geospatial sources; it does not provide this PDF importer. [GDAL PDF](https://gdal.org/en/stable/drivers/raster/pdf.html) · [PROJ](https://proj.org/) · [MapLibre platforms](https://maplibre.org/maplibre-native/docs/book/platforms/index.html) · [GeoPackage](https://www.geopackage.org/)

The narrow browser implementation is a way to test the field workflow immediately. Its 2,300-pixel raster, browser storage lifecycle and foreground location are pilot limitations. Complex typography, JPEG 2000, large maps and low-memory devices need dedicated rendering tests. Never infer CRS from a filename, nearest town, phone position or page shape.
