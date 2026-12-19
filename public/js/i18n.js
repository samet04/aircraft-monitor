/*
 * Aircraft Monitor – Übersetzungen / translations
 * Wird vom Display, von der Fernbedienung (Browser) und vom Server (Node) genutzt.
 * Used by the display, the remote page (browser) and the server (Node).
 *
 * Neue Sprache hinzufügen: in LANGS eintragen und in jeder Zeile von D ein Feld ergänzen.
 * To add a language: add it to LANGS and add a field to every row of D. Missing entries fall back to English.
 */
(function (root) {
  'use strict';

  const LANGS = {
    de: { name: 'Deutsch', locale: 'de-DE' },
    en: { name: 'English', locale: 'en-GB' },
    fr: { name: 'Français', locale: 'fr-FR' },
    es: { name: 'Español', locale: 'es-ES' },
    it: { name: 'Italiano', locale: 'it-IT' },
    nl: { name: 'Nederlands', locale: 'nl-NL' },
    tr: { name: 'Türkçe', locale: 'tr-TR' },
  };

  // key: { de, en, fr, es, it, nl, tr }
  const D = {
    // ---- Ansichten / views
    'view.track': { de: 'Flug Tracken', en: 'Track a flight', fr: 'Suivre un vol', es: 'Seguir un vuelo', it: 'Segui un volo', nl: 'Vlucht volgen', tr: 'Uçuş takibi' },
    'view.poster': { de: 'Poster', en: 'Poster', fr: 'Affiche', es: 'Póster', it: 'Poster', nl: 'Poster', tr: 'Poster' },
    'view.duo': { de: 'Duo-Porträt', en: 'Duo portrait', fr: 'Duo', es: 'Dúo', it: 'Duo', nl: 'Duo-portret', tr: 'İkili portre' },
    'view.runway': { de: 'Startbahn', en: 'Runway', fr: 'Piste', es: 'Pista', it: 'Pista', nl: 'Startbaan', tr: 'Pist' },
    'view.radar': { de: 'Radar', en: 'Radar', fr: 'Radar', es: 'Radar', it: 'Radar', nl: 'Radar', tr: 'Radar' },
    'view.board': { de: 'Anzeigetafel', en: 'Board', fr: 'Tableau', es: 'Panel', it: 'Tabellone', nl: 'Bord', tr: 'Pano' },
    'view.stats': { de: 'Statistik', en: 'Statistics', fr: 'Statistiques', es: 'Estadísticas', it: 'Statistiche', nl: 'Statistieken', tr: 'İstatistik' },
    'view.clock': { de: 'Uhr', en: 'Clock', fr: 'Horloge', es: 'Reloj', it: 'Orologio', nl: 'Klok', tr: 'Saat' },
    'title.board': { de: 'Überflüge', en: 'Overflights', fr: 'Survols', es: 'Sobrevuelos', it: 'Sorvoli', nl: 'Overvluchten', tr: 'Geçen uçaklar' },

    // ---- Status
    'status.live': { de: 'Live', en: 'Live', fr: 'En direct', es: 'En vivo', it: 'Live', nl: 'Live', tr: 'Canlı' },
    'status.demo': { de: 'Demo', en: 'Demo', fr: 'Démo', es: 'Demo', it: 'Demo', nl: 'Demo', tr: 'Demo' },
    'status.connecting': { de: 'Verbinde …', en: 'Connecting …', fr: 'Connexion …', es: 'Conectando …', it: 'Connessione …', nl: 'Verbinden …', tr: 'Bağlanıyor …' },
    'status.offline': { de: 'Keine Verbindung', en: 'No connection', fr: 'Pas de connexion', es: 'Sin conexión', it: 'Nessuna connessione', nl: 'Geen verbinding', tr: 'Bağlantı yok' },
    'status.error': { de: 'Datenquelle gestört', en: 'Data source down', fr: 'Source indisponible', es: 'Fuente caída', it: 'Fonte non disponibile', nl: 'Gegevensbron down', tr: 'Veri kaynağı yok' },

    // ---- Himmelsrichtungen / compass (N, NE, E, SE, S, SW, W, NW)
    'dir.0': { de: 'N', en: 'N', fr: 'N', es: 'N', it: 'N', nl: 'N', tr: 'K' },
    'dir.1': { de: 'NO', en: 'NE', fr: 'NE', es: 'NE', it: 'NE', nl: 'NO', tr: 'KD' },
    'dir.2': { de: 'O', en: 'E', fr: 'E', es: 'E', it: 'E', nl: 'O', tr: 'D' },
    'dir.3': { de: 'SO', en: 'SE', fr: 'SE', es: 'SE', it: 'SE', nl: 'ZO', tr: 'GD' },
    'dir.4': { de: 'S', en: 'S', fr: 'S', es: 'S', it: 'S', nl: 'Z', tr: 'G' },
    'dir.5': { de: 'SW', en: 'SW', fr: 'SO', es: 'SO', it: 'SO', nl: 'ZW', tr: 'GB' },
    'dir.6': { de: 'W', en: 'W', fr: 'O', es: 'O', it: 'O', nl: 'W', tr: 'B' },
    'dir.7': { de: 'NW', en: 'NW', fr: 'NO', es: 'NO', it: 'NO', nl: 'NW', tr: 'KB' },

    // ---- Wetter / weather
    'wx.clear': { de: 'Klar', en: 'Clear', fr: 'Dégagé', es: 'Despejado', it: 'Sereno', nl: 'Helder', tr: 'Açık' },
    'wx.mostly': { de: 'Überwiegend klar', en: 'Mostly clear', fr: 'Plutôt dégagé', es: 'Mayormente despejado', it: 'Prevalentemente sereno', nl: 'Overwegend helder', tr: 'Çoğunlukla açık' },
    'wx.partly': { de: 'Teils bewölkt', en: 'Partly cloudy', fr: 'Partiellement nuageux', es: 'Parcialmente nublado', it: 'Parzialmente nuvoloso', nl: 'Half bewolkt', tr: 'Parçalı bulutlu' },
    'wx.overcast': { de: 'Bedeckt', en: 'Overcast', fr: 'Couvert', es: 'Cubierto', it: 'Coperto', nl: 'Bewolkt', tr: 'Kapalı' },
    'wx.fog': { de: 'Nebel', en: 'Fog', fr: 'Brouillard', es: 'Niebla', it: 'Nebbia', nl: 'Mist', tr: 'Sis' },
    'wx.drizzle': { de: 'Nieselregen', en: 'Drizzle', fr: 'Bruine', es: 'Llovizna', it: 'Pioviggine', nl: 'Motregen', tr: 'Çiseleme' },
    'wx.rain': { de: 'Regen', en: 'Rain', fr: 'Pluie', es: 'Lluvia', it: 'Pioggia', nl: 'Regen', tr: 'Yağmur' },
    'wx.freezing': { de: 'Eisregen', en: 'Freezing rain', fr: 'Pluie verglaçante', es: 'Lluvia helada', it: 'Pioggia gelata', nl: 'IJzel', tr: 'Dondurucu yağmur' },
    'wx.snow': { de: 'Schnee', en: 'Snow', fr: 'Neige', es: 'Nieve', it: 'Neve', nl: 'Sneeuw', tr: 'Kar' },
    'wx.showers': { de: 'Schauer', en: 'Showers', fr: 'Averses', es: 'Chubascos', it: 'Rovesci', nl: 'Buien', tr: 'Sağanak' },
    'wx.snowshowers': { de: 'Schneeschauer', en: 'Snow showers', fr: 'Averses de neige', es: 'Chubascos de nieve', it: 'Rovesci di neve', nl: 'Sneeuwbuien', tr: 'Kar sağanağı' },
    'wx.storm': { de: 'Gewitter', en: 'Thunderstorm', fr: 'Orage', es: 'Tormenta', it: 'Temporale', nl: 'Onweer', tr: 'Fırtına' },

    // ---- Himmel / sky
    'flight.unknown': { de: 'Unbekannter Flug', en: 'Unknown flight', fr: 'Vol inconnu', es: 'Vuelo desconocido', it: 'Volo sconosciuto', nl: 'Onbekende vlucht', tr: 'Bilinmeyen uçuş' },
    'sky.quiet': { de: 'Gerade ist es ruhig', en: 'Quiet right now', fr: 'Calme pour le moment', es: 'Todo tranquilo', it: 'Tutto tranquillo', nl: 'Het is rustig', tr: 'Şu an sakin' },
    'sky.waiting': { de: 'Warte auf Flugdaten', en: 'Waiting for flight data', fr: 'En attente des données', es: 'Esperando datos de vuelo', it: 'In attesa dei dati di volo', nl: 'Wachten op vluchtgegevens', tr: 'Uçuş verisi bekleniyor' },
    'sky.none': { de: 'Im Umkreis von {r} km ist kein Flugzeug unterwegs.', en: 'No aircraft within {r} km.', fr: 'Aucun avion dans un rayon de {r} km.', es: 'Ningún avión en {r} km a la redonda.', it: 'Nessun aereo nel raggio di {r} km.', nl: 'Geen vliegtuig binnen {r} km.', tr: '{r} km çevrede uçak yok.' },
    'sky.soon': { de: 'Sobald Daten da sind, erscheinen sie hier.', en: 'They will appear here as soon as data arrives.', fr: 'Ils apparaîtront ici dès que les données arrivent.', es: 'Aparecerán aquí en cuanto lleguen los datos.', it: 'Appariranno qui appena arrivano i dati.', nl: 'Ze verschijnen hier zodra er gegevens zijn.', tr: 'Veri gelince burada görünecek.' },
    'sky.high': { de: '{alt} m hoch', en: '{alt} m high', fr: '{alt} m d’altitude', es: '{alt} m de altura', it: '{alt} m di quota', nl: '{alt} m hoog', tr: '{alt} m yükseklikte' },

    // ---- Radar
    'radar.title': { de: 'Gerade am Himmel', en: 'In the sky now', fr: 'Dans le ciel', es: 'En el cielo ahora', it: 'Nel cielo ora', nl: 'Nu in de lucht', tr: 'Şu an gökyüzünde' },
    'radar.none': { de: 'Im Umkreis von {r} km ist gerade kein Flugzeug unterwegs.', en: 'No aircraft within {r} km right now.', fr: 'Aucun avion dans un rayon de {r} km.', es: 'Ningún avión en {r} km ahora mismo.', it: 'Nessun aereo nel raggio di {r} km.', nl: 'Nu geen vliegtuig binnen {r} km.', tr: 'Şu an {r} km çevrede uçak yok.' },
    'wait.data': { de: 'Warte auf Flugdaten …', en: 'Waiting for flight data …', fr: 'En attente des données …', es: 'Esperando datos de vuelo …', it: 'In attesa dei dati di volo …', nl: 'Wachten op vluchtgegevens …', tr: 'Uçuş verisi bekleniyor …' },

    // ---- Startbahn / runway
    'rw.takeoff': { de: 'Startlauf', en: 'Takeoff roll', fr: 'Décollage', es: 'Despegue', it: 'Decollo', nl: 'Opstijgen', tr: 'Kalkış koşusu' },
    'rw.taxi-out': { de: 'Rollt zur Bahn', en: 'To runway', fr: 'Vers la piste', es: 'Hacia la pista', it: 'Verso la pista', nl: 'Naar de baan', tr: 'Piste gidiyor' },
    'rw.departed': { de: 'Gestartet', en: 'Departed', fr: 'Parti', es: 'Despegado', it: 'Partito', nl: 'Vertrokken', tr: 'Kalktı' },
    'rw.approach': { de: 'Im Anflug', en: 'On approach', fr: 'En approche', es: 'En aproximación', it: 'In avvicinamento', nl: 'In nadering', tr: 'Yaklaşıyor' },
    'rw.landed': { de: 'Gelandet', en: 'Landed', fr: 'Atterri', es: 'Aterrizado', it: 'Atterrato', nl: 'Geland', tr: 'İndi' },
    'rw.taxi-in': { de: 'Rollt zum Gate', en: 'To gate', fr: 'Vers la porte', es: 'Hacia la puerta', it: 'Verso il gate', nl: 'Naar de gate', tr: 'Kapıya gidiyor' },
    'rw.noap': { de: 'Kein Flughafen in der Nähe', en: 'No airport nearby', fr: 'Aucun aéroport à proximité', es: 'Sin aeropuerto cerca', it: 'Nessun aeroporto vicino', nl: 'Geen luchthaven in de buurt', tr: 'Yakında havalimanı yok' },
    'rw.noap.sub': { de: 'Im Umkreis von 60 km liegt kein bekannter Flughafen.', en: 'No known airport within 60 km.', fr: 'Aucun aéroport connu dans un rayon de 60 km.', es: 'Ningún aeropuerto conocido en 60 km.', it: 'Nessun aeroporto noto entro 60 km.', nl: 'Geen bekende luchthaven binnen 60 km.', tr: '60 km içinde bilinen havalimanı yok.' },
    'rw.quiet': { de: 'Gerade kein Verkehr am Flughafen {name}.', en: 'No traffic at {name} right now.', fr: 'Pas de trafic à {name} pour le moment.', es: 'Sin tráfico en {name} ahora mismo.', it: 'Nessun traffico a {name} al momento.', nl: 'Nu geen verkeer op {name}.', tr: 'Şu an {name} havalimanında trafik yok.' },
    'rw.busy': { de: 'BAHN BELEGT', en: 'RUNWAY OCCUPIED', fr: 'PISTE OCCUPÉE', es: 'PISTA OCUPADA', it: 'PISTA OCCUPATA', nl: 'BAAN BEZET', tr: 'PİST DOLU' },
    'rw.free': { de: 'BAHN FREI', en: 'RUNWAY CLEAR', fr: 'PISTE LIBRE', es: 'PISTA LIBRE', it: 'PISTA LIBERA', nl: 'BAAN VRIJ', tr: 'PİST BOŞ' },
    'rw.taxiway': { de: 'ROLLWEG', en: 'TAXIWAY', fr: 'VOIE DE ROULAGE', es: 'CALLE DE RODAJE', it: 'TAXIWAY', nl: 'TAXIBAAN', tr: 'TAKSİ YOLU' },
    'rw.routeUnknown': { de: 'ROUTE UNBEKANNT', en: 'ROUTE UNKNOWN', fr: 'ROUTE INCONNUE', es: 'RUTA DESCONOCIDA', it: 'ROTTA SCONOSCIUTA', nl: 'ROUTE ONBEKEND', tr: 'ROTA BİLİNMİYOR' },
    'rw.from': { de: 'VON {c}', en: 'FROM {c}', fr: 'DE {c}', es: 'DE {c}', it: 'DA {c}', nl: 'VAN {c}', tr: '{c} KALKIŞLI' },
    'rw.to': { de: 'NACH {c}', en: 'TO {c}', fr: 'VERS {c}', es: 'A {c}', it: 'PER {c}', nl: 'NAAR {c}', tr: '{c} VARIŞLI' },
    'rw.toLow': { de: 'nach {c}', en: 'to {c}', fr: 'vers {c}', es: 'a {c}', it: 'per {c}', nl: 'naar {c}', tr: 'varış {c}' },
    'rw.fromLow': { de: 'ab {c}', en: 'from {c}', fr: 'de {c}', es: 'de {c}', it: 'da {c}', nl: 'van {c}', tr: 'kalkış {c}' },
    'rw.ground': { de: ' am Boden', en: ' on ground', fr: ' au sol', es: ' en tierra', it: ' a terra', nl: ' op de grond', tr: ' yerde' },
    'rw.climb': { de: ' · steigt', en: ' · climbing', fr: ' · monte', es: ' · asciende', it: ' · sale', nl: ' · stijgt', tr: ' · yükseliyor' },
    'rw.sink': { de: ' · sinkt', en: ' · descending', fr: ' · descend', es: ' · desciende', it: ' · scende', nl: ' · daalt', tr: ' · alçalıyor' },
    'rw.fromField': { de: '{d} km vom Platz', en: '{d} km from airfield', fr: '{d} km de l’aérodrome', es: '{d} km del aeródromo', it: '{d} km dall’aeroporto', nl: '{d} km van het veld', tr: 'sahadan {d} km' },
    'rw.f.away': { de: '{d} km entfernt', en: '{d} km away', fr: 'à {d} km', es: 'a {d} km', it: 'a {d} km', nl: '{d} km verderop', tr: '{d} km uzakta' },
    'rw.f.pre': { de: '{n} vor dem Start', en: '{n} before takeoff', fr: '{n} avant décollage', es: '{n} antes del despegue', it: '{n} prima del decollo', nl: '{n} voor vertrek', tr: '{n} kalkış öncesi' },
    'rw.f.gone': { de: '{n} gerade weg', en: '{n} just departed', fr: '{n} vient de partir', es: '{n} acaba de salir', it: '{n} appena partito', nl: '{n} net vertrokken', tr: '{n} az önce kalktı' },
    'rw.f.app': { de: '{n} im Anflug', en: '{n} on approach', fr: '{n} en approche', es: '{n} en aproximación', it: '{n} in avvicinamento', nl: '{n} in nadering', tr: '{n} yaklaşıyor' },
    'rw.f.ops': { de: 'Betriebsrichtung {r}', en: 'Runway in use {r}', fr: 'Piste en service {r}', es: 'Pista en uso {r}', it: 'Pista in uso {r}', nl: 'Baan in gebruik {r}', tr: 'Kullanılan pist {r}' },
    'rw.f.today': { de: 'heute {d} Starts · {a} Landungen', en: 'today {d} departures · {a} arrivals', fr: 'aujourd’hui {d} départs · {a} arrivées', es: 'hoy {d} salidas · {a} llegadas', it: 'oggi {d} partenze · {a} arrivi', nl: 'vandaag {d} vertrekken · {a} aankomsten', tr: 'bugün {d} kalkış · {a} iniş' },
    'rw.l.take': { de: 'Startlauf', en: 'Takeoff roll', fr: 'Décollage', es: 'Despegue', it: 'Decollo', nl: 'Opstijgen', tr: 'Kalkış' },
    'rw.l.taxi': { de: 'rollt', en: 'taxiing', fr: 'roulage', es: 'rodaje', it: 'rullaggio', nl: 'taxiën', tr: 'taksi' },
    'rw.l.dep': { de: 'gestartet', en: 'departed', fr: 'parti', es: 'despegado', it: 'partito', nl: 'vertrokken', tr: 'kalktı' },
    'rw.l.app': { de: 'Anflug', en: 'approach', fr: 'approche', es: 'aproximación', it: 'avvicinamento', nl: 'nadering', tr: 'yaklaşma' },

    // ---- Anzeigetafel / board
    'bh.flight': { de: 'Flug', en: 'Flight', fr: 'Vol', es: 'Vuelo', it: 'Volo', nl: 'Vlucht', tr: 'Uçuş' },
    'bh.airline': { de: 'Airline', en: 'Airline', fr: 'Compagnie', es: 'Aerolínea', it: 'Compagnia', nl: 'Maatschappij', tr: 'Havayolu' },
    'bh.route': { de: 'Route', en: 'Route', fr: 'Route', es: 'Ruta', it: 'Rotta', nl: 'Route', tr: 'Rota' },
    'bh.aircraft': { de: 'Flugzeug', en: 'Aircraft', fr: 'Appareil', es: 'Aeronave', it: 'Aeromobile', nl: 'Toestel', tr: 'Uçak' },
    'bh.alt': { de: 'Höhe', en: 'Altitude', fr: 'Altitude', es: 'Altitud', it: 'Quota', nl: 'Hoogte', tr: 'Yükseklik' },
    'bh.dist': { de: 'Distanz', en: 'Distance', fr: 'Distance', es: 'Distancia', it: 'Distanza', nl: 'Afstand', tr: 'Mesafe' },

    // ---- Statistik / statistics
    'st.empty': { de: 'Noch keine Statistik …', en: 'No statistics yet …', fr: 'Pas encore de statistiques …', es: 'Aún no hay estadísticas …', it: 'Ancora nessuna statistica …', nl: 'Nog geen statistieken …', tr: 'Henüz istatistik yok …' },
    'st.nodata': { de: 'Noch keine Daten', en: 'No data yet', fr: 'Pas encore de données', es: 'Aún sin datos', it: 'Ancora nessun dato', nl: 'Nog geen gegevens', tr: 'Henüz veri yok' },
    'st.none': { de: 'Heute noch nichts Besonderes gesehen.', en: 'Nothing special spotted today.', fr: 'Rien de spécial repéré aujourd’hui.', es: 'Nada especial hoy.', it: 'Nulla di speciale oggi.', nl: 'Vandaag nog niets bijzonders.', tr: 'Bugün özel bir şey görülmedi.' },
    'st.today': { de: 'Flugzeuge heute', en: 'Aircraft today', fr: 'Avions aujourd’hui', es: 'Aviones hoy', it: 'Aerei oggi', nl: 'Vliegtuigen vandaag', tr: 'Bugün uçak' },
    'st.top': { de: 'am häufigsten: {t}', en: 'most common: {t}', fr: 'le plus fréquent : {t}', es: 'más frecuente: {t}', it: 'più frequente: {t}', nl: 'meest gezien: {t}', tr: 'en sık: {t}' },
    'st.highest': { de: 'Höchster', en: 'Highest', fr: 'Le plus haut', es: 'Más alto', it: 'Più alto', nl: 'Hoogste', tr: 'En yüksek' },
    'st.fastest': { de: 'Schnellster', en: 'Fastest', fr: 'Le plus rapide', es: 'Más rápido', it: 'Più veloce', nl: 'Snelste', tr: 'En hızlı' },
    'st.nearest': { de: 'Am nächsten', en: 'Nearest', fr: 'Le plus proche', es: 'Más cercano', it: 'Più vicino', nl: 'Dichtstbij', tr: 'En yakın' },
    'st.farthest': { de: 'Am weitesten', en: 'Farthest', fr: 'Le plus loin', es: 'Más lejano', it: 'Più lontano', nl: 'Verst weg', tr: 'En uzak' },
    'st.perHour': { de: 'Flugzeuge pro Stunde (heute)', en: 'Aircraft per hour (today)', fr: 'Avions par heure (aujourd’hui)', es: 'Aviones por hora (hoy)', it: 'Aerei per ora (oggi)', nl: 'Vliegtuigen per uur (vandaag)', tr: 'Saatlik uçak (bugün)' },
    'st.week': { de: 'Letzte 7 Tage', en: 'Last 7 days', fr: '7 derniers jours', es: 'Últimos 7 días', it: 'Ultimi 7 giorni', nl: 'Laatste 7 dagen', tr: 'Son 7 gün' },
    'st.airlines': { de: 'Top-Airlines heute', en: 'Top airlines today', fr: 'Top compagnies aujourd’hui', es: 'Aerolíneas top de hoy', it: 'Top compagnie di oggi', nl: 'Top-maatschappijen vandaag', tr: 'Bugünün havayolları' },
    'st.specials': { de: 'Heute gesehen · Besonderes', en: 'Spotted today · Special', fr: 'Vu aujourd’hui · Spécial', es: 'Visto hoy · Especial', it: 'Visto oggi · Speciale', nl: 'Vandaag gezien · Bijzonder', tr: 'Bugün görülen · Özel' },
    'st.summary': { de: 'Bilanz', en: 'Summary', fr: 'Bilan', es: 'Resumen', it: 'Riepilogo', nl: 'Samenvatting', tr: 'Özet' },
    'st.deps': { de: 'Starts', en: 'Departures', fr: 'Départs', es: 'Salidas', it: 'Partenze', nl: 'Vertrekken', tr: 'Kalkış' },
    'st.arrs': { de: 'Landungen', en: 'Arrivals', fr: 'Arrivées', es: 'Llegadas', it: 'Arrivi', nl: 'Aankomsten', tr: 'İniş' },
    'st.types': { de: 'Typen gesammelt', en: 'Types collected', fr: 'Types collectés', es: 'Tipos reunidos', it: 'Tipi raccolti', nl: 'Typen verzameld', tr: 'Toplanan tipler' },
    'st.week7': { de: '7 Tage gesamt', en: '7-day total', fr: 'Total 7 jours', es: 'Total 7 días', it: 'Totale 7 giorni', nl: 'Totaal 7 dagen', tr: '7 gün toplam' },

    // ---- Uhr / clock
    'ck.count': { de: '{n} Flugzeug(e) im Umkreis', en: '{n} aircraft nearby', fr: '{n} avion(s) à proximité', es: '{n} avión(es) cerca', it: '{n} aereo/i nelle vicinanze', nl: '{n} vliegtuig(en) in de buurt', tr: 'Çevrede {n} uçak' },
    'ck.quiet': { de: 'Gerade ruhig am Himmel', en: 'Quiet skies right now', fr: 'Ciel calme pour le moment', es: 'Cielo tranquilo ahora', it: 'Cielo tranquillo al momento', nl: 'Het is rustig aan de hemel', tr: 'Gökyüzü şu an sakin' },

    // ---- Spotter
    'rare.a380': { de: 'Airbus A380', en: 'Airbus A380', fr: 'Airbus A380', es: 'Airbus A380', it: 'Airbus A380', nl: 'Airbus A380', tr: 'Airbus A380' },
    'rare.b747': { de: 'Boeing 747', en: 'Boeing 747', fr: 'Boeing 747', es: 'Boeing 747', it: 'Boeing 747', nl: 'Boeing 747', tr: 'Boeing 747' },
    'rare.heavy': { de: 'Großes Transportflugzeug', en: 'Large cargo aircraft', fr: 'Gros avion cargo', es: 'Gran avión de carga', it: 'Grande aereo da trasporto', nl: 'Groot vrachtvliegtuig', tr: 'Büyük kargo uçağı' },
    'rare.beluga': { de: 'Airbus Beluga', en: 'Airbus Beluga', fr: 'Airbus Beluga', es: 'Airbus Beluga', it: 'Airbus Beluga', nl: 'Airbus Beluga', tr: 'Airbus Beluga' },
    'rare.mil': { de: 'Militärflugzeug', en: 'Military aircraft', fr: 'Avion militaire', es: 'Avión militar', it: 'Aereo militare', nl: 'Militair vliegtuig', tr: 'Askeri uçak' },
    'sp.rare': { de: '{what} in der Nähe', en: '{what} nearby', fr: '{what} à proximité', es: '{what} cerca', it: '{what} nelle vicinanze', nl: '{what} in de buurt', tr: '{what} yakınlarda' },
    'sp.watch': { de: 'Von deiner Liste: {c}', en: 'From your list: {c}', fr: 'De votre liste : {c}', es: 'De tu lista: {c}', it: 'Dalla tua lista: {c}', nl: 'Van je lijst: {c}', tr: 'Listenden: {c}' },
    'sp.new': { de: 'Neuer Typ: {t}', en: 'New type: {t}', fr: 'Nouveau type : {t}', es: 'Tipo nuevo: {t}', it: 'Nuovo tipo: {t}', nl: 'Nieuw type: {t}', tr: 'Yeni tip: {t}' },

    // ---- Hinweise / notices
    'off.nas': { de: 'Keine Verbindung zum NAS – letzte Daten werden angezeigt', en: 'No connection to the server – showing last data', fr: 'Pas de connexion au serveur – dernières données affichées', es: 'Sin conexión con el servidor – se muestran los últimos datos', it: 'Nessuna connessione al server – ultimi dati mostrati', nl: 'Geen verbinding met de server – laatste gegevens getoond', tr: 'Sunucuya bağlantı yok – son veriler gösteriliyor' },
    'off.stale': { de: 'Flugdaten sind veraltet', en: 'Flight data is outdated', fr: 'Les données de vol sont périmées', es: 'Los datos de vuelo están desactualizados', it: 'I dati di volo sono obsoleti', nl: 'Vluchtgegevens zijn verouderd', tr: 'Uçuş verileri güncel değil' },
    'off.src': { de: 'Datenquelle gestört – letzte Daten werden angezeigt', en: 'Data source down – showing last data', fr: 'Source indisponible – dernières données affichées', es: 'Fuente caída – se muestran los últimos datos', it: 'Fonte non disponibile – ultimi dati mostrati', nl: 'Gegevensbron down – laatste gegevens getoond', tr: 'Veri kaynağı yok – son veriler gösteriliyor' },

    // ---- Einstellungen am Display / settings overlay
    's.title': { de: 'Einstellungen', en: 'Settings', fr: 'Réglages', es: 'Ajustes', it: 'Impostazioni', nl: 'Instellingen', tr: 'Ayarlar' },
    's.lead': { de: 'Adresse, Umkreis und Farbschema änderst du am bequemsten mit dem Handy.', en: 'The easiest way to change address, radius and color scheme is with your phone.', fr: 'Adresse, rayon et thème se règlent plus facilement avec votre téléphone.', es: 'La dirección, el radio y el tema se cambian más fácil con el móvil.', it: 'Indirizzo, raggio e tema si cambiano più comodamente con il telefono.', nl: 'Adres, straal en kleurenschema pas je het makkelijkst aan met je telefoon.', tr: 'Adres, yarıçap ve renk düzenini en kolay telefonla değiştirirsin.' },
    's.scan': { de: 'Mit dem Handy scannen', en: 'Scan with your phone', fr: 'Scanner avec le téléphone', es: 'Escanea con el móvil', it: 'Scansiona con il telefono', nl: 'Scan met je telefoon', tr: 'Telefonla tara' },
    's.place': { de: 'Standort', en: 'Location', fr: 'Lieu', es: 'Ubicación', it: 'Posizione', nl: 'Locatie', tr: 'Konum' },
    's.radius': { de: 'Umkreis', en: 'Radius', fr: 'Rayon', es: 'Radio', it: 'Raggio', nl: 'Straal', tr: 'Yarıçap' },
    's.theme': { de: 'Farbschema', en: 'Color scheme', fr: 'Thème', es: 'Tema', it: 'Tema', nl: 'Kleurenschema', tr: 'Renk düzeni' },
    's.theme.auto': { de: 'Automatisch', en: 'Automatic', fr: 'Automatique', es: 'Automático', it: 'Automatico', nl: 'Automatisch', tr: 'Otomatik' },
    's.theme.light': { de: 'Hell', en: 'Light', fr: 'Clair', es: 'Claro', it: 'Chiaro', nl: 'Licht', tr: 'Açık' },
    's.theme.dark': { de: 'Dunkel', en: 'Dark', fr: 'Sombre', es: 'Oscuro', it: 'Scuro', nl: 'Donker', tr: 'Koyu' },
    's.rot': { de: 'Auto-Wechsel', en: 'Auto-rotate', fr: 'Rotation auto', es: 'Rotación auto', it: 'Rotazione auto', nl: 'Automatisch wisselen', tr: 'Otomatik geçiş' },
    's.on': { de: 'An', en: 'On', fr: 'Oui', es: 'Sí', it: 'Sì', nl: 'Aan', tr: 'Açık' },
    's.off': { de: 'Aus', en: 'Off', fr: 'Non', es: 'No', it: 'No', nl: 'Uit', tr: 'Kapalı' },
    's.loc': { de: 'Gespeicherter Ort', en: 'Saved location', fr: 'Lieu enregistré', es: 'Ubicación guardada', it: 'Posizione salvata', nl: 'Opgeslagen locatie', tr: 'Kayıtlı konum' },
    's.lang': { de: 'Sprache', en: 'Language', fr: 'Langue', es: 'Idioma', it: 'Lingua', nl: 'Taal', tr: 'Dil' },
    's.lang.auto': { de: 'Automatisch', en: 'Automatic', fr: 'Automatique', es: 'Automático', it: 'Automatico', nl: 'Automatisch', tr: 'Otomatik' },
    's.open': { de: 'Adresse hier eingeben', en: 'Enter address here', fr: 'Saisir l’adresse ici', es: 'Introducir dirección aquí', it: 'Inserisci l’indirizzo qui', nl: 'Adres hier invoeren', tr: 'Adresi burada gir' },
    's.close': { de: 'Schließen', en: 'Close', fr: 'Fermer', es: 'Cerrar', it: 'Chiudi', nl: 'Sluiten', tr: 'Kapat' },
    's.smaller': { de: 'Kleiner', en: 'Smaller', fr: 'Plus petit', es: 'Menor', it: 'Più piccolo', nl: 'Kleiner', tr: 'Daha küçük' },
    's.bigger': { de: 'Größer', en: 'Larger', fr: 'Plus grand', es: 'Mayor', it: 'Più grande', nl: 'Groter', tr: 'Daha büyük' },
    's.prev': { de: 'Vorheriger Ort', en: 'Previous location', fr: 'Lieu précédent', es: 'Ubicación anterior', it: 'Posizione precedente', nl: 'Vorige locatie', tr: 'Önceki konum' },
    's.next': { de: 'Nächster Ort', en: 'Next location', fr: 'Lieu suivant', es: 'Ubicación siguiente', it: 'Posizione successiva', nl: 'Volgende locatie', tr: 'Sonraki konum' },
    's.qr': { de: 'QR-Code', en: 'QR code', fr: 'QR code', es: 'Código QR', it: 'Codice QR', nl: 'QR-code', tr: 'QR kodu' },

    // ---- Fernbedienung / remote page
    'r.doc': { de: 'Aircraft Monitor – Fernbedienung', en: 'Aircraft Monitor – Remote', fr: 'Aircraft Monitor – Télécommande', es: 'Aircraft Monitor – Mando', it: 'Aircraft Monitor – Telecomando', nl: 'Aircraft Monitor – Afstandsbediening', tr: 'Aircraft Monitor – Uzaktan kumanda' },
    'r.back': { de: '← Zum Display', en: '← To display', fr: '← Vers l’écran', es: '← A la pantalla', it: '← Al display', nl: '← Naar het scherm', tr: '← Ekrana dön' },
    'r.connecting': { de: 'Verbinde …', en: 'Connecting …', fr: 'Connexion …', es: 'Conectando …', it: 'Connessione …', nl: 'Verbinden …', tr: 'Bağlanıyor …' },
    'r.mode.live': { de: 'Live', en: 'Live', fr: 'En direct', es: 'En vivo', it: 'Live', nl: 'Live', tr: 'Canlı' },
    'r.mode.demo': { de: 'Demo-Modus', en: 'Demo mode', fr: 'Mode démo', es: 'Modo demo', it: 'Modalità demo', nl: 'Demomodus', tr: 'Demo modu' },
    'r.inrange': { de: 'Flugzeuge im Umkreis: {n}', en: 'Aircraft in range: {n}', fr: 'Avions à portée : {n}', es: 'Aviones en el radio: {n}', it: 'Aerei nel raggio: {n}', nl: 'Vliegtuigen in bereik: {n}', tr: 'Menzildeki uçaklar: {n}' },
    'r.sec.view': { de: 'Ansicht', en: 'View', fr: 'Vue', es: 'Vista', it: 'Vista', nl: 'Weergave', tr: 'Görünüm' },
    'r.sec.loc': { de: 'Standort', en: 'Location', fr: 'Lieu', es: 'Ubicación', it: 'Posizione', nl: 'Locatie', tr: 'Konum' },
    'r.addr': { de: 'Neue Adresse suchen (Straße, Hausnummer, Ort)', en: 'Search a new address (street, number, city)', fr: 'Chercher une adresse (rue, numéro, ville)', es: 'Buscar una dirección (calle, número, ciudad)', it: 'Cerca un indirizzo (via, numero, città)', nl: 'Nieuw adres zoeken (straat, nummer, plaats)', tr: 'Yeni adres ara (sokak, numara, şehir)' },
    'r.addr.ph': { de: 'z. B. Königsallee 1, Düsseldorf', en: 'e.g. 10 Downing Street, London', fr: 'p. ex. 10 rue de Rivoli, Paris', es: 'p. ej. Calle Mayor 1, Madrid', it: 'es. Via Roma 1, Milano', nl: 'bijv. Damrak 1, Amsterdam', tr: 'örn. İstiklal Caddesi 1, İstanbul' },
    'r.search': { de: 'Suchen', en: 'Search', fr: 'Chercher', es: 'Buscar', it: 'Cerca', nl: 'Zoeken', tr: 'Ara' },
    'r.manual': { de: 'Koordinaten von Hand eingeben', en: 'Enter coordinates manually', fr: 'Saisir les coordonnées', es: 'Introducir coordenadas', it: 'Inserisci le coordinate', nl: 'Coördinaten handmatig invoeren', tr: 'Koordinatları elle gir' },
    'r.name': { de: 'Anzeigename', en: 'Display name', fr: 'Nom affiché', es: 'Nombre mostrado', it: 'Nome visualizzato', nl: 'Weergavenaam', tr: 'Görünen ad' },
    'r.lat': { de: 'Breitengrad', en: 'Latitude', fr: 'Latitude', es: 'Latitud', it: 'Latitudine', nl: 'Breedtegraad', tr: 'Enlem' },
    'r.lon': { de: 'Längengrad', en: 'Longitude', fr: 'Longitude', es: 'Longitud', it: 'Longitudine', nl: 'Lengtegraad', tr: 'Boylam' },
    'r.savecoords': { de: 'Koordinaten speichern', en: 'Save coordinates', fr: 'Enregistrer', es: 'Guardar coordenadas', it: 'Salva le coordinate', nl: 'Coördinaten opslaan', tr: 'Koordinatları kaydet' },
    'r.sec.radius': { de: 'Umkreis', en: 'Radius', fr: 'Rayon', es: 'Radio', it: 'Raggio', nl: 'Straal', tr: 'Yarıçap' },
    'r.radius': { de: 'Flugzeuge anzeigen bis {km} km Entfernung', en: 'Show aircraft up to {km} km away', fr: 'Afficher les avions jusqu’à {km} km', es: 'Mostrar aviones hasta {km} km', it: 'Mostra gli aerei fino a {km} km', nl: 'Toon vliegtuigen tot {km} km afstand', tr: 'Uçakları {km} km mesafeye kadar göster' },
    'r.radius.hint': { de: 'Gilt sofort. Ein kleiner Umkreis zeigt nur, was fast über dir fliegt.', en: 'Applies immediately. A small radius only shows what flies almost overhead.', fr: 'Effet immédiat. Un petit rayon ne montre que ce qui passe presque au-dessus de vous.', es: 'Se aplica al instante. Un radio pequeño solo muestra lo que pasa casi encima.', it: 'Vale subito. Un raggio piccolo mostra solo ciò che vola quasi sopra di te.', nl: 'Geldt direct. Een kleine straal toont alleen wat bijna boven je vliegt.', tr: 'Hemen geçerli olur. Küçük yarıçap yalnızca tam tependen geçenleri gösterir.' },
    'r.sec.theme': { de: 'Farbschema', en: 'Color scheme', fr: 'Thème', es: 'Tema', it: 'Tema', nl: 'Kleurenschema', tr: 'Renk düzeni' },
    'r.theme.hint': { de: '„Automatisch“ wechselt bei Sonnenuntergang zu Dunkel und bei Sonnenaufgang zurück.', en: '“Automatic” switches to dark at sunset and back at sunrise.', fr: '« Automatique » passe en sombre au coucher du soleil et revient au lever.', es: '«Automático» cambia a oscuro al atardecer y vuelve al amanecer.', it: '«Automatico» passa a scuro al tramonto e torna chiaro all’alba.', nl: '“Automatisch” wisselt bij zonsondergang naar donker en bij zonsopgang terug.', tr: '“Otomatik” gün batımında koyuya, gün doğumunda açığa geçer.' },
    'r.sec.locs': { de: 'Gespeicherte Orte', en: 'Saved locations', fr: 'Lieux enregistrés', es: 'Ubicaciones guardadas', it: 'Posizioni salvate', nl: 'Opgeslagen locaties', tr: 'Kayıtlı konumlar' },
    'r.locs.none': { de: 'Noch kein Ort gespeichert.', en: 'No location saved yet.', fr: 'Aucun lieu enregistré.', es: 'Aún no hay ubicaciones guardadas.', it: 'Nessuna posizione salvata.', nl: 'Nog geen locatie opgeslagen.', tr: 'Henüz kayıtlı konum yok.' },
    'r.locs.save': { de: 'Aktuellen Ort speichern', en: 'Save current location', fr: 'Enregistrer le lieu actuel', es: 'Guardar ubicación actual', it: 'Salva la posizione attuale', nl: 'Huidige locatie opslaan', tr: 'Mevcut konumu kaydet' },
    'r.locs.hint': { de: 'Am Display kannst du im Zahnrad-Menü zwischen gespeicherten Orten wechseln.', en: 'On the display you can switch between saved locations in the gear menu.', fr: 'Sur l’écran, changez de lieu via la roue dentée.', es: 'En la pantalla puedes cambiar de ubicación con el engranaje.', it: 'Sul display puoi cambiare posizione dall’ingranaggio.', nl: 'Op het scherm wissel je van locatie via het tandwiel.', tr: 'Ekranda dişli menüsünden konum değiştirebilirsin.' },
    'r.use': { de: 'Nutzen', en: 'Use', fr: 'Utiliser', es: 'Usar', it: 'Usa', nl: 'Gebruiken', tr: 'Kullan' },
    'r.del': { de: 'Löschen', en: 'Delete', fr: 'Supprimer', es: 'Eliminar', it: 'Elimina', nl: 'Verwijderen', tr: 'Sil' },
    'r.sec.rot': { de: 'Auto-Wechsel', en: 'Auto-rotate', fr: 'Rotation auto', es: 'Rotación automática', it: 'Rotazione automatica', nl: 'Automatisch wisselen', tr: 'Otomatik geçiş' },
    'r.rot.on': { de: 'Ansichten automatisch durchschalten', en: 'Cycle through views automatically', fr: 'Faire défiler les vues automatiquement', es: 'Recorrer las vistas automáticamente', it: 'Scorri le viste automaticamente', nl: 'Weergaven automatisch doorlopen', tr: 'Görünümleri otomatik değiştir' },
    'r.rot.every': { de: 'Wechsel alle {s} Sekunden', en: 'Switch every {s} seconds', fr: 'Changer toutes les {s} secondes', es: 'Cambiar cada {s} segundos', it: 'Cambia ogni {s} secondi', nl: 'Wissel elke {s} seconden', tr: 'Her {s} saniyede bir değiştir' },
    'r.rot.views': { de: 'Diese Ansichten zeigen', en: 'Show these views', fr: 'Vues à afficher', es: 'Mostrar estas vistas', it: 'Mostra queste viste', nl: 'Deze weergaven tonen', tr: 'Bu görünümleri göster' },
    'r.rot.hint': { de: 'Nach einer Berührung pausiert der Wechsel 90 Sekunden. Bei besonderen Flugzeugen springt das Display zum Flugzeug.', en: 'After a touch the rotation pauses for 90 seconds. For special aircraft the display jumps to that plane.', fr: 'Après un toucher, la rotation s’arrête 90 secondes. Pour un avion spécial, l’écran saute dessus.', es: 'Tras un toque, la rotación se pausa 90 segundos. Con aviones especiales, la pantalla salta a ese avión.', it: 'Dopo un tocco la rotazione si ferma per 90 secondi. Con aerei speciali il display passa a quell’aereo.', nl: 'Na een aanraking pauzeert het wisselen 90 seconden. Bij bijzondere vliegtuigen springt het scherm naar dat toestel.', tr: 'Dokunmadan sonra geçiş 90 saniye durur. Özel uçaklarda ekran o uçağa atlar.' },
    'r.sec.night': { de: 'Nachtmodus', en: 'Night mode', fr: 'Mode nuit', es: 'Modo nocturno', it: 'Modalità notte', nl: 'Nachtmodus', tr: 'Gece modu' },
    'r.night.off': { de: 'Aus', en: 'Off', fr: 'Désactivé', es: 'Desactivado', it: 'Disattivato', nl: 'Uit', tr: 'Kapalı' },
    'r.night.dim': { de: 'Abdunkeln', en: 'Dim', fr: 'Assombrir', es: 'Atenuar', it: 'Attenua', nl: 'Dimmen', tr: 'Karart' },
    'r.night.clock': { de: 'Abdunkeln + Uhr, wenn nichts fliegt', en: 'Dim + clock when nothing flies', fr: 'Assombrir + horloge si rien ne vole', es: 'Atenuar + reloj si no vuela nada', it: 'Attenua + orologio se non vola nulla', nl: 'Dimmen + klok als er niets vliegt', tr: 'Karart + uçak yoksa saat' },
    'r.night.black': { de: 'Bildschirm schwarz (Berührung weckt)', en: 'Screen black (touch to wake)', fr: 'Écran noir (toucher pour réveiller)', es: 'Pantalla negra (tocar para despertar)', it: 'Schermo nero (tocca per riattivare)', nl: 'Scherm zwart (aanraken om te wekken)', tr: 'Ekran siyah (dokununca açılır)' },
    'r.from': { de: 'Von (Uhr)', en: 'From (hour)', fr: 'De (heure)', es: 'Desde (hora)', it: 'Dalle (ora)', nl: 'Van (uur)', tr: 'Başlangıç (saat)' },
    'r.to': { de: 'Bis (Uhr)', en: 'To (hour)', fr: 'À (heure)', es: 'Hasta (hora)', it: 'Alle (ora)', nl: 'Tot (uur)', tr: 'Bitiş (saat)' },
    'r.sec.look': { de: 'Darstellung', en: 'Appearance', fr: 'Apparence', es: 'Apariencia', it: 'Aspetto', nl: 'Weergave-stijl', tr: 'Görünüm stili' },
    'r.style': { de: 'Stil', en: 'Style', fr: 'Style', es: 'Estilo', it: 'Stile', nl: 'Stijl', tr: 'Stil' },
    'r.style.default': { de: 'Standard', en: 'Default', fr: 'Standard', es: 'Estándar', it: 'Standard', nl: 'Standaard', tr: 'Standart' },
    'r.style.retro': { de: 'Retro', en: 'Retro', fr: 'Rétro', es: 'Retro', it: 'Retrò', nl: 'Retro', tr: 'Retro' },
    'r.style.eink': { de: 'E-Ink', en: 'E-Ink', fr: 'E-Ink', es: 'E-Ink', it: 'E-Ink', nl: 'E-Ink', tr: 'E-Ink' },
    'r.shift': { de: 'Einbrennschutz (Bild wandert minimal)', en: 'Burn-in protection (image shifts slightly)', fr: 'Protection anti-brûlure (l’image bouge légèrement)', es: 'Protección anti-quemado (la imagen se desplaza)', it: 'Protezione burn-in (l’immagine si sposta)', nl: 'Inbrandbeveiliging (beeld verschuift licht)', tr: 'Ekran yanma koruması (görüntü hafifçe kayar)' },
    'r.look.hint': { de: 'Retro und E-Ink nutzen Bildfilter – auf einem älteren Raspberry Pi kann das etwas ruckeln.', en: 'Retro and E-Ink use image filters – on an older Raspberry Pi they may stutter a bit.', fr: 'Rétro et E-Ink utilisent des filtres d’image – cela peut ramer sur un vieux Raspberry Pi.', es: 'Retro y E-Ink usan filtros de imagen; en una Raspberry Pi antigua pueden ir a tirones.', it: 'Retrò ed E-Ink usano filtri immagine: su un Raspberry Pi datato possono scattare.', nl: 'Retro en E-Ink gebruiken beeldfilters – op een oudere Raspberry Pi kan dat haperen.', tr: 'Retro ve E-Ink görüntü filtresi kullanır; eski bir Raspberry Pi’de takılabilir.' },
    'r.sec.notify': { de: 'Benachrichtigungen', en: 'Notifications', fr: 'Notifications', es: 'Notificaciones', it: 'Notifiche', nl: 'Meldingen', tr: 'Bildirimler' },
    'r.rare': { de: 'Meldung bei seltenen Flugzeugen und neuen Typen', en: 'Alert for rare aircraft and new types', fr: 'Alerte pour avions rares et nouveaux types', es: 'Aviso por aviones raros y tipos nuevos', it: 'Avviso per aerei rari e nuovi tipi', nl: 'Melding bij zeldzame vliegtuigen en nieuwe typen', tr: 'Nadir uçaklar ve yeni tipler için bildirim' },
    'r.watch': { de: 'Beobachtungsliste (Rufzeichen, Kennzeichen oder Hex, mit Komma getrennt)', en: 'Watchlist (callsign, registration or hex, comma separated)', fr: 'Liste de suivi (indicatif, immatriculation ou hex, séparés par des virgules)', es: 'Lista de seguimiento (indicativo, matrícula o hex, separados por comas)', it: 'Lista di controllo (nominativo, marche o hex, separati da virgola)', nl: 'Volglijst (roepletters, registratie of hex, met komma’s)', tr: 'İzleme listesi (çağrı kodu, tescil veya hex, virgülle ayır)' },
    'r.watch.ph': { de: 'z. B. DLH400, D-AIMA, 3C65A1', en: 'e.g. DLH400, D-AIMA, 3C65A1', fr: 'p. ex. AFR1234, F-GKXA, 3944EE', es: 'p. ej. IBE3105, EC-MXV, 346123', it: 'es. AZA610, I-BIKE, 300123', nl: 'bijv. KLM1234, PH-BXA, 484123', tr: 'örn. THY1, TC-JNA, 4BA123' },
    'r.ntfy.server': { de: 'ntfy-Server', en: 'ntfy server', fr: 'Serveur ntfy', es: 'Servidor ntfy', it: 'Server ntfy', nl: 'ntfy-server', tr: 'ntfy sunucusu' },
    'r.ntfy.topic': { de: 'ntfy-Thema (Topic)', en: 'ntfy topic', fr: 'Sujet ntfy (topic)', es: 'Tema ntfy (topic)', it: 'Argomento ntfy (topic)', nl: 'ntfy-onderwerp (topic)', tr: 'ntfy konusu (topic)' },
    'r.ntfy.topic.ph': { de: 'z. B. himmel-meinname-4711', en: 'e.g. sky-myname-4711', fr: 'p. ex. ciel-monnom-4711', es: 'p. ej. cielo-minombre-4711', it: 'es. cielo-mionome-4711', nl: 'bijv. lucht-mijnnaam-4711', tr: 'örn. gokyuzu-adim-4711' },
    'r.tg.token': { de: 'Telegram-Bot-Token', en: 'Telegram bot token', fr: 'Jeton du bot Telegram', es: 'Token del bot de Telegram', it: 'Token del bot Telegram', nl: 'Telegram-bottoken', tr: 'Telegram bot jetonu' },
    'r.tg.chat': { de: 'Telegram-Chat-ID', en: 'Telegram chat ID', fr: 'ID du chat Telegram', es: 'ID del chat de Telegram', it: 'ID chat Telegram', nl: 'Telegram-chat-ID', tr: 'Telegram sohbet kimliği' },
    'r.notify.hint': { de: 'Alles ist optional. Die Zugangsdaten liegen nur auf dem NAS (data/config.json). Verwende ein schwer erratbares ntfy-Thema.', en: 'All optional. The credentials are stored only on your server (data/config.json). Use a hard-to-guess ntfy topic.', fr: 'Tout est facultatif. Les identifiants restent sur votre serveur (data/config.json). Utilisez un sujet ntfy difficile à deviner.', es: 'Todo es opcional. Las credenciales solo se guardan en tu servidor (data/config.json). Usa un tema de ntfy difícil de adivinar.', it: 'Tutto facoltativo. Le credenziali restano solo sul tuo server (data/config.json). Usa un argomento ntfy difficile da indovinare.', nl: 'Alles is optioneel. De inloggegevens staan alleen op je server (data/config.json). Gebruik een moeilijk te raden ntfy-onderwerp.', tr: 'Hepsi isteğe bağlı. Bilgiler yalnızca sunucunda saklanır (data/config.json). Tahmin edilmesi zor bir ntfy konusu kullan.' },
    'r.save': { de: 'Speichern', en: 'Save', fr: 'Enregistrer', es: 'Guardar', it: 'Salva', nl: 'Opslaan', tr: 'Kaydet' },
    'r.test': { de: 'Test-Nachricht senden', en: 'Send test message', fr: 'Envoyer un message test', es: 'Enviar mensaje de prueba', it: 'Invia messaggio di prova', nl: 'Testbericht sturen', tr: 'Test mesajı gönder' },
    'r.sec.lang': { de: 'Sprache', en: 'Language', fr: 'Langue', es: 'Idioma', it: 'Lingua', nl: 'Taal', tr: 'Dil' },
    'r.lang.hint': { de: 'Gilt für Display, Fernbedienung und Benachrichtigungen.', en: 'Applies to the display, this remote and notifications.', fr: 'S’applique à l’écran, à cette télécommande et aux notifications.', es: 'Se aplica a la pantalla, este mando y las notificaciones.', it: 'Vale per display, telecomando e notifiche.', nl: 'Geldt voor scherm, afstandsbediening en meldingen.', tr: 'Ekran, uzaktan kumanda ve bildirimler için geçerli.' },
    'm.radius': { de: 'Umkreis auf {km} km gestellt.', en: 'Radius set to {km} km.', fr: 'Rayon réglé sur {km} km.', es: 'Radio ajustado a {km} km.', it: 'Raggio impostato a {km} km.', nl: 'Straal ingesteld op {km} km.', tr: 'Yarıçap {km} km olarak ayarlandı.' },
    'm.noconn': { de: 'Keine Verbindung.', en: 'No connection.', fr: 'Pas de connexion.', es: 'Sin conexión.', it: 'Nessuna connessione.', nl: 'Geen verbinding.', tr: 'Bağlantı yok.' },
    'm.saved': { de: 'Gespeichert: {n}. Das Display lädt die Flüge für den neuen Standort.', en: 'Saved: {n}. The display is loading flights for the new location.', fr: 'Enregistré : {n}. L’écran charge les vols du nouveau lieu.', es: 'Guardado: {n}. La pantalla carga los vuelos de la nueva ubicación.', it: 'Salvato: {n}. Il display carica i voli della nuova posizione.', nl: 'Opgeslagen: {n}. Het scherm laadt de vluchten voor de nieuwe locatie.', tr: 'Kaydedildi: {n}. Ekran yeni konumun uçuşlarını yüklüyor.' },
    'm.needaddr': { de: 'Bitte eine Adresse oder einen Ort eingeben.', en: 'Please enter an address or place.', fr: 'Veuillez saisir une adresse ou un lieu.', es: 'Introduce una dirección o un lugar.', it: 'Inserisci un indirizzo o un luogo.', nl: 'Voer een adres of plaats in.', tr: 'Lütfen bir adres veya yer gir.' },
    'm.searching': { de: 'Suche …', en: 'Searching …', fr: 'Recherche …', es: 'Buscando …', it: 'Ricerca …', nl: 'Zoeken …', tr: 'Aranıyor …' },
    'm.pickN': { de: 'Bitte den richtigen Treffer antippen:', en: 'Please tap the right result:', fr: 'Touchez le bon résultat :', es: 'Toca el resultado correcto:', it: 'Tocca il risultato giusto:', nl: 'Tik op het juiste resultaat:', tr: 'Doğru sonuca dokun:' },
    'm.pick1': { de: 'Treffer antippen, um den Standort zu übernehmen:', en: 'Tap the result to use this location:', fr: 'Touchez le résultat pour utiliser ce lieu :', es: 'Toca el resultado para usar esta ubicación:', it: 'Tocca il risultato per usare questa posizione:', nl: 'Tik op het resultaat om deze locatie te gebruiken:', tr: 'Bu konumu kullanmak için sonuca dokun:' },
    'm.coords': { de: 'Bitte Breiten- und Längengrad angeben.', en: 'Please enter latitude and longitude.', fr: 'Veuillez saisir latitude et longitude.', es: 'Introduce latitud y longitud.', it: 'Inserisci latitudine e longitudine.', nl: 'Voer breedte- en lengtegraad in.', tr: 'Lütfen enlem ve boylam gir.' },
    'm.myplace': { de: 'Mein Standort', en: 'My location', fr: 'Mon lieu', es: 'Mi ubicación', it: 'La mia posizione', nl: 'Mijn locatie', tr: 'Konumum' },
    'm.locsaved': { de: 'Ort gespeichert.', en: 'Location saved.', fr: 'Lieu enregistré.', es: 'Ubicación guardada.', it: 'Posizione salvata.', nl: 'Locatie opgeslagen.', tr: 'Konum kaydedildi.' },
    'm.saved2': { de: 'Gespeichert.', en: 'Saved.', fr: 'Enregistré.', es: 'Guardado.', it: 'Salvato.', nl: 'Opgeslagen.', tr: 'Kaydedildi.' },
    'm.sending': { de: 'Sende …', en: 'Sending …', fr: 'Envoi …', es: 'Enviando …', it: 'Invio …', nl: 'Verzenden …', tr: 'Gönderiliyor …' },
    'm.sent': { de: 'Test-Nachricht wurde gesendet.', en: 'Test message sent.', fr: 'Message test envoyé.', es: 'Mensaje de prueba enviado.', it: 'Messaggio di prova inviato.', nl: 'Testbericht verzonden.', tr: 'Test mesajı gönderildi.' },
    'm.unreach': { de: 'Nicht erreichbar.', en: 'Not reachable.', fr: 'Injoignable.', es: 'No disponible.', it: 'Non raggiungibile.', nl: 'Niet bereikbaar.', tr: 'Ulaşılamıyor.' },

    // ---- Server (Fehler, Push) / server errors and push
    'e.geo.empty': { de: 'Bitte eine Adresse oder einen Ort eingeben.', en: 'Please enter an address or place.', fr: 'Veuillez saisir une adresse ou un lieu.', es: 'Introduce una dirección o un lugar.', it: 'Inserisci un indirizzo o un luogo.', nl: 'Voer een adres of plaats in.', tr: 'Lütfen bir adres veya yer gir.' },
    'e.geo.notfound': { de: 'Nichts gefunden. Versuch es mit Straße, Hausnummer und Ort.', en: 'Nothing found. Try street, number and city.', fr: 'Rien trouvé. Essayez rue, numéro et ville.', es: 'No se encontró nada. Prueba con calle, número y ciudad.', it: 'Nessun risultato. Prova con via, numero e città.', nl: 'Niets gevonden. Probeer straat, nummer en plaats.', tr: 'Sonuç yok. Sokak, numara ve şehir dene.' },
    'e.geo.down': { de: 'Die Adresssuche ist gerade nicht erreichbar.', en: 'Address search is currently unavailable.', fr: 'La recherche d’adresse est indisponible.', es: 'La búsqueda de direcciones no está disponible.', it: 'La ricerca indirizzi non è al momento disponibile.', nl: 'Adres zoeken is nu niet beschikbaar.', tr: 'Adres arama şu an kullanılamıyor.' },
    'e.push.none': { de: 'Es ist weder ntfy noch Telegram eingerichtet.', en: 'Neither ntfy nor Telegram is set up.', fr: 'Ni ntfy ni Telegram n’est configuré.', es: 'No hay ntfy ni Telegram configurado.', it: 'Né ntfy né Telegram sono configurati.', nl: 'Noch ntfy noch Telegram is ingesteld.', tr: 'ntfy de Telegram da kurulu değil.' },
    'e.push.failed': { de: 'Senden fehlgeschlagen: {e}', en: 'Sending failed: {e}', fr: 'Échec de l’envoi : {e}', es: 'Error al enviar: {e}', it: 'Invio non riuscito: {e}', nl: 'Verzenden mislukt: {e}', tr: 'Gönderilemedi: {e}' },
    'p.test.title': { de: 'Aircraft Monitor: Test', en: 'Aircraft Monitor: test', fr: 'Aircraft Monitor : test', es: 'Aircraft Monitor: prueba', it: 'Aircraft Monitor: prova', nl: 'Aircraft Monitor: test', tr: 'Aircraft Monitor: test' },
    'p.test.msg': { de: 'Wenn du das liest, funktionieren die Benachrichtigungen.', en: 'If you can read this, notifications work.', fr: 'Si vous lisez ceci, les notifications fonctionnent.', es: 'Si lees esto, las notificaciones funcionan.', it: 'Se leggi questo, le notifiche funzionano.', nl: 'Als je dit leest, werken de meldingen.', tr: 'Bunu okuyorsan bildirimler çalışıyor.' },
  };

  // Ersetzt {name}-Platzhalter / fills {name} placeholders
  function fmt(s, vars) {
    return vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : String(s);
  }
  function translate(lang, key, vars) {
    const row = D[key];
    if (!row) return key;
    return fmt(row[lang] != null ? row[lang] : row.en != null ? row.en : key, vars);
  }
  // 'de-AT' -> 'de'; unbekannt -> null
  function pick(code) {
    const c = String(code || '').toLowerCase().slice(0, 2);
    return LANGS[c] ? c : null;
  }

  const api = { LANGS, D, translate, pick, fmt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HM_I18N = api;
})(typeof window !== 'undefined' ? window : globalThis);
