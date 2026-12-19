'use strict';
/**
 * Aircraft Monitor – Backend
 *  - holt Flugdaten (ADS-B) für den eingestellten Standort
 *  - reichert sie mit Airline / Route / Flugzeugtyp an (gecached)
 *  - liefert Display-Webseite (/) und Handy-Fernbedienung (/remote)
 *  - hält den Zustand (aktive Ansicht, Standort) und verteilt ihn per WebSocket
 */
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { WebSocketServer } = require('ws');
const I18N = require('./public/js/i18n.js');

// ---------------------------------------------------------------- Einstellungen
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const POLL_MS = Math.max(5, Number(process.env.POLL_SECONDS) || 10) * 1000;
const DEMO = /^(1|true|yes)$/i.test(process.env.DEMO || '');
const MAX_FLIGHTS = 12; // so viele Flugzeuge werden an die Displays geschickt
const ENRICH_TOP = 8; // so viele (die nächsten) werden mit Route/Typ angereichert
const VIEWS = ['track', 'poster', 'duo', 'runway', 'radar', 'board', 'stats', 'clock'];
const ROTATE_VIEWS = VIEWS.filter((v) => v !== 'clock');
const BUILD = String(Date.now()); // ändert sich bei jedem Serverstart; Displays laden dann neu
const MAX_RADIUS_KM = 250; // größter einstellbarer Umkreis
const AP_RADIUS_KM = 15; // Bodenverkehr / An- und Abflug im Umkreis des Flughafens
const AP_MAX_DIST_KM = 60; // so weit darf der nächste Flughafen vom Standort entfernt sein
const UA = 'AircraftMonitor/1.0 (open-source hobby project)';

const defaults = {
  name: process.env.LOCATION_NAME || 'Düsseldorf Flughafen',
  lat: Number(process.env.LAT) || 51.2895,
  lon: Number(process.env.LON) || 6.7668,
  radiusKm: Number(process.env.RADIUS_KM) || 40,
  timezone: process.env.TZ || 'Europe/Berlin',
  view: 'track',
  theme: 'auto', // auto (nach Sonnenstand) | light | dark
  lang: 'auto', // auto (Browsersprache des Displays) | de | en | fr | es | it | nl | tr
  style: 'default', // default | retro | eink
  shift: true, // Bild minimal verschieben (Einbrennschutz)
  rotate: { on: false, seconds: 45, views: ['track', 'duo', 'runway', 'radar', 'board', 'stats'] },
  night: { mode: 'off', from: 0, to: 6 }, // off | dim | clock | black
  notify: { ntfyServer: 'https://ntfy.sh', ntfyTopic: '', tgToken: '', tgChat: '', rare: true, watch: [] },
  locations: [], // gespeicherte Orte
};

let config = { ...defaults };
try {
  Object.assign(config, JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')));
} catch (_) {
  /* noch keine gespeicherte Konfiguration */
}
if (!VIEWS.includes(config.view)) config.view = 'track'; // z. B. alte Ansicht 'sky'
if (!['auto', 'light', 'dark'].includes(config.theme)) config.theme = 'auto';
for (const k of ['rotate', 'night', 'notify']) config[k] = { ...defaults[k], ...(config[k] || {}) };
if (!Array.isArray(config.locations)) config.locations = [];

function saveConfig() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
  } catch (e) {
    console.warn('Konfiguration konnte nicht gespeichert werden:', e.message);
  }
}

function applyConfigUpdate(c) {
  const next = {};
  if (typeof c.name === 'string' && c.name.trim()) next.name = c.name.trim().slice(0, 60);
  const lat = Number(c.lat);
  const lon = Number(c.lon);
  const radius = Number(c.radiusKm);
  if (c.lat !== undefined && Number.isFinite(lat) && Math.abs(lat) <= 90) next.lat = lat;
  if (c.lon !== undefined && Number.isFinite(lon) && Math.abs(lon) <= 180) next.lon = lon;
  if (c.radiusKm !== undefined && Number.isFinite(radius)) {
    next.radiusKm = Math.min(MAX_RADIUS_KM, Math.max(5, Math.round(radius)));
  }
  if (['auto', 'light', 'dark'].includes(c.theme)) next.theme = c.theme;
  Object.assign(config, next);
  saveConfig();
}

const clampInt = (v, lo, hi, fb) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : fb);
// Sprache für Server-Texte (Push, Fehlermeldungen): eingestellte Sprache, sonst APP_LANG, sonst Englisch
const serverLang = () => (I18N.LANGS[config.lang] ? config.lang : I18N.pick(process.env.APP_LANG) || 'en');
const tr = (key, vars) => I18N.translate(serverLang(), key, vars);
const cleanStr = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

/** Neue Einstellungen (alles außer Standort/Umkreis/Farbschema, die laufen über WebSocket). */
function applySettings(b) {
  let relocate = false;
  if (['default', 'retro', 'eink'].includes(b.style)) config.style = b.style;
  if (b.lang === 'auto' || I18N.LANGS[b.lang]) config.lang = b.lang;
  if (typeof b.shift === 'boolean') config.shift = b.shift;
  if (b.rotate && typeof b.rotate === 'object') {
    const r = b.rotate;
    if (typeof r.on === 'boolean') config.rotate.on = r.on;
    if (r.seconds !== undefined) config.rotate.seconds = clampInt(r.seconds, 10, 600, config.rotate.seconds);
    if (Array.isArray(r.views)) {
      const v = r.views.filter((x) => ROTATE_VIEWS.includes(x));
      if (v.length >= 2) config.rotate.views = v;
    }
  }
  if (b.night && typeof b.night === 'object') {
    const n = b.night;
    if (['off', 'dim', 'clock', 'black'].includes(n.mode)) config.night.mode = n.mode;
    if (n.from !== undefined) config.night.from = clampInt(n.from, 0, 23, config.night.from);
    if (n.to !== undefined) config.night.to = clampInt(n.to, 0, 23, config.night.to);
  }
  if (b.notify && typeof b.notify === 'object') {
    const n = b.notify;
    if (n.ntfyServer !== undefined) {
      const u = cleanStr(n.ntfyServer, 120).replace(/\/+$/, '');
      config.notify.ntfyServer = /^https?:\/\/[^\s]+$/.test(u) ? u : 'https://ntfy.sh';
    }
    if (n.ntfyTopic !== undefined) config.notify.ntfyTopic = cleanStr(n.ntfyTopic, 80).replace(/[^\w.\-]/g, '');
    if (n.tgToken !== undefined) config.notify.tgToken = cleanStr(n.tgToken, 100);
    if (n.tgChat !== undefined) config.notify.tgChat = cleanStr(n.tgChat, 40);
    if (typeof n.rare === 'boolean') config.notify.rare = n.rare;
    if (Array.isArray(n.watch)) {
      config.notify.watch = [...new Set(n.watch.map((w) => cleanStr(w, 20).toUpperCase()).filter(Boolean))].slice(0, 30);
    }
  }
  if (b.saveLocation) {
    const key = (l) => `${l.lat.toFixed(3)},${l.lon.toFixed(3)}`;
    const cur = { name: config.name, lat: config.lat, lon: config.lon, radiusKm: config.radiusKm };
    if (!config.locations.some((l) => key(l) === key(cur)) && config.locations.length < 12) config.locations.push(cur);
  }
  if (Number.isInteger(b.deleteLocation) && config.locations[b.deleteLocation]) config.locations.splice(b.deleteLocation, 1);
  if (Number.isInteger(b.useLocation) && config.locations[b.useLocation]) {
    Object.assign(config, config.locations[b.useLocation]);
    relocate = true;
  }
  saveConfig();
  return relocate;
}

// ---------------------------------------------------------------- Geometrie
const R_EARTH = 6371;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

function distanceKm(lat1, lon1, lat2, lon2) {
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(a)));
}

function bearingDeg(lat1, lon1, lat2, lon2) {
  const y = Math.sin(rad(lon2 - lon1)) * Math.cos(rad(lat2));
  const x =
    Math.cos(rad(lat1)) * Math.sin(rad(lat2)) -
    Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lon2 - lon1));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

// ---------------------------------------------------------------- Flugzeugtypen (ICAO → Klartext)
const TYPE_NAMES = {
  A318: 'Airbus A318', A319: 'Airbus A319', A320: 'Airbus A320', A321: 'Airbus A321',
  A19N: 'Airbus A319neo', A20N: 'Airbus A320neo', A21N: 'Airbus A321neo',
  BCS1: 'Airbus A220-100', BCS3: 'Airbus A220-300',
  A306: 'Airbus A300-600', A310: 'Airbus A310', A332: 'Airbus A330-200', A333: 'Airbus A330-300',
  A338: 'Airbus A330-800neo', A339: 'Airbus A330-900neo', A342: 'Airbus A340-200', A343: 'Airbus A340-300',
  A345: 'Airbus A340-500', A346: 'Airbus A340-600', A359: 'Airbus A350-900', A35K: 'Airbus A350-1000',
  A388: 'Airbus A380-800',
  B732: 'Boeing 737-200', B733: 'Boeing 737-300', B734: 'Boeing 737-400', B735: 'Boeing 737-500',
  B736: 'Boeing 737-600', B737: 'Boeing 737-700', B738: 'Boeing 737-800', B739: 'Boeing 737-900',
  B37M: 'Boeing 737 MAX 7', B38M: 'Boeing 737 MAX 8', B39M: 'Boeing 737 MAX 9', B3XM: 'Boeing 737 MAX 10',
  B752: 'Boeing 757-200', B753: 'Boeing 757-300', B762: 'Boeing 767-200', B763: 'Boeing 767-300',
  B764: 'Boeing 767-400', B772: 'Boeing 777-200', B77L: 'Boeing 777-200LR', B77W: 'Boeing 777-300ER',
  B773: 'Boeing 777-300', B788: 'Boeing 787-8', B789: 'Boeing 787-9', B78X: 'Boeing 787-10',
  B744: 'Boeing 747-400', B748: 'Boeing 747-8', B703: 'Boeing 707',
  E170: 'Embraer E170', E75L: 'Embraer E175', E75S: 'Embraer E175', E190: 'Embraer E190',
  E195: 'Embraer E195', E290: 'Embraer E190-E2', E295: 'Embraer E195-E2',
  CRJ2: 'Bombardier CRJ-200', CRJ7: 'Bombardier CRJ-700', CRJ9: 'Bombardier CRJ-900', CRJX: 'Bombardier CRJ-1000',
  DH8D: 'Dash 8 Q400', AT72: 'ATR 72', AT75: 'ATR 72-500', AT76: 'ATR 72-600', AT45: 'ATR 42', AT46: 'ATR 42-600',
  SF34: 'Saab 340', SB20: 'Saab 2000', F100: 'Fokker 100', RJ85: 'Avro RJ85', RJ1H: 'Avro RJ100',
  C172: 'Cessna 172', C525: 'Cessna CitationJet', C550: 'Cessna Citation II', C56X: 'Cessna Citation Excel',
  C680: 'Cessna Citation Sovereign', C700: 'Cessna Citation Longitude', PC12: 'Pilatus PC-12',
  E55P: 'Embraer Phenom 300', E50P: 'Embraer Phenom 100', GLF4: 'Gulfstream IV', GLF5: 'Gulfstream V',
  GLF6: 'Gulfstream G650', FA7X: 'Falcon 7X', F900: 'Falcon 900', F2TH: 'Falcon 2000', CL60: 'Challenger 600',
  H25B: 'Hawker 800', LJ45: 'Learjet 45', B190: 'Beechcraft 1900', BE20: 'King Air 200', BE9L: 'King Air 90',
  AN12: 'Antonov An-12', A124: 'Antonov An-124', A225: 'Antonov An-225', IL76: 'Ilyushin Il-76',
  C130: 'Lockheed C-130', A400: 'Airbus A400M', H47: 'Boeing CH-47', EC35: 'Eurocopter EC135', EC45: 'Eurocopter EC145',
};

// ---------------------------------------------------------------- Flughäfen (für die Ansicht Startbahn)
// [ICAO, IATA, Anzeigename, Breite, Länge, Hauptbahn-Richtung in Grad (ungefähr)]
const AIRPORT_LIST = [
  ['EDDF', 'FRA', 'Frankfurt Main', 50.0333, 8.5706, 70], ['EDDM', 'MUC', 'München', 48.3538, 11.7861, 80],
  ['EDDB', 'BER', 'Berlin Brandenburg', 52.3667, 13.5033, 70], ['EDDL', 'DUS', 'Düsseldorf', 51.2895, 6.7668, 50],
  ['EDDH', 'HAM', 'Hamburg', 53.6304, 9.9882, 50], ['EDDK', 'CGN', 'Köln/Bonn', 50.8659, 7.1427, 140],
  ['EDDS', 'STR', 'Stuttgart', 48.6899, 9.222, 70], ['EDDN', 'NUE', 'Nürnberg', 49.4987, 11.0669, 100],
  ['EDDV', 'HAJ', 'Hannover', 52.4611, 9.685, 90], ['EDDW', 'BRE', 'Bremen', 53.0475, 8.7867, 90],
  ['EDDP', 'LEJ', 'Leipzig/Halle', 51.4239, 12.2364, 80], ['EDDC', 'DRS', 'Dresden', 51.1328, 13.7672, 40],
  ['EDLW', 'DTM', 'Dortmund', 51.5183, 7.6122, 60], ['EDDG', 'FMO', 'Münster/Osnabrück', 52.1346, 7.6848, 70],
  ['EDLV', 'NRN', 'Weeze', 51.6024, 6.1422, 90], ['EDFH', 'HHN', 'Frankfurt-Hahn', 49.9487, 7.2639, 30],
  ['EDDR', 'SCN', 'Saarbrücken', 49.2146, 7.1095, 90], ['EDSB', 'FKB', 'Karlsruhe/Baden-Baden', 48.7794, 8.0805, 30],
  ['EDJA', 'FMM', 'Memmingen', 47.9888, 10.2395, 60], ['EDDE', 'ERF', 'Erfurt-Weimar', 50.9798, 10.9581, 100],
  ['EDNY', 'FDH', 'Friedrichshafen', 47.6713, 9.5115, 60], ['EDLP', 'PAD', 'Paderborn/Lippstadt', 51.6141, 8.6163, 60],
  ['LSZH', 'ZRH', 'Zürich', 47.4647, 8.5492, 160], ['LSGG', 'GVA', 'Genf', 46.2381, 6.1089, 50],
  ['LFSB', 'BSL', 'Basel-Mulhouse', 47.5896, 7.5299, 150], ['LOWW', 'VIE', 'Wien', 48.1103, 16.5697, 110],
  ['LOWS', 'SZG', 'Salzburg', 47.7933, 13.0043, 150], ['LOWI', 'INN', 'Innsbruck', 47.2602, 11.344, 80],
  ['EHAM', 'AMS', 'Amsterdam Schiphol', 52.3086, 4.7639, 180], ['EBBR', 'BRU', 'Brüssel', 50.9014, 4.4844, 70],
  ['ELLX', 'LUX', 'Luxemburg', 49.6233, 6.2044, 60], ['LFPG', 'CDG', 'Paris Charles de Gaulle', 49.0097, 2.5479, 90],
  ['EGLL', 'LHR', 'London Heathrow', 51.47, -0.4543, 90], ['EIDW', 'DUB', 'Dublin', 53.4213, -6.2701, 100],
  ['EKCH', 'CPH', 'Kopenhagen', 55.618, 12.6508, 40], ['ESSA', 'ARN', 'Stockholm Arlanda', 59.6519, 17.9186, 10],
  ['ENGM', 'OSL', 'Oslo', 60.1939, 11.1004, 10], ['EFHK', 'HEL', 'Helsinki', 60.3172, 24.9633, 40],
  ['EPWA', 'WAW', 'Warschau', 52.1657, 20.9671, 150], ['LKPR', 'PRG', 'Prag', 50.1008, 14.26, 60],
  ['LIMC', 'MXP', 'Mailand Malpensa', 45.6306, 8.7281, 170], ['LIRF', 'FCO', 'Rom Fiumicino', 41.8003, 12.2389, 160],
  ['LEMD', 'MAD', 'Madrid', 40.4719, -3.5626, 140], ['LEBL', 'BCN', 'Barcelona', 41.2974, 2.0833, 70],
  ['LPPT', 'LIS', 'Lissabon', 38.7742, -9.1342, 20], ['LTFM', 'IST', 'Istanbul', 41.2753, 28.7519, 170],
];
let airports = AIRPORT_LIST.map(([icao, iata, name, lat, lon, rwy]) => ({ icao, iata, name, lat, lon, rwy }));
try {
  // optional: eigene Flughäfen in data/airports.json ergänzen: [{ "icao","iata","name","lat","lon","rwy" }]
  const extra = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'airports.json'), 'utf8'));
  if (Array.isArray(extra)) airports = extra.filter((a) => a && Number.isFinite(a.lat) && Number.isFinite(a.lon)).map((a) => ({ rwy: 90, ...a })).concat(airports);
} catch (_) {
  /* keine eigene Liste */
}

function nearestAirport() {
  let best = null;
  for (const a of airports) {
    const d = distanceKm(config.lat, config.lon, a.lat, a.lon);
    if (d <= AP_MAX_DIST_KM && (!best || d < best.distKm)) best = { ...a, distKm: Math.round(d * 10) / 10 };
  }
  return best;
}

// ---------------------------------------------------------------- HTTP-Helfer
async function fetchJson(url, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------- Flugdaten (ADS-B)
// Beide Quellen liefern das gleiche Format (readsb): { ac: [ { hex, flight, lat, lon, ... } ] }
const SOURCES = [
  (lat, lon, nm) => `https://api.adsb.lol/v2/point/${lat}/${lon}/${nm}`,
  (lat, lon, nm) => `https://api.airplanes.live/v2/point/${lat}/${lon}/${nm}`,
];

async function fetchAircraft(lat = config.lat, lon = config.lon, radiusKm = config.radiusKm) {
  const nm = Math.min(250, Math.ceil(radiusKm / 1.852));
  let lastError = new Error('Keine Datenquelle erreichbar');
  for (const source of SOURCES) {
    try {
      const json = await fetchJson(source(lat.toFixed(4), lon.toFixed(4), nm));
      return json.ac || json.aircraft || [];
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

function normalize(ac) {
  if (typeof ac.lat !== 'number' || typeof ac.lon !== 'number') return null;
  if (ac.alt_baro === 'ground') return null; // Flugzeuge am Boden blenden wir aus
  const distKm = distanceKm(config.lat, config.lon, ac.lat, ac.lon);
  if (distKm > config.radiusKm) return null;

  const altFt = typeof ac.alt_baro === 'number' ? ac.alt_baro : typeof ac.alt_geom === 'number' ? ac.alt_geom : 0;
  const typeCode = ac.t || null;
  return {
    id: ac.hex,
    callsign: (ac.flight || '').trim(),
    reg: ac.r || null,
    typeCode,
    typeName: (typeCode && TYPE_NAMES[typeCode]) || ac.desc || null,
    operator: ac.ownOp || null,
    military: !!(typeof ac.dbFlags === 'number' && ac.dbFlags & 1),
    lat: ac.lat,
    lon: ac.lon,
    altM: Math.round(altFt * 0.3048),
    speedKmh: typeof ac.gs === 'number' ? Math.round(ac.gs * 1.852) : null,
    track: typeof ac.track === 'number' ? ac.track : null,
    vsMs: typeof ac.baro_rate === 'number' ? Math.round(ac.baro_rate * 0.00508 * 10) / 10 : null,
    distKm: Math.round(distKm * 10) / 10,
    bearing: Math.round(bearingDeg(config.lat, config.lon, ac.lat, ac.lon)),
  };
}

// ---------------------------------------------------------------- Anreicherung (Route, Airline, Typ)
const routeCache = new Map(); // callsign -> { at, ttl, data }
const typeCache = new Map(); // hex -> { at, ttl, data }
const HOUR = 3600 * 1000;
const isFresh = (e) => e && Date.now() - e.at < e.ttl;

function place(p) {
  if (!p) return null;
  return { city: p.municipality || p.name || null, iata: p.iata_code || null, icao: p.icao_code || null };
}

async function lookupRoute(callsign) {
  try {
    const json = await fetchJson(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(callsign)}`);
    const fr = json && json.response && json.response.flightroute;
    const data = fr
      ? {
          airline: (fr.airline && fr.airline.name) || null,
          flightNo: fr.callsign_iata || null,
          origin: place(fr.origin),
          destination: place(fr.destination),
        }
      : null;
    routeCache.set(callsign, { at: Date.now(), ttl: data ? 6 * HOUR : 20 * 60 * 1000, data });
  } catch (_) {
    routeCache.set(callsign, { at: Date.now(), ttl: 20 * 60 * 1000, data: null });
  }
}

async function lookupType(hex) {
  try {
    const json = await fetchJson(`https://api.adsbdb.com/v0/aircraft/${encodeURIComponent(hex)}`);
    const a = json && json.response && json.response.aircraft;
    const name = a ? [a.manufacturer, a.type].filter(Boolean).join(' ') || null : null;
    typeCache.set(hex, { at: Date.now(), ttl: name ? 24 * HOUR : 30 * 60 * 1000, data: name });
  } catch (_) {
    typeCache.set(hex, { at: Date.now(), ttl: 30 * 60 * 1000, data: null });
  }
}

/** Ergänzt fehlende Felder aus den Caches (überschreibt nichts, was schon da ist). */
function applyCache(f) {
  const route = (routeCache.get(f.callsign) || {}).data;
  const typeName = (typeCache.get(f.id) || {}).data;
  return {
    ...f,
    airline: f.airline || (route && route.airline) || f.operator || null,
    flightNo: f.flightNo || (route && route.flightNo) || null,
    origin: f.origin || (route && route.origin) || null,
    destination: f.destination || (route && route.destination) || null,
    typeName: f.typeName || typeName || f.typeCode || null,
  };
}

let enriching = false;
async function enrichMissing() {
  if (enriching || DEMO) return;
  enriching = true;
  try {
    const todo = [...state.airportFlights, ...state.flights.slice(0, ENRICH_TOP)];
    const seen = new Set();
    for (const f of todo) {
      if (seen.has(f.id)) continue;
      seen.add(f.id);
      let changed = false;
      if (f.callsign && !isFresh(routeCache.get(f.callsign))) {
        await lookupRoute(f.callsign);
        changed = true;
      }
      if (!f.typeName && !f.typeCode && !isFresh(typeCache.get(f.id))) {
        await lookupType(f.id);
        changed = true;
      }
      if (changed) {
        state.flights = state.flights.map(applyCache);
        state.airportFlights = state.airportFlights.map(applyCache);
        processEvents();
        broadcast();
      }
    }
  } finally {
    enriching = false;
  }
}

// ---------------------------------------------------------------- Demo-Modus (erfundene Flüge)
const DEMO_POOL = [
  { callsign: 'DLH7KP', airline: 'Lufthansa', from: ['Frankfurt', 'FRA'], to: ['Düsseldorf', 'DUS'], typeName: 'Airbus A320neo', speed: 480, alt: 1800 },
  { callsign: 'EWG4TA', airline: 'Eurowings', from: ['Palma de Mallorca', 'PMI'], to: ['Düsseldorf', 'DUS'], typeName: 'Airbus A320', speed: 520, alt: 2600 },
  { callsign: 'KLM1721', airline: 'KLM', from: ['Amsterdam', 'AMS'], to: ['Bologna', 'BLQ'], typeName: 'Boeing 737-800', speed: 780, alt: 11200 },
  { callsign: 'SWR8TH', airline: 'Swiss', from: ['Zürich', 'ZRH'], to: ['Düsseldorf', 'DUS'], typeName: 'Airbus A220-300', speed: 430, alt: 1300 },
  { callsign: 'UAE63', airline: 'Emirates', from: ['Düsseldorf', 'DUS'], to: ['Dubai', 'DXB'], typeName: 'Airbus A380-800', speed: 640, alt: 5200 },
  { callsign: 'RYR2NX', airline: 'Ryanair', from: ['Dublin', 'DUB'], to: ['Weeze', 'NRN'], typeName: 'Boeing 737-800', speed: 700, alt: 7800 },
  { callsign: 'CFG1AB', airline: 'Condor', from: ['Düsseldorf', 'DUS'], to: ['Antalya', 'AYT'], typeName: 'Airbus A320neo', speed: 590, alt: 3900 },
  { callsign: 'EZY51NR', airline: 'easyJet', from: ['Kerkyra Island', 'CFU'], to: ['Edinburgh', 'EDI'], typeName: 'Airbus A321neo', speed: 760, alt: 9800 },
  { callsign: 'CFG7TF', airline: 'Condor Flugdienst GmbH', from: ['Santa Cruz de Tenerife', 'TFN'], to: ['Düsseldorf', 'DUS'], typeName: 'Boeing 767-300 Freighter', speed: 560, alt: 3100 },
  { callsign: 'NJE425C', airline: 'NetJets Europe', from: ['Málaga', 'AGP'], to: ['Düsseldorf', 'DUS'], typeName: 'Embraer Phenom 300', speed: 520, alt: 2100 },
];
let demoFlights = [];
let demoLast = Date.now();

function spawnDemo(p, anywhere) {
  const a = Math.random() * 360;
  const d = config.radiusKm * (anywhere ? 0.15 + Math.random() * 0.75 : 0.97);
  const track = (a + 180 + (Math.random() * 70 - 35) + 360) % 360;
  return {
    id: 'demo' + p.callsign,
    callsign: p.callsign,
    reg: null,
    typeCode: null,
    typeName: p.typeName,
    airline: p.airline,
    origin: { city: p.from[0], iata: p.from[1] },
    destination: { city: p.to[0], iata: p.to[1] },
    lat: config.lat + (d * Math.cos(rad(a))) / 110.574,
    lon: config.lon + (d * Math.sin(rad(a))) / (111.32 * Math.cos(rad(config.lat))),
    altM: p.alt,
    speedKmh: p.speed,
    track,
    vsMs: 0,
    _p: p,
  };
}

function resetDemo() {
  demoFlights = DEMO_POOL.map((p) => spawnDemo(p, true));
  demoLast = Date.now();
}

function demoTick() {
  if (!demoFlights.length) resetDemo();
  const dtH = (Date.now() - demoLast) / 3600000;
  demoLast = Date.now();
  demoFlights = demoFlights.map((f) => {
    const step = f.speedKmh * dtH;
    const lat = f.lat + (step * Math.cos(rad(f.track))) / 110.574;
    const lon = f.lon + (step * Math.sin(rad(f.track))) / (111.32 * Math.cos(rad(lat)));
    const dist = distanceKm(config.lat, config.lon, lat, lon);
    if (dist > config.radiusKm) return spawnDemo(f._p, false);
    return { ...f, lat, lon };
  });
  return demoFlights.map((f) => {
    const dist = distanceKm(config.lat, config.lon, f.lat, f.lon);
    const { _p, ...out } = f;
    return {
      ...out,
      distKm: Math.round(dist * 10) / 10,
      bearing: Math.round(bearingDeg(config.lat, config.lon, f.lat, f.lon)),
    };
  });
}

// ---------------------------------------------------------------- Verkehr am Flughafen (Ansicht Startbahn)
// status: takeoff (Startlauf) | taxi-out (rollt zur Bahn) | departed (gestartet) |
//         approach (im Anflug) | landed (gelandet, Auslauf) | taxi-in (rollt zum Gate)
const seenAirborne = new Map(); // hex -> Zeitpunkt, zu dem das Flugzeug zuletzt in der Luft gesehen wurde
const STATUS_ORDER = ['takeoff', 'landed', 'taxi-out', 'departed', 'approach', 'taxi-in'];

function airportTraffic(raw, ap) {
  const now = Date.now();
  const h = rad(ap.rwy);
  const out = [];
  for (const ac of raw) {
    if (typeof ac.lat !== 'number' || typeof ac.lon !== 'number') continue;
    const d = distanceKm(ap.lat, ap.lon, ac.lat, ac.lon);
    if (d > AP_RADIUS_KM) continue;
    const ground = ac.alt_baro === 'ground';
    const altFt = ground ? 0 : typeof ac.alt_baro === 'number' ? ac.alt_baro : typeof ac.alt_geom === 'number' ? ac.alt_geom : 0;
    const altM = Math.round(altFt * 0.3048);
    const gs = typeof ac.gs === 'number' ? Math.round(ac.gs * 1.852) : 0;
    const rate = typeof ac.baro_rate === 'number' ? ac.baro_rate : typeof ac.geom_rate === 'number' ? ac.geom_rate : 0;
    const vs = rate * 0.00508;
    const callsign = (ac.flight || '').trim();
    const route = (routeCache.get(callsign) || {}).data;
    const destIs = !!(route && route.destination && route.destination.iata === ap.iata);
    const wasAir = now - (seenAirborne.get(ac.hex) || 0) < 20 * 60000;
    if (!ground) seenAirborne.set(ac.hex, now);

    let status;
    if (ground) {
      if (gs < 3) continue; // steht (parkt)
      const arriving = wasAir || destIs;
      status = gs > 45 ? (arriving ? 'landed' : 'takeoff') : arriving ? 'taxi-in' : 'taxi-out';
    } else {
      if (altM > 2500) continue; // Überflug
      if (vs > 1.5) status = 'departed';
      else if (vs < -1.5) status = 'approach';
      else if (d < 6 && altM < 900) status = destIs ? 'approach' : 'departed';
      else continue;
    }
    const dx = (ac.lon - ap.lon) * 111.32 * Math.cos(rad(ap.lat));
    const dy = (ac.lat - ap.lat) * 110.574;
    out.push({
      id: ac.hex,
      callsign,
      reg: ac.r || null,
      typeCode: ac.t || null,
      typeName: (ac.t && TYPE_NAMES[ac.t]) || ac.desc || null,
      status,
      altM,
      speedKmh: gs,
      vsMs: Math.round(vs * 10) / 10,
      track: typeof ac.track === 'number' ? ac.track : null,
      distKm: Math.round(d * 10) / 10,
      along: Math.round((dx * Math.sin(h) + dy * Math.cos(h)) * 100) / 100, // km entlang der Bahn
    });
  }
  for (const [hex, at] of seenAirborne) if (now - at > 30 * 60000) seenAirborne.delete(hex);
  out.sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.distKm - b.distKm);
  return out.slice(0, 8);
}

async function airportRaw(rawAll, ap) {
  if (rawAll && ap.distKm + AP_RADIUS_KM + 1 <= config.radiusKm) return rawAll; // liegt schon im Abfragekreis
  try {
    return await fetchAircraft(ap.lat, ap.lon, AP_RADIUS_KM + 3);
  } catch (_) {
    return [];
  }
}

// Demo: vier erfundene Maschinen, die endlos rollen, starten, landen
const DEMO_RW = [
  { hex: 'demo-a1', dir: 'dep', offset: 0, callsign: 'DLH1396', flightNo: 'LH1396', reg: 'D-AINY', t: 'A20N', airline: 'Lufthansa', other: ['Prag', 'PRG'] },
  { hex: 'demo-a2', dir: 'dep', offset: 70, callsign: 'EWG4TA', flightNo: 'EW9452', reg: 'D-AEWM', t: 'A320', airline: 'Eurowings', other: ['Palma de Mallorca', 'PMI'] },
  { hex: 'demo-a3', dir: 'arr', offset: 20, callsign: 'SWR8TH', flightNo: 'LX986', reg: 'HB-JCA', t: 'BCS3', airline: 'Swiss', other: ['Zürich', 'ZRH'] },
  { hex: 'demo-a4', dir: 'arr', offset: 150, callsign: 'CFG1AB', flightNo: 'DE1591', reg: 'D-AIUC', t: 'A321', airline: 'Condor', other: ['Kos', 'KGS'] },
];
function demoAirport(ap) {
  const P = 240;
  const t = Date.now() / 1000;
  const h = rad(ap.rwy);
  const at = (along, cross) => {
    const e = along * Math.sin(h) + cross * Math.cos(h);
    const n = along * Math.cos(h) - cross * Math.sin(h);
    return { lat: ap.lat + n / 110.574, lon: ap.lon + e / (111.32 * Math.cos(rad(ap.lat))) };
  };
  const raw = DEMO_RW.map((p) => {
    const ph = (t + p.offset) % P;
    let along, cross = 0, ground = true, alt = 0, gs = 0, rate = 0, track = p.dir === 'dep' ? ap.rwy : (ap.rwy + 180) % 360;
    if (p.dir === 'dep') {
      if (ph < 80) { along = -2.2 + 1.8 * (ph / 80); cross = 0.35; gs = 22; track = ap.rwy; }
      else if (ph < 100) { const k = (ph - 80) / 20; along = -0.4 + 2 * k; gs = 40 + 110 * k; }
      else { const k = ph - 100; along = 1.6 + k * 0.075; ground = false; alt = 60 + k * 14; gs = 160 + k * 0.6; rate = 2200; }
    } else if (ph < 100) { const k = ph / 100; along = 11 * (1 - k) + 0.6; ground = false; alt = 1000 * (1 - k) + 25; gs = 250 - 90 * k; rate = -700; }
    else if (ph < 120) { const k = (ph - 100) / 20; along = 0.6 - 1.6 * k; gs = 120 - 80 * k; }
    else { const k = (ph - 120) / 120; along = -1 - 1.2 * k; cross = 0.35; gs = 20; track = (ap.rwy + 270) % 360; }
    return { hex: p.hex, flight: p.callsign, r: p.reg, t: p.t, ...at(along, cross), alt_baro: ground ? 'ground' : Math.round(alt / 0.3048), gs: gs / 1.852, baro_rate: rate / 0.00508, track };
  });
  return airportTraffic(raw, ap).map((f) => {
    const p = DEMO_RW.find((x) => x.hex === f.id);
    const here = { city: ap.name, iata: ap.iata };
    const there = { city: p.other[0], iata: p.other[1] };
    return { ...f, airline: p.airline, flightNo: p.flightNo, origin: p.dir === 'dep' ? here : there, destination: p.dir === 'dep' ? there : here };
  });
}

// ---------------------------------------------------------------- Wetter (Open-Meteo, ohne Schlüssel)
const WEATHER_TTL = 10 * 60 * 1000;
let weatherKey = '';
let weatherAt = 0;
let weatherBusy = false;

async function refreshWeather(force) {
  const key = `${config.lat.toFixed(2)},${config.lon.toFixed(2)}`;
  if (weatherBusy || (!force && key === weatherKey && Date.now() - weatherAt < WEATHER_TTL)) return;
  weatherBusy = true;
  try {
    if (DEMO) {
      const now = new Date();
      const sr = new Date(now); sr.setHours(7, 30, 0, 0);
      const ss = new Date(now); ss.setHours(19, 15, 0, 0);
      const local = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
      state.weather = { tempC: 14, feelsC: 12, code: Number(process.env.DEMO_WX) || 2, windKmh: 14, windDir: 250, cloud: 45, sunrise: local(sr), sunset: local(ss), utcOffset: -now.getTimezoneOffset() * 60, at: Date.now() };
    } else {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${config.lat.toFixed(4)}&longitude=${config.lon.toFixed(4)}` +
        '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover&daily=sunrise,sunset&forecast_days=1&timezone=auto';
      const j = await fetchJson(url);
      const c = j.current || {};
      state.weather = {
        tempC: Math.round(c.temperature_2m),
        feelsC: Math.round(c.apparent_temperature),
        code: c.weather_code,
        windKmh: Math.round(c.wind_speed_10m),
        windDir: c.wind_direction_10m,
        cloud: c.cloud_cover,
        sunrise: j.daily && j.daily.sunrise ? j.daily.sunrise[0] : null,
        sunset: j.daily && j.daily.sunset ? j.daily.sunset[0] : null,
        utcOffset: j.utc_offset_seconds || 0,
        at: Date.now(),
      };
    }
    weatherKey = key;
    weatherAt = Date.now();
    broadcast();
  } catch (e) {
    console.warn('Wetter-Abruf fehlgeschlagen:', e.message);
    weatherAt = Date.now() - WEATHER_TTL + 60 * 1000; // in einer Minute erneut versuchen
  } finally {
    weatherBusy = false;
  }
}

// ---------------------------------------------------------------- Statistik (data/stats.json)
const STATS_FILE = path.join(DATA_DIR, 'stats.json');
let stats = { days: {}, seenTypes: {} };
try {
  stats = { ...stats, ...JSON.parse(fs.readFileSync(STATS_FILE, 'utf8')) };
} catch (_) {
  /* noch keine Statistik */
}
let statsDirty = false;
const dayKey = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function dayRec(key = dayKey()) {
  return (stats.days[key] ||= { n: 0, hours: Array(24).fill(0), airlines: {}, types: {}, seen: {}, mov: {}, dep: 0, arr: 0, maxAlt: null, maxSpeed: null, nearest: null, farthest: null, specials: [] });
}
function saveStats() {
  if (!statsDirty) return;
  statsDirty = false;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const keys = Object.keys(stats.days).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - 45))) delete stats.days[k]; // nur ~45 Tage behalten
    fs.writeFileSync(STATS_FILE, JSON.stringify(stats));
  } catch (e) {
    console.warn('Statistik konnte nicht gespeichert werden:', e.message);
  }
}
const brief = (f) => ({ callsign: f.callsign || f.id, typeName: f.typeName || null, airline: f.airline || null });

function recordStats() {
  const rec = dayRec();
  const hour = new Date().getHours();
  for (const f of state.flights) {
    const first = !(f.id in rec.seen);
    if (first) {
      rec.seen[f.id] = 0;
      rec.n++;
      rec.hours[hour]++;
    }
    if (f.airline && rec.seen[f.id] < 1) {
      rec.seen[f.id] = 1;
      rec.airlines[f.airline] = (rec.airlines[f.airline] || 0) + 1;
      if (f.typeName) rec.types[f.typeName] = (rec.types[f.typeName] || 0) + 1;
    }
    if (typeof f.altM === 'number' && (!rec.maxAlt || f.altM > rec.maxAlt.altM)) rec.maxAlt = { ...brief(f), altM: f.altM };
    if (typeof f.speedKmh === 'number' && (!rec.maxSpeed || f.speedKmh > rec.maxSpeed.speedKmh)) rec.maxSpeed = { ...brief(f), speedKmh: f.speedKmh };
    if (!rec.nearest || f.distKm < rec.nearest.distKm) rec.nearest = { ...brief(f), distKm: f.distKm };
    if (!rec.farthest || f.distKm > rec.farthest.distKm) rec.farthest = { ...brief(f), distKm: f.distKm };
  }
  for (const f of state.airportFlights) {
    if (f.id in rec.mov) continue;
    if (f.status === 'takeoff' || f.status === 'departed') { rec.mov[f.id] = 1; rec.dep++; }
    else if (f.status === 'approach' || f.status === 'landed') { rec.mov[f.id] = 1; rec.arr++; }
  }
  statsDirty = true;
}

const top = (obj, n) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, count }));
function statsSummary() {
  const rec = dayRec();
  const week = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const r = stats.days[dayKey(d)];
    week.push({ date: dayKey(d), n: r ? r.n : 0, today: i === 0 });
  }
  return {
    today: {
      n: rec.n, hours: rec.hours, airlines: top(rec.airlines, 5), types: top(rec.types, 5),
      maxAlt: rec.maxAlt, maxSpeed: rec.maxSpeed, nearest: rec.nearest, farthest: rec.farthest,
      dep: rec.dep, arr: rec.arr, specials: rec.specials.slice(-8).reverse(),
    },
    week,
    typesKnown: Object.keys(stats.seenTypes).length,
  };
}

// ---------------------------------------------------------------- Spotter + Benachrichtigungen
const firstSeenAt = new Map(); // id -> erster Zeitpunkt
const notified = new Map(); // "kind:id" -> Zeitpunkt
let eventSeq = 0;

function rareReason(f) {
  const t = String(f.typeCode || '').toUpperCase();
  const n = String(f.typeName || '').toUpperCase();
  if (t === 'A388' || /A380/.test(n)) return 'a380';
  if (/^(B74\d|B748)$/.test(t) || /\b747\b/.test(n)) return 'b747';
  if (/^(A124|A225|AN12|IL76|C5M|C17)$/.test(t) || /ANTONOV|ILYUSHIN|GALAXY|GLOBEMASTER/.test(n)) return 'heavy';
  if (/^(A3ST|BLCF)$/.test(t) || /BELUGA/.test(n)) return 'beluga';
  if (f.military) return 'mil';
  return null;
}

async function postJson(url, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', 'User-Agent': UA }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } finally {
    clearTimeout(timer);
  }
}

async function pushNotify(title, message) {
  const n = config.notify;
  const jobs = [];
  if (n.ntfyTopic) jobs.push(postJson(n.ntfyServer, { topic: n.ntfyTopic, title, message, tags: ['airplane'] }));
  if (n.tgToken && n.tgChat) jobs.push(postJson(`https://api.telegram.org/bot${encodeURIComponent(n.tgToken)}/sendMessage`, { chat_id: n.tgChat, text: `${title}\n${message}` }));
  if (!jobs.length) return { sent: 0, errors: [] };
  const res = await Promise.allSettled(jobs);
  const errors = res.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  errors.forEach((e) => console.warn('Push fehlgeschlagen:', e));
  return { sent: res.length - errors.length, errors };
}

function processEvents() {
  const now = Date.now();
  const ids = new Set(state.flights.map((f) => f.id));
  const learned = Object.keys(stats.seenTypes).length >= 30; // erst nach einer Lernphase "neuer Typ" melden
  for (const f of state.flights) {
    if (!firstSeenAt.has(f.id)) firstSeenAt.set(f.id, now);
    const ready = DEMO || !f.callsign || !!f.airline || now - firstSeenAt.get(f.id) > 40000; // kurz auf Airline-Daten warten
    if (!ready) continue;
    const reasons = [];
    const rare = rareReason(f);
    if (rare && config.notify.rare) reasons.push({ kind: 'rare', rare, title: tr('sp.rare', { what: tr('rare.' + rare) }) });
    const keys = [f.callsign, f.reg, f.id, f.flightNo].filter(Boolean).map((x) => String(x).toUpperCase());
    if (config.notify.watch.some((w) => keys.includes(w))) reasons.push({ kind: 'watch', title: tr('sp.watch', { c: f.callsign || f.reg || f.id }) });
    const code = f.typeCode && String(f.typeCode).toUpperCase();
    if (code && config.notify.rare) {
      if (!stats.seenTypes[code]) {
        stats.seenTypes[code] = dayKey();
        statsDirty = true;
        if (learned) reasons.push({ kind: 'new', title: tr('sp.new', { t: f.typeName || code }) });
      }
    }
    for (const r of reasons) {
      const k = `${r.kind}:${f.id}`;
      if (notified.has(k)) continue;
      notified.set(k, now);
      const detail = [f.callsign, f.airline, f.typeName].filter(Boolean).join(' · ') + ` — ${f.distKm.toFixed(1).replace('.', serverLang() === 'en' ? '.' : ',')} km ${tr('dir.' + (Math.round(f.bearing / 45) % 8))}, ${f.altM} m`;
      const ev = { id: ++eventSeq, kind: r.kind, rare: r.rare || null, title: r.title, detail, at: now, ...brief(f), distKm: f.distKm, bearing: f.bearing, altM: f.altM, flightId: f.id };
      state.spot = ev;
      const rec = dayRec();
      rec.specials.push({ at: now, kind: r.kind, rare: r.rare || null, title: r.title, callsign: ev.callsign, typeName: ev.typeName });
      if (rec.specials.length > 40) rec.specials.shift();
      statsDirty = true;
      pushNotify(r.title, detail).catch(() => {});
    }
  }
  for (const [k, t] of notified) if (now - t > 12 * 3600000) notified.delete(k);
  for (const [id, t] of firstSeenAt) if (!ids.has(id) && now - t > 15 * 60000) firstSeenAt.delete(id);
}

// ---------------------------------------------------------------- Flugspuren (zuletzt ~10 Minuten)
const trails = new Map(); // id -> { pts: [[lat, lon]], at }
function updateTrails() {
  const now = Date.now();
  for (const f of state.flights) {
    const t = trails.get(f.id) || { pts: [], at: now };
    const last = t.pts[t.pts.length - 1];
    if (!last || last[0] !== f.lat || last[1] !== f.lon) t.pts.push([f.lat, f.lon]);
    if (t.pts.length > 60) t.pts.shift();
    t.at = now;
    trails.set(f.id, t);
    f.trail = t.pts.slice(0, -1).map(([a, b]) => [Math.round(a * 1e4) / 1e4, Math.round(b * 1e4) / 1e4]);
  }
  for (const [id, t] of trails) if (now - t.at > 5 * 60000) trails.delete(id);
}

// ---------------------------------------------------------------- Betriebsrichtung am Flughafen
let lastOps = { rw: null, at: 0 };
function updateOps() {
  const votes = {};
  for (const f of state.airportFlights) {
    if (f.track == null || !['takeoff', 'departed', 'landed', 'approach'].includes(f.status)) continue;
    const rw = String(Math.round(f.track / 10) % 36 || 36).padStart(2, '0');
    votes[rw] = (votes[rw] || 0) + 1;
  }
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  if (best) lastOps = { rw: best[0], at: Date.now() };
  return Date.now() - lastOps.at < 30 * 60000 ? lastOps.rw : null;
}

// ---------------------------------------------------------------- Zustand + Polling
const state = { spot: null, weather: null, flights: [], airport: null, airportFlights: [], status: 'starting', error: null, updatedAt: null };

function snapshot() {
  return {
    type: 'state',
    config: {
      name: config.name,
      lat: config.lat,
      lon: config.lon,
      radiusKm: config.radiusKm,
      timezone: config.timezone,
      theme: config.theme,
    },
    view: config.view,
    build: BUILD,
    settings: {
      lang: config.lang, style: config.style, shift: config.shift, rotate: config.rotate, night: config.night,
      locations: config.locations,
      notify: { rare: config.notify.rare, push: !!(config.notify.ntfyTopic || (config.notify.tgToken && config.notify.tgChat)), watch: config.notify.watch.length },
    },
    stats: statsSummary(),
    spot: state.spot,
    flights: state.flights,
    airport: state.airport ? { ...state.airport, ops: updateOps() } : null,
    airportFlights: state.airportFlights,
    weather: state.weather,
    status: state.status,
    error: state.error,
    updatedAt: state.updatedAt,
    demo: DEMO,
  };
}

let wss; // wird weiter unten gesetzt
function broadcast() {
  if (!wss) return;
  const msg = JSON.stringify(snapshot());
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(msg);
  }
}

function afterLocationChange() {
  if (DEMO) resetDemo();
  state.flights = [];
  state.airport = null;
  state.airportFlights = [];
  trails.clear();
  broadcast();
  poll();
  refreshWeather(true);
}

let polling = false;
async function poll() {
  if (polling) return;
  polling = true;
  try {
    const rawAll = DEMO ? null : await fetchAircraft();
    const list = DEMO ? demoTick() : rawAll.map(normalize).filter(Boolean);
    list.sort((a, b) => a.distKm - b.distKm);
    state.flights = list.slice(0, MAX_FLIGHTS).map(applyCache);
    state.airport = nearestAirport();
    state.airportFlights = !state.airport
      ? []
      : (DEMO ? demoAirport(state.airport) : airportTraffic(await airportRaw(rawAll, state.airport), state.airport)).map(applyCache);
    state.status = 'live';
    state.error = null;
    state.updatedAt = Date.now();
    updateTrails();
    recordStats();
    processEvents();
    broadcast();
    enrichMissing();
    refreshWeather();
  } catch (e) {
    state.status = 'error';
    state.error = e.message;
    console.warn('Abruf fehlgeschlagen:', e.message);
    broadcast();
  } finally {
    polling = false;
  }
}

// ---------------------------------------------------------------- Webserver
const app = express();
const PUBLIC = path.join(__dirname, 'public');
const fontDir = (pkg) => path.join(__dirname, 'node_modules', '@fontsource', pkg, 'files');

app.disable('x-powered-by');
app.use('/fonts/barlow-condensed', express.static(fontDir('barlow-condensed'), { maxAge: '30d' }));
app.use('/vendor', express.static(path.join(__dirname, 'node_modules', 'qrcode-generator', 'dist'), { maxAge: '30d' }));
app.use('/fonts/ibm-plex-mono', express.static(fontDir('ibm-plex-mono'), { maxAge: '30d' }));
app.use(express.json({ limit: '20kb' }));
app.use(express.static(PUBLIC, { maxAge: 0 }));

// Einstellungen für die Fernbedienung (enthält auch die Push-Zugangsdaten, nur im eigenen Netz erreichbar machen!)
app.get('/api/settings', (_req, res) => res.json({ lang: config.lang, style: config.style, shift: config.shift, rotate: config.rotate, night: config.night, notify: config.notify, locations: config.locations, rotateViews: ROTATE_VIEWS }));
app.post('/api/settings', (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const relocate = applySettings(body);
  if (relocate) afterLocationChange();
  else broadcast();
  res.json({ ok: true });
});
app.post('/api/notify-test', async (_req, res) => {
  const r = await pushNotify(tr('p.test.title'), tr('p.test.msg'));
  if (!r.sent && !r.errors.length) return res.status(400).json({ code: 'push.none', error: tr('e.push.none') });
  if (r.errors.length) return res.status(502).json({ code: 'push.failed', error: tr('e.push.failed', { e: r.errors.join('; ') }) });
  res.json({ ok: true });
});
// eigene Airline-Farben (data/liveries.json), die du selbst festlegst
app.get('/api/liveries', (_req, res) => {
  try {
    res.json(JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'liveries.json'), 'utf8')));
  } catch (_) {
    res.json({});
  }
});
app.get('/remote', (_req, res) => res.sendFile(path.join(PUBLIC, 'remote.html')));
app.get('/healthz', (_req, res) => res.json({ ok: true, status: state.status, flights: state.flights.length }));

// Adresse → Koordinaten (für die Fernbedienung), über OpenStreetMap Nominatim; liefert bis zu 5 Treffer zur Auswahl
function addressLabel(r) {
  const a = r.address || {};
  const street = [a.road || a.pedestrian || a.footway || a.square, a.house_number].filter(Boolean).join(' ');
  const city = a.city || a.town || a.village || a.municipality || a.suburb || '';
  const line = [street, [a.postcode, city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return line || String(r.display_name || '').split(',').slice(0, 3).join(',').trim();
}

app.get('/api/geocode', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 200);
  if (!q) return res.status(400).json({ code: 'geo.empty', error: tr('e.geo.empty') });
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=${serverLang()}&q=${encodeURIComponent(q)}`;
    const results = await fetchJson(url);
    if (!results.length) return res.status(404).json({ code: 'geo.notfound', error: tr('e.geo.notfound') });
    res.json({
      results: results.map((r) => ({ lat: Number(r.lat), lon: Number(r.lon), label: addressLabel(r), full: r.display_name })),
    });
  } catch (_) {
    res.status(502).json({ code: 'geo.down', error: tr('e.geo.down') });
  }
});

const server = http.createServer(app);
wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => (ws.isAlive = true));
  ws.send(JSON.stringify(snapshot()));

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (_) {
      return;
    }
    if (msg.type === 'setView' && VIEWS.includes(msg.view)) {
      config.view = msg.view;
      saveConfig();
      broadcast();
    } else if (msg.type === 'setConfig' && msg.config && typeof msg.config === 'object') {
      const before = `${config.lat},${config.lon},${config.radiusKm}`;
      applyConfigUpdate(msg.config);
      if (`${config.lat},${config.lon},${config.radiusKm}` === before) return broadcast(); // z. B. nur das Farbschema
      afterLocationChange();
    }
  });
});

// tote Verbindungen (z. B. Handy im Standby) aufräumen
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

server.listen(PORT, () => {
  console.log(`Aircraft Monitor running on port ${PORT}${DEMO ? ' (DEMO mode)' : ''}`);
  console.log(`Standort: ${config.name} (${config.lat}, ${config.lon}), Radius ${config.radiusKm} km`);
  poll();
  refreshWeather(true);
  setInterval(poll, POLL_MS);
  setInterval(saveStats, 60000);
  process.on('SIGTERM', () => { saveStats(); process.exit(0); });
});
