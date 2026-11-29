# Android crew field test

**[Open Tomorrow’s Forests Maps on your phone](https://tomorrowsforestsai.github.io/planting-maps/crew.html)**

## Install before leaving signal

1. Open the link in Android **Chrome**. If you received it in a messaging app, choose **Open in Chrome** first.
2. In Chrome’s three-dot menu, choose **Add to home screen → Install**. Open the new TF icon and wait for **Ready offline** in **Library**. [Chrome installation guide](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en)
3. Download the original site PDF into the phone’s local files. Choose **Library → + → Import map → From storage**. Look for **Pin, Distance, Area, Circle and Track** on the open sheet. If you see only the old GPS pin form, save any work, then open the crew link above while online in the same browser. It keeps your saved maps and pins. A map previously imported into the localhost demo needs importing once into the public app.

## Test at the site

1. Stand at an identifiable gate or junction inside the sheet. Turn **flight mode on**, turn **Wi-Fi off** and leave **location services on**. Choose **Pin → Find my position** and allow precise location.
2. Record time to first fix, reported GPS accuracy and how far the blue dot is from the landmark. Name and save **North gate**. Repeat at a second known point. Check performance under canopy where practical.
3. Select **Distance** or **Area**, tap the endpoints or corners, give the feature a name and save it. Try a short **Track** with the screen awake and the map visible. Recording stops when the map leaves the foreground or the fix leaves the sheet.
4. Close the app completely. Reopen the **same TF icon** with both radios still off. Check the original sheet, pin and measurement. Try exporting the saved features. Keep an export of work you need before clearing browser storage.

### Report the result

Record the phone model, Android and Chrome versions, PDF producer and coordinate system if known, first-fix time, reported GPS accuracy, observed offset at each landmark, and whether the offline reopen recovered the sheet and captures. Agree the acceptable position error for the job before judging the result. For a fault, record the last button pressed and the exact message. Send client sheets and precise locations through your organisation’s private channels. [Public issue tracker for anonymised reports](https://github.com/TomorrowsForestsAI/planting-maps/issues)

The practice maps cover synthetic Dorset sites. They are suitable for trying tools at a desk. To rehearse GPS at another location, a developer can run `node fixture.cjs LATITUDE LONGITUDE local-practice.pdf` and transfer that practice sheet to the phone. Field accuracy needs a genuine sheet and known landmarks.

## Five minutes on a computer

Open the local demo at **http://localhost:8080** while the project server is running. To restart it, run `node serve.cjs` from the project directory. Alternatively open **TF-Maps-Local.html** directly in desktop Chrome or Edge. The single file includes the app, fonts, PDF renderer and three TF practice sheets. Keep the file at the same path and use the same browser profile to reopen your work.

1. Open **Discover → One-hectare field check → Area**. The brown A–B–C–D square represents 100 m sides. Zoom in, pan to centre it and tap the four marked dots in order. Read the hectares, acres and perimeter. Use **Undo point** if a corner misses.
2. Enter **West block** and choose **Save area**. Use **Distance** on A–B to check roughly 100 m. Try **Circle** by tapping a centre and a point on the edge. Each saved feature can have its own name and layer.
3. Under **Pin**, choose **Mark on map**, tap the site, enter **North gate**, choose the gate symbol and save it. Type **gate** in **Find a saved pin or feature**, tap the result to centre it, then press **Fit sheet** to return to the whole page. Return to **Library**, or close and reopen the same demo. The saved sheet and features should return.
4. Under **File this map**, enter **Dorset**. Open a second practice sheet. **Library → Sheet overview** shows the relative positions of your imported sheets. Tap a numbered footprint or use the matching list when sheets overlap.
5. Under **Import or export field data**, choose **GeoJSON**, **KML**, **GPX** or **Original PDF**. Open GeoJSON in QGIS to inspect the features. To try import, select a destination layer and choose a GeoJSON, GPX or KML file. A repeated import of identical bytes on the same sheet is rejected. Hide or show a layer under **Library → Layers**.

Measures are horizontal site-scale approximations using the WGS84 ellipsoid. Slopes and elevation are outside this calculation. Circle polygons exported to GIS have 96 segments. GPX saves an area boundary as a closed track. GeoJSON imports support a FeatureCollection of points, lines and single-ring polygons. KML supports simple placemarks. GPX supports waypoints, routes and track segments. Elevations and styles are omitted. Multipart polygon features, holes and arbitrary attribute schemas are outside this demo. Import assigns the features to the chosen layer. An unsaved drawing is cleared on changing sheets.

## Test a development build on a phone

The public pilot uses standard HTTPS and needs no cable or custom certificate. The following options are for developers testing unpublished changes on their own devices.

**Android with a USB cable.** Start `node serve.cjs` on the computer. Enable USB debugging on your test phone, connect it, and approve your own computer. In desktop Chrome open `chrome://inspect/#devices`, select **Port forwarding**, and map device port **8080** to **localhost:8080**. Open **http://localhost:8080** in Chrome on the phone. Install from the Chrome menu and launch the installed icon. Wait for **Ready offline**. Disconnect the cable before testing in flight mode. [Chrome local-server guide](https://developer.chrome.com/docs/devtools/remote-debugging/local-server)

**iPhone or Android over local Wi-Fi.** Use a TLS certificate the phone trusts for the computer's private LAN IP. If you already have a trusted local HTTPS host, serve these project files there. Otherwise use a development certificate on your own test phone. The following is a Windows PowerShell example with Node and mkcert installed. Replace 192.168.1.23 with the computer’s actual Wi-Fi IPv4 address. Keep the key outside the source directory.

```powershell
$siteIp = "192.168.1.23"
$cert = Join-Path $env:TEMP "tf-field-cert.pem"
$key = Join-Path $env:TEMP "tf-field-key.pem"
mkcert -install
mkcert -cert-file $cert -key-file $key $siteIp
mkcert -CAROOT
node serve.cjs $cert $key $siteIp
```

Install only the public **rootCA.pem** from the displayed CA directory on the test phone. Keep **rootCA-key.pem** private. On iPhone install the downloaded profile under Settings and enable the test root in **General → About → Certificate Trust Settings**. On Android use the device's CA certificate installation settings. Both devices must be on the same Wi-Fi with local access to port 8443. Open **https://192.168.1.23:8443** using your actual IP, without a certificate warning. In Safari choose **Share → Add to Home Screen**. In Chrome choose **Install app** or **Add to Home screen**. Open the icon and wait for **Ready offline**. Remove the test CA when testing is complete. [mkcert mobile instructions](https://github.com/FiloSottile/mkcert#mobile-devices) · [Apple certificate trust settings](https://support.apple.com/en-gb/102390)

For iPhone, use Safari and choose **Share → Add to Home Screen**. Follow the same flight-mode and landmark checks. Physical acceptance remains open on both platforms. [Verification record](TESTING.md)
