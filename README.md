# Seismic Code Compare

A static web page that compares the equivalent static (lateral force) base shear coefficient *V/W* for one building under eight seismic codes:

| Code | Hazard input |
|---|---|
| IS 1893 (Part 1):2016, India | Zone II to V (user entered, presets for a few towns) |
| NBCC 2025, Canada | NRCan CanadaSHM6 values, 2% in 50 years, site designations XA to XE, for 198 locations |
| ASCE 7-22, United States | Read live from the USGS Seismic Design Web Services at any latitude and longitude |
| NZS 1170.5:2004, New Zealand | Hazard factor Z (user entered, presets for a few towns) |
| EN 1998-1:2004 (Eurocode 8) | Reference PGA agR from the national annex (user entered) |
| TBDY 2018, Turkey | SS and S1 at DD-2 from the AFAD hazard map (user entered) |
| Building Standard Law, Japan (Notification 1793) | Zone factor Z (user entered, presets for a few cities); ultimate level Ds·Fes·Z·Rt shown by default |
| GB 50011-2010 (2016 edition), China | Fortification intensity and design earthquake group (user entered, presets for a few cities) |

For each code the page shows the design-level elastic spectrum, the *V/W* curve against period with the code's lower and upper limits, a clause-by-clause calculation table, the vertical distribution of base shear (in kN if a seismic weight is given), a period-based drift estimate against each code's limit, CSV export and a shareable link that stores every input. An elevation sketch of the chosen system (moment frame, concentric, eccentric or buckling-restrained braces, walls, dual or light timber) shows the storey forces of the selected code.

Ten generic systems are mapped to each code's own factors (R, Rd and Ro, q, μ, period formula). All eight codes are checked clause by clause against the standards themselves (ASCE 7-22, NBC 2025, NZS 1170.5:2004 with Amendment 1, IS 1893 (Part 1):2016, EN 1998-1:2004, TBDY 2018, MOC Notification 1793 with the MLIT guide, and GB 50011-2010 (2016 edition)); the page's *Method* section lists what was checked and what the tool simplifies.

**For teaching and comparison only. Not a design tool.** The *Method, sources and limits* section of the page lists what was checked against each code and what the tool simplifies.

## Run locally

No build step. Serve the folder with any static server, for example:

```
python -m http.server 8765
```

then open http://localhost:8765.

## Host on GitHub Pages

Push the folder to a GitHub repository, then in the repository go to Settings, Pages, choose *Deploy from a branch*, branch `main`, folder `/ (root)`. The site appears at `https://<user>.github.io/<repo>/`.

## Canadian hazard table

Browsers cannot call the NRCan GraphQL service directly: its responses carry two `Access-Control-Allow-Origin` headers, which browsers reject. The page tries the live service first and otherwise uses `data/nbcc_locations.js`, built by:

```
python tools/fetch_nbcc.py
```

Edit the `CITIES` list in that script to add locations, then run it again. Coordinates are approximate city centres, not the NBCC Table C-3 points.

## Files

- `index.html`: page structure
- `css/style.css`: styling
- `js/util.js`, `js/chart.js`: helpers and the SVG chart
- `js/systems.js`: generic structural systems and how each code classifies them (R, Rd/Ro, q, mu, period formula)
- `js/codes/*.js`: one module per code (hazard, spectrum, base shear, limits)
- `js/method.js`: text of the method section
- `js/app.js`: page logic, map, sharing, CSV export
- `data/nbcc_locations.js`, `tools/fetch_nbcc.py`: Canadian hazard table and the script that builds it

## Sources

- Natural Resources Canada, 2025–2020 National Building Code of Canada Seismic Hazard Tool and its GraphQL API: https://www.earthquakescanada.nrcan.gc.ca/hazard-alea/interpolat/nbc2020-cnb2020-en.php
- USGS Seismic Design Web Services, ASCE 7-22: https://earthquake.usgs.gov/ws/designmaps/asce7-22.html
- Map tiles: OpenStreetMap contributors, via Leaflet

## Credits

Built by Gaurav Datta, PhD.

Inspired by the NBCC seismic tools of [Dr. Fawad A. Najam](https://fawadnajam.com/). This is an independent project, not affiliated with or endorsed by Dr. Najam.

Hazard data from [Natural Resources Canada](https://www.earthquakescanada.nrcan.gc.ca/hazard-alea/interpolat/index-en.php) and the [USGS Seismic Design Web Services](https://earthquake.usgs.gov/ws/designmaps/asce7-22.html). Maps by [Leaflet](https://leafletjs.com/) with © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

## Copyright

© 2026 Gaurav Datta, PhD. All rights reserved.

This repository has no open-source licence. The website may be viewed and used for educational purposes. The source code may not be copied, modified or redistributed, in whole or in part, without written permission from the author.
