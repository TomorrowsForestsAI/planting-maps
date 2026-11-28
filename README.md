# Tomorrow’s Forests Maps

Tomorrow's Forests' open-source field mapping pilot for the planting community. Open a georeferenced PDF, see the handset's position and save a named pin while offline. Maps and pins stay on the device.

**[Open the phone prototype](https://tomorrowsforestsai.github.io/planting-maps/)** � [Avenza and Millybonkmaps checklist](FEATURES.md) � [Libraries and development stages](ROADMAP.md) � [Test evidence](TESTING.md)

[Design guide](DESIGN.md)

## First field test

1. Save the site PDF locally in Files on iPhone or Downloads on Android. Use a single-page geospatial PDF with a small rectangular WGS84 frame, as detailed below. Choose two identifiable points with independent known positions, such as a gate and a track junction.
2. With internet access, open the prototype in Safari on iPhone or Chrome on Android. Use Share  Add to Home Screen on iPhone, or the Chrome menu  Install app / Add to Home screen on Android. Open that icon, then wait for **Ready offline** in this installed instance.
3. Tap **Import site PDF**, choose the local file and wait for its name and page to appear. Check the map drawing, margins and labels against the original. If import is rejected, record the message.
4. At the first landmark, enable flight mode, turn Wi-Fi off and leave Location Services enabled. Tap **Find my position** and allow precise location. Wait outdoors for a blue dot. Check the dot against the landmark, note the displayed accuracy and repeat at the second point. A dot outside the sheet produces a message. A stale fix expires after 30 seconds.
5. At the second point enter **North gate test** (or your landmark name), tap **Save pin at GPS** and wait for the saved message. Note the displayed coordinates.
6. Close the app from the app switcher. Keep flight mode on. Reopen the same home-screen icon. Pass if the same sheet, rust-coloured pin, name and coordinates return without a download or second import. Tap **Find my position** again to resume live location. Repeat from scratch on the other platform.
7. For a stronger offline check, import another locally saved supported sheet after disabling both radios. Record device, OS, browser, PDF exporter/CRS, time to first fix, reported accuracy, observed offset at both points and restart outcome. Keep client PDFs and actual site positions out of public issues.

**Practice anywhere.** The supplied [practice sheet](sample.pdf) has a centre control at 50.75000, -2.35000. Outside its extent the app should report off-sheet. To generate a sheet centred on your test location, run `node fixture.cjs LATITUDE LONGITUDE practice.pdf` using decimal degrees, then transfer the PDF privately to the phone. The map is synthetic. Use real known landmarks to assess positional accuracy.

## Supported PDF profile

Single page, one ISO geospatial viewport, rectangular local control points, explicit geographic EPSG:4326, four matching world control points and an approximately affine fit. The pilot limits files to 30 MiB and site extents to 0.15� per axis. These are implementation limits. There is no manual calibration or default site location. Legacy LGIDict, projected BNG/UTM, ambiguous/multiple frames, plain PDFs and inconsistent control points need the production importer. Encrypted files are unsupported.

For a trusted, already georeferenced single-page source in a different CRS, a GIS operator can make a pilot copy using a GDAL installation with PDF read/write support. First run `gdalinfo site.pdf` and verify its CRS, footprint and bounds. Then use new output filenames:

```sh
gdalwarp -t_srs EPSG:4326 site.pdf site-wgs84.tif
gdal_translate -of PDF -co GEO_ENCODING=ISO32000 site-wgs84.tif site-pilot.pdf
gdalinfo site-pilot.pdf
```

Compare the new PDF at known points before using it on site. Page furniture or layer styling may change. Keep the source PDF. The phone reads the embedded geo-registration of the imported PDF. A print-to-PDF copy can lose it.

## Developer quick start

Clone this repository. With Node.js 22+ run `node --test test.cjs`, then `node serve.cjs` and open http://localhost:8080 on that computer. Browser dependencies are bundled. For phones use the HTTPS link above; a plain HTTP LAN address cannot provide the full location and service-worker workflow. Publish your fork via Settings  Pages  Deploy from a branch  main  /(root). Bump the cache version in sw.js whenever offline assets change.

For an instrumented browser test, install Playwright in your development environment, run `npx playwright install chromium`, then `node browser-test.cjs`. Set CHROMIUM_PATH if using an existing Chrome installation. Imported PDFs are keyed by a file digest. Reopening or importing identical bytes preserves their pins. Different file versions get separate map records. Clearing site data or uninstalling can remove pilot records. Pin export and backup are planned in stage 4.

## Contribute

For a bug, include the field-test details above and expected versus observed behaviour. Use synthetic or redistribution-cleared fixtures. For a change, open a pull request, name the roadmap stage, run the relevant tests and record outstanding handset checks. Original code and practice data are under [MIT](LICENSE). The TF logo identifies Tomorrow’s Forests Ltd. The code licence grants no right to represent a fork as an official TF product. Vendored browser libraries retain their own licences and embedded notices; see [third-party notices](THIRD-PARTY.md).
