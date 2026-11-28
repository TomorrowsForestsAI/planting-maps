# Field mapping feature checklist
Reviewed 28 November 2026. Published capabilities, with no hands-on verification of either competitor. “Both” means the feature is documented for the mobile product without a platform exclusion. “?” marks an entitlement or behaviour the cited sources do not settle. Enterprise inherits Pro. Delivery gates are in [the parity plan](PARITY.md). TF status refers to the crew web pilot. Physical iPhone and Android acceptance is open for all field workflows.

| Avenza capability | iPhone / Android | Free | Plus | Pro | TF crew pilot | Evidence |
|---|---|---|---|---|---|---|
| Use for paid forestry work or research | Both | Recreational | Recreational | Yes | MIT code and original sample sheets | [Plans][p] |
| Custom geospatial PDF, TerraGo PDF and GeoTIFF | Both | No¹ | 20 maps | Unlimited | Partial · single-page ISO WGS84 and British National Grid site PDFs. Desktop preparation for other supported grids | [Import][i], [plans][p] |
| Multipage geospatial PDF, JPG with paired projection/world files | Both | No custom imports¹ | Yes | Yes | Open · single page only | [Import][i] |
| GeoPackage maps plus feature layers | Both | — | — | Yes | Open | [Import][i], [export][e] |
| Local files without signal | iOS file sharing; Android local storage/USB | No custom imports¹ | Yes | Yes | Local picker works in desktop offline demo. Both handsets pending | [Offline import][off] |
| Import from email, URL, QR or Dropbox | Both; network needed for remote files | No custom imports¹ | Yes | Yes | Partial · native device picker only | [Import][i] |
| Map Store search, filters, free/paid maps, downloads | Both | Yes | Yes | Yes | Partial · searchable catalogue of three TF practice maps | [Store][store], [plans][p] |
| Search library, folders, collections, inset footprints and moving to adjacent sheets | Both; map scale affects switching | Tier split ? | ? | ? | Partial · filename search, folders and clickable footprint overview. Automatic switching open | [Library][lib], [collections][coll] |
| Offline GPS on downloaded sheets; placemarks and photos | Both | Yes | Yes | Yes | Partial · named GPS and map-tap pins. Photos open | [Plans][p], [GPS][gps] |
| Record tracks, measure and save lines, distances and areas | Both | Yes | Yes | Yes | Partial · foreground GPS, distances, boundaries, circles and undo. Course-and-distance entry and locked-screen tracks open | [Android listing][play], [features][f], [plans][p] |
| Path navigation, compass, rotation, coordinates, feature/OSM searches, external map handoff | Both in product comparison; exact OS handoff targets ? | Individual gates ? | ? | Listed | Partial · offline search and locate for saved features on the current sheet. Coordinate search, OSM and navigation open | [Map search][find], [GPS][gps] |
| Orientation lock, convert recorded track to area | Both | — | — | Yes | Open | [Subscriptions][subs], [plans][p] |
| OSM global basemap | Both | Online | Online and offline region | Online and offline regions | Open · practice sheets only | [Basemap][base] |
| Satellite imagery; USFS, US public lands, Canadian wildlife units | Both | — | Satellite online | Satellite online; three additional downloadable styles | Open | [Basemap][base] |
| Geofences for individual features / imported layers | Both; Android can set alert duration | 5 / 1 | 50 / 4² | Unlimited | Open | [Geofences][g] |
| Map-boundary alerts and global monitoring | Both | — | — | Yes | Open | [Geofences][g] |
| External receiver, location-source choice, GPS averaging | Both; Android additionally documents third-party mock location | — | — | Yes; device compatibility varies | Open | [Receiver][rx], [averaging][avg] |
| Coordinate display in lat/lon, easting/northing, MGRS/USNG, UTM and what3words | Both; offline what3words lookup ? | Individual gates ? | ? | Listed | Partial · decimal lat/lon on pins | [Coordinates][coord] |
| OSGB36 British National Grid display | Both | — | — | Yes | Partial · saved pins on directly imported BNG sheets show numeric easting and northing. Lettered references and a universal coordinate picker open | [Coordinates][coord] |
| Metric, imperial and nautical units | Both | Standard | Standard | Includes chains and NATO mils | Partial · metres, kilometres, ha, acres and perimeter. No unit preferences | [Units][units] |
| Feature layers, edit/search, link one layer to multiple sheets | Both; Android uses Library tabs, iOS a Layers tab | Individual gates ? | ? | Listed | Partial · named layers and visibility. Name and layer search with tap-to-locate. Cross-sheet linking and feature editing open | [Features][f], [layer import][li] |
| Schema/picklists, reusable symbols and advanced styles | Both | Exact editing rights ? | ? | Yes | Partial · five original point symbols. Schema and custom styles open | [Plans][p], [features][f] |
| Import KML/KMZ, GPX; export KML, GPX and CSV | Both | Per-format gates ? | ? | Listed | Partial · GeoJSON, basic KML and GPX import/export. KMZ and CSV open | [Layer import][li], [export][e], [plans][p] |
| Shapefile exchange; map and layers together in GeoPackage | Both | — | — | Yes | Open | [Layer import][li], [export][e] |
| Share original custom map as georeferenced PDF/TIFF | Both; nearby transfer via AirDrop or Android Quick Share | ? | Yes | Yes | Partial · download exact original PDF. OS share integrations and TIFF open | [Sharing][share] |
| Store account, purchase restoration, subscription transfer | iOS Apple Account and Restore Subscriptions; Android Google subscription and code | Store | Per device | Per device | Open · pilot is guest-only | [Purchases][buy], [settings][set] |
| Technical support, fleet licensing, registration links and remote device administration | Both | Self-serve | Self-serve | Priority support; fleet management under Enterprise | Open | [Plans][p] |

¹ The [current Avenza FAQ](https://store.avenza.com/pages/avenza-maps-changes-faqs) confirms Free custom imports ended and previously imported custom maps became inactive. Store purchases are separate.

² Avenza's geofencing article and comparison table both say four Plus layers. The pricing FAQ says one. Use four as the documented target and verify the live build. Plus offline basemap downloads also count towards its 20-map allowance. [Geofences][g] · [Plans][p] · [Basemap][base]

## Millybonkmaps comparison
The developer's Android listing describes the following. Current UK/CAD checkout prices, a released iPhone build, measured position accuracy and complete Avenza parity remain unverified. The developer's privacy page mentions Apple purchases. That alone does not establish an iPhone release.

| Field task | Millybonkmaps on Android | Relevance to TF |
|---|---|---|
| Load a season's sheets | Unlimited local offline PDFs on Free, no account | Keep local imports independent of subscriptions |
| Find a block | Folders, overview icons opening detail sheets | Stage 3, tap footprints even without a basemap |
| Work a boundary | Free GPS, named markers and notes, tap measurements, recording with screen locked | Test real background recording separately from foreground GPS |
| Use imagery | Network required for satellite tiles | Make offline status explicit |
| Move data | Free layer imports include GPX, KML/KMZ, GeoJSON, CSV and shapefile. Paid exports include these formats, printable PDFs and map packages | Prioritise portable crew data |
| Collect richer records | Paid styles, photos, forms, specialist symbols and external Bluetooth GPS | Later stages |

Sources: [Google Play listing](https://play.google.com/store/apps/details?id=com.millybonk.maps) · [Developer's privacy page](https://sites.google.com/view/millybonkbonk/home). A reported GPS shift in the supplied discussion concerned **Fo Maps**. No comparison here establishes a positioning error in either app reviewed.

[p]: https://store.avenza.com/pages/pricing
[i]: https://support.avenzamaps.com/hc/en-us/articles/4961897108628
[e]: https://support.avenzamaps.com/hc/en-us/articles/4961670100116
[off]: https://support.avenzamaps.com/hc/en-us/articles/360035193192
[store]: https://support.avenzamaps.com/hc/en-us/articles/5050549693844
[lib]: https://support.avenzamaps.com/hc/en-us/articles/4961931745556
[coll]: https://support.avenzamaps.com/hc/en-us/articles/4961853826452
[gps]: https://support.avenzamaps.com/hc/en-us/articles/5050512925076
[play]: https://play.google.com/store/apps/details?id=com.Avenza
[f]: https://support.avenzamaps.com/hc/en-us/articles/4961725105044
[subs]: https://support.avenzamaps.com/hc/en-us/articles/360035551011
[base]: https://support.avenzamaps.com/hc/en-us/articles/11628601901972
[g]: https://support.avenzamaps.com/hc/en-us/articles/4961440148884
[rx]: https://support.avenzamaps.com/hc/en-us/articles/51091976241172
[avg]: https://support.avenzamaps.com/hc/en-us/articles/4961570882580
[coord]: https://support.avenzamaps.com/hc/en-us/articles/4961733149076
[units]: https://support.avenzamaps.com/hc/en-us/articles/4961302889108
[li]: https://support.avenzamaps.com/hc/en-us/articles/4961638950548
[share]: https://support.avenzamaps.com/hc/en-us/articles/19556797928084
[buy]: https://support.avenzamaps.com/hc/en-us/articles/360035550991
[set]: https://support.avenzamaps.com/hc/en-us/articles/4961283222804
[old]: https://support.avenzamaps.com/hc/en-us/articles/360035242812

[find]: https://support.avenzamaps.com/hc/en-us/articles/4961751660820-Searching-a-Map
