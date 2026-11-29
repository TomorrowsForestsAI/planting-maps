# Tomorrow’s Forests Maps

An open-source, offline mapping app for planting crews. Bring a georeferenced site PDF, see your GPS position, mark an access gate and measure a compartment in hectares. The app stores sheets and field records on the device. You can use the pilot without an account.

**[Open the crew pilot](https://tomorrowsforestsai.github.io/planting-maps/crew.html) · [Android installation and flight-mode field test](FIELD-TEST.md)**

## Start on Android

1. While online, open the crew link in **Chrome**. In the three-dot menu choose **Add to home screen**, then **Install** if offered.
2. Launch **Tomorrow’s Forests Maps** from its icon. In **Library**, wait for **Ready offline**.
3. Save the original site PDF to the phone. In **Library → + → Import map → From storage**, choose the file. For a desk demonstration, select **Discover → One-hectare field check**.
4. At a known point inside the site, switch on flight mode, turn Wi-Fi off and keep location services on. Select **Find my position**, allow precise location, name the pin and save it. Close the app and reopen the same icon with both radios still off.

If the screen only offers **Save pin at GPS**, open the crew link above while online in the same browser. It checks for an update before opening your existing library. The current map toolbar has **Pin, Distance, Area, Circle and Track**.

**Pilot status.** Desktop Chromium tests cover offline import, simulated GPS, on-device persistence, measurements and exports. Two original British National Grid site PDFs passed independent drawing checks. Physical Android and iPhone accuracy, install and force-close tests are outstanding. GPS tracks require the map to remain visible. Export important records before clearing browser data or removing the app. [Verification record](TESTING.md)

## Field tools

| Task | Available in the pilot |
|---|---|
| Organise site sheets | Search file names, use folders and open a sheet from its footprint in the overview. |
| Mark field observations | Save a named GPS or map-tap pin, select a field symbol, and show or hide layers. Search a saved name or layer and jump back to the point. |
| Measure | Draw a distance, area or circle. Report metres, hectares, acres and perimeter. Undo a vertex before saving. |
| Record a walk | Record foreground GPS fixes and save the track on the sheet. |
| Exchange work | Import or export simple GeoJSON, KML and GPX. Download the original PDF. GPX represents area boundaries as closed tracks. |

## Which PDFs will open?

Use a **single-page geospatial PDF** containing one rectangular ISO viewport and four embedded control points, with an explicit WGS84 (EPSG:4326) or British National Grid (EPSG:27700) reference. The reader checks the four controls against an affine fit. It accepts up to 30 MiB per file and a site spanning up to 0.15° on each axis. The displayed page is rendered up to 2,300 pixels on its longest side.

A screenshot or scanned PDF without geographic control points cannot locate a phone. Request the original GIS export. Some other projected single-frame PDFs can be prepared on a computer with GDAL and PROJ. [Map preparation](ROADMAP.md#prepare-a-projected-pdf)

## Run and test locally

Use Node.js 22 or later. From the repository root:

```sh
node serve.cjs
```

Open **http://localhost:8080/** on that computer. For a portable desktop copy, run `node review-build.cjs ../TF-Maps-Local.html` and open that file in Chrome or Edge. Each origin and standalone file has its own local map storage.

```sh
node --test test.cjs measure-test.mjs review-test.cjs
npm install --no-save --no-package-lock playwright@1.56.1
npx playwright install chromium
node browser-test.cjs
node review-browser.cjs
node review-build.cjs ../TF-Maps-Local.html
node review-browser.cjs ../TF-Maps-Local.html
node field-test.cjs ../TF-Maps-Local.html
```

Set `CHROMIUM_PATH` to use an existing Chromium executable. The default browser test stops the server and restarts the browser process. See the [test record](TESTING.md) for alternative checks and known test-environment limitations.

## Project guide

| Document | What it covers |
|---|---|
| [Field test](FIELD-TEST.md) | Install, test at two landmarks and report a handset result. |
| [Feature checklist](FEATURES.md) | Official Avenza references, iPhone/Android differences, subscription tiers and TF gaps. |
| [Delivery plan](PARITY.md) | Development stages and the evidence required to close each one. |
| [Mapping libraries](ROADMAP.md) | PDF georeferencing, datum conversion and desktop map preparation. |
| [Design](DESIGN.md) | TF branding and field controls. |
| [Code review](CODE-REVIEW.md) · [Test evidence](TESTING.md) | Fixed issues, repeatable checks and remaining limitations. |

## Contributing and publishing

For a change, describe the field task, link the relevant delivery stage, and include a reproducible check. Use original or redistribution-cleared fixtures. Keep client site sheets, tracks, precise coordinates and signing keys out of public issues and commits.

The public pilot is a static GitHub Pages site. To prepare an update, include new offline assets in `assets.js`, increment the cache version in `sw.js` when shipped assets change, and run the checks above. After updating `main`, check both **Field pilot checks** and **pages build and deployment** in [Actions](https://github.com/TomorrowsForestsAI/planting-maps/actions). Open the published site in a fresh browser, wait for **Ready offline**, and reopen it with networking disabled before giving the link to a crew.

TF’s original code and practice sheets use the [MIT licence](LICENSE). The TF logo identifies the official project. Bundled software, fonts and the Ordnance Survey transformation grid retain their [third-party notices](THIRD-PARTY.md).
