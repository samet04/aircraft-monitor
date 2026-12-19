<p align="center"><img src="docs/img/hero.webp" alt="Aircraft Monitor" width="100%"></p>

# Aircraft Monitor

**Deutsch** · [English](README.md)

[![Lizenz: CC BY-NC-SA 4.0](https://img.shields.io/badge/Lizenz-CC%20BY--NC--SA%204.0-lightgrey.svg)](LICENSE)
![Docker](https://img.shields.io/badge/Docker-amd64%20%7C%20arm64-2496ED)
![Node](https://img.shields.io/badge/Node-22-339933)

Zeigt live, welche Flugzeuge gerade über deinem Standort fliegen, als Wandbild für zu Hause. Acht Ansichten: **Flug Tracken**, **Poster**, **Duo-Porträt**, **Startbahn**, **Radar**, **Anzeigetafel**, **Statistik** und **Uhr**. Alles läuft lokal bei dir, ohne Konto und ohne Cloud.

- **NAS oder Server (Docker):** holt die Flugdaten, reichert sie an (Airline, Route, Typ) und verteilt sie per WebSocket.
- **Raspberry Pi + Touch-Monitor:** zeigt nur die Webseite im Vollbild an.
- **Handy:** Ansicht wechseln und Standort ändern unter `http://NAS-IP:3000/remote`.

## Vorschau

Alle Bilder entstanden im Demo-Modus mit erfundenen Flügen. Das Display wechselt automatisch zwischen hell und dunkel.

| Flug Tracken | Poster |
|---|---|
| ![Flug Tracken](docs/img/track-dark.webp) | ![Poster](docs/img/poster-light.webp) |
| **Duo-Porträt** | **Radar** |
| ![Duo-Porträt](docs/img/duo-light.webp) | ![Radar](docs/img/radar-dark.webp) |
| **Startbahn** | **Anzeigetafel** |
| ![Startbahn](docs/img/runway-light.webp) | ![Anzeigetafel](docs/img/board-dark.webp) |
| **Statistik** | **Uhr (Nachtmodus)** |
| ![Statistik](docs/img/stats-dark.webp) | ![Uhr](docs/img/clock-dark.webp) |

Die Fernbedienung fürs Handy:

<p><img src="docs/img/remote.webp" alt="Fernbedienung" width="280"></p>

## 1. Starten

### Variante A: fertiges Docker-Image (empfohlen)

Für jedes Release gibt es fertige Images für `amd64` (NAS, PC) und `arm64` (Raspberry Pi, neuere ARM-NAS) in der GitHub-Container-Registry. Lege eine `docker-compose.yml` an:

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
      APP_LANG: "de"            # Sprache für Push und Serverfehler (de, en, fr, es, it, nl, tr)
      LOCATION_NAME: "Mein Standort"
      LAT: "51.2895"
      LON: "6.7668"
      RADIUS_KM: "40"
    volumes:
      - ./data:/app/data
```

Dann `docker compose up -d`. Die Image-Version lässt sich auch festlegen, zum Beispiel `:1.0.0`.

### Variante B: selbst bauen

```bash
git clone https://github.com/samet04/aircraft-monitor.git
cd aircraft-monitor
docker compose up -d --build
```

Dann im Browser öffnen:

| Adresse | Zweck |
|---|---|
| `http://NAS-IP:3000/` | Display (am besten im Vollbild, passt sich jeder Größe an) |
| `http://NAS-IP:3000/remote` | Fernbedienung fürs Handy |

Zum Ausprobieren ohne Internet: `DEMO: "1"` setzen. Dann fliegen erfundene Maschinen durch den Himmel.

## 2. Standort

Der Startstandort steht in `docker-compose.yml`. Danach änderst du ihn bequem über `/remote` (Adresse suchen, speichern). Er wird in `./data/config.json` gespeichert und hat Vorrang vor den Werten aus der Compose-Datei. Zum Zurücksetzen die Datei löschen und den Container neu starten.

## 3. Raspberry Pi als Kiosk

1. Raspberry Pi OS **mit Desktop** (64 Bit) auf die microSD-Karte schreiben, WLAN/LAN einrichten.
2. Bildschirmschoner ausschalten: `sudo raspi-config` → Display Options → Screen Blanking → aus.
3. Chromium beim Start im Kiosk-Modus öffnen. Je nach Version von Raspberry Pi OS gibt es zwei Wege:
   - **Neuere Versionen (labwc):** Datei `~/.config/labwc/autostart` anlegen bzw. ergänzen
   - **Ältere Versionen (LXDE):** Datei `~/.config/lxsession/LXDE-pi/autostart` ergänzen (Zeile mit `@` davor)

   ```
   chromium-browser --kiosk --noerrdialogs --disable-infobars --disable-session-crashed-bubble http://NAS-IP:3000 &
   ```
   (Heißt das Programm bei dir nur `chromium`, nimm diesen Namen.)
4. Zeitzone am Pi prüfen (`sudo raspi-config` → Localisation), sonst stimmt die Uhr nicht.

Touch funktioniert ohne Treiber, wenn der Monitor den Touch über ein eigenes USB-Kabel liefert.

## Bedienung am Display

- Bildschirm berühren: unten erscheint die Auswahl der Ansichten (verschwindet nach 7 Sekunden wieder).
- Nach links/rechts wischen: nächste/vorherige Ansicht.
- Im Radar ein Flugzeug oder einen Listeneintrag antippen: wird hervorgehoben.

## Farbschema und Wetter

- **Automatisch hell/dunkel:** Das Display wechselt bei Sonnenuntergang auf Dunkel und bei Sonnenaufgang zurück (Zeiten für deinen Standort, aus den Wetterdaten). Ohne Wetterdaten gilt grob 21–5 Uhr als Nacht. Unter `/remote` → *Farbschema* kannst du es auch fest auf Hell oder Dunkel stellen.
- **Wetter:** Temperatur, Wetterlage und Wind stehen oben rechts. Bei Regen oder Schnee fällt er auch im Himmelsbild. Quelle ist Open-Meteo (ohne Schlüssel), Abruf alle 10 Minuten, nur vom NAS aus. Zum Ausprobieren im Demo-Modus: `DEMO_WX=63` (Regen), `71` (Schnee), `0` (klar).

## Flugzeug-Zeichnungen

Jede Airline bekommt ein eigenes, frei erfundenes Farbschema (Leitwerksfarbe und -muster, Rumpfstreifen, Triebwerksfarbe). Es wird aus dem Airline-Namen berechnet, dieselbe Airline sieht also immer gleich aus. Es sind bewusst keine Nachbildungen echter Airline-Designs oder Logos. Die Form richtet sich nach dem Flugzeugtyp: Schmalrumpf, Großraumjet, A380 mit Oberdeck, vierstrahlig, Turboprop, Businessjet und Helikopter. Die Palette steht in `public/js/display.js` (`LIVERIES`).

## Standort und Umkreis ändern

**Zahnrad oben rechts am Display:** öffnet die Einstellungen mit QR-Code (Handy scannen führt direkt zu `/remote`), Umkreis mit −/+ und Farbschema. Für eine neue Adresse brauchst du eine Tastatur: dafür das Handy nehmen oder „Adresse hier eingeben“ tippen. Das Fenster schließt sich nach 90 Sekunden von selbst.

Die ausführliche Einstellungsseite erreichst du unter `http://NAS-IP:3000/remote`:

1. Adresse mit Straße, Hausnummer und Ort eingeben, *Suchen* tippen und den passenden Treffer antippen. Er wird sofort übernommen.
2. *Umkreis* per Regler oder Schnellwahl (10 bis 250 km) einstellen. Das gilt sofort.

Koordinaten kannst du dort auch von Hand eintragen. Die Adresssuche nutzt OpenStreetMap Nominatim.

## Ansichten

| Ansicht | Zeigt |
|---|---|
| Flug Tracken | Das nächste Flugzeug zieht über den Himmel. Darunter Typ, Airline, Kennzeichen, Höhe, Tempo und ein Kompass mit der Flugrichtung. |
| Poster | Wie Flug Tracken, aber ruhig: Flugzeug und Wolken stehen still, wie ein Plakat. |
| Duo-Porträt | Die zwei nächsten Flugzeuge mit ihren Routen. |
| Startbahn | Der nächste Flughafen (bis 60 km): wer rollt, startet, im Anflug ist oder gelandet ist. |
| Radar | Radar mit Liste (Liste antippen, um ein Flugzeug hervorzuheben). |
| Anzeigetafel | Tabelle der nächsten Flugzeuge. |

**Startbahn:** Der Flughafen wird automatisch aus einer eingebauten Liste (ca. 50 Flughäfen in DE und Europa) gewählt. Die Bahnrichtung ist nur grob hinterlegt und beeinflusst nur die Darstellung. Weitere Flughäfen kannst du in `data/airports.json` ergänzen:

```json
[{ "icao": "EDXX", "iata": "XXX", "name": "Mein Flugplatz", "lat": 51.0, "lon": 7.0, "rwy": 90 }]
```

`rwy` ist die Richtung der Bahn in Grad (z. B. 90 für Bahn 09/27). Nicht jedes Flugzeug am Boden sendet ADS-B, und kleine Flughäfen haben oft wenig Empfang. Dann bleibt die Bahn eher leer.

## Sprachen

Das Display, die Fernbedienung und die Push-Meldungen gibt es auf **Deutsch, Englisch, Französisch, Spanisch, Italienisch, Niederländisch und Türkisch**. Wähle die Sprache am Display (Zahnrad) oder auf dem Handy unter `/remote` → *Sprache*. Bei „Automatisch“ nutzt das Display die Sprache seines Browsers, sonst Englisch. Für Push-Meldungen und Serverfehler gilt dann `APP_LANG` (z. B. `APP_LANG: "de"` in der Compose-Datei), sonst Englisch.

Eine weitere Sprache hinzuzufügen ist einfach: In `public/js/i18n.js` einen Eintrag bei `LANGS` anlegen und in jeder Zeile von `D` ein Feld ergänzen. Fehlende Texte fallen auf Englisch zurück. Verbesserungen an Übersetzungen sind willkommen.

## Weitere Funktionen

Alle Einstellungen findest du auf dem Handy unter `/remote`, ein Teil auch im Zahnrad-Menü am Display.

- **Spotter:** Bei seltenen Maschinen (A380, 747, große Transporter, Beluga, Militär), neuen Flugzeugtypen oder Einträgen deiner Beobachtungsliste erscheint ein Banner. Alles Besondere des Tages steht in der Statistik unter „Heute gesehen“. Die ersten 30 Typen gelten als Lernphase und lösen keine „neu“-Meldung aus.
- **Statistik:** Flugzeuge pro Stunde und Tag, Wochenansicht, Top-Airlines, höchstes/schnellstes/nächstes/weitestes Flugzeug, Starts und Landungen. Gespeichert in `data/stats.json` (rund 45 Tage).
- **Startbahn:** zeigt zusätzlich die Betriebsrichtung und die Starts/Landungen des Tages.
- **Radar:** Flugspuren kommen jetzt vom Server und sind sofort vollständig.
- **Auto-Wechsel:** schaltet die gewählten Ansichten durch, überspringt leere Himmelsansichten, pausiert 90 s nach einer Berührung und springt bei Spotter-Meldungen zum Flugzeug.
- **Nachtmodus:** zu wählbaren Uhrzeiten abdunkeln, zusätzlich Uhr statt leerem Himmel, oder Bildschirm schwarz (Berührung weckt).
- **Stile:** Standard, Retro, E-Ink. Sie nutzen Bildfilter, das kann einen älteren Raspberry Pi etwas bremsen.
- **Einbrennschutz:** Das Bild verschiebt sich alle paar Minuten um wenige Pixel.
- **Mehrere Orte:** Orte speichern und am Display oder per Handy wechseln.
- **Offline-Hinweis** bei Verbindungs- oder Datenproblemen, **Neustart der Seite** nachts um 4 Uhr und automatisch nach einem Server-Update.
- **Push-Meldungen:** per [ntfy](https://ntfy.sh) (Thema in `/remote` eintragen, in der ntfy-App abonnieren) und/oder Telegram (Bot-Token und Chat-ID). Mit „Test-Nachricht senden“ prüfen.
- **Eigene Airline-Farben:** `data/liveries.example.json` nach `data/liveries.json` kopieren und eigene Hex-Farben eintragen. Ohne Eintrag werden erfundene Farben aus dem Airline-Namen berechnet.

**Sicherheitshinweis:** `/api/settings` und `/remote` sind im Heimnetz ohne Passwort erreichbar, und die Push-Zugangsdaten können dort gelesen werden. Gib Port 3000 deshalb nicht ins Internet frei. Nutze ein schwer erratbares ntfy-Thema.

## Datenquellen

- Flugpositionen: `api.adsb.lol`, ersatzweise `api.airplanes.live` (Community-Dienste, für private Nutzung gedacht).
- Route, Airline und Typ: `api.adsbdb.com` (wird gecacht, es werden nur die nächsten 8 Flugzeuge abgefragt).
- Adresssuche: OpenStreetMap Nominatim, nur wenn du in `/remote` eine Adresse suchst.
- Wetter: `api.open-meteo.com`.

Alle Abfragen laufen vom NAS aus, das Display braucht kein Internet. Zu lange Texte (Routen, Airlines, Flugzeugtypen) werden automatisch verkleinert, bei Routen notfalls auf Flughafen-Kürzel umgestellt. Das Backend fragt nur alle 10 Sekunden ab, egal wie viele Displays offen sind.

## Projektstruktur

```
server.js            Backend (Abfrage, Anreicherung, WebSocket, Demo-Modus)
public/index.html    Display
public/css/          Gestaltung (display.css, fonts.css)
public/js/display.js Logik der Ansichten, Einstellungsfenster
public/js/i18n.js    Übersetzungen (Display, Fernbedienung, Server)
public/remote.html   Handy-Fernbedienung
docs/img/            Bilder für diese README
.github/workflows/   Automatischer Bau der Docker-Images und Releases
```

## Releases

Ein neues Release entsteht, wenn du ein Tag setzt:

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions baut daraufhin das Docker-Image für `amd64` und `arm64`, veröffentlicht es als `ghcr.io/<besitzer>/aircraft-monitor:1.0.0` (und `:latest`) und legt ein Release mit Quellcode-ZIP und Hinweisen an. Beim ersten Mal muss das Paket unter *Packages* auf „Public“ gestellt werden, damit es ohne Anmeldung geladen werden kann.

## Lizenz

[Creative Commons Namensnennung – Nicht kommerziell – Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). Den vollständigen Text findest du in [LICENSE](LICENSE).

Das heißt: Du darfst das Projekt privat nutzen, verändern und weitergeben, wenn du den Urheber nennst, es nicht kommerziell einsetzt und Abwandlungen unter derselben Lizenz weitergibst.

Bestandteile von Dritten behalten ihre eigenen Lizenzen: die Schriften Barlow Condensed und IBM Plex Mono (SIL Open Font License 1.1, über `@fontsource`), `qrcode-generator` (MIT), Express (MIT) und `ws` (MIT). Flugdaten und Wetter kommen von den oben genannten Diensten und unterliegen deren Nutzungsbedingungen. Die Flugzeugfarben sind frei erfunden und keine Nachbildung echter Airline-Designs. Alle Marken gehören ihren Inhabern.
