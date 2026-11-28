# Third-party software

| Repository file | Upstream distribution | Licence |
|---|---|---|
| proj4.js | proj4 2.23.0, dist/proj4.js | [Licence](PROJ4-LICENSE.md) |
| ostn15-data.mjs | Ordnance Survey OSTN15 horizontal grid, losslessly repacked from PROJ's GeoTIFF | [BSD 2-Clause](OSTN15-LICENSE.txt) |
| pdf-lib.js | pdf-lib 1.17.1, dist/pdf-lib.min.js | [MIT](PDF-LIB-LICENSE.md) |
| pdf-render.js | pdfjs-dist 5.6.205, legacy/build/pdf.min.mjs | [Apache-2.0](PDFJS-LICENSE.txt) |
| pdf-worker.js | pdfjs-dist 5.6.205, legacy/build/pdf.worker.min.mjs | [Apache-2.0](PDFJS-LICENSE.txt) |

The JavaScript library bundles are unmodified upstream distributions. To reproduce the coordinate data module with GDAL and NumPy, run `python build-grid.py uk_os_OSTN15_NTv2_OSGBtoETRS.tif`. The script checks the input SHA-256 and preserves both float32 offset bands. [Grid catalogue and attribution](https://cdn.proj.org/uk_os_README.txt) · [Proj4js](https://github.com/proj4js/proj4js)

Preserve their notices when redistributing. See [pdf-lib source](https://github.com/Hopding/pdf-lib) and [Mozilla PDF.js source](https://github.com/mozilla/pdf.js). To update a dependency, replace the matching distribution files and licences together, update versions here, bump the service worker cache name, run the coordinate and browser tests and repeat the two-platform field test. The header and home-screen icon use Tomorrow’s Forests’ logo. The woodland illustration comes from the original synthetic practice sheet. Bundled Google Fonts typefaces have separate [EB Garamond](Garamond-OFL.txt) and [Inter](Inter-OFL.txt) licences.
