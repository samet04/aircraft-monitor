(() => {
  'use strict';

  const VIEWS = ['track', 'poster', 'duo', 'runway', 'radar', 'board', 'stats', 'clock'];
  // Welche Fläche (section) zu welcher Ansicht gehört; Tracken, Poster und Duo teilen sich die Himmelsszene
  const SCENE = { track: 'sky', poster: 'sky', duo: 'sky', runway: 'runway', radar: 'radar', board: 'board', stats: 'stats', clock: 'clock' };
  const $ = (sel, root = document) => root.querySelector(sel);
  // ------------------------------------------------------------------ Sprache
  const I18N = window.HM_I18N;
  let LANG = 'en';
  let LOCALE = 'en-GB';
  const t = (key, vars) => I18N.translate(LANG, key, vars);
  function applyStatic() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('[data-i18n]').forEach((e) => (e.textContent = t(e.dataset.i18n)));
    document.querySelectorAll('[data-i18n-aria]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.i18nAria)));
  }
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------ Zustand
  const S = {
    config: { name: '', lat: 0, lon: 0, radiusKm: 40, timezone: 'Europe/Berlin' },
    view: 'track',
    flights: [],
    airport: null,
    weather: null,
    rw: [], // Verkehr am Flughafen (Startbahn)
    status: 'connecting', // connecting | live | error | offline
    demo: false,
    updatedAt: 0,
    fixAt: 0, // lokale Zeit (ms), zu der die aktuellen Positionen eintrafen
    selectedId: null,
    ws: null,
    serverView: null,
    settings: { style: 'default', shift: true, rotate: { on: false, seconds: 45, views: [] }, night: { mode: 'off', from: 0, to: 6 }, locations: [] },
    stats: null,
    spot: null,
    spotSeen: 0,
    focusId: null,
    focusUntil: 0,
    pauseUntil: 0,
    rotAt: Date.now(),
    wakeUntil: 0,
    build: null,
    liveries: {},
  };

  // ------------------------------------------------------------------ Hilfsfunktionen
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Schrift verkleinern, bis der Text ins Element passt (statt abgeschnitten zu werden)
  function fitText(el, min = 26) {
    if (!el) return true;
    if (!el.dataset.base) el.dataset.base = parseFloat(getComputedStyle(el).fontSize) || 30;
    const base = Number(el.dataset.base);
    let size = base;
    el.style.fontSize = base + 'px';
    while (el.scrollWidth > el.clientWidth && size > min) {
      size -= 1;
      el.style.fontSize = size + 'px';
    }
    return el.scrollWidth <= el.clientWidth;
  }
  const fitAll = (root, sel, min) => root.querySelectorAll(sel).forEach((e) => fitText(e, min));

  const dirName = (b) => t('dir.' + (Math.round(b / 45) % 8));
  const nf = (n, d = 0) => n.toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtAlt = (m) => `${nf(m)} m`;
  const fmtKm = (k) => `${nf(k, 1)} km`;
  const ARROW = '<svg viewBox="0 0 48 24" aria-hidden="true"><path d="M2 12h40M31 3l12 9-12 9" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const cityOf = (p) => (p ? p.city || p.iata || '' : '');
  const iataOf = (p) => (p ? p.iata || p.city || '' : '');
  function routeParts(f, forceIata) {
    if (!f.origin || !f.destination) return null;
    let a = cityOf(f.origin);
    let b = cityOf(f.destination);
    if (!a || !b) return null;
    if (forceIata || a.length + b.length > 32) {
      a = iataOf(f.origin);
      b = iataOf(f.destination);
    }
    return [a, b];
  }

  // ------------------------------------------------------------------ Flugzeug-Zeichnung
  // Jede Airline bekommt ein eigenes, frei erfundenes Farbschema, das aus ihrem Namen berechnet wird
  // (gleiche Airline = immer gleiches Aussehen). Es sind keine Nachbildungen echter Airline-Designs.
  const LIVERIES = [ // [Leitwerk, Akzent]
    ['#d7263d', '#f4a259'], ['#1b6ca8', '#9ad1f5'], ['#2e8b6e', '#f2c14e'], ['#6c4ab6', '#f0a6ca'],
    ['#0f4c5c', '#e36414'], ['#c0306b', '#ffd166'], ['#2b2d42', '#ef476f'], ['#e4572e', '#29335c'],
    ['#00798c', '#edae49'], ['#5c415d', '#f4d35e'], ['#3a7d44', '#f7ede2'], ['#1d3557', '#e63946'],
    ['#f2a93b', '#264653'], ['#8338ec', '#06d6a0'], ['#b5179e', '#4cc9f0'], ['#386641', '#bc4749'],
  ];
  function hashOf(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
    return h;
  }
  function liveryOf(f) {
    const key = String(f.airline || (f.callsign || f.id || '').slice(0, 3) || '?').toLowerCase();
    const h = hashOf(key);
    const [tail, accent] = LIVERIES[h % LIVERIES.length];
    const o = S.liveries[key] || S.liveries[String(f.airline || '').toLowerCase()];
    if (o && o.tail) {
      return { tail: o.tail, accent: o.accent || o.tail, pattern: Number.isInteger(o.pattern) ? o.pattern % 6 : (h >>> 5) % 6, body: Number.isInteger(o.body) ? o.body % 3 : (h >>> 9) % 3, engine: o.engine || o.accent || '#9fb3c6' };
    }
    return {
      tail, accent,
      pattern: (h >>> 5) % 6, // Leitwerksmuster
      body: (h >>> 9) % 3, // Rumpfstreifen
      engine: (h >>> 12) % 2 ? accent : '#9fb3c6',
    };
  }

  // Bauform nach Flugzeugtyp
  function kindOf(f) {
    const t = String(f.typeCode || '').toUpperCase();
    const n = String(f.typeName || '').toUpperCase();
    if (t === 'A388' || /A380/.test(n)) return 'a380';
    if (/^(EC\d|H\d\d?|R22|R44|R66|AS\d|B06|S76|A109|A139|MI\d)/.test(t) || /HELICOPTER|EUROCOPTER|ROBINSON|AIRBUS H\d/.test(n)) return 'heli';
    if (/^(AT[4-7]\d?|DH8[A-D]|SF34|SB20|PC12|BE20|BE9\w|B190|C208|DHC\d|F27|JS\d\d)$/.test(t) || /ATR \d|DASH 8|Q400|SAAB (340|2000)|KING AIR|PC-12|CESSNA (172|208)/.test(n)) return 'prop';
    if (/^(C5\d\d|C25\w|C68\w?|C70\w?|C56X|CL\d\d|GL[F\d]\w*|GLEX|FA\d\w|F900|F2TH|LJ\d\d|E5[05]P|H25\w|PRM1|E35L)$/.test(t) || /CITATION|GULFSTREAM|FALCON|LEARJET|PHENOM|CHALLENGER|HAWKER|GLOBAL \d/.test(n)) return 'biz';
    if (/^(A306|A310|A33\d|A34\d|A35[9K]|B74\d|B76\d|B77[\dLW]|B78[\dX]|MD11|DC10|IL96)$/.test(t) || /A330|A340|A350|747|767|777|787/.test(n)) return 'wide';
    return 'narrow';
  }
  const fourEngines = (f) => /^(A34\d|B74\d|A388|A124|A225)$/i.test(f.typeCode || '') || /A340|A380|747/.test(String(f.typeName || '').toUpperCase());

  let planeUid = 0;
  // Seitenansicht eines Verkehrsflugzeugs, Nase zeigt nach rechts
  function planeSVG(f) {
    const L = liveryOf(f);
    const kind = kindOf(f);
    const uid = ++planeUid;
    const fin = { narrow: 'M44 66L28 8H92L146 58Z', wide: 'M40 62L18 0H100L152 54Z', a380: 'M44 56L20 -4H102L156 46Z', prop: 'M70 72L60 22H108L134 68Z', biz: 'M100 72L90 24H132L158 68Z', heli: 'M452 74L470 38H490L486 86Z' }[kind];
    const body = {
      narrow: 'M14 80C14 62 56 52 120 52H400C452 52 498 66 508 82C498 98 452 106 400 108H120C56 108 14 98 14 80Z',
      wide: 'M10 82C10 60 60 48 126 48H402C456 48 502 64 512 84C502 102 456 112 402 112H126C60 112 10 104 10 82Z',
      a380: 'M10 86C10 66 60 54 126 54H402C456 54 502 68 512 88C502 106 456 116 402 116H126C60 116 10 108 10 86Z',
      prop: 'M40 84C40 70 70 62 110 62H400C440 62 474 72 482 86C474 100 440 106 400 106H110C70 106 40 98 40 84Z',
      biz: 'M80 84C80 72 100 66 130 66H390C430 66 462 74 470 86C462 98 430 104 390 104H130C100 104 80 96 80 84Z',
      heli: 'M150 90C150 66 190 54 240 54C290 54 326 66 330 90C326 112 290 122 240 122C190 122 150 114 150 90Z',
    }[kind];
    const cf = `cf${uid}`, cb = `cb${uid}`;

    // Muster auf dem Leitwerk
    const A = L.accent;
    const pat = [
      '',
      `<path d="M0 62L170 2V20L0 80Z" fill="${A}"/>`,
      `<rect x="0" y="-10" width="200" height="34" fill="${A}"/>`,
      `<circle cx="62" cy="44" r="7" fill="${A}"/><circle cx="84" cy="30" r="7" fill="${A}"/><circle cx="106" cy="16" r="7" fill="${A}"/>`,
      `<path d="M40 70L82 0H102L60 70Z" fill="${A}"/><path d="M70 70L112 0H128L86 70Z" fill="${A}"/>`,
      `<path d="M96 80L158 -10H180V80Z" fill="${A}"/>`,
    ][L.pattern];

    if (kind === 'heli') {
      return `<svg viewBox="0 0 520 160" aria-hidden="true">
        <defs><clipPath id="${cb}"><path d="${body}"/></clipPath></defs>
        <path d="M326 80L470 70V86L326 102Z" fill="#ffffff"/>
        <path d="${fin}" fill="${L.tail}"/>
        <rect x="388" y="73" width="52" height="9" fill="${L.accent}" transform="rotate(-4 388 73)"/>
        <path d="${body}" fill="#ffffff"/>
        <g clip-path="url(#${cb})"><rect x="140" y="98" width="200" height="12" fill="${L.tail}"/><rect x="140" y="110" width="200" height="4" fill="${L.accent}"/></g>
        <path d="M252 68h46c10 0 18 8 18 20H252Z" fill="#35506b"/>
        <path d="M240 54V38M70 34H420" stroke="#9fb3c6" stroke-width="7" stroke-linecap="round"/>
        <path d="M486 52V86M470 60L494 78" stroke="#9fb3c6" stroke-width="5" stroke-linecap="round"/>
        <path d="M180 132H300M200 122L196 132M280 122L284 132" stroke="#9fb3c6" stroke-width="6" stroke-linecap="round" fill="none"/>
      </svg>`;
    }

    const wideLike = kind === 'wide' || kind === 'a380';
    const top = kind === 'a380' ? 54 : kind === 'wide' ? 48 : kind === 'narrow' ? 52 : kind === 'prop' ? 62 : 66;
    const bot = kind === 'a380' ? 116 : kind === 'wide' ? 112 : kind === 'narrow' ? 108 : kind === 'prop' ? 106 : 104;
    const x0 = kind === 'prop' ? 40 : kind === 'biz' ? 80 : 12;
    const x1 = kind === 'prop' ? 480 : kind === 'biz' ? 468 : 508;
    const mid = (top + bot) / 2;

    // Rumpfdekor
    const deco = [
      `<rect x="0" y="${bot - 16}" width="520" height="9" fill="${L.tail}"/>`,
      `<rect x="0" y="${mid + 4}" width="520" height="5" fill="${L.tail}"/><rect x="0" y="${mid + 11}" width="520" height="2.5" fill="${L.accent}"/>`,
      `<rect x="0" y="${bot - 20}" width="520" height="40" fill="${L.tail}"/><rect x="0" y="${bot - 24}" width="520" height="3.5" fill="${L.accent}"/>`,
    ][L.body];

    // Fenster, Cockpit
    const wy = top + (kind === 'prop' ? 18 : kind === 'biz' ? 12 : 21);
    const wFrom = kind === 'prop' ? 150 : kind === 'biz' ? 190 : 150;
    const wTo = kind === 'prop' ? 430 : kind === 'biz' ? 400 : 440;
    const windows = kind === 'biz'
      ? `<line x1="${wFrom}" y1="${wy}" x2="${wTo}" y2="${wy}" stroke="#7c9bba" stroke-width="8" stroke-dasharray="0 34" stroke-linecap="round"/>`
      : `<line x1="${wFrom}" y1="${wy}" x2="${wTo}" y2="${wy}" stroke="#7c9bba" stroke-width="7" stroke-dasharray="0 17" stroke-linecap="round"/>`;
    const cockpit = `<path d="M${x1 - 38} ${top + 14}L${x1 - 12} ${top + 20}L${x1 - 34} ${top + 25}Z" fill="#35506b"/>`;
    const hump = kind === 'a380'
      ? `<path d="M118 54C140 28 200 24 262 24H340C384 24 414 34 436 54Z" fill="#ffffff"/>` +
        `<line x1="170" y1="40" x2="380" y2="40" stroke="#7c9bba" stroke-width="6" stroke-dasharray="0 16" stroke-linecap="round"/>`
      : '';

    // Flügel + Triebwerke je Bauform
    let wings = '', engines = '', extraTail = '';
    if (kind === 'narrow') {
      wings = `<path d="M250 96L338 150H380L336 96Z" fill="#c4d3e0"/>`;
      engines = `<path d="M300 106H356A13 13 0 0 1 356 132H300A13 13 0 0 1 300 106Z" fill="${L.engine}"/>`;
    } else if (wideLike) {
      const y = kind === 'a380' ? 6 : 0;
      wings = `<path d="M236 ${100 + y}L338 ${154 + y}H396L336 ${100 + y}Z" fill="#c4d3e0"/>`;
      if (fourEngines(f)) {
        engines = `<path d="M338 ${118 + y}H388A12 12 0 0 1 388 ${142 + y}H338A12 12 0 0 1 338 ${118 + y}Z" fill="#9fb3c6"/>` +
                  `<path d="M268 ${108 + y}H326A14 14 0 0 1 326 ${136 + y}H268A14 14 0 0 1 268 ${108 + y}Z" fill="${L.engine}"/>`;
      } else {
        engines = `<path d="M286 ${108 + y}H352A15 15 0 0 1 352 ${138 + y}H286A15 15 0 0 1 286 ${108 + y}Z" fill="${L.engine}"/>`;
      }
    } else if (kind === 'prop') {
      wings = `<path d="M190 60H340L328 69H202Z" fill="#c4d3e0"/>`;
      engines = `<path d="M236 44H322A4 4 0 0 1 326 48V62H232V48A4 4 0 0 1 236 44Z" fill="${L.engine}" stroke="#7c9bba" stroke-width="1"/>` +
                `<ellipse cx="229" cy="53" rx="5" ry="34" fill="#9fb3c6" opacity="0.85"/>`;
      extraTail = `<rect x="52" y="20" width="76" height="9" rx="3" fill="${L.tail}"/>`;
    } else if (kind === 'biz') {
      wings = `<path d="M262 98L344 142H380L336 98Z" fill="#c4d3e0"/>`;
      engines = `<path d="M128 58H198A9 9 0 0 1 198 76H128Z" fill="${L.engine}"/>`;
      extraTail = `<rect x="86" y="20" width="62" height="8" rx="3" fill="${L.tail}"/>`;
    }

    return `<svg viewBox="0 0 520 160" aria-hidden="true">
      <defs>
        <clipPath id="${cf}"><path d="${fin}"/></clipPath>
        <clipPath id="${cb}"><path d="${body}"/></clipPath>
      </defs>
      <path d="${fin}" fill="${L.tail}"/>
      <g clip-path="url(#${cf})">${pat}</g>
      ${extraTail}
      ${hump}
      <path d="${body}" fill="#ffffff"/>
      <g clip-path="url(#${cb})">${deco}</g>
      ${cockpit}
      ${windows}
      ${wings}
      ${engines}
    </svg>`;
  }

  // Buchstaben-Wirbel wie bei einer Fallblatt-Tafel (nur bei Änderung)
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function setText(el, text, scramble = true) {
    if (el.dataset.t === text) return;
    el.dataset.t = text;
    clearInterval(el._iv);
    if (!scramble || reduceMotion || !text) {
      el.textContent = text;
      return;
    }
    let i = 0;
    const steps = 10;
    el._iv = setInterval(() => {
      i++;
      const settled = Math.floor((text.length * i) / steps);
      let out = '';
      for (let k = 0; k < text.length; k++) {
        const ch = text[k];
        out += k < settled || !/[A-Z0-9ÄÖÜ]/.test(ch) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (i >= steps) {
        clearInterval(el._iv);
        el.textContent = text;
      }
    }, 45);
  }

  // ------------------------------------------------------------------ Bühne skalieren
  const stage = $('#stage');
  function fit() {
    stage.style.setProperty('--s', Math.min(innerWidth / 1920, innerHeight / 1080));
  }
  addEventListener('resize', fit);
  fit();

  // ------------------------------------------------------------------ Navigation + Wischen
  const nav = $('#nav');
  VIEWS.forEach((v) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.view = v;
    b.textContent = t('view.' + v);
    b.addEventListener('click', () => requestView(v));
    nav.appendChild(b);
  });

  let navTimer;
  function showNav() {
    document.body.classList.add('nav-on');
    clearTimeout(navTimer);
    navTimer = setTimeout(() => document.body.classList.remove('nav-on'), 7000);
  }
  showNav();

  let sx = 0, sy = 0, st = 0;
  addEventListener('pointerdown', (e) => {
    sx = e.clientX; sy = e.clientY; st = Date.now();
    S.pauseUntil = Date.now() + 90000;
    S.wakeUntil = Date.now() + 120000;
    showNav();
  });
  addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!$('#settings').hidden) return;
    if (Date.now() - st < 700 && Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.8) {
      const i = VIEWS.indexOf(S.view);
      requestView(VIEWS[(i + (dx < 0 ? 1 : VIEWS.length - 1)) % VIEWS.length]);
    }
  });

  function requestView(v) {
    if (!VIEWS.includes(v)) return;
    if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify({ type: 'setView', view: v }));
    setView(v);
  }

  function setView(v) {
    const before = S.view;
    S.view = v;
    document.body.dataset.view = v;
    document.body.dataset.scene = SCENE[v];
    ['sky', 'runway', 'radar', 'board', 'stats', 'clock'].forEach((name) => $('#v-' + name).classList.toggle('on', name === SCENE[v]));
    nav.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
    if (before !== v && SCENE[before] === 'sky' && SCENE[v] === 'sky') {
      resetPlanes(); // Tracken / Poster / Duo zeigen unterschiedlich viele Flugzeuge
      renderSkyPanel();
      syncSkyPlanes();
    }
    S.rotAt = Date.now();
    updateHeader();
    if (v === 'stats') renderStats();
    if (v === 'clock') renderClock();
  }

  // ------------------------------------------------------------------ Kopfzeile, Uhr, Tageszeit
  function updateHeader() {
    const place = (S.config.name || '').trim();
    const km = `${S.config.radiusKm} km`;
    const [title, sub] = {
      track: [t('view.track'), `${place} · ${km}`],
      poster: [t('view.poster'), `${place} · ${km}`],
      duo: [t('view.duo'), `${place} · ${km}`],
      runway: [t('view.runway'), S.airport ? `${S.airport.icao} · ${S.airport.name}` : place],
      radar: [t('view.radar'), `${place} · ${km}`],
      board: [t('title.board'), `${place} · ${km}`],
      stats: [t('view.stats'), place],
      clock: [t('view.clock'), place],
    }[S.view];
    $('#where-title').textContent = title;
    $('#where-place').textContent = sub;

    const state = S.status === 'live' ? (S.demo ? 'demo' : 'live') : S.status;
    const label = t('status.' + state);
    $('#status').dataset.state = state;
    $('#status-text').textContent = label;
  }

  // Tageszeit nach Sonnenauf- und -untergang am Standort (Wetterdaten), sonst nach fester Uhrzeit
  function timeOfDay(now, fallbackHour) {
    const w = S.weather;
    if (w && w.sunrise && w.sunset) {
      const mins = (s) => Number(s.slice(11, 13)) * 60 + Number(s.slice(14, 16));
      const sr = mins(w.sunrise), ss = mins(w.sunset);
      const here = Math.floor((((now.getTime() + (w.utcOffset || 0) * 1000) % 86400000) + 86400000) % 86400000 / 60000);
      if (here >= sr + 45 && here <= ss - 45) return 'day';
      if (here >= sr - 20 && here <= ss + 20) return 'dusk';
      return 'night';
    }
    return fallbackHour >= 21 || fallbackHour < 5 ? 'night' : fallbackHour < 8 || fallbackHour >= 18 ? 'dusk' : 'day';
  }

  function tick() {
    const now = new Date();
    let tz = S.config.timezone;
    let fmt;
    try {
      fmt = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz });
    } catch (_) {
      fmt = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    }
    $('#clock').textContent = fmt.format(now);
    const [h, mi] = fmt.format(now).split(':').map(Number);
    let tod = timeOfDay(now, h);
    const pref = S.config.theme || 'auto';
    if (pref === 'dark') tod = 'night';
    else if (pref === 'light' && tod !== 'day') tod = 'day';
    const changed = document.body.dataset.tod !== tod;
    document.body.dataset.tod = tod;
    document.body.dataset.theme = tod === 'night' ? 'dark' : 'light';
    if (changed) updateWeather(); // Sonne ↔ Mond
    S.localHour = h;
    S.localMin = mi;
    S.localTime = fmt.format(now);
    housekeeping(now);
  }
  setInterval(tick, 1000);
  tick();

  // ------------------------------------------------------------------ Wetter (Kopfzeile)
  const WX_TEXT = (c) => {
    const k = c === 0 ? 'clear' : c === 1 ? 'mostly' : c === 2 ? 'partly' : c === 3 ? 'overcast' :
      c === 45 || c === 48 ? 'fog' : c >= 51 && c <= 57 ? 'drizzle' : c >= 61 && c <= 65 ? 'rain' : c === 66 || c === 67 ? 'freezing' :
      c >= 71 && c <= 77 ? 'snow' : c >= 80 && c <= 82 ? 'showers' : c === 85 || c === 86 ? 'snowshowers' : c >= 95 ? 'storm' : '';
    return k ? t('wx.' + k) : '';
  };
  const WX_KIND = (c) =>
    c === 0 || c === 1 ? 'clear' : c === 2 ? 'partly' : c === 3 ? 'cloud' : c === 45 || c === 48 ? 'fog' :
    (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : 'cloud';
  const ICON_ATTR = 'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  const CLOUD_P = 'M14 34h20a8 8 0 0 0 1-15.9A11 11 0 0 0 14 20a7 7 0 0 0 0 14z';
  function wxIcon(kind, night) {
    switch (kind) {
      case 'clear':
        return night
          ? `<svg ${ICON_ATTR}><path d="M32 8a16 16 0 1 0 8 29A14 14 0 0 1 32 8z"/></svg>`
          : `<svg ${ICON_ATTR}><circle cx="24" cy="24" r="8"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M10.6 37.4l3.5-3.5M33.9 14.1l3.5-3.5"/></svg>`;
      case 'partly':
        return `<svg ${ICON_ATTR}><circle cx="18" cy="16" r="6"/><path d="M18 5v3M6 16h3M9.5 7.5l2 2M26.5 7.5l-2 2"/><path d="M16 38h18a7 7 0 0 0 1-13.9A10 10 0 0 0 16 26a6 6 0 0 0 0 12z"/></svg>`;
      case 'fog':
        return `<svg ${ICON_ATTR}><path d="M14 24h20a7 7 0 0 0 1-13.9A10 10 0 0 0 14 12a6 6 0 0 0 0 12z"/><path d="M8 31h32M12 38h24"/></svg>`;
      case 'rain':
        return `<svg ${ICON_ATTR}><path d="${CLOUD_P}" transform="translate(0 -4)"/><path d="M16 34l-2 6M25 34l-2 6M34 34l-2 6"/></svg>`;
      case 'snow':
        return `<svg ${ICON_ATTR}><path d="${CLOUD_P}" transform="translate(0 -6)"/><path d="M16 36v.1M24 40v.1M32 36v.1M20 44v.1M28 44v.1" stroke-width="4"/></svg>`;
      case 'storm':
        return `<svg ${ICON_ATTR}><path d="${CLOUD_P}" transform="translate(0 -6)"/><path d="M25 30l-6 9h8l-5 8"/></svg>`;
      default:
        return `<svg ${ICON_ATTR}><path d="${CLOUD_P}" transform="translate(0 2)"/></svg>`;
    }
  }
  function updateWeather() {
    const el = $('#weather');
    const w = S.weather;
    if (!w || typeof w.tempC !== 'number' || w.code == null) {
      el.hidden = true;
      document.body.dataset.wx = '';
      return;
    }
    const kind = WX_KIND(w.code);
    const night = document.body.dataset.tod === 'night';
    el.hidden = false;
    el.innerHTML = `${wxIcon(kind, night)}<div class="wx"><b>${nf(w.tempC)}°</b><small>${esc(WX_TEXT(w.code))} · ${nf(w.windKmh)} km/h ${w.windDir != null ? dirName(w.windDir) : ''}</small></div>`;
    document.body.dataset.wx = kind === 'rain' || kind === 'storm' ? 'rain' : kind === 'snow' ? 'snow' : '';
  }

  // ------------------------------------------------------------------ Ansicht Himmel
  const skyLayer = $('#sky-planes');
  const skyPanel = $('#sky-panel');
  const planes = new Map(); // id -> { el, slot, dir, x, y, w, speed, waiting }
  const SLOT = [
    { w: 720, y: 290, speed: 0.0045, tagSize: 34 },
    { w: 340, y: 120, speed: 0.0075, tagSize: 30 },
  ];

  function routeHTML(f, size) {
    const parts = routeParts(f);
    if (!parts) return `<div class="route" style="font-size:${size}px">${esc(f.typeName || f.callsign || t('flight.unknown'))}</div>`;
    return `<div class="route" style="font-size:${size}px"><span>${esc(parts[0])}</span>${ARROW}<span>${esc(parts[1])}</span></div>`;
  }

  function compassHTML(f, label) {
    const rot = f.track != null ? Math.round(f.track) : 0;
    return `<div class="compass"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring" cx="50" cy="50" r="44"/><text class="n" x="50" y="-6">N</text><path class="needle" style="transform:rotate(${rot}deg)" d="M50 16L61 60L50 51L39 60Z"/><circle class="dot" cx="50" cy="50" r="4"/></svg><span>${esc(label)}</span></div>`;
  }

  function emptySky() {
    const waiting = S.status === 'live' ? t('sky.quiet') : t('sky.waiting');
    const sub = S.status === 'live' ? t('sky.none', { r: S.config.radiusKm }) : t('sky.soon');
    return `<div class="empty-title">${waiting}</div><div class="empty-sub">${sub}</div>`;
  }

  function renderSkyPanel() {
    const f = S.flights[0];
    if (!f) {
      skyPanel.innerHTML = emptySky();
      return;
    }
    const parts = routeParts(f);
    if (S.view === 'duo') {
      const rows = S.flights.slice(0, 2).map((g, i) => {
        const gp = routeParts(g);
        const len = gp ? gp[0].length + gp[1].length + 4 : (g.typeName || g.callsign || '').length;
        const size = i === 0 ? (len <= 24 ? 110 : len <= 32 ? 88 : 70) : 62;
        const meta = [g.airline, g.callsign, g.typeName, fmtAlt(g.altM)].filter(Boolean).join(' · ');
        return `<div class="duo-row r${i + 1}"><span class="no">${i + 1}</span><div>${routeHTML(g, size)}<div class="dmeta">${esc(meta)}</div></div></div>`;
      });
      skyPanel.innerHTML = rows.join('') + compassHTML(f, f.callsign || f.id);
      fitAll(skyPanel, '.route', 44);
      return;
    }
    // Flug Tracken + Poster: Flugzeugtyp als Titel
    const title = (f.typeName || f.callsign || t('flight.unknown')).toUpperCase();
    const size = title.length <= 14 ? 170 : title.length <= 20 ? 140 : title.length <= 28 ? 108 : 84;
    const meta = [f.airline, f.reg || f.callsign, parts ? `${iataOf(f.origin)} → ${iataOf(f.destination)}` : null].filter(Boolean).join(' · ');
    const sub = [t('sky.high', { alt: nf(f.altM) }), f.speedKmh != null ? `${nf(f.speedKmh)} km/h` : null, `${nf(f.distKm, 1)} km ${dirName(f.bearing)}`].filter(Boolean).join(' · ');
    skyPanel.innerHTML =
      `<div class="tp-meta">${esc(meta)}</div><div class="tp-title" style="font-size:${size}px">${esc(title)}</div><div class="tp-sub">${esc(sub)}</div>` +
      compassHTML(f, f.reg || f.callsign || '');
    fitAll(skyPanel, '.tp-title', 60);
  }

  function resetPlanes() {
    for (const p of planes.values()) p.el.remove();
    planes.clear();
  }

  function syncSkyPlanes() {
    const want = S.flights.slice(0, S.view === 'duo' ? 2 : 1);
    for (const [id, p] of planes) {
      if (!want.some((f) => f.id === id)) {
        p.el.style.opacity = 0;
        setTimeout(() => p.el.remove(), 1000);
        planes.delete(id);
      }
    }
    want.forEach((f, i) => {
      let p = planes.get(f.id);
      if (!p || p.slot !== i) {
        if (p) p.el.remove();
        const slot = SLOT[i];
        const dir = f.track != null && f.track > 180 ? -1 : 1;
        const el = document.createElement('div');
        el.className = 'plane' + (i === 1 ? ' s1' : '');
        el.style.setProperty('--dir', dir);
        el.style.opacity = 0;
        el.innerHTML = `<div class="flip"><div class="bob">${planeSVG(f)}</div></div><div class="tag"></div>`;
        skyLayer.appendChild(el);
        const x = S.view === 'poster' ? 0.5 : dir > 0 ? 0.12 + Math.random() * 0.1 : 0.88 - Math.random() * 0.1;
        p = { el, slot: i, dir, w: slot.w, y: slot.y, speed: slot.speed, x, waiting: false };
        planes.set(f.id, p);
        requestAnimationFrame(() => (el.style.opacity = 1));
      }
      $('.tag', p.el).textContent = `${i + 1} · ${f.callsign || f.id}`;
    });
  }

  function animateSky(dt) {
    for (const p of planes.values()) {
      if (S.view === 'poster') {
        p.x = 0.5; // Poster: das Flugzeug bleibt ruhig in der Mitte
      } else {
        if (p.waiting) continue;
        p.x += p.dir * p.speed * dt;
        const end = p.slot === 0 ? (p.dir > 0 ? 0.62 : 0.38) : p.dir > 0 ? 0.9 : 0.1;
        if ((p.dir > 0 && p.x > end) || (p.dir < 0 && p.x < end)) {
          p.waiting = true;
          p.el.style.opacity = 0;
          setTimeout(() => {
            p.x = p.dir > 0 ? 0.1 + Math.random() * 0.06 : 0.9 - Math.random() * 0.06;
            p.waiting = false;
            p.el.style.opacity = 1;
          }, 1100);
        }
      }
      p.el.style.transform = `translate3d(${Math.round(p.x * 1920 - p.w / 2)}px, ${p.y}px, 0)`;
    }
  }

  // ------------------------------------------------------------------ Ansicht Radar
  const NS = 'http://www.w3.org/2000/svg';
  const CX = 520, CY = 565, RR = 430;
  const PLANE_PATH = 'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z';
  const radarPlanes = $('#radar-planes');
  const radarTrails = $('#radar-trails');
  const rtrack = new Map(); // id -> { g, rot, call, sub, trail, disp:{x,y}, hist:[], lastHist }

  function svgEl(name, attrs = {}, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function buildRadarGrid() {
    const g = $('#radar-grid');
    g.textContent = '';
    svgEl('line', { class: 'axis', x1: CX - RR, y1: CY, x2: CX + RR, y2: CY }, g);
    svgEl('line', { class: 'axis', x1: CX, y1: CY - RR, x2: CX, y2: CY + RR }, g);
    [0.25, 0.5, 0.75, 1].forEach((f) => {
      svgEl('circle', { class: 'ring', cx: CX, cy: CY, r: RR * f }, g);
      const t = svgEl('text', { class: 'rlabel', x: CX + 8 + RR * f * 0.7071, y: CY - RR * f * 0.7071 - 6 }, g);
      t.textContent = `${Math.round(S.config.radiusKm * f)} km`;
    });
    [[t('dir.0'), 0, -1], [t('dir.2'), 1, 0], [t('dir.4'), 0, 1], [t('dir.6'), -1, 0]].forEach(([l, dx, dy]) => {
      const t = svgEl('text', { class: 'cardinal', x: CX + dx * (RR + 34), y: CY + dy * (RR + 34) }, g);
      t.textContent = l;
    });
    svgEl('circle', { class: 'home', cx: CX, cy: CY, r: 9 }, g);
    svgEl('circle', { cx: CX, cy: CY, r: 3, fill: '#ffb547' }, g);
  }

  function kmOffset(lat, lon) {
    const c = S.config;
    return { x: (lon - c.lon) * 111.32 * Math.cos((c.lat * Math.PI) / 180), y: (lat - c.lat) * 110.574 };
  }

  function syncRadar() {
    const ids = new Set(S.flights.map((f) => f.id));
    for (const [id, t] of rtrack) {
      if (!ids.has(id)) {
        t.g.remove();
        t.trail.remove();
        rtrack.delete(id);
      }
    }
    S.flights.forEach((f) => {
      let t = rtrack.get(f.id);
      if (!t) {
        const g = svgEl('g', { 'data-id': f.id }, radarPlanes);
        svgEl('circle', { class: 'pulse', cx: 0, cy: 0, r: 34 }, g);
        const rot = svgEl('g', {}, g);
        svgEl('path', { class: 'acft', d: PLANE_PATH, transform: 'translate(-20.4 -20.4) scale(1.7)' }, rot);
        svgEl('circle', { cx: 0, cy: 0, r: 44, fill: 'transparent' }, g); // größere Touch-Fläche
        const call = svgEl('text', { class: 'tcall', x: 34, y: -4 }, g);
        const sub = svgEl('text', { class: 'tsub', x: 34, y: 22 }, g);
        const trail = svgEl('polyline', { class: 'trail' }, radarTrails);
        g.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          selectFlight(f.id);
        });
        t = { g, rot, call, sub, trail, disp: null, hist: [], lastHist: 0 };
        rtrack.set(f.id, t);
      }
      t.call.textContent = f.callsign || f.id;
      t.sub.textContent = fmtAlt(f.altM);
    });
    applySelection();
  }

  function selectedId() {
    if (S.selectedId && S.flights.some((f) => f.id === S.selectedId)) return S.selectedId;
    return S.flights[0] ? S.flights[0].id : null;
  }
  function selectFlight(id) {
    S.selectedId = id;
    applySelection();
  }
  function applySelection() {
    const sel = selectedId();
    for (const [id, t] of rtrack) t.g.classList.toggle('sel', id === sel);
    document.querySelectorAll('.rl-row').forEach((r) => r.classList.toggle('sel', r.dataset.id === sel));
  }

  function renderRadarList() {
    const el = $('#radar-list');
    const rows = S.flights.slice(0, 6);
    let html = `<h2>${esc(t('radar.title'))}<span>${S.flights.length}</span></h2>`;
    if (!rows.length) {
      html += `<div class="none">${esc(S.status === 'live' ? t('radar.none', { r: S.config.radiusKm }) : t('wait.data'))}</div>`;
    }
    rows.forEach((f, i) => {
      const parts = routeParts(f);
      const line2 = parts ? `${parts[0]} → ${parts[1]}` : f.typeName || '';
      html += `<div class="rl-row" data-id="${esc(f.id)}"><span class="rl-rank">${i + 1}</span>
        <div class="rl-main"><div><b>${esc(f.callsign || f.id)}</b>${f.airline ? `<em>${esc(f.airline)}</em>` : ''}</div><div>${esc(line2)}</div></div>
        <div class="rl-num">${esc(fmtAlt(f.altM))}<br><span>${esc(fmtKm(f.distKm))} ${dirName(f.bearing)}</span></div></div>`;
    });
    el.innerHTML = html;
    el.querySelectorAll('.rl-row').forEach((r) => r.addEventListener('pointerdown', (e) => { e.stopPropagation(); selectFlight(r.dataset.id); }));
    applySelection();
  }

  function animateRadar(dt, now) {
    const age = Math.min(30, (now - S.fixAt) / 1000);
    const k = 1 - Math.exp(-dt / 0.5);
    const scale = RR / S.config.radiusKm;
    S.flights.forEach((f) => {
      const t = rtrack.get(f.id);
      if (!t) return;
      const p = kmOffset(f.lat, f.lon);
      if (f.speedKmh != null && f.track != null) {
        const d = (f.speedKmh * age) / 3600;
        p.x += d * Math.sin((f.track * Math.PI) / 180);
        p.y += d * Math.cos((f.track * Math.PI) / 180);
      }
      if (!t.disp) t.disp = { x: p.x, y: p.y };
      t.disp.x += (p.x - t.disp.x) * k;
      t.disp.y += (p.y - t.disp.y) * k;
      const px = CX + t.disp.x * scale;
      const py = CY - t.disp.y * scale;
      t.g.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`);
      t.rot.setAttribute('transform', `rotate(${f.track != null ? f.track : 0})`);
      let pts;
      if (f.trail && f.trail.length > 1) {
        pts = f.trail.map(([la, lo]) => { const q = kmOffset(la, lo); return `${(CX + q.x * scale).toFixed(1)},${(CY - q.y * scale).toFixed(1)}`; });
      } else {
        if (now - t.lastHist > 5000) {
          t.hist.push([t.disp.x, t.disp.y]);
          if (t.hist.length > 12) t.hist.shift();
          t.lastHist = now;
        }
        pts = t.hist.map(([x, y]) => `${(CX + x * scale).toFixed(1)},${(CY - y * scale).toFixed(1)}`);
      }
      t.trail.setAttribute('points', pts.concat(`${px.toFixed(1)},${py.toFixed(1)}`).join(' '));
    });
  }

  // ------------------------------------------------------------------ Ansicht Startbahn
  const rwRoot = $('#v-runway');
  const rwAir = $('#rw-air');
  const rwRows = $('#rw-rows');
  const rwEls = new Map(); // id -> Flugzeug-Element
  const rwRowEls = new Map(); // id -> Tabellenzeile
  const RW_CX = 960, RW_KM_PX = 100, RW_ROW_MAX = 4;
  const RW_COLOR = { takeoff: '#c8102e', 'taxi-out': '#2d6a4a', 'taxi-in': '#2d6a4a', departed: '#e3ac2c', approach: '#2a5aa0', landed: '#2a5aa0' };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  $('#rw-foot').innerHTML = '';

  function renderRunway() {
    const ap = S.airport;
    const list = S.rw || [];
    rwRoot.classList.toggle('noap', !ap);
    const empty = $('#rw-empty');
    if (!ap) {
      empty.innerHTML = S.status === 'live' ? `${esc(t('rw.noap'))}<br><small>${esc(t('rw.noap.sub'))}</small>` : esc(t('wait.data'));
    } else {
      empty.textContent = list.length ? '' : S.status === 'live' ? t('rw.quiet', { name: ap.name }) : t('wait.data');
    }

    // Flugzeuge auf der Bahn, am Rollweg und in der Luft
    const ids = new Set(list.map((f) => f.id));
    for (const [id, el] of rwEls) {
      if (!ids.has(id)) {
        el.style.opacity = 0;
        setTimeout(() => el.remove(), 700);
        rwEls.delete(id);
      }
    }
    let taxiN = 0;
    const taxiTotal = list.filter((f) => f.status === 'taxi-out' || f.status === 'taxi-in').length;
    list.forEach((f) => {
      const air = f.status === 'departed' || f.status === 'approach';
      const roll = f.status === 'takeoff' || f.status === 'landed';
      let el = rwEls.get(f.id);
      const fresh = !el;
      if (fresh) {
        el = document.createElement('div');
        el.innerHTML = `<div class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PLANE_PATH}" transform="rotate(90 12 12)"/></svg></div><span class="lab"></span>`;
        rwAir.appendChild(el);
        rwEls.set(f.id, el);
      }
      el.className = 'rw-plane ' + (air || roll ? 'air' : 'gnd');
      $('path', el).setAttribute('fill', RW_COLOR[f.status]);
      let x, y, face = 1, pitch = 0;
      if (air || roll) {
        x = RW_CX + clamp(f.along, -9, 9) * RW_KM_PX - 38;
        const frac = air ? clamp(f.altM / 2000, 0, 1) : 0;
        y = air ? 302 - 38 - frac * 130 + 30 : 408 - 38;
        const rel = f.track != null ? Math.cos(((f.track - S.airport.rwy) * Math.PI) / 180) : 1;
        face = rel >= 0 ? 1 : -1;
        pitch = f.status === 'departed' ? -16 : f.status === 'approach' ? 12 : 0;
      } else {
        x = Math.round(RW_CX - ((taxiTotal - 1) * 220) / 2 + taxiN * 220) - 38;
        y = 494;
        taxiN++;
      }
      $('.lab', el).textContent = air ? `${nf(f.altM)} m ${f.status === 'departed' ? '↗' : '↘'}` : f.callsign || f.id;
      const ic = $('.ic', el);
      if (fresh) el.style.transition = ic.style.transition = 'none';
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      ic.style.transform = `scaleX(${face}) rotate(${pitch}deg)`; // nur das Symbol kippt, die Beschriftung bleibt gerade
      el.style.opacity = 1;
      if (fresh) {
        void el.offsetWidth;
        el.style.transition = ic.style.transition = '';
      }
    });

    const busy = list.some((f) => f.status === 'takeoff' || f.status === 'landed' || (f.status === 'approach' && f.altM < 120 && Math.abs(f.along) < 2.5));
    $('#rw-strip').classList.toggle('busy', busy);
    $('#rw-state').textContent = busy ? t('rw.busy') : t('rw.free');
    $('#rw-taxi-label').style.display = taxiTotal ? '' : 'none';

    // Tabelle
    const rows = list.slice(0, RW_ROW_MAX);
    const keep = new Set(rows.map((f) => f.id));
    for (const [id, r] of rwRowEls) if (!keep.has(id)) { r.remove(); rwRowEls.delete(id); }
    rows.forEach((f, i) => {
      let row = rwRowEls.get(f.id);
      if (!row) {
        row = document.createElement('div');
        row.className = 'rw-row';
        row.innerHTML = `<div class="rw-chip"></div><div class="rw-c"><b></b><small></small></div><div class="rw-c to"><b></b><small></small></div><div class="rw-c r"><b></b><small></small></div>`;
        rwRowEls.set(f.id, row);
      }
      if (rwRows.children[i] !== row) rwRows.insertBefore(row, rwRows.children[i] || null);
      const chip = $('.rw-chip', row);
      chip.className = 'rw-chip ' + f.status;
      chip.textContent = t('rw.' + f.status);
      const cells = row.querySelectorAll('.rw-c');
      const set = (cell, b, small) => { $('b', cell).textContent = b; $('small', cell).textContent = small; };
      set(cells[0], f.flightNo || f.callsign || f.id, [f.callsign, f.reg, f.typeCode].filter((v, k, a) => v && (k !== 0 || v !== (f.flightNo || f.callsign)) ).join(' · ') || ' ');
      const arriving = f.status === 'approach' || f.status === 'landed' || f.status === 'taxi-in';
      const o = f.origin, d = f.destination;
      if (!o && !d) set(cells[1], t('rw.routeUnknown'), ' ');
      else if (arriving) set(cells[1], t('rw.from', { c: cityOf(o) || '–' }), d ? t('rw.toLow', { c: iataOf(d) }) : ' ');
      else set(cells[1], t('rw.to', { c: cityOf(d) || '–' }), o ? t('rw.fromLow', { c: iataOf(o) }) : ' ');
      const ground = f.status === 'takeoff' || f.status === 'landed' || f.status === 'taxi-in' || f.status === 'taxi-out';
      const trend = ground ? t('rw.ground') : f.vsMs > 1.5 ? t('rw.climb') : f.vsMs < -1.5 ? t('rw.sink') : '';
      set(cells[2], `${nf(f.speedKmh || 0)} km/h${trend}`, t('rw.fromField', { d: nf(f.distKm, 1) }));
      fitAll(row, '.rw-c b', 24);
      fitAll(row, '.rw-c small', 16);
    });

    // Fußzeile: Legende + Zusammenfassung
    const foot = $('#rw-foot');
    if (!ap) {
      foot.innerHTML = '';
    } else {
      const n = (...st) => list.filter((f) => st.includes(f.status)).length;
      const parts = [ap.icao, t('rw.f.away', { d: nf(ap.distKm) }), t('rw.f.pre', { n: n('takeoff', 'taxi-out') }), t('rw.f.gone', { n: n('departed') })];
      if (n('approach')) parts.push(t('rw.f.app', { n: n('approach') }));
      if (ap.ops) parts.unshift(t('rw.f.ops', { r: ap.ops }));
      if (S.stats) parts.push(t('rw.f.today', { d: S.stats.today.dep, a: S.stats.today.arr }));
      foot.innerHTML = `<div class="rw-legend"><span><i style="background:#c8102e"></i>${esc(t('rw.l.take'))}</span><span><i style="background:#2d6a4a"></i>${esc(t('rw.l.taxi'))}</span><span><i style="background:#e3ac2c"></i>${esc(t('rw.l.dep'))}</span><span><i style="background:#2a5aa0"></i>${esc(t('rw.l.app'))}</span></div><div>${esc(parts.join(' · '))}</div>`;
    }
  }

  // ------------------------------------------------------------------ Ansicht Anzeigetafel
  const boardRows = $('#board-rows');
  const boardEmpty = $('#board-empty');
  const BOARD_MAX = 8;

  function makeRow(f) {
    const row = document.createElement('div');
    row.className = 'brow';
    row.dataset.id = f.id;
    row.innerHTML = `<span class="c-call"></span><span class="c-air"></span>
      <span class="c-route"><span class="ra"></span>${ARROW}<span class="rb"></span></span>
      <span class="c-type"></span><span class="c-alt"></span><span class="c-dist"></span>`;
    return row;
  }

  function setBoardRoute(row) {
    const parts = routeParts(row._f, row._iata);
    const ra = $('.ra', row), rb = $('.rb', row), arrow = $('svg', row);
    if (parts) {
      ra.classList.remove('dim');
      setText(ra, parts[0].toUpperCase());
      setText(rb, parts[1].toUpperCase());
      arrow.style.display = '';
    } else {
      ra.classList.add('dim');
      setText(ra, t('rw.routeUnknown'), false);
      setText(rb, '', false);
      arrow.style.display = 'none';
    }
  }

  // passt jede Zelle in ihre Spalte; reicht Verkleinern bei der Route nicht, werden Flughafen-Kürzel gezeigt
  function fitBoard() {
    boardRows.querySelectorAll('.brow').forEach((row) => {
      fitText($('.c-air', row), 22);
      fitText($('.c-type', row), 24);
      fitText($('.c-alt', row), 24);
      fitText($('.c-dist', row), 24);
      const route = $('.c-route', row);
      if (!fitText(route, 34) && !row._iata && row._f) {
        row._iata = true;
        setBoardRoute(row);
        setTimeout(() => fitText(route, 34), 600);
      }
    });
  }
  let fitTimer;

  function renderBoard() {
    const list = S.flights.slice(0, BOARD_MAX);
    const present = new Map();
    boardRows.querySelectorAll('.brow').forEach((r) => present.set(r.dataset.id, r));
    const keep = new Set(list.map((f) => f.id));
    for (const [id, r] of present) if (!keep.has(id)) { r.remove(); present.delete(id); }

    list.forEach((f, i) => {
      let row = present.get(f.id);
      if (!row) {
        row = makeRow(f);
        present.set(f.id, row);
      }
      if (boardRows.children[i] !== row) boardRows.insertBefore(row, boardRows.children[i] || null);
      row._f = f;
      setText($('.c-call', row), (f.callsign || f.id).toUpperCase());
      setText($('.c-air', row), (f.airline || '–').replace(/\s+(GmbH|AG|Ltd\.?|Limited|Inc\.?|S\.A\.|SE|PLC|LLC|B\.V\.)$/i, '').toUpperCase());
      setBoardRoute(row);
      setText($('.c-type', row), (f.typeName || '–').toUpperCase());
      $('.c-alt', row).textContent = fmtAlt(f.altM);
      $('.c-dist', row).innerHTML = `${esc(nf(f.distKm, 1))}<small>km ${dirName(f.bearing)}</small>`;
    });

    fitBoard();
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitBoard, 650); // nach dem Buchstaben-Wirbel noch einmal prüfen

    boardEmpty.textContent = list.length ? '' : S.status === 'live' ? t('radar.none', { r: S.config.radiusKm }) : t('wait.data');
  }


  // ------------------------------------------------------------------ Statistik, Uhr, Spotter, Auto-Wechsel, Nachtmodus
  const hhmm = (ms) => new Date(ms).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: S.config.timezone || undefined });

  const T = (k, v) => I18N.translate(LANG, k, v); // in renderStats überdeckt die Variable t die Funktion t
  function renderStats() {
    const el = $('#stats-body');
    const st = S.stats;
    if (!st) { el.innerHTML = `<div class="sx-spec"><div class="none">${esc(T('st.empty'))}</div></div>`; return; }
    const t = st.today;
    const rec = (r, val, unit) => (r ? `${esc(r.callsign)}${r.airline ? ' · ' + esc(r.airline) : ''}` : '–');
    const tile = (label, big, unit, sub) => `<div class="sx-tile"><small>${label}</small><b>${big}${unit ? `<i>${unit}</i>` : ''}</b><span>${sub || '&nbsp;'}</span></div>`;
    const maxH = Math.max(1, ...t.hours);
    const nowH = S.localHour;
    let hb = '';
    t.hours.forEach((n, i) => {
      const h = Math.round((n / maxH) * 200);
      hb += `<rect class="sx-bar${i === nowH ? ' now' : ''}" x="${i * 33 + 4}" y="${215 - h}" width="25" height="${Math.max(h, n ? 3 : 1)}"/>`;
      if (i % 3 === 0) hb += `<text class="sx-lab" x="${i * 33 + 16}" y="245">${i}</text>`;
    });
    const maxW = Math.max(1, ...st.week.map((d) => d.n));
    let wb = '';
    st.week.forEach((d, i) => {
      const h = Math.round((d.n / maxW) * 170);
      wb += `<rect class="sx-bar${d.today ? ' now' : ''}" x="${i * 58 + 8}" y="${195 - h}" width="44" height="${Math.max(h, d.n ? 3 : 1)}"/><text class="sx-val" x="${i * 58 + 30}" y="${188 - h}">${d.n}</text><text class="sx-lab" x="${i * 58 + 30}" y="235">${esc(new Date(d.date + 'T12:00:00').toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', ''))}</text>`;
    });
    const maxA = Math.max(1, ...t.airlines.map((a) => a.count));
    const air = t.airlines.length
      ? t.airlines.map((a) => `<div class="sx-air"><span>${esc(a.name)}</span><em>${a.count}</em><div class="t"><i style="width:${Math.round((a.count / maxA) * 100)}%"></i></div></div>`).join('')
      : `<div class="none" style="font-size:28px;opacity:.7">${esc(T('st.nodata'))}</div>`;
    const spec = t.specials.length
      ? '<ul>' + t.specials.map((x) => `<li><time>${hhmm(x.at)}</time><div>${esc(spotTitle(x))}<small>${esc([x.callsign, x.typeName].filter(Boolean).join(' · '))}</small></div></li>`).join('') + '</ul>'
      : `<div class="none">${esc(T('st.none'))}</div>`;
    const topType = t.types[0];
    el.innerHTML = `
      <div class="sx-tiles">
        ${tile(esc(T('st.today')), nf(t.n), '', topType ? esc(T('st.top', { t: topType.name })) : '')}
        ${tile(esc(T('st.highest')), t.maxAlt ? nf(t.maxAlt.altM) : '–', t.maxAlt ? 'm' : '', t.maxAlt ? rec(t.maxAlt) : '')}
        ${tile(esc(T('st.fastest')), t.maxSpeed ? nf(t.maxSpeed.speedKmh) : '–', t.maxSpeed ? 'km/h' : '', t.maxSpeed ? rec(t.maxSpeed) : '')}
        ${tile(esc(T('st.nearest')), t.nearest ? nf(t.nearest.distKm, 1) : '–', t.nearest ? 'km' : '', t.nearest ? rec(t.nearest) : '')}
        ${tile(esc(T('st.farthest')), t.farthest ? nf(t.farthest.distKm, 1) : '–', t.farthest ? 'km' : '', t.farthest ? rec(t.farthest) : '')}
      </div>
      <div class="sx-row">
        <div class="sx-panel"><h3>${esc(T('st.perHour'))}</h3><svg viewBox="0 0 800 250">${hb}</svg></div>
        <div class="sx-panel"><h3>${esc(T('st.week'))}</h3><svg viewBox="0 0 420 250">${wb}</svg></div>
        <div class="sx-panel"><h3>${esc(T('st.airlines'))}</h3>${air}</div>
      </div>
      <div class="sx-spec">
        <div class="sx-panel"><h3>${esc(T('st.specials'))}</h3>${spec}</div>
        <div class="sx-panel"><h3>${esc(T('st.summary'))}</h3><div class="sx-kv">${esc(T('st.deps'))} <b>${t.dep}</b> · ${esc(T('st.arrs'))} <b>${t.arr}</b><br>${esc(T('st.types'))} <b>${st.typesKnown}</b><br>${esc(T('st.week7'))} <b>${nf(st.week.reduce((a, d) => a + d.n, 0))}</b></div></div>
      </div>`;
  }

  function renderClock() {
    $('#ck-time').textContent = S.localTime || '--:--';
    $('#ck-date').textContent = new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', timeZone: S.config.timezone || undefined });
    const w = S.weather;
    $('#ck-wx').textContent = w && typeof w.tempC === 'number' ? `${nf(w.tempC)}° · ${WX_TEXT(w.code)}` : '';
    $('#ck-sub').textContent = S.flights.length ? t('ck.count', { n: S.flights.length }) : t('ck.quiet');
  }

  // Spotter-Meldung: Text aus Art + Flugzeugdaten zusammensetzen (Sprache des Displays)
  function spotTitle(ev) {
    if (ev.kind === 'rare' && ev.rare) return t('sp.rare', { what: t('rare.' + ev.rare) });
    if (ev.kind === 'watch' && ev.callsign) return t('sp.watch', { c: ev.callsign });
    if (ev.kind === 'new' && ev.typeName) return t('sp.new', { t: ev.typeName });
    return ev.title || '';
  }
  function spotDetail(ev) {
    const meta = [ev.callsign, ev.airline, ev.typeName].filter(Boolean).join(' · ');
    if (ev.distKm == null) return ev.detail || meta;
    return `${meta} — ${nf(ev.distKm, 1)} km ${dirName(ev.bearing)}, ${nf(ev.altM)} m`;
  }
  // Spotter-Meldung
  let spotTimer;
  function showSpot(ev) {
    const el = $('#spot');
    el.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${PLANE_PATH}"/></svg><div><b>${esc(spotTitle(ev))}</b><small>${esc(spotDetail(ev))}</small></div>`;
    el.hidden = false;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(spotTimer);
    spotTimer = setTimeout(() => (el.hidden = true), 25000);
    fitText($('b', el), 30);
    // Zum Flugzeug springen
    S.focusId = ev.flightId;
    S.focusUntil = Date.now() + 120000;
    if (S.settings.rotate.on && $('#settings').hidden && SCENE[S.view] !== 'sky') setView('track');
  }

  function rotateStep() {
    const r = S.settings.rotate;
    if (!r.on || Date.now() < S.pauseUntil || !$('#settings').hidden) return;
    if (Date.now() - S.rotAt < r.seconds * 1000) return;
    let list = r.views.filter((v) => VIEWS.includes(v) && v !== 'clock');
    if (!S.flights.length) list = list.filter((v) => ['runway', 'stats'].includes(v));
    if (list.length < 1) return;
    const next = list[(list.indexOf(S.view) + 1) % list.length];
    S.rotAt = Date.now();
    if (next !== S.view) setView(next);
  }

  function inNight(h) {
    const { from, to } = S.settings.night;
    return from === to ? false : from < to ? h >= from && h < to : h >= from || h < to;
  }

  function housekeeping(now) {
    const t = now.getTime();
    // Look
    document.body.dataset.style = S.settings.style || 'default';
    // Einbrennschutz
    if (t - (S.shiftAt || 0) > 180000) {
      S.shiftAt = t;
      const on = S.settings.shift;
      stage.style.setProperty('--sx', on ? Math.round((Math.random() * 2 - 1) * 8) + 'px' : '0px');
      stage.style.setProperty('--sy', on ? Math.round((Math.random() * 2 - 1) * 8) + 'px' : '0px');
    }
    // Nachtmodus
    const n = S.settings.night;
    const night = n.mode !== 'off' && inNight(S.localHour);
    const awake = t < S.wakeUntil;
    let dim = 0;
    if (night) {
      if (n.mode === 'dim') dim = 0.55;
      else if (n.mode === 'clock') dim = 0.45;
      else if (n.mode === 'black') dim = awake ? 0.5 : 1;
    }
    $('#dim').style.opacity = dim;
    if (night && n.mode === 'clock' && !awake) {
      if (!S.flights.length && S.view !== 'clock') { S.beforeClock = S.view; setView('clock'); }
      else if (S.flights.length && S.view === 'clock') setView(S.beforeClock && S.beforeClock !== 'clock' ? S.beforeClock : 'track');
    } else if (S.view === 'clock' && S.beforeClock) {
      setView(S.beforeClock);
      S.beforeClock = null;
    }
    if (S.view === 'clock') renderClock();
    rotateStep();
    // Offline-Hinweis
    const stale = S.updatedAt && t - S.updatedAt > 60000 && S.status !== 'connecting';
    const bad = S.status === 'offline' || S.status === 'error' || stale;
    const off = $('#offline');
    {
      off.hidden = !bad;
      if (bad) off.textContent = S.status === 'offline' ? t('off.nas') : stale && S.status === 'live' ? t('off.stale') : t('off.src');
    }
    // Nächtlicher Neustart der Seite (hält den Pi stabil)
    if (S.localHour === 4 && S.localMin < 5) {
      try {
        const key = new Date().toDateString();
        if (localStorage.getItem('hm-reload') !== key) { localStorage.setItem('hm-reload', key); location.reload(); }
      } catch (_) {}
    }
  }

  // ------------------------------------------------------------------ Einstellungen (Zahnrad)
  const settings = $('#settings');
  const RADII = [10, 20, 30, 40, 60, 80, 100, 150, 200, 250];
  const THEMES = ['auto', 'light', 'dark'];
  let settingsTimer;

  function sendConfig(config) {
    if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify({ type: 'setConfig', config }));
  }

  function qrSVG(text) {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      const n = qr.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-label="${esc(t('s.qr'))}"><path d="${d}" fill="#000"/></svg>`;
    } catch (_) {
      return '';
    }
  }

  function renderSettings() {
    const url = `${location.origin}/remote`;
    if ($('#st-url').dataset.url !== url) {
      $('#st-url').dataset.url = url;
      $('#st-url').textContent = url.replace(/^https?:\/\//, '');
      $('#st-qr-img').innerHTML = qrSVG(url);
    }
    $('#st-place').textContent = S.config.name || '–';
    $('#st-lang').textContent = (S.settings.lang || 'auto') === 'auto' ? t('s.lang.auto') + ' · ' + I18N.LANGS[LANG].name : I18N.LANGS[LANG].name;
    $('#st-radius').textContent = `${S.config.radiusKm} km`;
    const pref = S.config.theme || 'auto';
    settings.querySelectorAll('#st-rot button').forEach((b) => b.classList.toggle('active', (b.dataset.rot === 'on') === !!S.settings.rotate.on));
    const L = S.settings.locations || [];
    $('#st-loc-row').hidden = L.length < 2;
    const cur = L.findIndex((l) => Math.abs(l.lat - S.config.lat) < 0.001 && Math.abs(l.lon - S.config.lon) < 0.001);
    if (cur >= 0) locIdx = cur;
    $('#st-loc').textContent = L[locIdx] ? L[locIdx].name : '–';
    settings.querySelectorAll('#st-theme button').forEach((b) => b.classList.toggle('active', b.dataset.theme === pref));
  }

  function openSettings() {
    renderSettings();
    settings.hidden = false;
    clearTimeout(settingsTimer);
    settingsTimer = setTimeout(closeSettings, 90000); // schließt sich von selbst
  }
  function closeSettings() {
    settings.hidden = true;
    clearTimeout(settingsTimer);
  }
  function stepRadius(dir) {
    const cur = S.config.radiusKm;
    const next = dir > 0 ? RADII.find((r) => r > cur) || RADII[RADII.length - 1] : [...RADII].reverse().find((r) => r < cur) || RADII[0];
    S.config.radiusKm = next;
    $('#st-radius').textContent = `${next} km`;
    sendConfig({ radiusKm: next });
    openSettings.touch();
  }
  openSettings.touch = () => {
    clearTimeout(settingsTimer);
    settingsTimer = setTimeout(closeSettings, 90000);
  };

  THEMES.forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.theme = k;
    b.textContent = t('s.theme.' + k);
    b.addEventListener('click', () => {
      S.config.theme = k;
      tick();
      renderSettings();
      sendConfig({ theme: k });
      openSettings.touch();
    });
    $('#st-theme').appendChild(b);
  });
  function postSettings(body) {
    return fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
  }
  ['on', 'off'].forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.rot = k; b.textContent = t('s.' + k);
    b.addEventListener('click', () => {
      S.settings.rotate.on = k === 'on';
      S.rotAt = Date.now();
      renderSettings();
      postSettings({ rotate: { on: k === 'on' } });
      openSettings.touch();
    });
    $('#st-rot').appendChild(b);
  });
  let locIdx = 0;
  function stepLocation(d) {
    const L = S.settings.locations || [];
    if (!L.length) return;
    locIdx = (locIdx + d + L.length) % L.length;
    postSettings({ useLocation: locIdx });
    openSettings.touch();
  }
  const LANG_CHOICES = ['auto', ...Object.keys(I18N.LANGS)];
  function stepLang(d) {
    const cur = LANG_CHOICES.indexOf(S.settings.lang || 'auto');
    const next = LANG_CHOICES[(cur + d + LANG_CHOICES.length) % LANG_CHOICES.length];
    S.settings.lang = next;
    refreshLang();
    postSettings({ lang: next });
    openSettings.touch();
  }
  $('#st-lang-prev').addEventListener('click', () => stepLang(-1));
  $('#st-lang-next').addEventListener('click', () => stepLang(1));
  $('#st-loc-prev').addEventListener('click', () => stepLocation(-1));
  $('#st-loc-next').addEventListener('click', () => stepLocation(1));
  $('#gear').addEventListener('click', openSettings);
  $('#st-close').addEventListener('click', closeSettings);
  $('#st-minus').addEventListener('click', () => stepRadius(-1));
  $('#st-plus').addEventListener('click', () => stepRadius(1));
  settings.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (e.target === settings) closeSettings();
  });

  // Sprache bestimmen und bei Änderung alles neu beschriften
  function refreshLang() {
    const want = I18N.LANGS[S.settings.lang] ? S.settings.lang : I18N.pick(navigator.language) || 'en';
    if (want === LANG && refreshLang.done) return;
    refreshLang.done = true;
    LANG = want;
    LOCALE = I18N.LANGS[LANG].locale;
    applyStatic();
    nav.querySelectorAll('button').forEach((b) => (b.textContent = t('view.' + b.dataset.view)));
    settings.querySelectorAll('#st-theme button').forEach((b) => (b.textContent = t('s.theme.' + b.dataset.theme)));
    settings.querySelectorAll('#st-rot button').forEach((b) => (b.textContent = t('s.' + b.dataset.rot)));
    buildRadarGrid();
    updateHeader(); updateWeather(); renderSkyPanel(); renderRadarList(); renderBoard(); renderRunway();
    if (S.view === 'stats') renderStats();
    if (!settings.hidden) renderSettings();
  }

  // ------------------------------------------------------------------ Verbindung zum Backend
  function onState(m) {
    const newFix = m.updatedAt !== S.updatedAt;
    const radiusChanged = m.config.radiusKm !== S.config.radiusKm;
    S.config = m.config;
    S.flights = m.flights || [];
    S.airport = m.airport || null;
    S.rw = m.airportFlights || [];
    S.weather = m.weather || null;
    S.status = m.status;
    S.demo = m.demo;
    S.updatedAt = m.updatedAt;
    if (m.settings) S.settings = { ...S.settings, ...m.settings, rotate: { ...S.settings.rotate, ...(m.settings.rotate || {}) }, night: { ...S.settings.night, ...(m.settings.night || {}) } };
    if (m.stats) S.stats = m.stats;
    refreshLang();
    if (S.build && m.build && S.build !== m.build) return location.reload();
    S.build = m.build || S.build;
    if (S.focusId && Date.now() < S.focusUntil) {
      const i = S.flights.findIndex((f) => f.id === S.focusId);
      if (i > 0) S.flights = [S.flights[i], ...S.flights.slice(0, i), ...S.flights.slice(i + 1)];
    }
    if (m.spot && m.spot.id !== S.spotSeen) {
      const first = S.spotSeen === 0;
      S.spotSeen = m.spot.id;
      if (!first && Date.now() - m.spot.at < 60000) showSpot(m.spot);
    }
    if (newFix) S.fixAt = performance.now();
    if (radiusChanged || !$('#radar-grid').firstChild) buildRadarGrid();
    const view = VIEWS.includes(m.view) ? m.view : 'track';
    if (view !== S.serverView) { S.serverView = view; if (view !== S.view) setView(view); }
    if (S.view === 'stats') renderStats();
    updateHeader();
    tick();
    updateWeather();
    renderSkyPanel();
    syncSkyPlanes();
    syncRadar();
    renderRadarList();
    renderBoard();
    renderRunway();
    if (!settings.hidden) renderSettings();
  }

  function connect() {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    S.ws = ws;
    ws.onmessage = (e) => {
      try {
        const m = JSON.parse(e.data);
        if (m.type === 'state') onState(m);
      } catch (err) {
        console.error(err);
      }
    };
    ws.onclose = () => {
      S.status = 'offline';
      updateHeader();
      setTimeout(connect, 2000 + Math.random() * 1000);
    };
    ws.onerror = () => ws.close();
  }

  // ------------------------------------------------------------------ Animationsschleife (~30 FPS)
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = (now - last) / 1000;
    if (dt < 1 / 31) return;
    last = now;
    if (SCENE[S.view] === 'sky') animateSky(dt);
    else if (S.view === 'radar') animateRadar(dt, now);
  }

  fetch('/api/liveries').then((r) => r.json()).then((j) => {
    const o = {};
    Object.entries(j || {}).forEach(([k, v]) => { if (v && typeof v === 'object' && /^#[0-9a-f]{3,8}$/i.test(v.tail || '')) o[k.toLowerCase()] = v; });
    S.liveries = o;
  }).catch(() => {});
  window.__hm = { planeSVG, kindOf, liveryOf, S, showSpot };
  refreshLang();
  setView('track');
  buildRadarGrid();
  updateHeader();
  renderSkyPanel();
  renderRadarList();
  connect();
  requestAnimationFrame(frame);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderSkyPanel(); renderBoard(); renderRunway(); });
})();
