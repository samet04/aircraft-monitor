<p align="center"><img src="docs/img/hero.webp" alt="Aircraft Monitor" width="100%"></p>

# Aircraft Monitor

**English** · [Deutsch](README.de.md)

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](LICENSE)
![Docker](https://img.shields.io/badge/Docker-amd64%20%7C%20arm64-2496ED)
![Node](https://img.shields.io/badge/Node-22-339933)

A wall display that shows live which aircraft are flying over your home. Eight views: **Track a flight**, **Poster**, **Duo portrait**, **Runway**, **Radar**, **Board**, **Statistics** and **Clock**. Everything runs locally, with no account and no cloud. Available in 🇬🇧 English, 🇩🇪 German, 🇫🇷 French, 🇪🇸 Spanish, 🇮🇹 Italian, 🇳🇱 Dutch and 🇹🇷 Turkish.

- **NAS or server (Docker):** fetches flight data, enriches it (airline, route, type) and pushes it to displays over WebSocket.
- **Raspberry Pi + touch monitor:** simply shows the web page full screen.
- **Phone:** change the view, location and settings at `http://SERVER-IP:3000/remote`.

## Preview

All images were made in demo mode with invented flights. The display switches between light and dark automatically.

| Track a flight | Poster |
|---|---|
| ![Track a flight](docs/img/track-dark.webp) | ![Poster](docs/img/poster-light.webp) |
| **Duo portrait** | **Radar** |
| ![Duo portrait](docs/img/duo-light.webp) | ![Radar](docs/img/radar-dark.webp) |
| **Runway** | **Board** |
| ![Runway](docs/img/runway-light.webp) | ![Board](docs/img/board-dark.webp) |
| **Statistics** | **Clock (night mode)** |
| ![Statistics](docs/img/stats-dark.webp) | ![Clock](docs/img/clock-dark.webp) |

The phone remote:

<p><img src="docs/img/remote.webp" alt="Remote" width="280"></p>

## 1. Run it

### Option A: prebuilt Docker image (recommended)

Every release comes with ready-made images for `amd64` (NAS, PC) and `arm64` (Raspberry Pi, newer ARM NAS) in the GitHub Container Registry. Create a `docker-compose.yml`:

```yaml
services:
  aircraft-monitor:
    image: ghcr.io/samet04/aircraft-monitor:latest
    container_name: aircraft-monitor
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      TZ: Europe/Berlin
      APP_LANG: "en"            # language for notifications and server messages (de, en, fr, es, it, nl, tr)
      LOCATION_NAME: "My location"
      LAT: "51.2895"
      LON: "6.7668"
      RADIUS_KM: "40"
    volumes:
      - ./data:/app/data
```

Then run `docker compose up -d`. You can also pin a version, for example `:1.0.0`.

### Option B: build it yourself

```bash
git clone https://github.com/samet04/aircraft-monitor.git
cd aircraft-monitor
docker compose up -d --build
```

Then open in your browser:

| Address | Purpose |
|---|---|
| `http://SERVER-IP:3000/` | The display (best full screen, scales to any size) |
| `http://SERVER-IP:3000/remote` | Remote control for your phone |

To try it without internet, set `DEMO: "1"`. Invented aircraft will then fly through the sky.

## 2. Location

The start location is set in `docker-compose.yml`. Afterwards, change it comfortably via `/remote` (search an address, save). It is stored in `./data/config.json` and takes precedence over the compose values. To reset, delete that file and restart the container.

## 3. Raspberry Pi as a kiosk

1. Write Raspberry Pi OS **with desktop** (64-bit) to the microSD card and set up Wi-Fi/LAN.
2. Turn off screen blanking: `sudo raspi-config` → Display Options → Screen Blanking → off.
3. Open Chromium in kiosk mode at startup. Depending on your Raspberry Pi OS version there are two ways:
   - **Newer versions (labwc):** create or extend `~/.config/labwc/autostart`
   - **Older versions (LXDE):** extend `~/.config/lxsession/LXDE-pi/autostart` (prefix the line with `@`)

   ```
   chromium-browser --kiosk --noerrdialogs --disable-infobars --disable-session-crashed-bubble http://SERVER-IP:3000 &
   ```
   (If the program is just called `chromium` on your system, use that name.)
4. Check the Pi's time zone (`sudo raspi-config` → Localisation), otherwise the clock will be wrong.

Touch works without drivers if the monitor delivers touch over its own USB cable.

## Using the display

- Touch the screen: the view selector appears at the bottom (it hides again after 7 seconds).
- Swipe left/right: next/previous view.
- On the radar, tap an aircraft or a list entry to highlight it.
- Gear icon (top right): settings with a QR code for your phone, radius, color scheme, auto-rotate, saved locations and language.

## Views

| View | Shows |
|---|---|
| Track a flight | The nearest aircraft glides across the sky, with type, airline, registration, altitude, speed and a compass showing its heading. |
| Poster | Like Track a flight, but calm: aircraft and clouds hold still, like a poster. |
| Duo portrait | The two nearest aircraft with their routes. |
| Runway | The nearest airport (up to 60 km): who is taxiing, taking off, on approach or landed. |
| Radar | Radar with a list (tap the list to highlight an aircraft), including flight trails. |
| Board | A table of the nearest aircraft. |
| Statistics | Aircraft per hour and per day, top airlines, records and special sightings. |
| Clock | A large clock with date and weather, handy as a night view. |

**Runway:** the airport is chosen automatically from a built-in list (about 50 airports in Germany and Europe). The runway direction is only roughly stored and only affects the drawing. You can add more airports in `data/airports.json`:

```json
[{ "icao": "EDXX", "iata": "XXX", "name": "My airfield", "lat": 51.0, "lon": 7.0, "rwy": 90 }]
```

`rwy` is the runway heading in degrees (for example 90 for runway 09/27). Not every aircraft on the ground sends ADS-B, and small airfields often have poor reception, so the runway may stay fairly empty.

## Color scheme and weather

- **Automatic light/dark:** the display switches to dark at sunset and back at sunrise (times for your location, taken from the weather data). Without weather data, roughly 9 pm to 5 am counts as night. Under `/remote` → *Color scheme* you can also force light or dark.
- **Weather:** temperature, conditions and wind are shown top right. Rain or snow also falls in the sky scene. The source is Open-Meteo (no key needed), fetched every 10 minutes, only from the server. To try it in demo mode: `DEMO_WX=63` (rain), `71` (snow), `0` (clear).

## Aircraft drawings

Every airline gets its own invented color scheme (tail color and pattern, fuselage stripe, engine color). It is computed from the airline name, so the same airline always looks the same. They are deliberately not copies of real airline designs or logos. The shape follows the aircraft type: narrow-body, wide-body, A380 with upper deck, four-engine, turboprop, business jet and helicopter. The palette is in `public/js/display.js` (`LIVERIES`).

## Languages

The display, the remote and the notifications are available in **English, German, French, Spanish, Italian, Dutch and Turkish**. Choose the language on the display (gear icon) or on your phone at `/remote` → *Language*. With “Automatic” the display uses its browser's language and falls back to English. Notifications and server messages then use `APP_LANG` (for example `APP_LANG: "de"` in the compose file), otherwise English.

Adding another language is easy: add an entry to `LANGS` in `public/js/i18n.js` and add one field to every row of `D`. Missing texts fall back to English. Improvements to translations are welcome.

## More features

All settings are on your phone at `/remote`, and some also in the gear menu on the display.

- **Spotter:** a banner appears for rare aircraft (A380, 747, large cargo planes, Beluga, military), new aircraft types or entries on your watchlist. Everything special of the day is listed in Statistics under “Spotted today”. The first 30 types count as a learning phase and do not trigger “new type” alerts.
- **Statistics:** aircraft per hour and day, a week view, top airlines, highest/fastest/nearest/farthest aircraft, departures and arrivals. Stored in `data/stats.json` (about 45 days).
- **Runway:** also shows the runway in use and the day's departures/arrivals.
- **Radar:** flight trails come from the server and are complete right away.
- **Auto-rotate:** cycles through the chosen views, skips empty sky views, pauses 90 s after a touch and jumps to the aircraft on a spotter alert.
- **Night mode:** dim at chosen hours, optionally show the clock instead of an empty sky, or turn the screen black (a touch wakes it).
- **Styles:** Default, Retro, E-Ink. They use image filters, which can slow down an older Raspberry Pi.
- **Burn-in protection:** the picture shifts by a few pixels every few minutes.
- **Multiple locations:** save locations and switch on the display or from your phone.
- **Offline notice** on connection or data problems, a **nightly page reload** at 4 am, and an automatic reload after a server update.
- **Push notifications:** via [ntfy](https://ntfy.sh) (enter a topic in `/remote`, subscribe in the ntfy app) and/or Telegram (bot token and chat ID). Check it with “Send test message”.
- **Your own airline colors:** copy `data/liveries.example.json` to `data/liveries.json` and enter your own hex colors. Without an entry, invented colors are computed from the airline name.

**Security note:** `/api/settings` and `/remote` are reachable without a password on your home network, and the push credentials can be read there. So do not expose port 3000 to the internet. Use a hard-to-guess ntfy topic.

## Data sources

- Aircraft positions: `api.adsb.lol`, with `api.airplanes.live` as fallback (community services, meant for private use).
- Route, airline and type: `api.adsbdb.com` (cached, only the nearest 8 aircraft are queried).
- Address search: OpenStreetMap Nominatim, only when you search an address in `/remote`.
- Weather: `api.open-meteo.com`.

All queries run from the server, the display needs no internet. Texts that are too long (routes, airlines, aircraft types) are shrunk automatically, and routes fall back to airport codes if needed. The backend polls only every 10 seconds, no matter how many displays are open.

## Project structure

```
server.js            Backend (polling, enrichment, WebSocket, demo mode)
public/index.html    Display
public/css/          Styling (display.css, fonts.css)
public/js/display.js Logic of the views, settings overlay
public/js/i18n.js    Translations (display, remote, server)
public/remote.html   Phone remote
docs/img/            Images for this README
.github/workflows/   Automatic build of Docker images and releases
```

## Releases

A new release is created when you push a tag:

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions then builds the Docker image for `amd64` and `arm64`, publishes it as `ghcr.io/<owner>/aircraft-monitor:1.0.0` (and `:latest`) and creates a release with a source ZIP and notes. The first time, set the package to “Public” under *Packages* so it can be pulled without logging in.

## License

[Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/). The full text is in [LICENSE](LICENSE).

That means: you may use, modify and share the project privately if you credit the author, do not use it commercially and share adaptations under the same license.

Third-party components keep their own licenses: the fonts Barlow Condensed and IBM Plex Mono (SIL Open Font License 1.1, via `@fontsource`), `qrcode-generator` (MIT), Express (MIT) and `ws` (MIT). Flight and weather data come from the services listed above and are subject to their terms. The aircraft colors are invented and are not copies of real airline designs. All trademarks belong to their owners.
