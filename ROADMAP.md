# Mapping libraries and PDF preparation

The [delivery plan](PARITY.md) is the stage-by-stage roadmap. This document records the technical choices and the supported preparation path for site sheets.

## In the current pilot

| Component | Purpose |
|---|---|
| pdf-lib | Resolve PDF dictionaries and compressed objects. Read the geographic viewport and controls on the page. |
| Mozilla PDF.js | Render the same page and supply the transformation between PDF coordinates and screen pixels. |
| Proj4js and OSTN15 | Project a supported British National Grid sheet and convert between the local grid and geographic GPS positions offline. |
| IndexedDB and a service worker | Retain PDFs, rendered pages, pins, layers and measurements on the device. Cache the app and three synthetic practice sheets for offline use. |

Coordinates must come from the embedded PDF frame. The app rejects ambiguous or unsupported inputs. The 2,300-pixel display raster, foreground tracking and browser-managed storage are pilot limits. Further tests need to cover complex typography, rotation, memory pressure, large sites and multiple PDF producers. [Licences and upstream links](THIRD-PARTY.md) · [Site test results](CODE-REVIEW.md)

## Prepare a projected PDF

For a projected single-frame source outside the direct reader’s supported profiles, use a GIS shell with GDAL 3.11+ providing PDF read/write support, PROJ and the datum grids for the source. Point `TF_GDAL_BIN` at the executables when they are outside your normal search path. Choose a new output filename.

```sh
node prepare-map.cjs original-site.pdf site-for-phone.pdf
```

The helper isolates the PDF from sidecars, checks the embedded frame, warps the page, and validates the WGS84 result with the pilot reader. For desktop BNG conversion, obtain the official `uk_os_OSTN15_NTv2_OSGBtoETRS.tif` before going offline, for example with `projsync --user-writable-directory --file uk_os_OSTN15_NTv2_OSGBtoETRS.tif`. When using a project grid folder, include it in `PROJ_DATA` alongside the folder containing `proj.db`. The direct BNG reader already includes its grid.

Inspect the prepared sheet’s labels, attribution and margins, then compare two identifiable landmarks on the original and the prepared map. A PDF without an embedded geographic frame needs a georeferenced source from the publisher. [GDAL PDF driver](https://gdal.org/en/stable/drivers/raster/pdf.html) · [PROJ grid data](https://cdn.proj.org/uk_os_README.txt)

## Recommended production stack

Evaluate **GDAL and PROJ** for broader geospatial PDF import and warping, **MapLibre Native** for offline raster and vector display, and **SQLite/GeoPackage** for durable features and interchange. Validate a representative native build on each mobile platform before selecting a wrapper. GDAL PDF reader support depends on the build and its dependencies. MapLibre needs prepared map sources. Confirm redistribution rights for every bundled basemap. [GDAL](https://gdal.org/en/stable/drivers/raster/pdf.html) · [PROJ](https://proj.org/) · [MapLibre Native](https://maplibre.org/maplibre-native/docs/book/platforms/index.html) · [GeoPackage](https://www.geopackage.org/)
