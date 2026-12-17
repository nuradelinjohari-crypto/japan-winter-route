# Winter in Kansai
A static, mobile-first itinerary for 20–28 December 2026. The site uses locally bundled Leaflet, English OpenStreetMap Japan tiles and GSI satellite imagery and Open-Meteo forecasts. Viewers need no account or API key. Google Maps navigation opens separately.

## Edit
- `itinerary.js`: dates, public stops, rough travel windows, notes and categories (`travel`, `food`, `see`, `shop`). Add or edit an entry here. Keep dates 20–28 for the current `#dec-XX` URL scheme.
- `food-additions.json`, `trip-suggestions.json` and `live-additions.json`: additional public entries, highlighted in yellow, without shifting fixed transport indices. Each record takes `date` (YYYY-MM-DD), `title`, optional HTTPS `url`, `note`, `where`, `at` and `type`. The site refreshes these feeds on load, return to tab, and once a minute while visible. The private Telegram runner owns only `live-additions.json`.
- `index.html`: lead illustration, route links and copy.
- `style.css`: responsive layout and colour.
- `app.js`: day navigation, pins, filters and image cards.
- `routes.js`: daily map stop labels and the sheet’s printed flight/train times, with JST/SGT labels. Match each zero-based card index to the corresponding entry in `itinerary.js`.
- `geo-data.js` / `live-map.js`: sourced venue coordinates, routed estimates where available, and map/stop details. Leave unverified positions unpinned rather than guessing. Google My Maps can import the all-pins KML.
- `weather.js`: trip-date forecasts at the city or selected pin. Times use the selected location’s time zone. Forecasts can change and are not used to modify the itinerary.
- `photos.js` / `media/`: Wikimedia originals or thumbnails and their authors, source links and licences. Credits surface inline. `art.js` supplies original illustrative placeholders for stops without a verified reusable photo.

Run `python3 -m http.server 8019` from the root and open http://localhost:8019.
GitHub Pages serves `main` from the repository root. Commit only reviewed public content.

## Public data
The original source sheet is not linked or committed. The site links only to a separate view-only lodging snapshot, containing the hotel names and local stay dates the owner approved for sharing. Do not add personal addresses, lodging details, booking codes, seat details, booking references, seats, guest information or documents. The site is public even though it asks search engines not to index it. 22 December has two conflicting source entries and is marked tentative; Added plans use suggested Japan-local times separate from the source sheet and do not alter confirmed transport.
