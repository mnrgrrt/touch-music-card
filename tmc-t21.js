// GENERATED FILE - do not edit. Edit src/touch-music-card.js and translations/*.json,
// then run `node build.mjs` (a GitHub Action does this on every push to main).

// touch-music-card
//
// One Lovelace card for Music Assistant, built for touch panels and Google Nest
// Hub cast dashboards (1024x600): speakers, volume, now playing, tiles for the
// music you reach for, and search with an on-screen keyboard that drills down
// into albums, artists and playlists.
//
// It talks to Music Assistant directly - music_assistant.search to find things,
// music_assistant.play_media to start them, browse_media to open them - instead
// of going through a media_player abstraction. That is the whole reason it works
// with whatever providers you have enabled: local files, Jellyfin, Plex, Subsonic,
// YouTube Music, Spotify, radio. The card never knows which one answered.
//
// Two decisions worth knowing about:
//
//   on-screen keyboard   A cast dashboard on a Nest Hub has no keyboard, and
//                        speaking to it hands you back to Google and closes the
//                        dashboard. So the card brings its own keys.
//   volume_max           A soundbar can be loud at 20%. Mapping the whole slider
//                        onto 0-20% turns a useless first fifth into the full
//                        range. The card never writes a volume you did not ask for.
//
// https://github.com/mnrgrrt/touch-music-card - MIT licensed.

const VERSIE = '2.9.0';

const KLEIN = (u) => (u || '')
  .replace('ab67616d0000b273', 'ab67616d00004851')
  .replace('ab67616d00001e02', 'ab67616d00004851')
  .replace('mosaic.scdn.co/640/', 'mosaic.scdn.co/60/');

const GROOT = (u) => (u || '')
  .replace('ab67616d0000b273', 'ab67616d00001e02')
  .replace('mosaic.scdn.co/640/', 'mosaic.scdn.co/300/');

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const SPEELT = ['playing', 'paused', 'buffering'];

// Music Assistant serves the covers it proxies itself over plain http, on its
// own address. On a dashboard opened over https - Nabu Casa, a reverse proxy -
// the browser refuses to load those as mixed content and you get an empty
// square with a console warning per image. An honest empty is better than a
// broken one, so such a url is treated as absent and the icon takes over.
// An http image on an https dashboard is blocked as mixed content. For a public
// site (a radio station's logo, say) the same file is almost always there over
// https too, so ask for that. An address on your own network - Music Assistant's
// imageproxy on http://192.168.x.x:8095 - has no https twin, so it is dropped
// and the tile falls back to its icon.
const LOKAAL = /^(localhost|\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:]+\]|[^.]+|.+\.(local|lan|home|internal))$/i;
const VEILIG = (u) => {
  const s = String(u || '');
  if (!s) return '';
  const https = typeof location !== 'undefined' && location.protocol === 'https:';
  if (!https || s.slice(0, 5).toLowerCase() !== 'http:') return s;
  const m = s.match(/^http:\/\/([^/:?#]+)(:\d+)?/i);
  if (!m || m[2] || LOKAAL.test(m[1])) return '';
  return 'https:' + s.slice(5);
};

// A Music Assistant uri is <provider>://<type>/<id>. The type is the half that
// tells us which library to look in.
const SOORT_VAN = (uri) => ((uri || '').split('://')[1] || '').split('/')[0] || '';

// Waar een uri vandaan komt: 'library' of een muziekdienst (spotify--xxxx, ...).
const BRON = (uri) => (uri || '').split('://')[0];
// {name} en dergelijke in een vertaalde tekst invullen.
const VUL = (tekst, w) => String(tekst || '').replace(/\{(\w+)\}/g, (m, k) => (k in w ? w[k] : m));
const naamVan = (it) => (it && (it.name || it.title)) || '';
// Toevoegingen die geen andere uitvoering zijn, maar een andere uitgave.
const DUBBEL = /remaster|deluxe|edition|version|versie|mono|stereo|edit\b|bonus|single|anniversary|expanded/i;
const SLEUTEL = (naam) => String(naam || '').toLowerCase()
  .replace(/\s*[(\[]([^)\]]*)[)\]]/g, (m, binnen) => (DUBBEL.test(binnen) ? '' : m))
  .replace(/\s+-\s+(.*)$/, (m, rest) => (DUBBEL.test(rest) ? '' : m))
  .replace(/\s+/g, ' ').trim();
const VERZAMEL = /greatest hits|best of|the best|collection|essentials|anthology|\bhits\b|ultimate|definitive|gold\b|platinum/i;
const BEWAARD = new Map();
const PAGINAS = new Map();

// Directe koppeling met Music Assistant via de ingress van de add-on. Loopt over
// hetzelfde adres als het dashboard (homeassistant.local, Nabu Casa, eigen
// domein), dus geen http/https-probleem en geen sleutel. Lukt het niet (geen
// add-on, geen beheerder, oude versie), dan valt de kaart stil terug op HA.
const MA = { ws: null, wacht: null, mis: 0, n: 0 };
const maVerbind = (hass) => {
  if (MA.ws && MA.ws.readyState === 1) return Promise.resolve(MA);
  if (MA.mis && Date.now() - MA.mis < 10 * 60 * 1000) return Promise.resolve(null);
  if (MA.wacht) return MA.wacht;
  MA.wacht = (async () => {
    try {
      if (!hass || !hass.user || !hass.user.is_admin) throw new Error('geen beheerder');
      const sup = (endpoint, method) => hass.callWS({ type: 'supervisor/api', endpoint, method: method || 'get' });
      const lijst = await sup('/addons');
      const ad = ((lijst && lijst.addons) || []).find((a) => /music.?assistant/i.test(`${a.slug} ${a.name}`) && a.state === 'started');
      if (!ad) throw new Error('geen add-on');
      const info = await sup(`/addons/${ad.slug}/info`);
      if (!info || !info.ingress_entry) throw new Error('geen ingress');
      const sessie = await sup('/ingress/session', 'post');
      const veilig = location.protocol === 'https:';
      document.cookie = `ingress_session=${sessie.session};path=/api/hassio_ingress/;SameSite=Strict${veilig ? ';Secure' : ''}`;
      const ws = new WebSocket(`${veilig ? 'wss' : 'ws'}://${location.host}${info.ingress_entry}/ws`);
      await new Promise((ok, nee) => {
        ws.onmessage = () => ok();
        ws.onerror = () => nee(new Error('ws'));
        ws.onclose = () => nee(new Error('ws dicht'));
        setTimeout(() => nee(new Error('ws traag')), 8000);
      });
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = () => { MA.ws = null; };
      MA.ws = ws;
      return MA;
    } catch (e) {
      MA.mis = Date.now();
      return null;
    } finally {
      MA.wacht = null;
    }
  })();
  return MA.wacht;
};
const maVraag = (command, args, ms) => new Promise((ok, nee) => {
  const ws = MA.ws;
  if (!ws || ws.readyState !== 1) { nee(new Error('geen verbinding')); return; }
  const id = `tmc${++MA.n}`;
  const delen = [];
  const klaar = () => { ws.removeEventListener('message', h); clearTimeout(tijd); };
  const h = (e) => {
    let m;
    try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.message_id !== id) return;
    if (m.partial) { delen.push(...(m.result || [])); return; }
    klaar();
    if (m.error_code) nee(new Error(`${m.error_code} ${m.details || ''}`));
    else ok(delen.length ? delen.concat(m.result || []) : m.result);
  };
  const tijd = setTimeout(() => { klaar(); nee(new Error('timeout')); }, ms || 30000);
  ws.addEventListener('message', h);
  ws.send(JSON.stringify({ message_id: id, command, args }));
});
const SOORT_VOLGORDE = { album: 0, ep: 1, single: 2, live: 3, compilation: 4 };

// How long a fetched library list stays good. Music Assistant does not change
// from second to second, and a cast dashboard is open for days: too short and
// the card hangs on the wire, too long and a new playlist stays invisible.
const BIB_TTL = 10 * 60 * 1000;
// The picture of a library item as Music Assistant itself returns it: the
// first image that can be loaded from outside its server.
const MA_BEELD = (it) => {
  const l = ((it && it.metadata) || {}).images || [];
  const b = l.find((x) => x.remotely_accessible && x.type === 'thumb') || l.find((x) => x.remotely_accessible);
  return b ? b.path : (it && it.image) || undefined;
};
const BIB_MAX = 500;

const SOORTEN = [
  { key: 'track', lijst: true, veld: 'tracks' },
  { key: 'album', lijst: false, veld: 'albums' },
  { key: 'artist', lijst: false, veld: 'artists' },
  { key: 'playlist', lijst: false, veld: 'playlists' },
];

// Interface strings. They live in translations/<language>.json and build.mjs
// puts them in here when the release file is made. The card picks the language
// of Home Assistant, or the one set with `language:` in the card config.
// A missing string falls back to English.
const TAAL = {
  "en": {
    "languageName": "English",
    "types": {
      "track": "Tracks",
      "album": "Albums",
      "artist": "Artists",
      "playlist": "Playlists",
      "radio": "Radio stations"
    },
    "searchPlaceholder": "Search artist, album or track",
    "showKeys": "KEYS",
    "hideKeys": "HIDE",
    "search": "SEARCH",
    "clear": "Clear",
    "space": "space",
    "searching": "Searching...",
    "noResults": "No results.",
    "noCategories": "No categories configured.",
    "back": "Back",
    "results": "Results",
    "playAll": "Play all",
    "loading": "Loading...",
    "sourceFailed": "Could not load this. Trying again in a moment.",
    "sourceEmpty": "Nothing here.",
    "noTracks": "No tracks found.",
    "track": "track",
    "tracks": "tracks",
    "hours": "h",
    "minutes": "min",
    "nothingPlaying": "Nothing playing",
    "playerNotFound": "Player not found",
    "noMaInfo": "No track info from Music Assistant",
    "noMaInfoHelp": "In Music Assistant, switch on \"Expose this player to Home Assistant\" for this speaker. See the README.",
    "playingOn": "playing on",
    "shuffle": "Shuffle",
    "repeat": "Repeat",
    "whoListens": "Who's listening?",
    "artist": {
      "overview": "Overview",
      "tracks": "Tracks",
      "albums": "Albums",
      "playlists": "Playlists",
      "radios": "Radio",
      "topTracks": "Top tracks",
      "tracksPlain": "Tracks",
      "yourTracks": "Your tracks",
      "moreBy": "More by {name}",
      "loadAll": "Load all tracks",
      "fetching": "Fetching albums: {done} of {total}",
      "play": "Play",
      "shuffle": "Shuffle",
      "radio": "Radio",
      "radioArtist": "{name} radio",
      "radioTrack": "Radio based on {name}",
      "latestAlbum": "Latest album",
      "nothing": "Nothing found.",
      "slow": "The music service is not responding, you only see your own library.",
      "retrying": "Trying again in half a minute.",
      "tryLater": "Please try again later.",
      "kinds": {
        "album": "Album",
        "ep": "EP",
        "single": "Single",
        "live": "Live",
        "compilation": "Compilation"
      },
      "noMassQueue": "Only the albums a search finds. Install the HACS integration mass_queue for the full discography."
    },
    "editor": {
      "general": "General",
      "speakers": "Speakers",
      "categories": "Categories",
      "navigation": "Navigation buttons",
      "config_entry_id": "Music Assistant",
      "height": "Card height (pixels)",
      "fill": "Fill the screen below the card (ignores the height above)",
      "fill_margin": "Space at the bottom when filling (px)",
      "volume_max": "Maximum volume (%, also the end of the slider)",
      "volume_start": "Drop back to (%) when starting above that maximum",
      "volume_step": "Volume step per press (%)",
      "language": "Language",
      "limit": "Search results per type",
      "search_types": "Searchable",
      "tile_action": "Tapping a tile",
      "keyboard": "On-screen keyboard",
      "keyboard_layout": "Keyboard layout",
      "arrows": "Scroll buttons next to lists",
      "zone_labels": "Show the speaker names next to their icons",
      "zone_icons": "Icons on the speaker buttons",
      "two_line_names": "Long playlist names on two lines when there is room",
      "profile_entity": "Helper that holds the chosen person (optional)",
      "profile_reset": "Back to the first person after (minutes, without helper)",
      "transfer_on_switch": "Move the queue when switching speaker",
      "retry_next": "Re-send skip if nothing happens (Chromecast)",
      "followHa": "Follow Home Assistant",
      "showTracks": "Show its tracks",
      "playIt": "Play it",
      "name": "Name",
      "entity": "Player",
      "volume": "Volume goes to (optional: player, input_number or number)",
      "icon": "Icon",
      "turn_off": "First switch off (optional)",
      "unjoin": "First detach (optional)",
      "joinLeader": "First group onto (optional)",
      "joinMembers": "these speakers",
      "uri": "Media id",
      "image": "Cover image URL (optional)",
      "image_entity": "Image entity (optional)",
      "uriHint": "A Music Assistant media id, for example library://playlist/65. Developer tools > Actions > \"Music Assistant: Search\" returns the id of anything you search for - see the README.",
      "play": "Play straight away",
      "radio": "Radio mode",
      "path": "Dashboard path",
      "tiles": "Tiles",
      "addSpeaker": "Add speaker",
      "addCategory": "Add category",
      "addTile": "Add tile",
      "addButton": "Add button",
      "remove": "Remove",
      "unnamed": "Unnamed",
      "display": "Display",
      "playingHeader": "Playing",
      "searchHeader": "Search",
      "tilesFrom": "Tiles come from",
      "sourceManual": "A list I make myself",
      "sourceAuto": "Music Assistant fills it",
      "media_type": "What kind",
      "order_by": "Order",
      "favorite": "Favourites only",
      "count": "How many tiles",
      "autoTiles": "filled by Music Assistant",
      "orderDefault": "Library order",
      "orderRecent": "Recently played",
      "orderNew": "Recently added",
      "orderRandom": "Random",
      "layout": "Layout",
      "layoutAuto": "Automatic: player on top when the screen stands upright",
      "layoutColumns": "Always two columns",
      "layoutStacked": "Always player on top",
      "show_volume": "Show volume control",
      "massQueueTip": "Recommended: install the HACS integration mass_queue. Then the artist page shows the full discography, also on a Nest Hub. Without it you only get the albums a search finds.",
      "massQueueFound": "mass_queue found. The artist page shows the full discography.",
      "scale": "Size",
      "scaleAuto": "Automatic: two columns grow on a wide screen",
      "scaleOff": "Normal (×1, as on a Nest Hub)",
      "decimal": ".",
      "scaleHint": "Makes everything in the card bigger or smaller. Automatic leaves a Nest Hub as it is and grows on a wide tablet.",
      "player_width": "Width of the player",
      "playerWidthHint": "Share of the card for the player, in two columns. 28% is the normal size."
    }
  },
  "nb": {
    "languageName": "Norsk bokmål",
    "types": {
      "track": "Spor",
      "album": "Album",
      "artist": "Artister",
      "playlist": "Spillelister",
      "radio": "Radiostasjoner"
    },
    "searchPlaceholder": "Søk etter artist, album eller spor",
    "showKeys": "TASTER",
    "hideKeys": "SKJUL",
    "search": "SØK",
    "clear": "Tøm",
    "space": "mellomrom",
    "searching": "Søker...",
    "noResults": "Ingen resultater.",
    "noCategories": "Ingen kategorier er konfigurert.",
    "back": "Tilbake",
    "results": "Resultater",
    "playAll": "Spill av alle",
    "loading": "Laster...",
    "sourceFailed": "Kunne ikke hente dette. Prøver igjen om litt.",
    "sourceEmpty": "Ingenting her.",
    "noTracks": "Ingen spor funnet.",
    "track": "spor",
    "tracks": "spor",
    "hours": "t",
    "minutes": "min",
    "nothingPlaying": "Ingenting spilles av",
    "playerNotFound": "Fant ikke avspilleren",
    "noMaInfo": "Ingen sporinformasjon fra Music Assistant",
    "noMaInfoHelp": "Slå på \"Expose this player to Home Assistant\" for denne høyttaleren i Music Assistant. Se README.",
    "playingOn": "spilles av på",
    "shuffle": "Tilfeldig rekkefølge",
    "repeat": "Gjenta",
    "whoListens": "Hvem lytter?",
    "artist": {
      "overview": "Oversikt",
      "tracks": "Spor",
      "albums": "Album",
      "playlists": "Spillelister",
      "radios": "Radio",
      "topTracks": "Mest populære",
      "tracksPlain": "Spor",
      "yourTracks": "Dine spor",
      "moreBy": "Mer fra {name}",
      "loadAll": "Last inn alle spor",
      "fetching": "Henter album: {done} av {total}",
      "play": "Spill av",
      "shuffle": "Tilfeldig",
      "radio": "Radio",
      "radioArtist": "{name}-radio",
      "radioTrack": "Radio basert på {name}",
      "latestAlbum": "Nyeste album",
      "nothing": "Ingenting funnet.",
      "slow": "Musikktjenesten svarer ikke nå, du ser bare ditt eget bibliotek.",
      "retrying": "Prøver igjen om et halvt minutt.",
      "tryLater": "Prøv igjen senere.",
      "kinds": {
        "album": "Album",
        "ep": "EP",
        "single": "Singel",
        "live": "Live",
        "compilation": "Samlealbum"
      },
      "noMassQueue": "Bare albumene et søk finner. Installer HACS-integrasjonen mass_queue for hele diskografien."
    },
    "editor": {
      "general": "Generelt",
      "speakers": "Høyttalere",
      "categories": "Kategorier",
      "navigation": "Navigasjonsknapper",
      "config_entry_id": "Music Assistant",
      "height": "Kortets høyde (piksler)",
      "fill": "Fyll skjermen under kortet (ignorerer angitt høyde)",
      "fill_margin": "Avstand nederst ved utfylling (px)",
      "volume_max": "Maksimalt volum (%, også slutten av glidebryteren)",
      "volume_start": "Reduser til (%) ved oppstart hvis volumet er høyere enn maksimum",
      "volume_step": "Volumsteg per trykk (%)",
      "language": "Språk",
      "limit": "Antall søkeresultater per type",
      "search_types": "Søkbare typer",
      "tile_action": "Ved trykk på en flis",
      "keyboard": "Tastatur på skjermen",
      "keyboard_layout": "Tastaturoppsett",
      "arrows": "Rulleknapper ved siden av lister",
      "zone_labels": "Vis navnene på høyttalerne ved siden av ikonet",
      "zone_icons": "Ikoner på høyttalerknappene",
      "two_line_names": "Lange navn på lister over to linjer når det er plass",
      "profile_entity": "Hjelper som husker valgt person (valgfritt)",
      "profile_reset": "Tilbake til første person etter (minutter, uten hjelper)",
      "transfer_on_switch": "Flytt avspillingskøen ved bytte av høyttaler",
      "retry_next": "Send hopp over-kommandoen på nytt hvis ingenting skjer (Chromecast)",
      "followHa": "Følg Home Assistant",
      "showTracks": "Vis sporene",
      "playIt": "Spill av",
      "name": "Navn",
      "entity": "Avspiller",
      "volume": "Volumstyring for (valgfritt: player, input_number eller number)",
      "icon": "Ikon",
      "turn_off": "Slå av først (valgfritt)",
      "unjoin": "Koble fra gruppe først (valgfritt)",
      "joinLeader": "Grupper først sammen med (valgfritt)",
      "joinMembers": "disse høyttalerne",
      "uri": "Medie-ID",
      "image": "URL til omslagsbilde (valgfritt)",
      "image_entity": "Bildeentitet (valgfritt)",
      "uriHint": "En Music Assistant-medie-ID, for eksempel library://playlist/65. Utviklerverktøy > Handlinger > «Music Assistant: Search» gir deg ID-en til det du søker etter. Se README.",
      "play": "Spill av umiddelbart",
      "radio": "Radiomodus",
      "path": "Dashboard-sti",
      "tiles": "Fliser",
      "addSpeaker": "Legg til høyttaler",
      "addCategory": "Legg til kategori",
      "addTile": "Legg til flis",
      "addButton": "Legg til knapp",
      "remove": "Fjern",
      "unnamed": "Uten navn",
      "display": "Visning",
      "playingHeader": "Spilles av",
      "searchHeader": "Søk",
      "tilesFrom": "Fliser hentes fra",
      "sourceManual": "En liste jeg lager selv",
      "sourceAuto": "Music Assistant fyller ut listen",
      "media_type": "Medietype",
      "order_by": "Sortering",
      "favorite": "Kun favoritter",
      "count": "Antall fliser",
      "autoTiles": "fylles ut av Music Assistant",
      "orderDefault": "Rekkefølge i biblioteket",
      "orderRecent": "Nylig spilt",
      "orderNew": "Nylig lagt til",
      "orderRandom": "Tilfeldig",
      "layout": "Oppsett",
      "layoutAuto": "Automatisk: avspilleren øverst når skjermen står på høykant",
      "layoutColumns": "Alltid to kolonner",
      "layoutStacked": "Alltid avspiller øverst",
      "show_volume": "Vis volumkontroll",
      "massQueueTip": "Anbefalt: installer HACS-integrasjonen mass_queue. Da viser artistsiden hele diskografien, også på en Nest Hub. Uten den får du bare albumene et søk finner.",
      "massQueueFound": "mass_queue funnet. Artistsiden viser hele diskografien.",
      "scale": "Størrelse",
      "scaleAuto": "Automatisk: to kolonner vokser på en bred skjerm",
      "scaleOff": "Normal (×1, som på en Nest Hub)",
      "decimal": ",",
      "scaleHint": "Gjør alt i kortet større eller mindre. Automatisk lar en Nest Hub være som den er og vokser på et bredt nettbrett.",
      "player_width": "Bredde på spilleren",
      "playerWidthHint": "Andel av kortet til spilleren, i to kolonner. 28 % er vanlig bredde."
    }
  },
  "nl": {
    "languageName": "Nederlands",
    "types": {
      "track": "Nummers",
      "album": "Albums",
      "artist": "Artiesten",
      "playlist": "Playlists",
      "radio": "Radiozenders"
    },
    "searchPlaceholder": "Zoek artiest, album of nummer",
    "showKeys": "TOETSEN",
    "hideKeys": "VERBERG",
    "search": "ZOEK",
    "clear": "Wissen",
    "space": "spatie",
    "searching": "Bezig met zoeken...",
    "noResults": "Geen resultaten.",
    "noCategories": "Geen categorieen ingesteld.",
    "back": "Terug",
    "results": "Resultaten",
    "playAll": "Speel alles",
    "loading": "Bezig met ophalen...",
    "sourceFailed": "Kon dit niet ophalen. Zo meteen opnieuw.",
    "sourceEmpty": "Hier staat niets in.",
    "noTracks": "Geen nummers gevonden.",
    "track": "nummer",
    "tracks": "nummers",
    "hours": "u",
    "minutes": "min",
    "nothingPlaying": "Niets aan het spelen",
    "playerNotFound": "Speler niet gevonden",
    "noMaInfo": "Geen nummerinfo van Music Assistant",
    "noMaInfoHelp": "Zet in Music Assistant \"Expose this player to Home Assistant\" aan voor deze speaker. Zie de README.",
    "playingOn": "speelt op",
    "shuffle": "Willekeurige volgorde",
    "repeat": "Herhalen",
    "whoListens": "Wie luistert er?",
    "artist": {
      "overview": "Overzicht",
      "tracks": "Nummers",
      "albums": "Albums",
      "playlists": "Playlists",
      "radios": "Radio's",
      "topTracks": "Topnummers",
      "tracksPlain": "Nummers",
      "yourTracks": "Jouw nummers",
      "moreBy": "Meer van {name}",
      "loadAll": "Alle nummers laden",
      "fetching": "Albums ophalen: {done} van {total}",
      "play": "Speel",
      "shuffle": "Shuffle",
      "radio": "Radio",
      "radioArtist": "Radio op {name}",
      "radioTrack": "Radio op basis van {name}",
      "latestAlbum": "Nieuwste album",
      "nothing": "Niets gevonden.",
      "slow": "De muziekdienst geeft nu geen antwoord, je ziet alleen je eigen bibliotheek.",
      "retrying": "Over een halve minuut wordt het opnieuw geprobeerd.",
      "tryLater": "Probeer het later nog eens.",
      "kinds": {
        "album": "Album",
        "ep": "EP",
        "single": "Single",
        "live": "Live",
        "compilation": "Verzamelalbum"
      },
      "noMassQueue": "Alleen de albums die de zoekfunctie vindt. Installeer de HACS-integratie mass_queue voor de volledige discografie."
    },
    "editor": {
      "general": "Algemeen",
      "speakers": "Speakers",
      "categories": "Categorieen",
      "navigation": "Navigatieknoppen",
      "config_entry_id": "Music Assistant",
      "height": "Hoogte van de kaart (pixels)",
      "fill": "Vult het scherm onder de kaart (hoogte hierboven vervalt dan)",
      "fill_margin": "Ruimte onderaan bij vullen (px)",
      "volume_max": "Maximum volume (%, tevens einde van de schuif)",
      "volume_start": "Bij starten terugzetten naar (%) als het daarboven staat",
      "volume_step": "Volumestap per druk (%)",
      "language": "Taal",
      "limit": "Zoekresultaten per soort",
      "search_types": "Waarop zoeken",
      "tile_action": "Tegel aantikken",
      "keyboard": "Schermtoetsenbord",
      "keyboard_layout": "Toetsenbordindeling",
      "arrows": "Scrolknoppen naast lijsten",
      "zone_labels": "Namen van de speakers naast het icoon tonen",
      "zone_icons": "Iconen op de speakerknoppen",
      "two_line_names": "Lange namen van lijsten op twee regels als er ruimte is",
      "profile_entity": "Helper die de gekozen persoon bewaart (optioneel)",
      "profile_reset": "Terug naar de eerste persoon na (minuten, zonder helper)",
      "transfer_on_switch": "Muziek meenemen bij wisselen van speaker",
      "retry_next": "Doorspoelen opnieuw sturen als er niets gebeurt (Chromecast)",
      "followHa": "Die van Home Assistant",
      "showTracks": "Nummers tonen",
      "playIt": "Meteen afspelen",
      "name": "Naam",
      "entity": "Speler",
      "volume": "Volume gaat naar (optioneel: speler, input_number of number)",
      "icon": "Icoon",
      "turn_off": "Eerst uitzetten (optioneel)",
      "unjoin": "Eerst loskoppelen (optioneel)",
      "joinLeader": "Eerst groeperen op (optioneel)",
      "joinMembers": "met deze speakers",
      "uri": "Media-id",
      "image": "Afbeelding-URL (optioneel)",
      "image_entity": "Afbeeldingsentiteit (optioneel)",
      "uriHint": "Een Music Assistant media-id, bijvoorbeeld library://playlist/65. Ontwikkelhulpmiddelen > Acties > \"Music Assistant: Search\" geeft het id van alles wat je zoekt - zie de README.",
      "play": "Meteen afspelen",
      "radio": "Radiomodus",
      "path": "Pad naar weergave",
      "tiles": "Tegels",
      "addSpeaker": "Speaker toevoegen",
      "addCategory": "Categorie toevoegen",
      "addTile": "Tegel toevoegen",
      "addButton": "Knop toevoegen",
      "remove": "Verwijderen",
      "unnamed": "Naamloos",
      "display": "Weergave",
      "playingHeader": "Afspelen",
      "searchHeader": "Zoeken",
      "tilesFrom": "Tegels komen uit",
      "sourceManual": "Een lijst die ik zelf maak",
      "sourceAuto": "Music Assistant vult hem",
      "media_type": "Wat voor soort",
      "order_by": "Volgorde",
      "favorite": "Alleen favorieten",
      "count": "Hoeveel tegels",
      "autoTiles": "gevuld door Music Assistant",
      "orderDefault": "Volgorde van de bibliotheek",
      "orderRecent": "Onlangs gespeeld",
      "orderNew": "Onlangs toegevoegd",
      "orderRandom": "Willekeurig",
      "layout": "Indeling",
      "layoutAuto": "Automatisch: speler bovenaan als het scherm staat",
      "layoutColumns": "Altijd twee kolommen",
      "layoutStacked": "Altijd speler bovenaan",
      "show_volume": "Volumeregeling tonen",
      "massQueueTip": "Aanrader: installeer de HACS-integratie mass_queue. Dan toont de artiestpagina de volledige discografie, ook op een Nest Hub. Zonder krijg je alleen de albums die de zoekfunctie vindt.",
      "massQueueFound": "mass_queue gevonden. De artiestpagina toont de volledige discografie.",
      "scale": "Grootte",
      "scaleAuto": "Automatisch: twee kolommen groeien mee op een breed scherm",
      "scaleOff": "Normaal (×1, zoals op een Nest Hub)",
      "decimal": ",",
      "scaleHint": "Maakt alles in de kaart groter of kleiner. Automatisch laat een Nest Hub zoals hij is en groeit mee op een breed tablet.",
      "player_width": "Breedte van de speler",
      "playerWidthHint": "Deel van de kaart voor de speler, bij twee kolommen. 28% is de gewone breedte."
    }
  }
};

// Letter rows of the on-screen keyboard. `keyboard_layout:` picks one; QWERTY is
// the default. Adding a layout = one more line here and one in the editor list.
const LAYOUTS = {
  qwerty: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
  azerty: ['azertyuiop', 'qsdfghjklm', 'wxcvbn'],
  nb: ['qwertyuiopå', 'asdfghjkløæ', 'zxcvbnm'],
  abc: ['abcdefghij', 'klmnopqrs', 'tuvwxyz'],
};

const STYLE = `
:host {
  display:block;
  container-type:inline-size;
  --acc:#1DB954;
  --ov1:rgba(255,255,255,.05);
  --ov2:rgba(255,255,255,.09);
  --line:rgba(255,255,255,.07);
  --zacht:rgba(255,255,255,.55);
  --flauw:rgba(255,255,255,.34);
}
/* Light or dark follows the Home Assistant theme the card actually sits in, not the
   operating system: a light dashboard on a dark laptop must still get dark text. */
:host(.licht) { --ov1:rgba(0,0,0,.04); --ov2:rgba(0,0,0,.07); --line:rgba(0,0,0,.08);
                --zacht:rgba(0,0,0,.6); --flauw:rgba(0,0,0,.38); }
* { box-sizing:border-box; }

/* Alles staat op een enkel vlak - geen losse kaartjes binnen de kaart. */
.wrap { display:grid; grid-template-columns:288px 1px minmax(0,1fr); gap:18px;
        overflow:hidden; max-width:100%; height:var(--mc-h,556px);
        padding:16px 18px; border-radius:20px;
        background:var(--ha-card-background, var(--card-background-color, #1c1c1e));
        font-family:var(--primary-font-family,sans-serif);
        color:var(--primary-text-color,#e9e9ea); font-size:14px; }
.scheiding { background:var(--line); align-self:stretch; }
.col { display:flex; flex-direction:column; min-width:0; max-width:100%; }
.col > * { max-width:100%; min-width:0; }
.right { min-width:0; max-width:100%; overflow:hidden; }
button { font:inherit; color:inherit; border:0; cursor:pointer; background:none; padding:0;
         transition:opacity .12s, color .12s, background .12s, transform .08s; }
button:active { transform:scale(.96); }
.bezig { opacity:.35 !important; }
ha-icon { pointer-events:none; }

/* zones: een segmentregelaar, geen drie losse knoppen */
.zones { display:grid; grid-template-columns:repeat(var(--zn,3),minmax(0,1fr)); gap:2px;
         background:var(--ov1); border-radius:11px; padding:3px; flex:0 0 auto; }
.zones button { height:32px; border-radius:9px; display:flex; align-items:center;
                justify-content:center; position:relative; color:var(--flauw); }
.zones button.on { background:var(--ov2); color:var(--primary-text-color,#e9e9ea); }
.zones ha-icon { --mdc-icon-size:19px; }
.zones button.on ha-icon { color:var(--acc); }
.zones button.speelt::after { content:''; position:absolute; bottom:3px; width:3px; height:3px;
        border-radius:999px; background:var(--acc); }
/* zone_labels: the speaker's name next to its icon. Not everyone knows the
   icons, and a title only shows with a mouse. A long name shortens with an
   ellipsis; with more than four speakers the card leaves the names out. */
.zones.labels button { gap:6px; padding:0 8px; min-width:0; }
.zones .zn { font-size:13px; font-weight:600; white-space:nowrap; overflow:hidden;
             text-overflow:ellipsis; min-width:0; }

/* de speler is de hoofdzaak van de linkerkolom */
.np { flex:1 1 auto; min-height:0; display:flex; flex-direction:column;
      align-items:center; justify-content:center; text-align:center; position:relative;
      padding:12px 0 4px; }
.np .glow { position:absolute; top:6px; left:50%; transform:translateX(-50%);
            width:180px; height:180px; border-radius:50%; background-size:cover;
            background-position:center; filter:blur(38px) saturate(1.5); opacity:.4; }
.np .art { position:relative; width:168px; height:168px; border-radius:12px; object-fit:cover;
           box-shadow:0 10px 26px rgba(0,0,0,.45); flex:0 0 auto; }
.np .leegart { position:relative; width:168px; height:168px; border-radius:12px;
               background:var(--ov1); display:flex; align-items:center; justify-content:center;
               flex:0 0 auto; }
.np .leegart ha-icon { --mdc-icon-size:46px; color:var(--flauw); }
.np .tx { position:relative; width:100%; padding:14px 2px 0; }
.np .t { font-size:16px; font-weight:600; letter-spacing:-.2px;
         white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.np .a { font-size:12.5px; color:var(--flauw); margin-top:2px;
         white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.np .op { font-size:10px; font-weight:700; letter-spacing:.5px; text-transform:uppercase;
          color:var(--acc); margin-top:6px; white-space:nowrap; overflow:hidden;
          text-overflow:ellipsis; }
.np .voort { position:relative; width:100%; padding:12px 2px 0; }
.np .vbaan { height:3px; border-radius:999px; background:var(--ov2); }
/* Seeking: the bar stays thin, but the finger gets a band of 32px around it.
   While you drag, it gets a little thicker so you see you have it. */
.np .vbaan.spoel { position:relative; cursor:pointer; touch-action:none; }
.np .vbaan.spoel::before { content:''; position:absolute; left:-6px; right:-6px; top:-15px; bottom:-15px; }
.np .vbaan.spoel.sleept, .np .vbaan.spoel.sleept .vfill { height:6px; margin-top:-1.5px; margin-bottom:-1.5px; }
.np .vbaan.spoel.sleept .vfill { margin:0; background:var(--acc); }
.np .vfill { height:3px; border-radius:999px; background:var(--zacht); width:0; }
.np .vtijd { display:flex; justify-content:space-between; font-size:10.5px;
             color:var(--flauw); margin-top:5px; font-variant-numeric:tabular-nums; }
.np .ctr { position:relative; display:flex; align-items:center; justify-content:center;
           gap:14px; margin-top:14px; width:100%; }
.np .ctr button { width:34px; height:34px; display:flex; align-items:center;
                  justify-content:center; color:var(--zacht); flex:0 0 auto; }
.np .ctr button:hover { color:var(--primary-text-color,#e9e9ea); }
.np .ctr button.hoofd { width:50px; height:50px; border-radius:999px;
                        background:var(--acc); color:#fff; }
.np .ctr button.hoofd ha-icon { --mdc-icon-size:26px; }
.np .ctr button.shuf.on, .np .ctr button.rep.on { color:var(--acc); }
.np .ctr ha-icon { --mdc-icon-size:22px; }
.np .ctr button.shuf ha-icon, .np .ctr button.rep ha-icon { --mdc-icon-size:18px; }

/* volume */
.volrow { display:flex; align-items:center; gap:12px; flex:0 0 auto; margin-top:14px; }
.volrow > button.vk { width:30px; height:30px; flex:0 0 auto; display:flex;
                      align-items:center; justify-content:center; color:var(--zacht); }
.volrow ha-icon { --mdc-icon-size:21px; }
.volrow .vollbl { flex:0 0 auto; min-width:36px; text-align:right; font-size:12px;
                  font-weight:600; color:var(--zacht); font-variant-numeric:tabular-nums; }
.volrow > button.slider { flex:1 1 0; width:auto; min-width:0; height:30px;
                          position:relative; display:flex; align-items:center; }
.slider .baan { position:absolute; left:0; right:0; height:6px; border-radius:999px;
                background:var(--ov2); }
.slider .fill { position:absolute; left:0; height:6px; border-radius:999px; background:var(--acc); }
.slider .knop { position:absolute; width:14px; height:14px; border-radius:999px;
                background:var(--primary-text-color,#fff);
                box-shadow:0 1px 3px rgba(0,0,0,.35); margin-left:-7px; }

/* Tiles: as many columns as fit, at least 130px each. A wider card gets more
   covers next to each other instead of wider gaps. 1024x600 still gives four. */
/* tabs: onderstreping in plaats van pillen */
.chips { display:flex; gap:20px; flex-wrap:nowrap; min-width:0; max-width:100%;
         border-bottom:1px solid var(--line); flex:0 0 auto;
         overflow-x:auto; overflow-y:hidden; scrollbar-width:none; overscroll-behavior-x:contain; }
.chips::-webkit-scrollbar { display:none; }
/* Tabs keep their whole name. More tabs than fit? Swipe the row sideways;
   the search button stays put at the right. */
.chips button { height:36px; font-size:13.5px; font-weight:600; color:var(--flauw);
                white-space:nowrap; border-bottom:2px solid transparent; margin-bottom:-1px; flex:0 0 auto; }
.chips button.on { color:var(--primary-text-color,#e9e9ea); border-bottom-color:var(--acc); }
.chips button.zoektab { margin-left:auto; flex:0 0 auto; display:flex; align-items:center;
                        position:sticky; right:0; padding-left:14px;
                        background:linear-gradient(to right, transparent,
                          var(--ha-card-background, var(--card-background-color, #1c1c1e)) 12px); }
.chips button.zoektab ha-icon { --mdc-icon-size:19px; }
/* profiles: "who is listening?" button before the tabs, with a small menu. */
.kop { position:relative; display:flex; align-items:center; gap:12px; min-width:0; max-width:100%; }
.kop .chips { flex:1 1 auto; }
.av { flex:0 0 auto; width:30px; height:30px; border-radius:999px; overflow:hidden; display:flex;
      align-items:center; justify-content:center; font-size:13px; font-weight:700;
      background:var(--pk, var(--acc)); color:#111; }
.av img { width:100%; height:100%; object-fit:cover; }
.av ha-icon { --mdc-icon-size:18px; }
.av.klein { font-size:11px; letter-spacing:-.2px; }
button.prof { flex:0 0 auto; border-radius:999px; padding:2px; box-shadow:0 0 0 2px var(--ov1); }
.profmenu { position:absolute; top:42px; left:0; z-index:5; min-width:190px; padding:6px; border-radius:12px;
            display:flex; flex-direction:column; gap:2px; box-shadow:0 8px 24px rgba(0,0,0,.45);
            background:var(--card-background-color, var(--ha-card-background, #2c2c2e)); }
.profmenu .kopje { font-size:12px; color:var(--flauw); padding:4px 10px 6px; }
.profmenu button { display:flex; align-items:center; gap:10px; padding:7px 10px; border-radius:8px;
                   font-size:14px; font-weight:600; text-align:left; }
.profmenu button.on { background:var(--ov1); color:var(--acc); }

.tiles { min-height:0; max-width:100%; height:100%; overflow-y:auto; overflow-x:hidden; display:grid;
         grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); gap:11px 12px; align-content:start;
         padding-top:2px; scrollbar-width:none; }
.tiles::-webkit-scrollbar { display:none; }
.tile { display:flex; flex-direction:column; align-items:center; min-width:0; max-width:100%; }
.tile img, .tile .ph, .tile .ic { width:var(--tw,108px); height:var(--tw,108px); max-width:100%;
       border-radius:9px; object-fit:cover; }
.tile img { box-shadow:0 4px 12px rgba(0,0,0,.3); }
.tile .ph { background:var(--ov1); }
.tile .ic { background:var(--ov1); display:flex; align-items:center; justify-content:center; }
.tile .ic ha-icon { --mdc-icon-size:36px; color:var(--acc); opacity:.85; }
.tile span { font-size:11.5px; padding-top:6px; max-width:var(--tw,108px); color:var(--zacht);
             white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:center; }
/* two_line_names: a long name may take two lines when there is room (see _pasTegels):
   in a list you scroll anyway, or when the extra line still fits. */
.tiles.twee .tile span { white-space:normal; display:-webkit-box; -webkit-box-orient:vertical;
             -webkit-line-clamp:2; line-height:1.25; word-break:break-word; }

.lijst { min-height:0; max-width:100%; height:100%; overflow-y:auto; overflow-x:hidden;
         display:flex; flex-direction:column; padding-top:2px; scrollbar-width:none; }
.lijst::-webkit-scrollbar { display:none; }
.rij { display:grid; grid-template-columns:46px minmax(0,1fr) auto; align-items:center; height:44px;
       flex:0 0 auto; max-width:100%; text-align:left; border-bottom:1px solid var(--line); }
.rij:last-child { border-bottom:0; }
.rij:hover { background:var(--ov1); }
.rij img { width:32px; height:32px; border-radius:4px; object-fit:cover; justify-self:center; }
.rij .tx { padding-left:2px; min-width:0; overflow:hidden; white-space:nowrap;
           text-overflow:ellipsis; font-size:13.5px; }
.rij .tx b { font-weight:600; }
.rij .tx span { color:var(--flauw); }
.rij .du { font-size:11.5px; color:var(--flauw); padding:0 8px 0 8px; font-variant-numeric:tabular-nums; }

/* zoekregel rechts */
.qbar { display:grid; grid-template-columns:26px minmax(0,1fr) auto; align-items:center;
        height:40px; max-width:100%; border-bottom:1px solid var(--line); flex:0 0 auto; }
.qbar ha-icon { --mdc-icon-size:18px; color:var(--flauw); }
.qbar .q { font-size:16px; min-width:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.qbar .q i { color:var(--flauw); font-style:normal; }
.qbar input.q { border:0; outline:none; background:transparent; color:inherit; width:100%; }
.qbar .kb { height:26px; padding:0 12px; border-radius:999px; background:var(--acc);
            color:#fff; font-size:11px; font-weight:700; letter-spacing:.4px; }

.kbd { display:flex; flex-direction:column; gap:5px; margin-top:8px; max-width:100%; }
.kbd .kr { display:flex; gap:5px; justify-content:center; min-width:0; }
.kbd button { flex:1 1 0; min-width:0; height:44px; border-radius:8px; background:var(--ov1);
              font-size:17px; font-weight:500; }
.kbd .num button { height:34px; font-size:14px; }
.kbd .wide button { font-size:13px; font-weight:600; }
.kbd .go { background:var(--acc) !important; color:#fff; font-size:13px !important;
           font-weight:700; letter-spacing:.3px; }

.kop { display:flex; gap:14px; align-items:center; min-width:0; max-width:100%;
       height:40px; border-bottom:1px solid var(--line); flex:0 0 auto; }
.kop .terug { flex:0 0 auto; display:flex; align-items:center; gap:5px; font-size:13px;
              color:var(--flauw); }
.kop .terug ha-icon { --mdc-icon-size:17px; }
.kop .titel { flex:1 1 0; min-width:0; font-size:15px; font-weight:600; white-space:nowrap;
              overflow:hidden; text-overflow:ellipsis; }
.kop .titel .aantal { font-size:12.5px; font-weight:400; color:var(--flauw); margin-left:8px; }
.kop .alles { flex:0 0 auto; height:28px; padding:0 14px; border-radius:999px; background:var(--acc);
              color:#fff; font-size:11.5px; font-weight:700; letter-spacing:.4px; }

.scrollbox { flex:1; min-height:0; max-width:100%; display:grid;
             grid-template-columns:minmax(0,1fr); gap:4px; margin-top:4px; }
.scrollbox.pijl { grid-template-columns:minmax(0,1fr) 34px; }
.pijlen { display:flex; flex-direction:column; gap:4px; min-height:0; }
.pijlen button { flex:0 0 44px; border-radius:8px; background:var(--ov1); color:var(--flauw);
                 display:flex; align-items:center; justify-content:center; }
.pijlen ha-icon { --mdc-icon-size:22px; }
/* dunne balk tussen de pijlen: laat zien waar je zit en is versleepbaar.
   Het hele vak is aanraakgebied; alleen het streepje in het midden is zichtbaar. */
.rail { flex:1 1 0; min-height:20px; width:100%; margin:2px 0; position:relative;
        opacity:0; transition:opacity .2s; touch-action:none; cursor:pointer; }
.rail.aan { opacity:1; }
.rail::before { content:''; position:absolute; top:0; bottom:0; left:50%; width:6px;
        margin-left:-3px; border-radius:999px; background:var(--ov1); }
.duim { position:absolute; left:50%; width:12px; margin-left:-6px; top:0; height:20%;
        border-radius:999px; background:var(--flauw);
        transition:top .12s linear, height .12s linear; }
.rail.sleep .duim { transition:none; background:var(--zacht); }
.leeg { color:var(--flauw); font-size:13px; padding:16px 2px; }
#melding { padding:2px 2px 0; min-height:14px; font-size:11.5px; color:#ff8a80; flex:0 0 auto; }

/* optionele navigatieknoppen naar andere views, binnen de kaart zelf */
.links { display:flex; gap:8px; flex-wrap:wrap; flex:0 0 auto; padding-top:8px;
         border-top:1px solid var(--line); margin-top:6px; }
.links:empty { display:none; border:0; margin:0; padding:0; }
.links button { display:flex; align-items:center; gap:5px; height:28px; padding:0 11px;
                border-radius:999px; background:var(--ov1); color:var(--zacht);
                font-size:12px; font-weight:600; }
.links ha-icon { --mdc-icon-size:15px; }

/* Smaller than a 1024x600 panel - a phone, a narrow column, or the preview
   pane of the card editor. Zonder dit wordt de rechterkolom onleesbaar smal. */
@container (max-width: 940px) {
  .wrap { grid-template-columns:250px 1px minmax(0,1fr); gap:14px; padding:14px; }
  .tiles { gap:12px 10px; }
  .np .art, .np .leegart { width:140px; height:140px; }
  .np .glow { width:150px; height:150px; }
  .chips { gap:14px; }
}
@container (max-width: 780px) {
  .wrap { grid-template-columns:210px 1px minmax(0,1fr); }
  .np .art, .np .leegart { width:118px; height:118px; }
  .np .ctr { gap:8px; }
  .kbd button { height:38px; font-size:15px; }
}
/* This width is the preview pane of the card editor. The card must keep its
   two columns here: the whole point of the preview is seeing the thing you are
   configuring, and a stacked version is not that thing. So squeeze rather than
   rearrange - a narrower left column, smaller artwork, tighter controls. */
@container (max-width: 560px) {
  .wrap { grid-template-columns:150px 1px minmax(0,1fr); gap:10px; padding:12px; }
  .np { padding:8px 0 2px; }
  .np .art, .np .leegart { width:104px; height:104px; }
  .np .glow { width:110px; height:110px; }
  .np .tx { padding-top:10px; }
  .np .t { font-size:14px; }
  .np .ctr { gap:4px; margin-top:10px; }
  .np .ctr button { width:26px; height:26px; }
  .np .ctr button.hoofd { width:40px; height:40px; }
  .np .ctr button.hoofd ha-icon { --mdc-icon-size:21px; }
  .np .ctr ha-icon { --mdc-icon-size:18px; }
  .volrow { gap:5px; margin-top:10px; }
  .volrow > button.vk { width:24px; height:24px; }
  .volrow ha-icon { --mdc-icon-size:17px; }
  .volrow .vollbl { min-width:28px; font-size:11px; }
  .chips { gap:10px; }
  .chips button { font-size:12px; }
  .tiles { gap:9px 8px; }
}
/* Genuinely narrow - a phone in portrait, or a one-column dashboard. Two
   columns stop being readable here, so stack them. Never hide one: on the
   card's own dashboard that half is the reason the card exists. */
/* Standing screens (layout: stacked, or auto on a portrait screen): the player
   goes on top as one wide row - cover left, title and buttons beside it - and
   tiles and search get the rest of the height below. */
.wrap.staand { grid-template-columns:minmax(0,1fr); grid-template-rows:auto 1px minmax(0,1fr);
               row-gap:14px; }
.wrap.staand .np { flex:0 0 auto; }
/* No line above the navigation buttons: the divider below the player already separates. */
.wrap.staand .links { border-top:0; margin-top:4px; }
/* 576 = the 480px player block plus the two times beside the progress bar, so
   speakers, bar, buttons and volume all share the same edges. */
.wrap.staand .left { width:100%; max-width:576px; justify-self:center; }
.wrap.staand .scrollbox { margin-top:14px; }
@container (min-width: 401px) {
  /* A fixed block, as wide as the progress bar: the cover always sits at its
     left edge, right above the start of the bar, and the text fills the rest.
     The two times hang just outside the block, on either side of the bar. */
  .wrap.staand .np { display:grid; grid-template-columns:150px minmax(0,1fr);
                     column-gap:24px; align-items:center; text-align:left;
                     width:min(480px, calc(100% - 96px)); justify-self:center;
                     align-self:center; margin:0 auto; padding:10px 0 4px; }
  .wrap.staand .np .art, .wrap.staand .np .leegart { grid-column:1; grid-row:1;
                     width:150px; height:150px; }
  .wrap.staand .np .glow { grid-column:1; grid-row:1; left:75px; top:-5px;
                     width:160px; height:160px; }
  .wrap.staand .np .tx { grid-column:2; grid-row:1; padding-top:0; min-width:0; }
  .wrap.staand .np .t { font-size:22px; white-space:normal; display:-webkit-box;
                        -webkit-line-clamp:2; -webkit-box-orient:vertical; }
  .wrap.staand .np .a { font-size:15px; margin-top:6px; white-space:normal; }
  .wrap.staand .np .a .sep { display:none; }
  .wrap.staand .np .a .d0, .wrap.staand .np .a .d1 { display:block; white-space:nowrap;
                     overflow:hidden; text-overflow:ellipsis; }
  .wrap.staand .np .a .d1 { margin-top:3px; }
  .wrap.staand .np .voort { grid-column:1 / -1; padding-top:18px; display:grid;
                     width:calc(100% + 96px); margin:0 -48px; padding-left:0; padding-right:0;
                     grid-template-columns:36px minmax(0,1fr) 36px; align-items:center;
                     column-gap:12px; }
  .wrap.staand .np .vtijd { display:contents; font-size:11.5px; }
  .wrap.staand .np .vtijd span { grid-row:1; color:var(--flauw);
                     font-variant-numeric:tabular-nums; font-size:11.5px; }
  .wrap.staand .np .vtijd span:first-child { grid-column:1; text-align:right; }
  .wrap.staand .np .vtijd span:last-child { grid-column:3; }
  .wrap.staand .np .vbaan { grid-column:2; grid-row:1; }
  /* Buttons spread over the block: shuffle under the cover's left edge, repeat
     under the right edge of the text. They carry the line when a radio stream
     has no progress bar. */
  .wrap.staand .np .ctr { grid-column:1 / -1; justify-content:space-between; gap:0;
                     margin-top:14px; }
  .wrap.staand .np .ctr button { width:48px; height:48px; }
  .wrap.staand .np .ctr ha-icon { --mdc-icon-size:34px; }
  .wrap.staand .np .ctr button.shuf ha-icon, .wrap.staand .np .ctr button.rep ha-icon { --mdc-icon-size:28px; }
  .wrap.staand .np .ctr button.hoofd { width:68px; height:68px; }
  .wrap.staand .np .ctr button.hoofd ha-icon { --mdc-icon-size:36px; }
  /* Centred with auto margins, not justify-content: a row wider than the card
     must still start at its first tab, so it can be scrolled to. */
  .wrap.staand .chips > button:first-child { margin-left:auto; }
  .wrap.staand .chips button.zoektab { margin-left:0; margin-right:auto; }
}
/* Stacked: minus, slider and plus on exactly the columns of the progress bar
   above, so both bars start and end at the same place. The percentage hangs
   outside, like the times; on a narrow card it stays in the row. */
.wrap.staand .volrow { display:grid; grid-template-columns:36px minmax(0,1fr) 36px;
                       column-gap:12px; position:relative; }
.wrap.staand .volrow > button.vk { justify-self:center; }
.wrap.staand .volrow > button.slider { width:100%; }
.wrap.staand .volrow .vollbl { position:absolute; left:100%; top:50%; margin-left:6px;
                       transform:translateY(-50%); text-align:left; }
/* Upright screens scale with the width: a phone gets a compact player and
   three covers per row, a wall tablet gets everything bigger. At 800 it is
   exactly the block above; at 1280 and wider it is 1.6 times that. Below 800
   it shrinks towards the phone sizes, so a 412 pixel phone no longer gets the
   sizes of a tablet. */
@container (min-width: 401px) {
  .wrap.staand { --cv:clamp(84px, 18.75cqw, 240px); --blok:clamp(300px, 60cqw, 768px);
                 --tw:clamp(80px, 13.5cqw, 172px); }
  .wrap.staand .left { max-width:calc(var(--blok) + 96px); }
  .wrap.staand .np { grid-template-columns:var(--cv) minmax(0,1fr);
                     column-gap:clamp(14px, 3cqw, 38px); width:min(var(--blok), calc(100% - 96px)); }
  .wrap.staand .np .art, .wrap.staand .np .leegart { width:var(--cv); height:var(--cv); }
  .wrap.staand .np .glow { left:calc(var(--cv) / 2); width:calc(var(--cv) + 10px);
                     height:calc(var(--cv) + 10px); }
  .wrap.staand .np .t { font-size:clamp(16px, 2.75cqw, 35px); }
  .wrap.staand .np .a { font-size:clamp(12.5px, 1.875cqw, 24px); }
  .wrap.staand .np .vtijd span { font-size:clamp(10.5px, 1.4375cqw, 18px); }
  .wrap.staand .np .ctr button { width:clamp(40px, 6cqw, 77px); height:clamp(40px, 6cqw, 77px); }
  .wrap.staand .np .ctr ha-icon { --mdc-icon-size:clamp(24px, 4.25cqw, 54px); }
  .wrap.staand .np .ctr button.shuf ha-icon, .wrap.staand .np .ctr button.rep ha-icon {
                     --mdc-icon-size:clamp(20px, 3.5cqw, 45px); }
  .wrap.staand .np .ctr button.hoofd { width:clamp(52px, 8.5cqw, 109px); height:clamp(52px, 8.5cqw, 109px); }
  .wrap.staand .np .ctr button.hoofd ha-icon { --mdc-icon-size:clamp(28px, 4.5cqw, 58px); }
  .wrap.staand .chips button { height:clamp(34px, 4.5cqw, 58px); font-size:clamp(13px, 1.6875cqw, 21px); }
  .wrap.staand .tiles { grid-template-columns:repeat(auto-fill,minmax(calc(var(--tw) + 22px),1fr)); }
  .wrap.staand .tile span { font-size:clamp(11px, 1.4375cqw, 18px); }
  /* The columns beside the progress bar and the volume slider grow together,
     so both bars keep starting and ending at the same place. */
  .wrap.staand .np .voort, .wrap.staand .volrow {
                     grid-template-columns:clamp(36px, 4.5cqw, 58px) minmax(0,1fr) clamp(36px, 4.5cqw, 58px); }
  .wrap.staand .np .voort { width:calc(100% + 2 * (clamp(36px, 4.5cqw, 58px) + 12px));
                     margin:0 calc(-1 * (clamp(36px, 4.5cqw, 58px) + 12px)); }
  .wrap.staand .left { max-width:calc(var(--blok) + 2 * (clamp(36px, 4.5cqw, 58px) + 12px)); }
  .wrap.staand .volrow > button.vk { width:clamp(28px, 3.75cqw, 48px); height:clamp(28px, 3.75cqw, 48px); }
  .wrap.staand .volrow ha-icon { --mdc-icon-size:clamp(19px, 2.625cqw, 34px); }
  .wrap.staand .volrow .vollbl { font-size:clamp(11.5px, 1.5cqw, 19px); }
  /* Speaker switcher and scroll bar: a bit smaller on a narrow screen,
     from 800 up the same as before. They do not need to grow. */
  .wrap.staand .zones { border-radius:clamp(10px, 1.375cqw, 11px); }
  .wrap.staand .zones button { height:clamp(30px, 4cqw, 32px); border-radius:clamp(8px, 1.125cqw, 9px); }
  .wrap.staand .zones ha-icon { --mdc-icon-size:clamp(18px, 2.375cqw, 19px); }
  .wrap.staand .scrollbox.pijl { grid-template-columns:minmax(0,1fr) clamp(28px, 4.25cqw, 34px); }
  .wrap.staand .pijlen button { flex-basis:clamp(36px, 5.5cqw, 44px); }
  .wrap.staand .pijlen ha-icon { --mdc-icon-size:clamp(18px, 2.75cqw, 22px); }
  .wrap.staand .rail::before { width:clamp(5px, .75cqw, 6px); margin-left:calc(clamp(5px, .75cqw, 6px) / -2); }
  .wrap.staand .duim { width:clamp(10px, 1.5cqw, 12px); margin-left:calc(clamp(10px, 1.5cqw, 12px) / -2); }
}
/* Cover and info as one fixed block in the middle: a slightly bigger cover
   and a text box of a fixed width. The block never depends on the length of
   the title, so the cover stays put, and it stands centred above the buttons
   instead of hanging to the left when a station only sends a short name. */
@container (min-width: 401px) {
  .wrap.staand .np { --cv2:calc(var(--cv) * 1.15); --txb:calc(var(--cv2) * 1.25);
                     grid-template-columns:minmax(0,1fr) var(--cv2) var(--txb) minmax(0,1fr);
                     column-gap:0; }
  .wrap.staand .np .art, .wrap.staand .np .leegart { grid-column:2; width:var(--cv2); height:var(--cv2); }
  .wrap.staand .np .glow { grid-column:2; left:calc(var(--cv2) / 2); width:calc(var(--cv2) + 10px);
                           height:calc(var(--cv2) + 10px); }
  .wrap.staand .np .tx { grid-column:3; padding-left:clamp(14px, 3cqw, 38px); }
  /* A radio stream has no progress: keep its room, invisible, so the buttons
     below do not jump up and down when you switch. */
  .wrap.staand .np .voort.stil { visibility:hidden; }
  /* Room between the speakers and the cover, the same as between the volume
     and the tiles, instead of the cover sticking to the speaker buttons. */
  .wrap.staand .np { padding-top:clamp(18px, 3cqw, 30px); }
}
/* Upright, an empty message line takes no room: otherwise it added a gap
   below the volume that was bigger than the one above the cover. */
.wrap.staand #melding:empty { min-height:0; padding:0; }
@container (max-width: 700px) {
  .wrap.staand .volrow { grid-template-columns:36px minmax(0,1fr) 36px auto; }
  .wrap.staand .volrow .vollbl { position:static; transform:none; margin-left:0; }
}
.wrap.geenvol .volrow { display:none; }
/* One speaker: a switcher with one button chooses nothing, so leave it out. */
.wrap.eenzone .zones { display:none; }

@container (max-width: 400px) {
  .wrap { grid-template-columns:minmax(0,1fr); height:auto;
          min-height:var(--mc-h,556px); row-gap:14px; padding:14px; }
  .scheiding { display:none; }
  .right { min-height:340px; }
  /* On a phone the player is a compact block: a small cover with the title
     beside it, then bar, buttons and volume. A big cover here left room for
     one row of tiles and nothing more. */
  /* Cover and title sit in the middle as one block. The outer columns take
     what is left, so a long title still runs to the edge. */
  .np { flex:0 0 auto; display:grid;
        grid-template-columns:minmax(0,1fr) 96px minmax(0,190px) minmax(0,1fr);
        column-gap:0; align-items:center; text-align:left; padding:18px 0 0; }
  .np .art, .np .leegart { grid-column:2; grid-row:1; width:96px; height:96px; border-radius:10px; }
  .np .leegart ha-icon { --mdc-icon-size:34px; }
  .np .glow { grid-column:2; grid-row:1; left:48px; top:-4px; width:104px; height:104px; }
  .np .tx { grid-column:3; grid-row:1; padding-top:0; padding-left:14px; min-width:0; }
  .np .t { font-size:15.5px; }
  .np .a { font-size:12.5px; margin-top:3px; }
  .np .op { margin-top:4px; }
  .np .voort { grid-column:1 / -1; padding-top:12px; }
  .np .ctr { grid-column:1 / -1; justify-content:space-between; gap:0; margin-top:8px; padding:0 4px; }
  .np .ctr button { width:40px; height:40px; }
  .np .ctr ha-icon { --mdc-icon-size:24px; }
  .np .ctr button.shuf ha-icon, .np .ctr button.rep ha-icon { --mdc-icon-size:20px; }
  .np .ctr button.hoofd { width:52px; height:52px; }
  .np .ctr button.hoofd ha-icon { --mdc-icon-size:28px; }
  .volrow { margin-top:8px; }
  /* Three smaller covers per row instead of two big ones. */
  .wrap { --tw:78px; }
  .tiles { grid-template-columns:repeat(auto-fill,minmax(78px,1fr)); gap:10px 4px; }
  .tile span { font-size:11px; }
  .zones button { height:30px; }
  .zones ha-icon { --mdc-icon-size:18px; }
  .scrollbox.pijl { grid-template-columns:minmax(0,1fr) 28px; }
  .pijlen button { flex-basis:36px; }
  .pijlen ha-icon { --mdc-icon-size:18px; }
  .rail::before { width:5px; margin-left:-2.5px; }
  .duim { width:10px; margin-left:-5px; }
  #melding:empty { min-height:0; padding:0; }
  /* Narrow, standing and filling the screen: the card is exactly as high as
     the screen below it, and the tiles get what the player leaves over. */
  .wrap.staand { grid-template-rows:auto auto; }
  .wrap.staand.vul { height:var(--mc-h); grid-template-rows:auto minmax(340px,1fr); }
}
/* scale: the whole card in one go. zoom (not transform) so the layout itself
   gets the room: a card zoomed 1.5x on a 1536 wide tablet lays out like a
   1024 wide Nest Hub and is then drawn 1.5 times as big. */
.schaal { display:block; }
/* Two columns: cover, title, progress, buttons and volume are one block with
   fixed gaps, centred in the room below the speaker buttons. Before, the
   player stretched over all the height: the cover stuck to the speakers, the
   volume was pushed to the very bottom and the gaps in between grew. */
@container (min-width: 401px) {
  .wrap:not(.staand) .np { flex:0 0 auto; margin-top:auto; padding:18px 0 0; }
  .wrap:not(.staand) .volrow { margin-bottom:auto; }
  .wrap:not(.staand) #melding:empty { min-height:0; padding:0; }
}
/* Empty "playing on" line and progress bar: gone in the stacked and phone
   layouts, which have their own rules for a radio stream; in two columns they
   keep their room, invisible, so the cover does not jump. */
.np .op.stil, .np .voort.stil { display:none; }
@container (min-width: 401px) {
  .wrap:not(.staand) .np .op.stil, .wrap:not(.staand) .np .voort.stil { display:block; visibility:hidden; }
}
/* Two columns: the glow travels with the cover. It used to hang at the top of
   the column, which only looked right while the column was about as high as a
   Nest Hub; on a tall card the cover sits lower and the glow stayed behind.
   In the flow, with a negative margin as big as itself, it takes no room and
   sits exactly behind the cover wherever that ends up. */
/* Centred on the cover: half the size difference above, the rest below. */
@container (min-width: 401px) {
  .wrap:not(.staand) .np .glow { position:relative; top:auto; left:auto; transform:none;
                                 flex:0 0 auto; margin:-6px 0 -174px; }
}
@container (min-width: 401px) and (max-width: 940px) {
  .wrap:not(.staand) .np .glow { margin:-5px 0 -145px; }
}
@container (min-width: 401px) and (max-width: 780px) {
  .wrap:not(.staand) .np .glow { margin:-16px 0 -134px; }
}
@container (min-width: 401px) and (max-width: 560px) {
  .wrap:not(.staand) .np .glow { margin:-3px 0 -107px; }
}
/* player_width: the share of the card for the player, as a percentage. Only in
   two columns; stacked and phone layouts ignore it. The cover grows with the
   column, up to 200px, so a wide player does not hold a tiny cover. */
@container (min-width: 401px) {
  .wrap.pw:not(.staand) { grid-template-columns:var(--pw) 1px minmax(0,1fr); }
  .wrap.pw:not(.staand) .np .art, .wrap.pw:not(.staand) .np .leegart {
    width:min(70%, 200px); height:auto; aspect-ratio:1; }
  .wrap.pw:not(.staand) .np .glow { width:min(70%, 200px); height:auto; aspect-ratio:1;
                                    margin:0 0 calc(-1 * min(70%, 200px)); }
}
/* A tall card (an iPad, a big screen) has height to spare in the player
   column. Without this the block stays Nest Hub size and the rest is empty
   space above and below it. The card measures the spare room itself
   (_pasHoes) and gives most of it to the cover, with a maximum. */
@container (min-width: 401px) {
  .wrap.groei:not(.staand) .np .art, .wrap.groei:not(.staand) .np .leegart {
    width:var(--cvt); height:var(--cvt); aspect-ratio:auto; }
  .wrap.groei:not(.staand) .np .glow { width:calc(var(--cvt) + 12px); height:calc(var(--cvt) + 12px);
    aspect-ratio:auto; margin:-6px 0 calc(-6px - var(--cvt)); }
}
/* Artiestpagina */
  .kop .rond { flex:0 0 auto; width:30px; height:30px; border-radius:50%; background:var(--ov1,rgba(255,255,255,.08));
    display:flex; align-items:center; justify-content:center; color:inherit; }
  .kop .rond ha-icon { --mdc-icon-size:17px; }
  .kop .alles ha-icon { --mdc-icon-size:16px; margin-right:2px; }
  .kop .alles { display:flex; align-items:center; }
  .ov { display:flex; flex-wrap:wrap; gap:14px 18px; align-items:flex-start; }
  .ov .foto { flex:0 0 auto; width:140px; height:140px; border-radius:50%; object-fit:cover;
    background:var(--ov1,rgba(255,255,255,.08)); display:flex; align-items:center; justify-content:center; }
  .ov .foto ha-icon { --mdc-icon-size:48px; opacity:.6; }
  .ov .rechts { flex:1 1 280px; min-width:0; }
  .sub { font-size:12px; font-weight:600; color:var(--flauw); text-transform:uppercase; letter-spacing:.04em;
    margin:2px 0 4px 2px; }
  .rij .ri { display:flex; align-items:center; justify-content:center; }
  .rij .ri ha-icon { --mdc-icon-size:20px; color:var(--acc); }
  .rij .nr { font-size:12px; color:var(--flauw); text-align:center; font-variant-numeric:tabular-nums; }
  .np .a { cursor:pointer; }
  .ov .nieuw { flex:0 0 auto; width:140px; display:flex; flex-direction:column; align-items:flex-start; text-align:left; }
  .ov .nieuw img { width:140px; height:140px; border-radius:10px; object-fit:cover; box-shadow:0 4px 12px rgba(0,0,0,.3); }
  .ov .nieuw .wat { font-size:11px; font-weight:600; color:var(--flauw); text-transform:uppercase; letter-spacing:.04em; margin-top:8px; }
  .ov .nieuw .nm { font-size:13px; font-weight:600; margin-top:2px; max-width:140px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .ov .nieuw .jr { font-size:12px; color:var(--flauw); }
  .traag { font-size:12px; color:var(--flauw); background:var(--ov1,rgba(255,255,255,.08)); border-radius:8px;
    padding:6px 10px; margin:6px 0 2px; }

`;

// Korte namen -> mdi. In de config mag je ook gewoon 'mdi:...' schrijven.
const KORT = {
  soundbar: 'mdi:soundbar', speaker: 'mdi:speaker', groep: 'mdi:surround-sound',
  keuken: 'mdi:countertop', serre: 'mdi:greenhouse',
  min: 'mdi:volume-minus', plus: 'mdi:volume-plus', shuffle: 'mdi:shuffle-variant',
  zoek: 'mdi:magnify', play: 'mdi:play', pause: 'mdi:pause',
  prev: 'mdi:skip-previous', next: 'mdi:skip-next', terug: 'mdi:arrow-left',
  hart: 'mdi:heart', muziek: 'mdi:music', klok: 'mdi:history', ster: 'mdi:star',
  plus2: 'mdi:playlist-plus', album: 'mdi:album', artiest: 'mdi:account-music',
  oneindig: 'mdi:infinity', lijst: 'mdi:playlist-music', radio: 'mdi:radio',
};

const svg = (naam) => {
  const n = String(naam || 'muziek');
  const mdi = n.indexOf(':') > 0 ? n : (KORT[n] || 'mdi:music');
  return `<ha-icon icon="${esc(mdi)}"></ha-icon>`;
};

const mmss = (s) => {
  const n = parseInt(s, 10);
  if (!n || n < 0) return '';
  const m = Math.floor(n / 60);
  const r = n % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
};

class MusicAssistantTouchCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._mode = 'home';      // home | zoek | detail
    this._cat = 0;
    this._soort = 0;
    this._q = '';
    this._res = [];
    this._det = [];
    this._detTitel = '';
    this._detUri = '';
    this._terug = 'zoek';
    this._kbd = true;
    this._zone = 0;
    this._bezig = false;
    this._beeld = {};      // uri -> the cover Music Assistant has right now
    this._bron = {};       // source key -> { tijd, items }
    this._bezigBron = {};  // source key -> in-flight promise, so two draws fetch once
  }

  static getConfigElement() {
    return document.createElement('touch-music-card-t21-editor');
  }

  // What you get when you add the card from the card picker. The aim is a card
  // that works the moment it lands, with nothing to fill in: nearly everyone has
  // exactly one Music Assistant, so the card looks it up and takes that one. The
  // speakers fill themselves already (every Music Assistant player, when no zones
  // are set), and one category that Music Assistant fills shows there is music
  // behind the card from the first second, instead of an empty "no categories".
  // The lookup needs admin rights, which whoever opens the card picker has.
  static async getStubConfig(hass) {
    const stub = {
      config_entry_id: '',
      height: 556,
      keyboard: true,
      limit: 24,
      categories: [{
        name: 'Recently played',
        source: { media_type: 'playlist', order_by: 'last_played_desc', limit: 12 },
      }],
    };
    try {
      const lijst = await hass.callWS({ type: 'config_entries/get', domain: 'music_assistant' });
      const actief = (lijst || []).filter((e) => e.state === 'loaded');
      if (actief.length === 1) stub.config_entry_id = actief[0].entry_id;
    } catch (e) { /* no rights or no Music Assistant: the editor dropdown takes over */ }
    return stub;
  }

  setConfig(config) {
    if (!config.config_entry_id) {
      throw new Error('Pick your Music Assistant in the card editor (config_entry_id).');
    }
    this._cfg = config;
    this._alleCats = config.categories || [];
    // keyboard: true  -> eigen schermtoetsenbord (Nest Hub, kiosk)
    // keyboard: false -> gewoon tekstveld met het toetsenbord van het apparaat
    this._schermtoetsen = config.keyboard !== false;
    this._kbd = this._schermtoetsen;
    this._zones = null;
  }

  // zones uit de config, of anders alle Music Assistant spelers automatisch
  _zoneLijst() {
    if (this._cfg.zones && this._cfg.zones.length) return this._cfg.zones;
    if (this._zones) return this._zones;
    const uit = [];
    const st = (this._hass && this._hass.states) || {};
    for (const id of Object.keys(st)) {
      if (!id.startsWith('media_player.')) continue;
      const a = st[id].attributes || {};
      if (!a.mass_player_type) continue;
      uit.push({
        name: a.friendly_name || id,
        entity: id,
        icon: a.mass_player_type === 'group' ? 'groep' : 'speaker',
      });
    }
    this._zones = uit.length ? uit : [{ name: 'Speler', entity: '', icon: 'speaker' }];
    return this._zones;
  }

  getCardSize() { return 12; }

  // ---------- the library ----------
  //
  // Two things need Music Assistant's library: a category that fills itself,
  // and the cover of a tile whose configuration does not pin one. Both are
  // answered by music_assistant.get_library, so both share one cache and one
  // rule: drawing never waits for it. The card paints what it knows, asks for
  // the rest in the background, and redraws once when it arrives.

  _bronSleutel(b) {
    return [b.media_type || 'playlist', b.order_by || '', b.favorite ? 1 : 0,
      b.search || '', b.limit || 24, b.provider || ''].join('|');
  }

  // Every library answer also feeds the cover index, so a hand-made tile that
  // happens to point at the same uri gets a fresh image for free.
  _onthoudBeeld(items) {
    for (const it of items || []) {
      const u = it.uri || it.media_content_id;
      if (u && it.image) this._beeld[u] = it.image;
    }
  }

  _bronHaal(b) {
    const s = this._bronSleutel(b);
    const c = this._bron[s];
    if (c && Date.now() - c.tijd < BIB_TTL) return Promise.resolve(c.items);
    if (this._bezigBron[s]) return this._bezigBron[s];
    const data = {
      config_entry_id: this._cfg.config_entry_id,
      media_type: b.media_type || 'playlist',
      limit: Math.min(b.limit || 24, BIB_MAX),
    };
    if (b.order_by) data.order_by = b.order_by;
    if (b.favorite) data.favorite = true;
    if (b.search) data.search = b.search;
    // With a provider (a profile's own account) Home Assistant's get_library
    // cannot filter, so ask Music Assistant itself for the library items of
    // that one provider.
    // media_type: recent — what was played lately on the music service itself
    // (Music Assistant's "recently played" for that provider), also lists
    // nobody saved. Needs mass_queue.
    const vraag = data.media_type === 'recent'
      ? this._ws({
        type: 'call_service',
        domain: 'mass_queue',
        service: 'get_recommendations',
        service_data: Object.assign({ entity: this._speler() },
          b.provider ? { providers: [].concat(b.provider) } : {}),
        return_response: true,
      }).then((r) => {
        const x = (r && r.response) || {};
        const mappen = x.response || x.result || [];
        const van = (id) => mappen.filter((m) => m.item_id === id)
          .reduce((l, m) => l.concat(m.items || []), []);
        const gezien = new Set();
        return van('recently_played_collections').concat(van('recently_played'))
          .filter((it) => it && it.uri && !gezien.has(it.uri) && gezien.add(it.uri))
          .slice(0, data.limit)
          .map((it) => ({ name: it.name, uri: it.uri, image: it.image || undefined, media_type: it.media_type }));
      })
      : b.provider
      ? this._maCmd(`music/${data.media_type}s/library_items`, Object.assign(
        { limit: data.limit, provider: b.provider },
        b.order_by ? { order_by: b.order_by } : {},
        b.favorite ? { favorite: true } : {},
        b.search ? { search: b.search } : {}), 30000)
        .then((lijst) => (lijst || []).map((it) => ({ name: it.name, uri: it.uri, image: MA_BEELD(it) })))
      : this._ws({
        type: 'call_service',
        domain: 'music_assistant',
        service: 'get_library',
        service_data: data,
        return_response: true,
      }).then((r) => ((r && r.response) || {}).items || []);
    const p = vraag.then((items) => {
      this._onthoudBeeld(items);
      this._bron[s] = { tijd: Date.now(), items };
      delete this._bezigBron[s];
      return items;
    }).catch((e) => {
      // A failed fetch is remembered as failed, so a redraw does not hammer a
      // Music Assistant that is down. After 30 seconds the card tries again by
      // itself; before, the tab stayed on "Loading..." until the card was
      // rebuilt.
      const oud = this._bron[s];
      this._bron[s] = { tijd: Date.now(), items: (oud && oud.items) || [], fout: true };
      delete this._bezigBron[s];
      this._fout(e);
      clearTimeout(this._bronOpnieuw);
      this._bronOpnieuw = setTimeout(() => {
        for (const k of Object.keys(this._bron)) if (this._bron[k].fout) delete this._bron[k];
        if (this.isConnected) this._vulAan();
      }, 30000);
      return [];
    });
    this._bezigBron[s] = p;
    return p;
  }

  // ---------- profiles: "who is listening?" ----------
  //
  // profiles: [{ name, provider, entity, image, icon, label, color }] puts a round button in
  // front of the tabs. The chosen person decides which Music Assistant
  // provider, or list of providers (for example someone's own Spotify account
  // plus Music Assistant's own smart lists, 'builtin'), fills the categories
  // with a source; manual tiles and categories with source.profile: false stay
  // the same for everyone. Without profiles nothing changes.
  //
  // The choice lives in profile_entity (an input_select) when set, so several
  // screens share it and an automation can switch back. Without a helper the
  // card keeps it itself and returns to the first person after profile_reset
  // minutes.
  _profielen() {
    const p = this._cfg && this._cfg.profiles;
    return Array.isArray(p) && p.length ? p.filter((x) => x && x.name) : null;
  }

  _profiel() {
    const lijst = this._profielen();
    if (!lijst || !lijst.length) return null;
    const ent = this._cfg.profile_entity;
    const st = ent && this._hass && this._hass.states[ent];
    const naam = st ? st.state : this._profielNaam;
    return lijst.find((p) => p.name === naam) || lijst[0];
  }

  // The tabs for the person who is listening. A category with profile: <name>
  // (or a list of names) shows only for that person, so someone's own hand-made
  // tiles do not show up for the others. Without profiles: all of them.
  get _cats() {
    const alle = this._alleCats || [];
    if (!this._profielen()) return alle;
    const p = this._profiel();
    return alle.filter((c) => {
      const w = c && c.profile;
      if (w === undefined || w === null || typeof w === 'boolean') return true;
      return (Array.isArray(w) ? w : [w]).map(String).includes(p.name);
    });
  }

  _bronVoor(cat) {
    const b = cat.source;
    const p = this._profiel();
    if (!p || !p.provider || b.profile === false || (b.profile !== undefined && b.profile !== true)) return b;
    // Radio stations do not come from someone's own account: a radio source
    // stays the same for everyone unless it says profile: true.
    if ((b.media_type || 'playlist') === 'radio' && b.profile !== true) return b;
    return Object.assign({}, b, { provider: p.provider });
  }

  _avatar(p) {
    const kleur = p.color ? ` style="--pk:${esc(p.color)}"` : '';
    // entity: the picture Home Assistant has for it, for example a person's
    // photo (person.anna). Then image, icon, label (short text such as
    // "All") and last the first letter of the name.
    const st = p.entity && this._hass && this._hass.states[p.entity];
    const foto = (st && st.attributes && st.attributes.entity_picture) || p.image;
    let binnen;
    let klein = '';
    if (foto) binnen = `<img src="${esc(foto)}" alt="">`;
    else if (p.icon) binnen = svg(p.icon);
    else {
      const t = p.label ? String(p.label).slice(0, 3) : String(p.name).trim().charAt(0).toUpperCase();
      if (t.length > 1) klein = ' klein';
      binnen = esc(t);
    }
    return `<span class="av${klein}"${kleur}>${binnen}</span>`;
  }

  _kiesProfiel(i) {
    const lijst = this._profielen() || [];
    const p = lijst[i];
    this._profielOpen = false;
    if (!p) { this._tekenRechts(); return; }
    const ent = this._cfg.profile_entity;
    const st = ent && this._hass && this._hass.states[ent];
    if (st) {
      this._hass.callService(ent.split('.')[0], 'select_option', { entity_id: ent, option: p.name })
        .catch((e) => this._fout(e));
    }
    this._profielNaam = p.name;
    clearTimeout(this._profielTerug);
    const min = this._cfg.profile_reset == null ? 30 : Number(this._cfg.profile_reset);
    if (!st && min > 0 && i > 0) {
      this._profielTerug = setTimeout(() => {
        this._profielNaam = null;
        if (this.isConnected && this._mode === 'home') this._tekenRechts();
      }, min * 60000);
    }
    this._mode = 'home';
    this._cat = 0;
    this._tekenRechts();
  }

  // Work out what is still missing and fetch it, once, in parallel.
  _vulAan() {
    if (!this._hass || !this._cfg || !this._cfg.config_entry_id) return;
    const soorten = new Set();
    const taken = [];
    for (const cat of this._cats) {
      if (cat.source) { taken.push(this._bronHaal(this._bronVoor(cat))); continue; }
      for (const t of cat.tiles || []) {
        // A pinned image or a chosen icon needs nothing fetched.
        if (t.image || t.icon || this._beeld[t.uri]) continue;
        const soort = SOORT_VAN(t.uri);
        if (soort) soorten.add(soort);
      }
    }
    for (const soort of soorten) {
      taken.push(this._bronHaal({ media_type: soort, limit: BIB_MAX }));
    }
    if (!taken.length) return;
    Promise.all(taken).then(() => {
      if (this.isConnected && this._mode === 'home') this._tekenRechts();
    });
  }

  // A category is either a list you wrote or a source Music Assistant fills.
  // Both leave here in the same shape, so nothing downstream has to care.
  _tegelsVan(cat) {
    if (!cat) return [];
    if (!cat.source) return cat.tiles || [];
    const bron = this._bronVoor(cat);
    const c = this._bron[this._bronSleutel(bron)];
    if (!c) return [];
    // Older than the cache time: keep showing what we have and fetch it fresh
    // in the background. Before, nothing asked again after the first fetch.
    if (!c.fout && Date.now() - c.tijd >= BIB_TTL && !this._bezigBron[this._bronSleutel(bron)]) {
      this._bronHaal(bron).then(() => {
        if (this.isConnected && this._mode === 'home') this._tekenRechts();
      });
    }
    // source.icons: { <uri>: <icon> } gives a list without its own cover a
    // recognisable icon instead of the same note for all. By uri, not by name:
    // names change and get translated.
    const iconen = cat.source.icons || {};
    return c.items.map((it) => ({
      name: it.name,
      uri: it.uri,
      icon: iconen[it.uri] || undefined,
      image: iconen[it.uri] ? undefined : it.image,
      play: cat.source.play === true || it.media_type === 'track',
      radio_mode: cat.source.radio_mode === true,
    }));
  }

  // Configuration wins, then whatever Music Assistant has now, then the icon.
  // A chosen icon counts as configuration: several playlists carry Music
  // Assistant's own placeholder logo as their cover, and fetching that over a
  // deliberate icon makes the wall of tiles worse, not fresher.
  _tegelBeeld(t) {
    const toestand = t.image_entity && this._hass
      && this._hass.states[t.image_entity];
    const entiteit = VEILIG(toestand && toestand.attributes
      && (toestand.attributes.entity_picture_local || toestand.attributes.entity_picture));
    if (entiteit) return entiteit;
    const eigen = VEILIG(t.image);
    if (eigen) return eigen;
    if (t.icon) return '';
    return VEILIG(this._beeld[t.uri]);
  }

  // Taal: config.language, anders die van Home Assistant, anders Engels.
  _taal() {
    const g = (this._cfg.language
      || (this._hass && this._hass.language) || 'en').slice(0, 2).toLowerCase();
    return TAAL[g] || TAAL.en;
  }

  set hass(hass) {
    const eerste = !this._hass;
    const vorige = this._hass;
    this._hass = hass;
    if (eerste || !this.shadowRoot.firstChild) this._bouw();
    else this._volgBeelden(vorige);
    // The profile helper changed (another screen, an automation): show that
    // person's lists.
    const pe = this._cfg && this._profielen() && this._cfg.profile_entity;
    if (pe && vorige && vorige.states[pe] !== hass.states[pe]
      && (vorige.states[pe] || {}).state !== (hass.states[pe] || {}).state
      && this._mode === 'home') { this._cat = 0; this._tekenRechts(); }
    this._pasThemaToe();
    this._syncSpeler();
  }

  // Measure the background the theme gives the card and switch the overlay colours
  // with it. A view can carry its own theme, so the global dark-mode flag is not
  // enough; what counts is what is really behind the card.
  _pasThemaToe() {
    // Not on the page yet: there is no background to measure, and remembering
    // that empty answer kept the light theme from switching on until the next
    // update from Home Assistant. connectedCallback measures again.
    if (!this.isConnected) return;
    // Measure the surface the card really paints, not a variable that may disagree with
    // it: a view theme can set --card-background-color dark while --ha-card-background,
    // which the surface uses, stays light.
    const vlak = this.shadowRoot && this.shadowRoot.querySelector('.wrap');
    const echt = vlak ? getComputedStyle(vlak).backgroundColor : '';
    const zichtbaar = echt && !/^rgba\([^)]*,\s*0\)$/.test(echt) && echt !== 'transparent';
    const cs = getComputedStyle(this);
    const kleur = (zichtbaar ? echt : '')
      || cs.getPropertyValue('--ha-card-background')
      || cs.getPropertyValue('--card-background-color')
      || cs.getPropertyValue('--primary-background-color') || '';
    if (kleur === this._themaKleur) return;
    this._themaKleur = kleur;
    let r, g, b;
    const hex = kleur.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      const h = hex[1].length === 3 ? hex[1].replace(/./g, (c) => c + c) : hex[1];
      r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
    } else {
      const m = kleur.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
      if (!m) return;
      r = +m[1]; g = +m[2]; b = +m[3];
    }
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    this.classList.toggle('licht', lum > 0.5);
  }

  // ---------- helpers ----------
  _zoneCfg() { const z = this._zoneLijst(); return z[Math.min(this._zone, z.length - 1)]; }
  _speler() { return this._maSpeler(this._zoneCfg().entity).ent; }
  _volEntity() { return this._zoneCfg().volume || this._speler(); }

  // Volume as a fraction 0..1, whatever holds it. A media_player has
  // volume_level; an input_number or number (an amplifier, a DSP) has a value
  // between its own min and max.
  _volGetal(ent) { return /^(input_number|number)\./.test(ent || ''); }

  _volBereik(vs) {
    const a = (vs && vs.attributes) || {};
    const min = a.min != null ? Number(a.min) : 0;
    const max = a.max != null ? Number(a.max) : 100;
    return { min, max: max > min ? max : min + 1, step: Number(a.step) > 0 ? Number(a.step) : 1 };
  }

  _volNu() {
    const ent = this._volEntity();
    const vs = this._st(ent);
    if (!vs) return null;
    if (this._volGetal(ent)) {
      const v = parseFloat(vs.state);
      if (Number.isNaN(v)) return null;
      const b = this._volBereik(vs);
      return Math.max(0, Math.min(1, (v - b.min) / (b.max - b.min)));
    }
    return vs.attributes.volume_level != null ? vs.attributes.volume_level : null;
  }

  _volZet(f) {
    const ent = this._volEntity();
    f = Math.max(0, Math.min(1, f));
    if (this._volGetal(ent)) {
      const b = this._volBereik(this._st(ent));
      let v = b.min + f * (b.max - b.min);
      v = Math.round(v / b.step) * b.step;
      v = Math.max(b.min, Math.min(b.max, Number(v.toFixed(6))));
      return this._call(ent.split('.')[0], 'set_value', { value: v }, { entity_id: ent });
    }
    return this._call('media_player', 'volume_set', { volume_level: f }, { entity_id: ent });
  }

  // A zone has to be the media_player that Music Assistant itself creates. A
  // speaker usually also has its own entity from its own integration (Cast,
  // DLNA, Sonos, ...). Point a zone at that one and Music Assistant only hands
  // it a bare stream: the title shows the stream URL and next, previous,
  // shuffle and repeat do nothing, because the queue lives in Music Assistant.
  // So a zone entity without mass_player_type is swapped for the Music
  // Assistant player with the same name. Is there no single such player, the
  // card says so instead of showing a URL. That happens for a speaker that
  // Music Assistant only knows through its "Home Assistant MediaPlayers"
  // provider: as far as we can tell, Music Assistant then makes no entity of
  // its own for it, so there is nothing better to point the zone at. The
  // editor still lets you pick such a speaker; play, pause and volume work. An unavailable entity has lost its
  // attributes, so that one is left alone.
  _maSpeler(id) {
    const s = id ? this._st(id) : null;
    if (!s || ['unavailable', 'unknown'].includes(s.state)) return { ent: id };
    const a = s.attributes || {};
    if (a.mass_player_type) return { ent: id };
    if (!this._maCache || this._maCache.hass !== this._hass) this._maCache = { hass: this._hass, m: {} };
    if (Object.prototype.hasOwnProperty.call(this._maCache.m, id)) return this._maCache.m[id];
    let uit = { ent: id, nietMA: true };
    const naam = String(a.friendly_name || '').trim().toLowerCase();
    if (naam) {
      const st = this._hass.states;
      const hits = [];
      for (const k of Object.keys(st)) {
        if (k === id || !k.startsWith('media_player.')) continue;
        const b = st[k].attributes || {};
        if (b.mass_player_type && String(b.friendly_name || '').trim().toLowerCase() === naam) hits.push(k);
      }
      if (hits.length === 1) uit = { ent: hits[0] };
    }
    this._maCache.m[id] = uit;
    return uit;
  }
  _st(e) { return (this._hass && this._hass.states[e]) || null; }

  // De speler die de muziek echt vasthoudt. Staat de gekozen zone zelf te spelen,
  // dan is dat hem. Speelt een groep waar deze speler in zit (of die dezelfde
  // wachtrij heeft), dan moeten play/pauze/volgende naar die groep - anders
  // komt het commando bij een lege wachtrij terecht en gebeurt er niets.
  _actief() {
    if (this._actEnt && this._actHass === this._hass && this._actZone === this._zone) return this._actEnt;
    const eigen = this._speler();
    const s = this._st(eigen);
    let uit = eigen;
    if (!(s && SPEELT.includes(s.state))) {
      const q = s && s.attributes ? s.attributes.active_queue : null;
      const st = (this._hass && this._hass.states) || {};
      let viaGroep = null;
      for (const id of Object.keys(st)) {
        if (id === eigen || !id.startsWith('media_player.')) continue;
        const a = st[id].attributes || {};
        if (!a.mass_player_type || !SPEELT.includes(st[id].state)) continue;
        if (q && a.active_queue === q) { viaGroep = id; break; }
        if (!viaGroep && (a.group_members || []).indexOf(eigen) !== -1) viaGroep = id;
      }
      uit = viaGroep || eigen;
    }
    this._actHass = this._hass;
    this._actZone = this._zone;
    this._actEnt = uit;
    return uit;
  }

  // Schuifregelaar loopt tot volume_max procent in plaats van tot 100.
  // Zo is 0-20% het hele bereik in plaats van het eerste vijfde deel.
  _volMax() {
    const z = this._zoneCfg();
    const v = z.volume_max != null ? z.volume_max : this._cfg.volume_max;
    const n = parseFloat(v);
    return (n > 0 && n <= 100) ? n : 100;
  }

  // Volume waarop de muziek altijd start. Leeg = niets aanraken.
  _volStart() {
    const z = this._zoneCfg();
    const v = z.volume_start != null ? z.volume_start : this._cfg.volume_start;
    const n = parseFloat(v);
    return (n >= 0 && n <= 100) ? n : null;
  }

  // volume_start is geen vaste startwaarde maar een terugvalwaarde: staat het
  // volume binnen het maximum, dan blijft het gewoon staan. Alleen als het
  // erboven staat (tv op de soundbar) gaat het bij het starten omlaag.
  async _startVolume() {
    const p = this._volStart();
    if (p == null) return;
    const f = this._volNu();
    const nu = f == null ? null : f * 100;
    if (nu == null || nu <= this._volMax()) return;
    await this._volZet(p / 100).catch(() => {});
  }

  // How far one press on - or + moves the volume. volume_step (in percent,
  // on the card or on a zone) sets it; without it a press is a twentieth of
  // the slider, at least 1%.
  _volStapGrootte() {
    const z = this._zoneCfg();
    const v = parseFloat(z.volume_step != null ? z.volume_step : this._cfg.volume_step);
    if (v > 0 && v <= 100) return v / 100;
    return Math.max(0.01, this._volMax() / 100 / 20);
  }

  _volStap(richting) {
    let stap = this._volStapGrootte();
    const ent = this._volEntity();
    if (this._volGetal(ent)) {
      // never a step smaller than the number allows, or a press does nothing
      const b = this._volBereik(this._st(ent));
      stap = Math.max(stap, b.step / (b.max - b.min));
    }
    const nu = this._volNu() || 0;
    this._volZet(nu + richting * stap);
  }

  async _ws(msg) { return this._hass.connection.sendMessagePromise(msg); }

  async _call(domain, service, data, target) {
    return this._hass.callService(domain, service, data, target);
  }

  // Bedieningsknop: even dimmen zolang het loopt, en een fout laten zien
  // in plaats van stilletjes niets doen.
  _bedien(service, data, el, naVullen, herkans) {
    const ent = this._actief();
    if (!ent) return false;
    // Een speaker doet er soms een seconde over. Korte blokkade tegen
    // dubbeltikken, zodat een tweede tik de eerste niet weer ongedaan maakt.
    const nu = Date.now();
    if (nu < (this._slotTot || 0)) return false;
    this._slotTot = nu + 800;
    if (el) {
      el.classList.add('bezig');
      setTimeout(() => el.classList.remove('bezig'), 350);
    }
    const stuur = () => this._call('media_player', service, data || {}, { entity_id: ent })
      .catch((e) => this._fout(e));
    // De JBL's hangen via de cast-integratie aan Music Assistant en slikken
    // het spring-commando niet altijd. Speelt na 2,5 seconde nog hetzelfde
    // nummer, dan een keer opnieuw sturen.
    const merk = () => {
      const x = (this._st(ent) || {}).attributes || {};
      return String(x.media_content_id) + '|' + String(x.media_position_updated_at);
    };
    const opnieuw = herkans && this._cfg.retry_next !== false;
    const doe = !opnieuw ? stuur : () => stuur().then(() => {
      const voor = merk();
      setTimeout(() => { if (merk() === voor) stuur(); }, 2500);
    });
    // Vorige/volgende: als de rest van de lijst nog in de wachtrij gezet wordt,
    // eerst dat afwachten - anders is er nog geen volgend nummer om heen te gaan.
    if (naVullen && this._vul) {
      if (el) el.classList.add('bezig');
      this._vul.then(doe, doe).then(() => { if (el) el.classList.remove('bezig'); });
    } else doe();
    return true;
  }

  // `behalve` is de speler waar de muziek vandaan komt: die mag je niet
  // uitzetten, anders is er niets meer om over te zetten. Hetzelfde geldt voor
  // een groep die diezelfde wachtrij vasthoudt: Music Assistant leegt bij het
  // uitzetten van een groep de wachtrij van de leden, en dan vindt
  // transfer_queue een lege bron ("The queue is empty"). Staat er een lijst in
  // `uitstel`, dan wordt zo'n uitzetten daarin geparkeerd tot na de overdracht.
  async _voorbereiden(behalve, uitstel) {
    const b = this._zoneCfg().before;
    if (!b) return;
    let gedaan = false;
    if (b.turn_off && b.turn_off !== behalve) {
      const st = this._st(b.turn_off);
      if (st && ['playing', 'paused', 'on', 'idle', 'buffering'].includes(st.state)) {
        const bron = behalve ? this._st(behalve) : null;
        const q = bron && bron.attributes ? bron.attributes.active_queue : null;
        const zelfdeRij = !!q && st.attributes.active_queue === q;
        if (uitstel && zelfdeRij) {
          uitstel.push(b.turn_off);
        } else {
          await this._call('media_player', 'turn_off', {}, { entity_id: b.turn_off }).catch(() => {});
          gedaan = true;
        }
      }
    }
    if (b.unjoin) {
      const st = this._st(b.unjoin);
      const gm = (st && st.attributes.group_members) || [];
      if (gm.length > 1) {
        await this._call('media_player', 'unjoin', {}, { entity_id: b.unjoin }).catch(() => {});
        gedaan = true;
      }
    }
    if (b.join) {
      const l = this._st(b.join.leader);
      const gm = (l && l.attributes.group_members) || [];
      const mist = (b.join.members || []).some((m) => gm.indexOf(m) === -1);
      if (mist) {
        await this._call('media_player', 'join',
          { group_members: b.join.members }, { entity_id: b.join.leader }).catch(() => {});
        gedaan = true;
      }
    }
    if (gedaan) await new Promise((r) => setTimeout(r, 350));
  }

  // Van speler wisselen. Speelt er iets? Dan verhuist de wachtrij mee.
  // Zet transfer_on_switch: false in de config om alleen van beeld te wisselen.
  async _wisselZone(i, el) {
    const oudEnt = this._actief();
    const st = this._st(oudEnt);
    const speelde = st && SPEELT.includes(st.state);
    // Onthouden wat er speelt vóór er iets geschakeld wordt. Raakt de wachtrij
    // onderweg toch kwijt, dan kan de kaart dit nummer op de nieuwe speler
    // opnieuw starten in plaats van stil te vallen.
    const bron = speelde && st.attributes
      ? { media: st.attributes.media_content_id || '', queue: st.attributes.active_queue || null }
      : null;
    this._zone = i;
    this._opt = null;
    this._syncSpeler();
    const nieuw = { entity: this._speler() };
    if (el) el.classList.add('bezig');
    try {
      // Zelfde speler, andere samenstelling (bv. Sonos keuken alleen tegenover
      // keuken + serre): niets verhuizen, alleen koppelen of loskoppelen.
      if (nieuw.entity === oudEnt) { await this._voorbereiden(); return; }

      // Groep uitzetten of juist koppelen zoals deze zone het wil - maar nooit
      // de speler waar de muziek nu vandaan komt, en niet een groep die
      // dezelfde wachtrij vasthoudt: die gaat pas na de overdracht uit.
      const doorgeven = speelde && this._cfg.transfer_on_switch !== false;
      const later = [];
      await this._voorbereiden(oudEnt, doorgeven ? later : null);

      if (!doorgeven) return;

      // Een uitgezette speler of groep neemt de wachtrij niet aan.
      const ns = this._st(nieuw.entity);
      if (!ns || ['off', 'unavailable', 'standby'].includes(ns.state)) {
        await this._call('media_player', 'turn_on', {}, { entity_id: nieuw.entity })
          .catch(() => {});
        await new Promise((r) => setTimeout(r, 700));
      }
      this._opt = { state: 'playing', tot: Date.now() + 12000 };
      let over = true;
      try {
        await this._call('music_assistant', 'transfer_queue',
          { source_player: oudEnt, auto_play: true }, { entity_id: nieuw.entity });
      } catch (e) { over = false; }

      // Weigert Music Assistant de overdracht (lege wachtrij), dan begint de
      // kaart het onthouden nummer gewoon opnieuw op de nieuwe speler.
      if (!over && bron && bron.media) {
        await this._call('music_assistant', 'play_media',
          { media_id: bron.media, enqueue: 'replace' }, { entity_id: nieuw.entity })
          .catch((e) => this._fout(e));
      }

      // Pas nu de oude groep uitzetten, en alleen als die nog staat te spelen.
      for (const ent of later) {
        const gs = this._st(ent);
        if (gs && SPEELT.includes(gs.state)) {
          await this._call('media_player', 'turn_off', {}, { entity_id: ent }).catch(() => {});
        }
      }
    } catch (e) {
      this._opt = null;
      this._fout(e);
    }
    if (el) el.classList.remove('bezig');
  }

  async _speel(uri, radio, el) {
    if (!uri) return;
    await this._shuffleTerug();
    if (el) el.classList.add('bezig');
    this._opt = { state: 'playing', tot: Date.now() + 8000 };
    try {
      await this._voorbereiden();
      await this._startVolume();
      await this._call('music_assistant', 'play_media',
        { media_id: uri, enqueue: 'replace', radio_mode: !!radio },
        { entity_id: this._speler() });
    } catch (e) {
      this._fout(e);
    }
    if (el) el.classList.remove('bezig');
  }

  // Een nummer uit een lijst starten. We zetten de hele lijst in de wachtrij,
  // te beginnen bij het aangetikte nummer (de nummers ervoor komen erachter).
  // Anders staat er maar een nummer in de wachtrij en doet 'volgende' niets.
  async _speelLijst(uris, start, el) {
    const schoon = (uris || []).filter(Boolean);
    if (!schoon.length) return;
    await this._shuffleTerug();
    const i = Math.max(0, Math.min(start || 0, schoon.length - 1));
    const rij = schoon.slice(i).concat(schoon.slice(0, i)).slice(0, 150);
    const speler = this._speler();
    if (el) el.classList.add('bezig');
    this._opt = { state: 'playing', tot: Date.now() + 8000 };
    try {
      await this._voorbereiden();
      await this._startVolume();
      // Eerst alleen het aangetikte nummer starten - dat gaat meteen.
      // Music Assistant zoekt elk nummer apart op, dus de rest van de lijst
      // schuiven we er daarna achteraan zonder erop te wachten.
      await this._call('music_assistant', 'play_media',
        { media_id: rij[0], enqueue: 'replace' }, { entity_id: speler });
      if (el) el.classList.remove('bezig');
      if (rij.length > 1) {
        // Eerst een handjevol, zodat 'volgende' meteen iets heeft; daarna de rest.
        const bij = (v) => this._call('music_assistant', 'play_media',
          { media_id: v, enqueue: 'add' }, { entity_id: speler });
        this._vul = bij(rij.slice(1, 6))
          .then(() => (rij.length > 6 ? bij(rij.slice(6)) : null))
          .catch((e) => this._fout(e))
          .then(() => { this._vul = null; });
      } else this._vul = null;
      return;
    } catch (e) {
      this._fout(e);
    }
    if (el) el.classList.remove('bezig');
  }

  _fout(e) {
    const el = this.shadowRoot.getElementById('melding');
    if (!el) return;
    el.textContent = (e && e.message ? e.message : String(e));
    clearTimeout(this._foutTimer);
    this._foutTimer = setTimeout(() => { el.textContent = ''; }, 6000);
  }

  async _zoek() {
    const q = this._q.trim();
    if (!q) return;
    this._bezig = true;
    this._mode = 'zoek';
    if (this._schermtoetsen) this._kbd = false;
    this._tekenRechts();
    const soort = SOORTEN[this._soort];
    try {
      const r = await this._ws({
        type: 'call_service',
        domain: 'music_assistant',
        service: 'search',
        service_data: {
          config_entry_id: this._cfg.config_entry_id,
          name: q,
          media_type: [soort.key],
          limit: this._cfg.limit || 24,
        },
        return_response: true,
      });
      const lijst = ((r && r.response) || {})[soort.veld] || [];
      this._onthoudBeeld(lijst);
      const ql = q.toLowerCase();
      const a = [], b = [];
      for (const it of lijst) {
        const art = ((it.artists && it.artists[0] && it.artists[0].name) || it.name || '').toLowerCase();
        (art.includes(ql) ? a : b).push(it);
      }
      this._res = a.concat(b);
    } catch (e) {
      this._res = [];
      this._fout(e);
    }
    this._bezig = false;
    this._tekenRechts();
  }

  async _open(it, el, terug) {
    // Een artiest krijgt een eigen pagina (zie artiestpagina hieronder).
    if (SOORT_VAN(it.uri || it.media_content_id) === 'artist') { this._openArtiest(it, terug); return; }
    const uri = it.uri || it.media_content_id;
    if (!uri) return;
    const soort = (uri.split('://')[1] || '').split('/')[0];
    if (soort === 'track' || soort === 'radio') { this._speel(uri, false, el); return; }
    this._bezig = true;
    this._terug = terug || 'zoek';
    this._detTitel = it.name || it.title || '';
    this._detUri = uri;
    this._mode = 'detail';
    this._det = [];
    this._tekenRechts();
    try {
      const r = await this._hass.callWS({
        type: 'media_player/browse_media',
        entity_id: this._speler(),
        media_content_id: uri,
        media_content_type: soort,
      });
      this._det = (r && r.children) || [];
    } catch (e) {
      this._fout(e);
    }
    this._bezig = false;
    this._tekenRechts();
  }

  // ---------- artiestpagina ----------
  // Tik op een artiest: een eigen pagina met tabbladen Overzicht, Nummers,
  // Albums, Playlists en Radio's. Alles komt uit Music Assistant; niets is
  // Spotify-specifiek.
  _at() { return this._taal().artist || TAAL.en.artist; }

  async _ma(service, data) {
    const r = await this._ws({
      type: 'call_service', domain: 'music_assistant', service,
      service_data: { config_entry_id: this._cfg.config_entry_id, ...data },
      return_response: true,
    });
    return (r && r.response) || {};
  }

  async _openArtiest(it, terug) {
    const uri = it.uri || it.media_content_id;
    const naam = naamVan(it);
    if (this._mode === 'home' || this._mode === 'zoek') this._artTerug = this._mode;
    else if (!this._artTerug) this._artTerug = 'home';
    const art = {
      uri, naam, beeld: it.image || (this._beeld && this._beeld[uri]) || '',
      tab: 0, laden: true, n: 5,
      top: [], bib: [], albums: [], lijsten: [], radios: [],
    };
    this._art = art;
    this._mode = 'artiest';
    // Binnen een half uur opnieuw dezelfde artiest: niets opnieuw vragen.
    const c0 = PAGINAS.get(uri + '|' + naam);
    if (c0 && Date.now() - c0.tijd < 30 * 60 * 1000) {
      Object.assign(art, c0.data, { beeld: art.beeld || c0.data.beeld, laden: false });
      this._tekenRechts();
      return;
    }
    this._tekenRechts();
    await this._haalArtiest(art);
  }

  // Een zoekopdracht plus de eigen bibliotheek. Geeft de muziekdienst niet op
  // tijd antwoord (bij Spotify: afremming), dan geeft Music Assistant alleen de
  // bibliotheek terug. Dat herkennen we aan een trage zoekopdracht zonder een
  // enkel resultaat van de dienst; dan melden we het en proberen het na 30 s
  // opnieuw (max 3 keer).
  async _haalArtiest(art) {
    const { uri, naam } = art;
    const t0 = Date.now();
    try {
      const n = naam.toLowerCase();
      const vanArt = (x) => (x.artists || []).some((a) => a.uri === uri || (a.name || '').toLowerCase() === n);
      const [zoek, bib, eigenAlbums] = await Promise.all([
        this._ma('search', { name: naam, media_type: ['artist', 'track', 'album', 'playlist'], limit: 25 })
          .catch(() => ({})),
        this._ma('get_library', { media_type: 'track', search: naam, limit: 500 })
          .then((r) => (r.items || []).filter(vanArt)).catch(() => []),
        this._ma('get_library', { media_type: 'album', search: naam, limit: 100 })
          .then((r) => (r.items || []).filter(vanArt)).catch(() => []),
      ]);
      if (this._art !== art) return;
      const dienst = [...(zoek.tracks || []), ...(zoek.albums || []), ...(zoek.playlists || [])]
        .some((x) => BRON(x.uri) !== 'library');
      art.afgekapt = !dienst && Date.now() - t0 > 6000;
      if (!art.beeld) {
        const a = (zoek.artists || []).find((x) => (x.name || '').toLowerCase() === n);
        art.beeld = (a && (a.image || a.fanart_image)) || '';
      }
      art.top = (zoek.tracks || []).filter(vanArt);
      // Topnummers alleen als de volgorde van een streamingdienst komt; uit
      // de eigen bibliotheek zegt de zoekvolgorde niets over populariteit.
      art.topEcht = art.top.some((x) => BRON(x.uri) !== 'library');
      art.bib = bib;
      const gezien = new Set();
      art.albums = eigenAlbums.concat((zoek.albums || []).filter(vanArt)).filter((a) => {
        const k = (a.name + '|' + (a.version || '')).toLowerCase();
        if (gezien.has(k)) return false;
        gezien.add(k);
        return true;
      });
      const metNaam = (zoek.playlists || []).filter((p) => (p.name || '').toLowerCase().includes(n));
      art.lijsten = metNaam.filter((p) => !/\bradio\b/i.test(p.name));
      art.radioLijsten = metNaam.filter((p) => /\bradio\b/i.test(p.name));
    } catch (e) {
      this._fout(e);
    }
    art.laden = false;
    if (!art.direct) this._direct(art);
    if (!art.afgekapt) {
      PAGINAS.set(uri + '|' + naam, { tijd: Date.now(), data: {
        beeld: art.beeld, top: art.top, topEcht: art.topEcht, bib: art.bib,
        albums: art.albums, lijsten: art.lijsten, radioLijsten: art.radioLijsten,
        direct: art.direct, nieuw: art.nieuw,
      } });
    }
    art.wacht = !!art.afgekapt && (art.pogingen || 0) < 3;
    if (art.wacht) {
      art.pogingen = (art.pogingen || 0) + 1;
      setTimeout(() => { if (this._art === art) this._haalArtiest(art); }, 30000);
    }
    if (this._art === art && this._mode === 'artiest') this._tekenRechts();
  }

  // Een opdracht rechtstreeks aan Music Assistant. Eerst via de actie
  // mass_queue.send_command (HACS-integratie mass_queue; de kaarteditor
  // vult mass_queue_entry zelf in): een gewone actie, dus
  // ook voor gebruikers zonder beheerdersrechten, zoals op een Nest Hub. Daarna
  // via de ingress van de add-on (alleen beheerders).
  async _mqEntry() {
    const h = this._hass;
    if (!h || !h.services || !h.services.mass_queue || !h.services.mass_queue.send_command) return null;
    if (this._cfg.mass_queue_entry) return this._cfg.mass_queue_entry;
    if (this._mqAuto !== undefined) return this._mqAuto;
    this._mqAuto = null;
    if (h.user && h.user.is_admin) {
      try {
        const l = await h.callWS({ type: 'config_entries/get', domain: 'mass_queue' });
        const e = (l || []).find((x) => x.state === 'loaded');
        this._mqAuto = (e && e.entry_id) || null;
      } catch (e) { /* geen toegang */ }
    }
    return this._mqAuto;
  }

  async _maCmd(command, args, ms) {
    const mq = await this._mqEntry();
    if (mq) {
      try {
        const r = await Promise.race([
          this._ws({
            type: 'call_service', domain: 'mass_queue', service: 'send_command',
            service_data: { config_entry_id: mq, command, data: args }, return_response: true,
          }),
          new Promise((_, nee) => setTimeout(() => nee(new Error('timeout')), ms || 30000)),
        ]);
        this._maRoute = 'mass_queue';
        // mass_queue up to 0.x answered in response.response, 1.0 (Dec 2026)
        // in response.result. Read both, so either version works.
        const x = r && r.response;
        if (!x) return undefined;
        return x.result !== undefined ? x.result : x.response;
      } catch (e) {
        this._maFout = String((e && (e.message || e.code)) || e);
        // An empty answer (an empty library, for example) reaches Home
        // Assistant as nothing and comes back as this error: that is empty,
        // not broken.
        if (/expected a dictionary/i.test(this._maFout)) { this._maRoute = 'mass_queue'; return undefined; }
      }
    }
    const ma = await maVerbind(this._hass);
    if (!ma) throw new Error('geen directe koppeling');
    this._maRoute = 'ingress';
    return maVraag(command, args, ms);
  }

  // Alle releases van de artiest rechtstreeks uit Music Assistant: albums,
  // EP's, singles en live, met jaartal. Vervangt de albums uit de zoekfunctie
  // (die er maximaal 25 geeft) zodra ze binnen zijn.
  async _direct(art) {
    try {
      if (this._art !== art) return;
      let pi = BRON(art.uri);
      let id = (art.uri.split('/').pop() || '');
      if (pi === 'library') {
        const it = await this._maCmd('music/item_by_uri', { uri: art.uri }, 15000);
        const m = ((it && it.provider_mappings) || []).find((x) => x.provider_instance !== 'library' && x.available !== false);
        if (!m) return;
        pi = m.provider_instance;
        id = m.item_id;
      }
      const lijst = await this._maCmd('music/artists/artist_albums',
        { item_id: id, provider_instance_id_or_domain: pi, in_library_only: false }, 90000);
      if (!Array.isArray(lijst) || !lijst.length) return;
      const beeld = (a) => {
        const im = ((a.metadata && a.metadata.images) || []).find((x) => x.type === 'thumb' && x.remotely_accessible)
          || ((a.metadata && a.metadata.images) || [])[0];
        return (im && im.path) || '';
      };
      const gezien = new Set();
      const releases = lijst.map((a) => ({
        name: a.name, version: a.version || '', uri: a.uri, image: beeld(a),
        year: a.year || 0, soort: (a.album_type || 'album').toLowerCase(),
      })).filter((a) => {
        const k = `${a.name}|${a.version}|${a.soort}`.toLowerCase();
        if (gezien.has(k)) return false;
        gezien.add(k);
        return true;
      }).sort((a, b) => ((a.soort in SOORT_VOLGORDE ? SOORT_VOLGORDE[a.soort] : 5) - (b.soort in SOORT_VOLGORDE ? SOORT_VOLGORDE[b.soort] : 5)) || (b.year - a.year));
      if (this._art !== art) return;
      art.albums = releases;
      art.direct = true;
      art.nieuw = releases.find((a) => a.soort === 'album') || null;
      const c0 = PAGINAS.get(art.uri + '|' + art.naam);
      if (c0) Object.assign(c0.data, { albums: art.albums, direct: true, nieuw: art.nieuw });
      if (this._mode === 'artiest' && (art.tab === 0 || art.tab === 2)) this._tekenRechts();
    } catch (e) { /* geen directe koppeling: de albums uit de zoekfunctie blijven staan */ }
  }

  _tekenArtiest() {
    const el = this.shadowRoot.getElementById('right');
    if (!el) return;
    const oud = el.querySelector('.scrollbox .vlak');
    const zelfde = this._getekend === this._art.uri + '|' + this._art.tab;
    const st = oud && zelfde ? oud.scrollTop : 0;
    el.innerHTML = this._artiestHtml();
    this._getekend = this._art.uri + '|' + this._art.tab;
    if (st) { const nw = el.querySelector('.scrollbox .vlak'); if (nw) nw.scrollTop = st; }
    this._tegelSleutel = null;
    requestAnimationFrame(() => { this._pasTegels(); this._toonRail(); this._pasOverzicht(); this._chipsInBeeld(); });
  }

  // Past er meer onder dan 5 nummers, dan tot 10 tonen in plaats van leeg scherm.
  _pasOverzicht() {
    const art = this._art;
    if (!art || art.tab !== 0 || art.laden || art.gemeten) return;
    const box = this.shadowRoot.querySelector('#right .scrollbox');
    const inh = box && box.firstElementChild;
    if (!box || !inh) return;
    art.gemeten = true;
    const ruimte = Math.floor((box.clientHeight - inh.scrollHeight) / 44);
    const nieuw = Math.min(10, art.n + Math.max(0, ruimte));
    if (nieuw > art.n && art.top.length > art.n) { art.n = nieuw; this._tekenRechts(); }
  }

  _tabsVan(art) {
    const x = this._at();
    return [
      { i: 0, naam: x.overview },
      { i: 1, naam: x.tracks },
      { i: 2, naam: x.albums, weg: !art.laden && !art.albums.length },
      { i: 3, naam: x.playlists, weg: !art.laden && !art.lijsten.length },
      { i: 4, naam: x.radios },
    ].filter((t) => !t.weg);
  }

  _artiestHtml() {
    const art = this._art;
    const x = this._at();
    const kop = `<div class="kop">
      <button class="terug" data-act="aterug">${svg('mdi:arrow-left')} ${esc(this._taal().back)}</button>
      <div class="titel">${esc(art.naam)}</div>
      <button class="alles" data-act="aspeel">${svg('mdi:play')}${esc(x.play)}</button>
      <button class="rond" data-act="ashuffle" title="${esc(x.shuffle)}">${svg('mdi:shuffle-variant')}</button>
      <button class="rond" data-act="aradio" data-u="${esc(art.uri)}" title="${esc(x.radio)}">${svg('mdi:radio')}</button>
    </div>`;
    const tabs = `<div class="chips">${this._tabsVan(art).map((t) =>
      `<button class="${t.i === art.tab ? 'on' : ''}" data-act="atab" data-i="${t.i}">${esc(t.naam)}</button>`).join('')}</div>`;
    if (art.laden && art.tab !== 4) return kop + tabs + `<div class="leeg">${esc(this._taal().loading)}</div>`;
    const melding = art.afgekapt ? `<div class="traag">${esc(`${x.slow} ${art.wacht ? x.retrying : x.tryLater}`)}</div>` : '';
    let body = '';
    if (art.tab === 0) body = this._artOverzicht(art, x);
    else if (art.tab === 1) body = this._artNummers(art, x);
    else if (art.tab === 2) {
      const h = this._hass;
      const geenMq = !art.direct && !(h && h.services && h.services.mass_queue);
      body = (geenMq ? `<div class="traag">${esc(x.noMassQueue)}</div>` : '') + this._artTegels(art.albums, 'aalbum');
    }
    else if (art.tab === 3) body = this._artTegels(art.lijsten, 'alijst');
    else body = this._artRadios(art, x);
    return kop + tabs + melding + body;
  }

  _rijen(lijst, act, nummers, start) {
    const s0 = start || 0;
    return lijst.map((it, i) => {
      const b = VEILIG(it.image || (it.album && it.album.image));
      const img = nummers ? `<span class="nr">${i + 1}</span>`
        : (b ? `<img loading="lazy" src="${esc(KLEIN(b))}">` : '<span></span>');
      const extra = it.album && it.album.name ? ` <span>&middot; ${esc(it.album.name)}</span>` : '';
      return `<button class="rij" data-act="${act}" data-i="${s0 + i}">${img}
        <div class="tx"><b>${esc(it.name)}</b>${extra}</div><span class="du"></span></button>`;
    }).join('');
  }

  _artOverzicht(art, x) {
    const b = VEILIG(art.beeld);
    let foto = b ? `<img class="foto" src="${esc(GROOT(b))}">` : `<div class="foto">${svg('mdi:account-music')}</div>`;
    if (art.nieuw) {
      const nb = VEILIG(art.nieuw.image);
      const hoes = nb ? `<img src="${esc(GROOT(nb))}">` : `<div class="foto">${svg('mdi:album')}</div>`;
      foto = `<button class="nieuw" data-act="anieuw">${hoes}<span class="wat">${esc(x.latestAlbum)}</span>
        <span class="nm">${esc(art.nieuw.name)}</span><span class="jr">${art.nieuw.year || ''}</span></button>`;
    }
    const lijst = art.top.length ? art.top : art.bib;
    const kopje = art.top.length ? (art.topEcht ? x.topTracks : x.tracksPlain) : x.yourTracks;
    const rijen = lijst.length
      ? `<div class="sub">${esc(kopje)}</div><div class="lijst vlak">${this._rijen(lijst.slice(0, art.n), 'atop', true)}</div>`
      : `<div class="leeg">${esc(x.nothing)}</div>`;
    return this._scrollbox(`<div class="ov">${foto}<div class="rechts">${rijen}</div></div>`);
  }

  _artNummers(art, x) {
    // Eerst wat in je bibliotheek staat, daaronder wat zoeken oplevert. Alle
    // nummers (uit de albums) pas na een tik op de knop, zodat er niet bij elk
    // bezoek tientallen albums bij de muziekdienst worden opgevraagd.
    if (!art.extra) {
      const c0 = BEWAARD.get(art.uri + '|' + art.naam);
      if (c0 && Date.now() - c0.tijd < 30 * 60 * 1000) art.extra = c0.lijst;
    }
    const namen = new Set(art.bib.map((t) => SLEUTEL(t.name)));
    const bron = art.extra || (art.deel && art.deel.length ? art.deel : art.top);
    const meer = bron.filter((t) => !namen.has(SLEUTEL(t.name)));
    art.alle = art.bib.concat(meer);
    let html = '';
    if (art.bib.length) html += `<div class="sub">${esc(x.yourTracks)} (${art.bib.length})</div>` + this._rijen(art.bib, 'anr');
    if (meer.length) {
      html += `<div class="sub" style="margin-top:${art.bib.length ? 14 : 0}px">${esc(VUL(x.moreBy, { name: art.naam }))}</div>`
        + this._rijen(meer, 'anr', false, art.bib.length);
    }
    if (!art.extra && art.albums.length) {
      const v = art.voortgang;
      const tekst = art.extraBezig ? VUL(x.fetching, { done: v ? v.klaar : 0, total: v ? v.totaal : art.albums.length }) : x.loadAll;
      html += `<button class="rij" data-act="aalle" style="margin-top:10px"><span class="ri">${svg(art.extraBezig ? 'mdi:progress-download' : 'mdi:playlist-plus')}</span>
        <div class="tx"><b id="voortgang">${esc(tekst)}</b></div><span class="du"></span></button>`;
    }
    if (!html) return `<div class="leeg">${esc(x.nothing)}</div>`;
    return this._scrollbox(`<div class="lijst vlak">${html}</div>`);
  }

  _artTegels(lijst, act) {
    if (!lijst.length) return `<div class="leeg">${esc(this._at().nothing)}</div>`;
    const tiles = lijst.map((it, i) => {
      const b = VEILIG(it.image);
      const beeld = b ? `<img loading="lazy" src="${esc(GROOT(b))}">` : `<div class="ic">${svg('mdi:album')}</div>`;
      const v = it.version ? ` (${esc(it.version)})` : '';
      const x = this._at();
      const info = it.soort ? `<br><small style="opacity:.7">${[it.year || '', (x.kinds || {})[it.soort] || it.soort].filter(Boolean).join(' · ')}</small>` : '';
      return `<button class="tile" data-act="${act}" data-i="${i}">${beeld}<span>${esc(it.name)}${v}${info}</span></button>`;
    }).join('');
    return this._scrollbox(`<div class="tiles vlak">${tiles}</div>`);
  }

  _artRadios(art, x) {
    const items = [{ naam: VUL(x.radioArtist, { name: art.naam }), uri: art.uri, icoon: 'mdi:account-music', radio: true, artiest: true }];
    art.top.slice(0, 5).forEach((t) => items.push({ naam: VUL(x.radioTrack, { name: t.name }), uri: t.uri, beeld: t.image || (t.album && t.album.image), radio: true }));
    (art.radioLijsten || []).forEach((p) => items.push({ naam: p.name, uri: p.uri, beeld: p.image, radio: false }));
    art.radioItems = items;
    const rijen = items.map((it, i) => {
      const b = VEILIG(it.beeld);
      const img = b ? `<img loading="lazy" src="${esc(KLEIN(b))}">` : `<span class="ri">${svg(it.icoon || 'mdi:radio')}</span>`;
      return `<button class="rij" data-act="aradiorij" data-i="${i}">${img}
        <div class="tx"><b>${esc(it.naam)}</b></div><span class="du"></span></button>`;
    }).join('');
    return this._scrollbox(`<div class="lijst vlak">${rijen}</div>`);
  }

  // Alle nummers van de artiest: de nummers van zijn albums plus wat zoeken
  // oplevert (duetten op albums van anderen). Elk nummer een keer, op alfabet.
  // Remaster, deluxe, mono en dergelijke tellen als hetzelfde nummer; live,
  // akoestisch, remix en demo zijn een andere uitvoering en blijven staan.
  // Verzamelalbums worden overgeslagen en het resultaat wordt 30 min bewaard.
  async _laadAlle(art) {
    if (art.extraBezig || art.extra) return;
    const sleutel = art.uri + '|' + art.naam;
    const c0 = BEWAARD.get(sleutel);
    if (c0 && Date.now() - c0.tijd < 30 * 60 * 1000) { art.extra = c0.lijst; return; }
    art.extraBezig = true;
    art.deel = [];
    if (this._art === art && this._mode === 'artiest' && art.tab === 1) this._tekenRechts();
    const n = art.naam.toLowerCase();
    // Geen verzamel- en live-albums: daar staan vooral dezelfde nummers nog een
    // keer op (live-albums blijven te vinden onder Albums). Nieuwste eerst, singles
    // als laatste: een single is meestal een nummer dat al op een album staat.
    const echt = art.albums.filter((al) => al.soort !== 'compilation' && al.soort !== 'live'
      && !VERZAMEL.test(al.name || ''));
    const albums = (echt.length ? echt : art.albums).slice()
      .sort((x, y) => ((x.soort === 'single' ? 1 : 0) - (y.soort === 'single' ? 1 : 0)) || ((y.year || 0) - (x.year || 0)));
    // Een album dat nog niet bij Music Assistant bekend is kost bij Spotify 6 tot
    // 20 s (afremming van de gedeelde sleutel). Een tegelijk, zodat het niet erger
    // wordt en de muziek die speelt er geen last van heeft; max 25 s per album.
    const max = (p) => Promise.race([p, new Promise((_, nee) => setTimeout(() => nee(new Error('timeout')), 25000))]);
    art.voortgang = { klaar: 0, totaal: albums.length };
    const gezocht = art.top.map((t) => ({
      name: t.version ? `${t.name} (${t.version})` : t.name, uri: t.uri,
      image: t.image || (t.album && t.album.image), album: t.album,
    }));
    const binnen = new Set();
    const alles = [];
    const maak = () => {
      const gezien = new Set();
      return alles.concat(gezocht).filter((t) => {
        const k = SLEUTEL(t.name);
        if (!k || gezien.has(k)) return false;
        gezien.add(k);
        return true;
      }).sort((x, y) => x.name.localeCompare(y.name));
    };
    // De lijst vult zich terwijl hij laadt (hooguit elke 2 s opnieuw tekenen).
    let laatst = 0;
    const toon = (klaar) => {
      const el = this._art === art && this.shadowRoot.getElementById('voortgang');
      if (el) el.textContent = VUL(this._at().fetching, { done: art.voortgang.klaar, total: art.voortgang.totaal });
      if (!klaar && Date.now() - laatst < 2000) return;
      laatst = Date.now();
      art.deel = maak();
      if (this._art === art && this._mode === 'artiest' && art.tab === 1) this._tekenRechts();
    };
    for (const al of albums) {
      // Kaart weg (ander tabblad van het dashboard): stoppen en niets bewaren.
      if (!this.isConnected) { art.extraBezig = false; art.deel = null; return; }
      if (!(al.soort === 'single' && binnen.has(SLEUTEL(al.name)))) {
        const r = await max(this._hass.callWS({
          type: 'media_player/browse_media', entity_id: this._speler(),
          media_content_id: al.uri, media_content_type: 'album',
        })).then((x) => ((x && x.children) || []).map((c) => {
          let titel = c.title || '';
          const k = titel.indexOf(' - ');
          if (k > 0 && titel.slice(0, k).toLowerCase().includes(n)) titel = titel.slice(k + 3);
          return { name: titel, uri: c.media_content_id, image: c.thumbnail || al.image, album: { name: al.name } };
        })).catch(() => []);
        r.forEach((t) => { binnen.add(SLEUTEL(t.name)); alles.push(t); });
      }
      art.voortgang.klaar += 1;
      toon(false);
    }
    art.extra = maak();
    art.deel = null;
    BEWAARD.set(sleutel, { tijd: Date.now(), lijst: art.extra });
    toon(true);
  }

  // Artiestradio: Music Assistant haalt eerst de hele mix bij de muziekdienst op
  // en begint pas daarna (bij Spotify ruim een minuut). Daarom eerst het
  // bovenste nummer meteen starten en de radio er in de achtergrond achteraan
  // zetten; die vult de wachtrij zodra hij klaar is.
  async _artRadio(art, el) {
    const eerste = (art.top[0] || art.bib[0] || {}).uri;
    if (!eerste) { this._speel(art.uri, true, el); return; }
    await this._speel(eerste, false, el);
    this._call('music_assistant', 'play_media',
      { media_id: art.uri, enqueue: 'add', radio_mode: true }, { entity_id: this._speler() })
      .catch((e) => this._fout(e));
  }

  // Shuffle die de kaart zelf aanzette (Shuffle-knop op de artiestpagina) gaat
  // weer uit zodra je daarna iets anders kiest. Shuffle die je zelf aanzette
  // met de knop onder de speler blijft van jou.
  async _shuffleTerug() {
    if (!this._shuffleDoorKaart || this._shuffleBezig) return;
    this._shuffleDoorKaart = false;
    try {
      await this._call('media_player', 'shuffle_set', { shuffle: false }, { entity_id: this._speler() });
    } catch (e) { /* niet erg */ }
  }

  async _artiestVanNu() {
    const s = this._st(this._actief());
    const naam = s && s.attributes && s.attributes.media_artist;
    if (!naam) return;
    const eerste = naam.split(/,| & | feat\.? | ft\.? /i)[0].trim();
    try {
      const r = await this._ma('search', { name: eerste, media_type: ['artist'], limit: 5 });
      const lijst = r.artists || [];
      const a = lijst.find((x) => (x.name || '').toLowerCase() === eerste.toLowerCase()) || lijst[0];
      if (a) this._openArtiest(a, this._mode);
    } catch (e) { this._fout(e); }
  }

  // Knoppen op de artiestpagina (data-act begint met 'a'). true = afgehandeld.
  _artKlik(a, i, t) {
    const art = this._art;
    if (a === 'aterug') { this._mode = this._artTerug || 'home'; this._tekenRechts(); }
    else if (a === 'atab') { art.tab = i; art.gemeten = false; this._tekenRechts(); }
    else if (a === 'aspeel') this._speel(art.uri, false, t);
    else if (a === 'aradio') this._artRadio(art, t);
    else if (a === 'ashuffle') {
      this._shuffleBezig = true;
      this._call('media_player', 'shuffle_set', { shuffle: true }, { entity_id: this._speler() })
        .catch(() => {}).then(() => this._speel(art.uri, false, t))
        .then(() => { this._shuffleBezig = false; this._shuffleDoorKaart = true; });
    }
    else if (a === 'atop') {
      const l = art.top.length ? art.top : art.bib;
      this._speelLijst(l.map((x) => x.uri), i, t);
    }
    else if (a === 'anr') {
      this._speelLijst((art.alle || []).map((x) => x.uri), i, t);
    }
    else if (a === 'aalbum' || a === 'alijst') {
      const it = (a === 'aalbum' ? art.albums : art.lijsten)[i];
      if (it) this._open(it, t, 'artiest');
    }
    else if (a === 'aalle') this._laadAlle(art);
    else if (a === 'anieuw' && art.nieuw) this._open(art.nieuw, t, 'artiest');
    else if (a === 'aradiorij') {
      const it = (art.radioItems || [])[i];
      if (it && it.artiest) this._artRadio(art, t);
      else if (it) this._speel(it.uri, it.radio, t);
    }
    else return false;
    return true;
  }

  _toets(t) {
    if (t === 'BS') this._q = this._q.slice(0, -1);
    else if (t === 'CLR') this._q = '';
    else if (t === 'SP') this._q += ' ';
    else this._q += t;
    const q = this.shadowRoot.getElementById('qtekst');
    if (q) q.innerHTML = this._q ? esc(this._q) : `<i>${esc(this._taal().searchPlaceholder)}</i>`;
  }

  // ---------- opbouw ----------
  _bouw() {
    // fill: true -> de kaart meet zelf hoeveel scherm er onder hem over is en
    // vult dat. Werkt in elk soort weergave (sections, panel, masonry).
    const vul = this._cfg.fill === true;
    const h = (this._cfg.height || 556) + 'px';
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><div class="schaal">
      <div class="wrap" style="--mc-h:${h};--zn:${this._zoneLijst().length}">
        <div class="col left">
          <div class="zones" id="zones"></div>
          <div class="np" id="np"></div>
          <div class="volrow">
            <button class="vk" data-act="vol-">${svg('min')}</button>
            <button class="slider" id="slider" data-act="volset">
              <div class="baan"></div><div class="fill" id="volfill"></div>
              <div class="knop" id="volknop"></div>
            </button>
            <button class="vk" data-act="vol+">${svg('plus')}</button>
            <div class="vollbl" id="vollbl"></div>
          </div>
          <div id="melding"></div>
          <div class="links" id="links"></div>
        </div>
        <div class="scheiding"></div>
        <div class="col right" id="right"></div>
      </div></div>`;
    this._pasLayout();
    if (!this._staandLuister && window.matchMedia) {
      this._staandLuister = () => this._pasLayout();
      window.matchMedia('(orientation: portrait)').addEventListener('change', this._staandLuister);
    }
    this._tekenZones();
    this._tekenLinks();
    this._tekenRechts();
    this._startTik();
    if (vul) {
      // Measure when the page has settled, not every second: scrolling moves the
      // card's top, and re-measuring then made the card grow under your finger.
      requestAnimationFrame(() => this._vulHoogte());
      [400, 1200, 3000].forEach((t) => setTimeout(() => this._vulHoogte(), t));
    }
    this._luisterMaat();
    // The card can change width without the window doing so (sidebar, edit mode).
    if (!this._maatKijker && window.ResizeObserver) {
      this._maatKijker = new ResizeObserver(() => {
        if (Math.round(this.clientWidth) !== this._schaalW) { this._pasSchaal(); this._vulHoogte(); }
      });
      this._maatKijker.observe(this);
    }
    // Height changes too (fill, a rotated tablet): then the cover may grow.
    const wrapEl = this.shadowRoot.querySelector('.wrap');
    if (this._hoesKijker) this._hoesKijker.disconnect();
    if (wrapEl && window.ResizeObserver) {
      this._hoesKijker = new ResizeObserver(() => { this._hoesSleutel = null; this._pasHoes(); });
      this._hoesKijker.observe(wrapEl);
    }
    this.shadowRoot.addEventListener('click', (ev) => this._klik(ev));
    // A picture from this Home Assistant's own www folder (/local/...) may be
    // written with an address that this screen cannot reach: the public name
    // behind a reverse proxy, on a Nest Hub in a separate network that only
    // knows Home Assistant by its local address. When such a picture fails,
    // try the same path on the address this dashboard came from, before the
    // icon takes over.
    this.shadowRoot.addEventListener('error', (ev) => {
      const img = ev.target;
      if (!img || img.tagName !== 'IMG' || img.dataset.eigen) return;
      let u;
      try { u = new URL(img.getAttribute('src'), location.href); } catch (e) { return; }
      if (u.origin === location.origin || !u.pathname.startsWith('/local/')) return;
      img.dataset.eigen = '1';
      ev.stopPropagation();
      img.src = location.origin + u.pathname + u.search;
    }, true);
    this.shadowRoot.addEventListener('pointerdown', (ev) => {
      const t = ev.composedPath().find((n) => n.dataset && n.dataset.act);
      if (t && (t.dataset.act === 'op' || t.dataset.act === 'neer')) {
        this._scrollVast(t.dataset.act === 'op' ? -1 : 1);
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((e) =>
      this.shadowRoot.addEventListener(e, () => { this._scrollLos(); this._sleepLos(); }));
    // scrollbalk met de vinger verslepen
    this.shadowRoot.addEventListener('pointerdown', (ev) => {
      const rail = ev.composedPath().find((n) => n.classList && n.classList.contains('rail'));
      if (!rail) return;
      ev.preventDefault();
      this._sleep = rail;
      rail.classList.add('sleep');
      try { rail.setPointerCapture(ev.pointerId); } catch (e) { /* niet erg */ }
      this._sleepNaar(ev);
    });
    this.shadowRoot.addEventListener('pointermove', (ev) => {
      if (this._sleep) { ev.preventDefault(); this._sleepNaar(ev); }
      if (this._spoel) { ev.preventDefault(); this._spoelNaar(ev); }
    });
    // Seek: tap or drag on the progress bar. Only sent when you let go, so a
    // drag across the bar is one jump, not twenty.
    this.shadowRoot.addEventListener('pointerdown', (ev) => {
      const baan = ev.composedPath().find((n) => n.classList && n.classList.contains('spoel'));
      if (!baan) return;
      const s = this._st(this._actief());
      const duur = parseInt(s && s.attributes.media_duration, 10) || 0;
      if (!duur) return;
      ev.preventDefault();
      this._spoel = { baan, duur, pos: 0 };
      baan.classList.add('sleept');
      try { baan.setPointerCapture(ev.pointerId); } catch (e) { /* niet erg */ }
      this._spoelNaar(ev);
    });
    this.shadowRoot.addEventListener('pointerup', () => this._spoelLos(true));
    this.shadowRoot.addEventListener('pointercancel', () => this._spoelLos(false));
    this.shadowRoot.addEventListener('scroll', () => this._toonRail(), true);
    this.shadowRoot.addEventListener('input', (ev) => {
      if (ev.target && ev.target.id === 'qveld') this._q = ev.target.value;
    });
    this.shadowRoot.addEventListener('keydown', (ev) => {
      if (ev.target && ev.target.id === 'qveld' && ev.key === 'Enter') {
        this._q = ev.target.value;
        this._zoek();
      }
    });
    // The card is on screen now; everything it still needs can arrive late.
    this._vulAan();
  }

  _tekenZones() {
    const el = this.shadowRoot.getElementById('zones');
    const lijst = this._zoneLijst();
    // zone_icons: false shows only the names, without the icons.
    const zonder = this._cfg.zone_icons === false && lijst.every((z) => z.name);
    const namen = zonder || (this._cfg.zone_labels === true && lijst.length <= 4);
    el.classList.toggle('labels', namen);
    el.innerHTML = lijst.map((z, i) =>
      `<button data-act="zone" data-i="${i}" title="${esc(z.name || '')}">${zonder ? '' : svg(z.icon || 'speaker')}`
      + `${namen && z.name ? `<span class="zn">${esc(z.name)}</span>` : ''}</button>`).join('');
  }

  // Navigatieknoppen naar andere dashboardweergaven, zodat de view uit
  // precies een kaart kan bestaan: links: [{ name, icon, path }]
  _tekenLinks() {
    const el = this.shadowRoot.getElementById('links');
    if (!el) return;
    el.innerHTML = (this._cfg.links || []).map((l, i) =>
      `<button data-act="link" data-i="${i}">${l.icon ? svg(l.icon) : ''}${esc(l.name || '')}</button>`).join('');
  }

  _ganaar(pad) {
    if (!pad) return;
    history.pushState(null, '', pad);
    window.dispatchEvent(new Event('location-changed'));
  }

  _klik(ev) {
    const pad = ev.composedPath();
    const t = pad.find((n) => n.dataset && n.dataset.act);
    if (!t && this._profielOpen) { this._profielOpen = false; this._tekenRechts(); return; }
    if (!t) {
      // Tik op de artiestnaam bij 'nu speelt': naar de artiestpagina.
      if (pad.some((n) => n.classList && n.classList.contains('a') && n.closest && n.closest('.np'))) this._artiestVanNu();
      return;
    }
    const a = t.dataset.act;
    const i = t.dataset.i !== undefined ? parseInt(t.dataset.i, 10) : null;
    if (a === 'prof') { this._profielOpen = !this._profielOpen; this._tekenRechts(); return; }
    if (a === 'profkies') { this._kiesProfiel(i); return; }
    if (this._profielOpen) { this._profielOpen = false; if (a !== 'cat' && a !== 'naarzoek') this._tekenRechts(); }
    if (a === 'shuffle') this._shuffleDoorKaart = false;
    if (this._art && a.charAt(0) === 'a' && a !== 'alles' && this._artKlik(a, i, t)) return;
    if (a === 'zone') this._wisselZone(i, t);
    else if (a === 'link') this._ganaar(((this._cfg.links || [])[i] || {}).path);
    else if (a === 'vol+') this._volStap(1);
    else if (a === 'vol-') this._volStap(-1);
    else if (a === 'volset') {
      const r = t.getBoundingClientRect();
      const f = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      this._volZet(Math.min(1, f * this._volMax() / 100));
    }
    else if (a === 'shuffle') {
      const s = this._st(this._actief());
      this._bedien('shuffle_set', { shuffle: !(s && s.attributes.shuffle) }, t);
    }
    else if (a === 'repeat') {
      const s = this._st(this._actief());
      const nu = (s && s.attributes.repeat) || 'off';
      this._bedien('repeat_set', { repeat: nu === 'off' ? 'all' : (nu === 'all' ? 'one' : 'off') }, t);
    }
    else if (a === 'naarzoek') { this._mode = 'zoek'; this._kbd = this._schermtoetsen; this._tekenRechts(); }
    else if (a === 'home') { this._mode = 'home'; this._tekenRechts(); }
    else if (a === 'cat') { this._cat = i; this._mode = 'home'; this._tekenRechts(); }
    else if (a === 'soort') { this._soort = i; if (this._q.trim()) this._zoek(); else this._tekenRechts(); }
    else if (a === 'kbd') { this._kbd = !this._kbd; this._tekenRechts(); }
    else if (a === 'toets') this._toets(t.dataset.t);
    else if (a === 'zoeknu') this._zoek();
    else if (a === 'op') this._scroll(-1);
    else if (a === 'neer') this._scroll(1);
    else if (a === 'tegel') {
      const tl = this._tegelsVan(this._cats[this._cat])[i];
      if (!tl) return;
      const direct = tl.play === true || this._cfg.tile_action === 'play';
      if (direct) this._speel(tl.uri, tl.radio_mode, t);
      else this._open({ name: tl.name, uri: tl.uri }, t, 'home');
    }
    else if (a === 'res') {
      const it = this._res[i];
      if (!it) return;
      const uri = it.uri || it.media_content_id || '';
      // Losse nummers: hele resultatenlijst in de wachtrij zodat 'volgende' werkt.
      if (uri.indexOf('://track/') !== -1) {
        this._speelLijst(this._res.map((x) => x.uri || x.media_content_id), i, t);
      } else this._open(it, t, 'zoek');
    }
    else if (a === 'det') {
      if (!this._det[i]) return;
      this._speelLijst(this._det.map((d) => d.media_content_id), i, t);
    }
    else if (a === 'alles') this._speel(this._detUri, false, t);
    else if (a === 'terug') { this._mode = this._terug || 'zoek'; this._tekenRechts(); }
    else if (a === 'pp') {
      const speelt = this._toonState === 'playing';
      if (this._bedien(speelt ? 'media_pause' : 'media_play', {}, t)) {
        // Meteen het andere icoon tonen; de echte status volgt zo vanzelf.
        this._opt = { state: speelt ? 'paused' : 'playing', tot: Date.now() + 8000 };
        this._syncSpeler();
      }
    }
    else if (a === 'prev') this._bedien('media_previous_track', {}, t, true);
    else if (a === 'next') this._bedien('media_next_track', {}, t, true, true);
  }

  // Scrollbaar vak. Op een gecaste Nest Hub werkt aanraakscrollen niet,
  // dus staan er standaard pijlknoppen naast. Zet arrows: false voor pc/telefoon.
  _scrollbox(inhoud) {
    if (this._cfg.arrows === false) return `<div class="scrollbox">${inhoud}</div>`;
    return `<div class="scrollbox pijl">${inhoud}
      <div class="pijlen">
        <button data-act="op">${svg('mdi:chevron-up')}</button>
        <div class="rail"><div class="duim"></div></div>
        <button data-act="neer">${svg('mdi:chevron-down')}</button>
      </div></div>`;
  }

  // fill: true -> hoogte = wat er onder de bovenkant van de kaart nog aan
  // scherm over is. Zo staat de kaart overal precies onder de badges/chips
  // zonder dat je per weergave een hoogte hoeft uit te rekenen.
  // layout: columns (two columns), stacked (player on top), or auto: stacked
  // when the screen stands upright. Below 400px wide the card stacks anyway.
  _staand() {
    const l = this._cfg.layout || 'auto';
    if (l === 'stacked') return true;
    if (l === 'columns') return false;
    return !!(window.matchMedia && window.matchMedia('(orientation: portrait)').matches);
  }

  _pasLayout() {
    const wrap = this.shadowRoot && this.shadowRoot.querySelector('.wrap');
    if (!wrap) return;
    wrap.classList.toggle('staand', this._staand());
    wrap.classList.toggle('geenvol', this._cfg.show_volume === false);
    wrap.classList.toggle('eenzone', this._zoneLijst().length <= 1);
    wrap.classList.toggle('vul', this._cfg.fill === true);
    const pw = Number(this._cfg.player_width);
    const metPw = pw >= 10 && pw <= 70;
    wrap.classList.toggle('pw', metPw);
    if (metPw) wrap.style.setProperty('--pw', pw + '%');
    else wrap.style.removeProperty('--pw');
    this._tegelSleutel = null;
    this._pasSchaal();
  }

  // scale: a number makes everything that many times bigger. Left out (or
  // 'auto') the two-column layout grows by itself on a wide card: up to 1024
  // it stays exactly as on a Nest Hub, above that it grows with the width, to
  // at most 1.6 times. The stacked layout already grows by its own rules.
  _schaalNu() {
    const s = this._cfg.scale;
    const n = Number(s);
    if (s != null && s !== '' && s !== 'auto' && n > 0) return Math.max(0.5, Math.min(2.5, n));
    const wrap = this.shadowRoot && this.shadowRoot.querySelector('.wrap');
    const w = this.clientWidth || 0;
    if (!wrap || wrap.classList.contains('staand') || w <= 1024) return 1;
    return Math.min(1.6, w / 1024);
  }

  _pasSchaal() {
    const vak = this.shadowRoot && this.shadowRoot.querySelector('.schaal');
    if (!vak) return;
    this._schaalW = Math.round(this.clientWidth);
    const f = Math.round(this._schaalNu() * 1000) / 1000;
    if (f === this._schaal) return;
    this._schaal = f;
    if (f === 1) vak.style.removeProperty('zoom'); else vak.style.zoom = String(f);
    this._tegelSleutel = null;
    this._vulH = null;
    this._vulHoogte();
  }

  // Two columns on a tall card: give the spare height to the cover. Measured
  // without the growth first, so the result never feeds on itself. Above and
  // below the block stays about what a Nest Hub has (40px each side).
  _pasHoes() {
    const sr = this.shadowRoot;
    const wrap = sr && sr.querySelector('.wrap');
    if (!wrap || !this.isConnected) return;
    const sleutel = wrap.clientWidth + 'x' + wrap.clientHeight + (wrap.classList.contains('staand') ? 's' : '');
    if (sleutel === this._hoesSleutel) return;
    const np = sr.getElementById('np');
    const art = np && np.querySelector('.art, .leegart');
    const zones = sr.getElementById('zones');
    const vol = sr.querySelector('.volrow');
    const col = sr.querySelector('.col.left');
    if (!art || !zones || !vol || !col) return;
    this._hoesSleutel = sleutel;
    wrap.classList.remove('groei');
    if (wrap.classList.contains('staand') || wrap.clientWidth <= 400) return;
    const k = art.getBoundingClientRect().width / (art.offsetWidth || 1) || 1;
    const rc = col.getBoundingClientRect();
    const onderZones = zones.getBoundingClientRect().bottom;
    const zichtbaar = vol.offsetParent !== null && getComputedStyle(vol).display !== 'none';
    const onderBlok = zichtbaar ? vol.getBoundingClientRect().bottom : np.getBoundingClientRect().bottom;
    const ruimte = ((np.getBoundingClientRect().top - onderZones) + (rc.bottom - onderBlok)) / k;
    const basis = art.offsetWidth;
    const max = Math.min(np.clientWidth * 0.86, 320);
    const groei = Math.min(ruimte - 80, max - basis);
    if (groei < 12) return;
    wrap.style.setProperty('--cvt', Math.round(basis + groei) + 'px');
    wrap.classList.add('groei');
  }

  _vulHoogte() {
    if (this._cfg.fill !== true) return;
    const wrap = this.shadowRoot && this.shadowRoot.querySelector('.wrap');
    if (!wrap || !this.isConnected) return;
    // Distance from the top of the page, so a scrolled page measures the same.
    const boven = this.getBoundingClientRect().top + (window.scrollY || 0);
    const marge = this._cfg.fill_margin == null ? 8 : this._cfg.fill_margin;
    const h = Math.max(300, Math.round(window.innerHeight - boven - marge));
    if (h === this._vulH) return;
    this._vulH = h;
    // Inside the zoom a pixel counts f times: divide, so the card still ends
    // exactly at the bottom of the screen.
    wrap.style.setProperty('--mc-h', Math.round(h / (this._schaal || 1)) + 'px');
  }

  // Passen er drie rijen tegels nog net niet? Dan de tegels een paar pixels
  // kleiner maken in plaats van de gebruiker een halve regel te laten scrollen.
  _pasTegels() {
    const vak = this.shadowRoot && this.shadowRoot.querySelector('.tiles.vlak');
    if (!vak || !vak.clientHeight) return;
    const sleutel = vak.children.length + 'x' + vak.clientHeight + 'x' + Math.round(vak.clientWidth);
    if (sleutel === this._tegelSleutel) return;
    this._tegelSleutel = sleutel;
    vak.style.removeProperty('--tw');
    const kolommen = (getComputedStyle(vak).gridTemplateColumns || '').split(' ')
      .filter(Boolean).length || 4;
    const rijen = Math.ceil(vak.children.length / kolommen);
    vak.classList.remove('twee');
    if (this._cfg.two_line_names !== true) {
      // Default, unchanged since 2.8: one line per name.
      if (vak.scrollHeight <= vak.clientHeight + 1) return;
      if (rijen > 3) return;
      const eerste = vak.querySelector('img, .ph, .ic');
      let tw = Math.round(eerste ? eerste.getBoundingClientRect().width : 108);
      const ondergrens = Math.min(78, tw - 16);
      while (tw > ondergrens && vak.scrollHeight > vak.clientHeight + 1) {
        tw -= 4;
        vak.style.setProperty('--tw', tw + 'px');
      }
      return;
    }
    // two_line_names: two lines for long names where there is room:
    // - everything still fits with them: done;
    // - a list of more than three rows: covers may get up to 16px smaller to
    //   keep it scroll-free (four rows on a 1024x768 panel); a long list that
    //   scrolls anyway keeps two lines at full size;
    // - three rows or fewer that only fit on one line (a Nest Hub): one line,
    //   covers as before.
    vak.classList.remove('twee');
    const pastZonder = vak.scrollHeight <= vak.clientHeight + 1;
    vak.classList.add('twee');
    if (vak.scrollHeight <= vak.clientHeight + 1) return;
    const eersteBeeld = vak.querySelector('img, .ph, .ic');
    const start = Math.round(eersteBeeld ? eersteBeeld.getBoundingClientRect().width : 108);
    if (rijen > 3) {
      let w = start;
      while (w > start - 16 && vak.scrollHeight > vak.clientHeight + 1) {
        w -= 2;
        vak.style.setProperty('--tw', w + 'px');
      }
      if (vak.scrollHeight <= vak.clientHeight + 1) return;
      vak.style.removeProperty('--tw');
      if (!pastZonder) return;          // long list: scrolls anyway, two lines
      vak.classList.remove('twee');     // just fits on one line: keep that
      return;
    }
    vak.classList.remove('twee');
    if (pastZonder) return;
    const eerste = vak.querySelector('img, .ph, .ic');
    let tw = Math.round(eerste ? eerste.getBoundingClientRect().width : 108);
    const ondergrens = Math.min(78, tw - 16);
    while (tw > ondergrens && vak.scrollHeight > vak.clientHeight + 1) {
      tw -= 4;
      vak.style.setProperty('--tw', tw + 'px');
    }
  }

  // Vinger op de scrollbalk: de duim volgt en de lijst schuift mee.
  _sleepNaar(ev) {
    const rail = this._sleep;
    const vak = this.shadowRoot && this.shadowRoot.querySelector('.scrollbox .vlak');
    if (!rail || !vak) return;
    const duim = rail.firstElementChild;
    const r = rail.getBoundingClientRect();
    const dh = (duim && duim.offsetHeight) || 0;
    const ruimte = Math.max(1, r.height - dh);
    const f = Math.max(0, Math.min(1, (ev.clientY - r.top - dh / 2) / ruimte));
    vak.scrollTop = f * Math.max(0, vak.scrollHeight - vak.clientHeight);
    this._toonRail();
  }

  _sleepLos() {
    if (!this._sleep) return;
    this._sleep.classList.remove('sleep');
    this._sleep = null;
  }

  // Positie-indicator tussen de pijlknoppen bijwerken.
  _toonRail() {
    const sr = this.shadowRoot;
    if (!sr) return;
    const rail = sr.querySelector('.scrollbox.pijl .rail');
    const vak = sr.querySelector('.scrollbox .vlak');
    if (!rail || !vak) return;
    const duim = rail.firstElementChild;
    const hoog = vak.scrollHeight;
    const zicht = vak.clientHeight;
    if (!zicht || hoog <= zicht + 2) { rail.classList.remove('aan'); return; }
    rail.classList.add('aan');
    const deel = Math.max(0.12, zicht / hoog);
    const pos = vak.scrollTop / (hoog - zicht);
    duim.style.height = (deel * 100) + '%';
    duim.style.top = (Math.max(0, Math.min(1, pos)) * (1 - deel) * 100) + '%';
  }

  _scroll(richting) {
    const vak = this.shadowRoot.querySelector('.scrollbox .vlak');
    if (!vak) return;
    // Bijna een volle bladzijde per tik, met een streepje overlap.
    const stap = Math.max(160, Math.round(vak.clientHeight * 0.9));
    if (vak.scrollBy) vak.scrollBy({ top: richting * stap, behavior: 'smooth' });
    else vak.scrollTop += richting * stap;
  }

  // Ingedrukt houden blijft doorscrollen.
  _scrollVast(richting) {
    clearInterval(this._scrollTimer);
    this._scrollTimer = setInterval(() => this._scroll(richting), 320);
  }

  _scrollLos() { clearInterval(this._scrollTimer); }

  // ---------- rechterkolom ----------
  _tekenRechts() {
    if (this._mode === 'artiest') { this._tekenArtiest(); return; }
    const el = this.shadowRoot.getElementById('right');
    if (!el) return;
    if (this._mode === 'home') el.innerHTML = this._homeHtml();
    else if (this._mode === 'detail') el.innerHTML = this._detailHtml();
    else el.innerHTML = this._zoekHtml();
    this._tegelSleutel = null;
    requestAnimationFrame(() => { this._pasTegels(); this._toonRail(); this._chipsInBeeld(); });
  }

  // A row of tabs wider than the card scrolls sideways. After drawing, scroll
  // it so the chosen tab is in view, in the middle where possible.
  _chipsInBeeld() {
    const sr = this.shadowRoot;
    if (!sr) return;
    sr.querySelectorAll('.chips').forEach((rij) => {
      if (rij.scrollWidth <= rij.clientWidth + 1) return;
      const on = rij.querySelector('button.on:not(.zoektab)');
      if (!on) return;
      const r = rij.getBoundingClientRect();
      const k = (r.width / (rij.offsetWidth || 1)) || 1; // zoom of the scale setting
      const x = (on.getBoundingClientRect().left - r.left) / k + rij.scrollLeft;
      rij.scrollLeft = Math.max(0, x - (rij.clientWidth - on.offsetWidth) / 2);
    });
  }

  _homeHtml() {
    const cats = this._cats;
    if (!cats.length) return `<div class="leeg">${this._taal().noCategories}</div>`;
    const chips = this._tabsHtml(false);
    const cat = cats[this._cat] || {};
    const lijst = this._tegelsVan(cat);
    // A source category has nothing to show until its fetch lands. Say so
    // rather than drawing an empty grid that looks like a broken category.
    if (cat.source && !lijst.length) {
      // Still fetching, failed (and retrying), or really empty: say which.
      const c = this._bron[this._bronSleutel(this._bronVoor(cat))];
      const t = this._taal();
      const tekst = !c ? t.loading : (c.fout ? t.sourceFailed : t.sourceEmpty);
      if (!c) this._vulAan();
      return chips + `<div class="leeg">${tekst}</div>`;
    }
    const tiles = lijst.map((t, i) =>
      `<button class="tile" data-act="tegel" data-i="${i}">${this._tegelInhoud(t)}</button>`).join('');
    return chips + this._scrollbox(`<div class="tiles vlak">${tiles}</div>`);
  }

  // Picture and label of one tile. An image that will not load (a site that
  // refuses hotlinking, a dead link) falls back to the icon instead of leaving
  // a broken picture.
  _tegelInhoud(t) {
    const b = this._tegelBeeld(t);
    const ic = `<div class="ic">${svg(t.icon || (SOORT_VAN(t.uri) === 'radio' ? 'radio' : 'muziek'))}</div>`;
    const beeld = b
      ? `<img loading="lazy" src="${esc(GROOT(b))}" onerror="this.outerHTML=this.nextElementSibling.innerHTML"><template>${ic}</template>`
      : ic;
    return `${beeld}<span>${esc(t.name)}</span>`;
  }

  // A tile with image_entity follows that entity. Home Assistant changes the
  // entity's state object every few minutes only to renew the access token in
  // its picture URL, so compare the picture without the token, and redraw just
  // that one tile: redrawing the whole grid would jump back to the top.
  _volgBeelden(vorige) {
    if (this._mode !== 'home' || !vorige) return;
    const cat = this._cats[this._cat] || {};
    if (!(cat.tiles || []).some((t) => t.image_entity)) return;
    const kaal = (st) => {
      const a = (st && st.attributes) || {};
      return `${st ? st.state : ''}|${String(a.entity_picture_local || a.entity_picture || '').replace(/([?&])token=[^&]*/, '$1')}`;
    };
    this._tegelsVan(cat).forEach((t, i) => {
      if (!t.image_entity) return;
      if (kaal(vorige.states[t.image_entity]) === kaal(this._hass.states[t.image_entity])) return;
      const knop = this.shadowRoot.querySelector(`#right .tile[data-act="tegel"][data-i="${i}"]`);
      if (knop) knop.innerHTML = this._tegelInhoud(t);
    });
  }

  // De categorietabs, met de zoekknop als laatste tab rechts.
  _tabsHtml(zoekt) {
    const tabs = this._cats.map((c, i) =>
      `<button class="${!zoekt && i === this._cat ? 'on' : ''}" data-act="cat" data-i="${i}">${esc(c.name)}</button>`).join('');
    const rij = `<div class="chips">${tabs}
      <button class="zoektab${zoekt ? ' on' : ''}" data-act="naarzoek"
              title="${esc(this._taal().search)}">${svg('zoek')}</button></div>`;
    const lijst = this._profielen();
    if (!lijst) return rij;
    const p = this._profiel();
    const wie = this._taal().whoListens || TAAL.en.whoListens;
    const menu = this._profielOpen
      ? `<div class="profmenu"><div class="kopje">${esc(wie)}</div>${lijst.map((x, i) =>
        `<button class="${x === p ? 'on' : ''}" data-act="profkies" data-i="${i}">${this._avatar(x)}`
        + `<span>${esc(x.name)}</span></button>`).join('')}</div>`
      : '';
    return `<div class="kop"><button class="prof" data-act="prof" title="${esc(wie)}: ${esc(p.name)}">`
      + `${this._avatar(p)}</button>${rij}${menu}</div>`;
  }

  _zoekHtml() {
    const t = this._taal();
    const soorten = (this._cfg.search_types || SOORTEN.map((s) => s.key));
    const chips = SOORTEN.map((s, i) => soorten.includes(s.key)
      ? `<button class="${i === this._soort ? 'on' : ''}" data-act="soort" data-i="${i}">${esc(t.types[s.key])}</button>`
      : '').join('');
    const qbar = this._schermtoetsen
      ? `<div class="qbar">${svg('zoek')}
          <div class="q" id="qtekst">${this._q ? esc(this._q) : `<i>${esc(t.searchPlaceholder)}</i>`}</div>
          <button class="kb" data-act="kbd">${this._kbd ? t.hideKeys : t.showKeys}</button></div>`
      : `<div class="qbar">${svg('zoek')}
          <input class="q" id="qveld" type="search" autocomplete="off"
                 placeholder="${esc(t.searchPlaceholder)}" value="${esc(this._q)}">
          <button class="kb" data-act="zoeknu">${t.search}</button></div>`;
    const body = (this._schermtoetsen && this._kbd) ? this._kbdHtml() : this._resHtml();
    return this._tabsHtml(true) + qbar
      + `<div class="chips" style="margin-top:6px">${chips}</div>` + body;
  }

  _kbdHtml() {
    const kn = (t, l, cls) => `<button class="${cls || ''}" data-act="toets" data-t="${t}">${l}</button>`;
    const num = `<div class="kr num">${[...'1234567890'].map((c) => kn(c, c)).join('')}</div>`;
    const rijen = (LAYOUTS[this._cfg.keyboard_layout] || LAYOUTS.qwerty).map((r, idx) => {
      let html = [...r].map((c) => kn(c, c.toUpperCase())).join('');
      if (idx === 2) html += kn('BS', '&#9003;');
      return `<div class="kr">${html}</div>`;
    }).join('');
    const t = this._taal();
    const onder = `<div class="kr wide">${kn('CLR', t.clear)}${kn('SP', t.space)}
      <button class="go" data-act="zoeknu">${t.search}</button></div>`;
    return `<div class="kbd">${num}${rijen}${onder}</div>`;
  }

  _resHtml() {
    const t = this._taal();
    if (this._bezig) return `<div class="leeg">${t.searching}</div>`;
    if (!this._res.length) return `<div class="leeg">${t.noResults}</div>`;
    const soort = SOORTEN[this._soort];
    if (soort.lijst) {
      const rijen = this._res.map((it, i) => {
        const art = (it.artists && it.artists[0] && it.artists[0].name) || '';
        const bron = VEILIG(it.image);
        const img = bron ? `<img loading="lazy" src="${esc(KLEIN(bron))}">` : '<span></span>';
        return `<button class="rij" data-act="res" data-i="${i}">${img}
          <div class="tx"><b>${esc(it.name)}</b>${art ? ' <span>&middot; ' + esc(art) + '</span>' : ''}</div>
          <span class="du">${mmss(it.duration)}</span></button>`;
      }).join('');
      return this._scrollbox(`<div class="lijst vlak">${rijen}</div>`);
    }
    const tiles = this._res.map((it, i) => {
      const art = (it.artists && it.artists[0] && it.artists[0].name) || '';
      const bi = VEILIG(it.image);
      const beeld = bi ? `<img loading="lazy" src="${esc(GROOT(bi))}">` : '<div class="ph"></div>';
      return `<button class="tile" data-act="res" data-i="${i}">${beeld}
        <span>${esc(it.name)}${art ? ' &middot; ' + esc(art) : ''}</span></button>`;
    }).join('');
    return this._scrollbox(`<div class="tiles vlak">${tiles}</div>`);
  }

  _detailHtml() {
    const t = this._taal();
    const n = this._det.length;
    let tijd = 0;
    for (const d of this._det) tijd += parseInt(d.media_duration || 0, 10) || 0;
    const min = Math.round(tijd / 60);
    const extra = min > 0 ? (min >= 60
      ? ` · ${Math.floor(min / 60)} ${t.hours} ${min % 60} ${t.minutes}`
      : ` · ${min} ${t.minutes}`) : '';
    const telling = (this._bezig || !n) ? ''
      : `<span class="aantal">${n} ${n === 1 ? t.track : t.tracks}${extra}</span>`;
    const kop = `<div class="kop">
      <button class="terug" data-act="terug">${svg('terug')} ${this._terug === 'artiest' && this._art ? esc(this._art.naam) : (this._terug === 'home' ? t.back : t.results)}</button>
      <div class="titel">${esc(this._detTitel)}${telling}</div>
      <button class="alles" data-act="alles">${t.playAll}</button></div>`;
    if (this._bezig) return kop + `<div class="leeg">${t.loading}</div>`;
    if (!n) return kop + `<div class="leeg">${t.noTracks}</div>`;
    const rijen = this._det.map((d, i) => {
      const img = d.thumbnail ? `<img loading="lazy" src="${esc(KLEIN(d.thumbnail))}">` : '<span></span>';
      return `<button class="rij" data-act="det" data-i="${i}">${img}
        <div class="tx"><b>${esc(d.title)}</b></div>
        <span class="du">${mmss(d.media_duration)}</span></button>`;
    }).join('');
    return kop + this._scrollbox(`<div class="lijst vlak">${rijen}</div>`);
  }

  // ---------- live speler ----------
  // A speaker plays from a buffer, so a radio stream announces the next title
  // while you are still hearing the previous song: the card runs a track ahead.
  // 'radio_delay' holds every change in title, artist and artwork back by that
  // many seconds, so what you see matches what you hear. A talk break still shows
  // as a talk break, just as late as the sound. Zero (the default) changes nothing.
  // Only radio is held back: a track from a library or from Spotify has a length
  // and starts when the player says it starts, so there is nothing to make up for.
  // radio_lag as a number holds every station one (or more) titles back. As a
  // list it holds only the stations named: by the station's name as Music
  // Assistant shows it, or by its uri. Not every station runs a song ahead,
  // so one number for all of them put the others a song behind.
  //   radio_lag:
  //     NPO 2: 1
  _radioLag(a) {
    const r = this._cfg.radio_lag;
    if (r && typeof r === 'object') {
      const zender = String(a.media_album_name || a.media_channel || '').trim().toLowerCase();
      const uri = String(a.media_content_id || '');
      for (const k of Object.keys(r)) {
        const sleutel = String(k).trim();
        if ((uri && sleutel === uri) || (zender && sleutel.toLowerCase() === zender)) {
          return Math.max(0, Number(r[k]) || 0);
        }
      }
      return 0;
    }
    return Math.max(0, Number(r) || 0);
  }

  _metaLater(ent, a) {
    const wacht = Math.max(0, Number(this._cfg.radio_delay) || 0) * 1000;
    const radio = !a.media_duration && !!a.media_title;
    const achter = this._radioLag(a);
    if (!ent || !radio || (!wacht && !achter)) return a;
    if (achter) {
      // Some stations publish their titles a whole song ahead: while you hear one
      // track, the stream already names the next. A song has no fixed length, so
      // seconds cannot fix that - staying one title behind can. The programme's
      // own name (artist equal to the station) is not a track and passes straight
      // through, so a talk break still shows as a talk break.
      const zender = a.media_album_name || a.media_channel || '';
      if (!this._reeks) this._reeks = {};
      if (!this._reeksBron) this._reeksBron = {};
      // Another station (or anything else) started: the titles kept so far belong
      // to what played before, so start over. Otherwise the card keeps showing the
      // last song of the previous station.
      const bron = a.media_content_id || zender;
      if (this._reeksBron[ent] !== bron) {
        this._reeksBron[ent] = bron;
        this._reeks[ent] = [];
        if (this._reeksTijd) delete this._reeksTijd[ent];
      }
      // A station that sends no song data only gives its own name as the title,
      // without an artist. That is not a track, so it passes straight through.
      if (!a.media_artist) return a;
      const programma = !!zender && a.media_artist === zender;
      const lijst = this._reeks[ent];
      if (!programma) {
        const kop = lijst.length ? lijst[lijst.length - 1] : null;
        if (!kop || kop.titel !== a.media_title) {
          lijst.push({
            titel: a.media_title,
            artiest: a.media_artist || '',
            pic: a.entity_picture_local || a.entity_picture || '',
          });
          if (lijst.length > 10) lijst.shift();
          this._reeksTijd = this._reeksTijd || {};
          this._reeksTijd[ent] = Date.now();
        }
        const ouder = lijst[lijst.length - 1 - achter];
        if (ouder) {
          return Object.assign({}, a, {
            media_title: ouder.titel,
            media_artist: ouder.artiest,
            entity_picture: ouder.pic,
            entity_picture_local: '',
          });
        }
      }
      // The programme's name also arrives in the middle of a song, which looks the
      // same as a real talk break. So it only takes over once no new title has come
      // in for five minutes: a break or the news, rather than a flip mid-song.
      const sinds = (this._reeksTijd || {})[ent];
      if (programma && sinds && Date.now() - sinds < 300000) {
        const vorig = lijst[lijst.length - 1 - achter];
        if (vorig) {
          return Object.assign({}, a, {
            media_title: vorig.titel,
            media_artist: vorig.artiest,
            entity_picture: vorig.pic,
            entity_picture_local: '',
          });
        }
      }
      return a;
    }
    if (!this._meta) this._meta = {};
    const rij = this._meta[ent] || (this._meta[ent] = []);
    const nu = Date.now();
    const nieuw = {
      titel: a.media_title || '',
      artiest: a.media_artist || '',
      pic: a.entity_picture_local || a.entity_picture || '',
    };
    const laatste = rij.length ? rij[rij.length - 1] : null;
    if (!laatste || laatste.titel !== nieuw.titel || laatste.artiest !== nieuw.artiest || laatste.pic !== nieuw.pic) {
      rij.push(Object.assign({}, nieuw, { t: nu }));
      if (rij.length > 20) rij.shift();
    }
    // The newest entry that is old enough to be audible by now.
    let toon = rij[0];
    for (const x of rij) { if (nu - x.t >= wacht) toon = x; }
    // Still waiting on the next one: come back when it is due.
    const volgende = rij.find(x => nu - x.t < wacht);
    if (volgende && !this._metaTimer) {
      this._metaTimer = setTimeout(() => {
        this._metaTimer = null;
        this._syncSpeler();
      }, wacht - (nu - volgende.t) + 100);
    }
    if (!toon || (toon.titel === nieuw.titel && toon.artiest === nieuw.artiest && toon.pic === nieuw.pic)) return a;
    return Object.assign({}, a, {
      media_title: toon.titel,
      media_artist: toon.artiest,
      entity_picture: toon.pic,
      entity_picture_local: '',
    });
  }

  // Is what plays the uri of a tile with image_entity, the player shows that
  // entity's picture too: a station without artwork of its own then gets the
  // picture you made for it, also in the player.
  _eigenHoes(uri) {
    if (!uri || !this._hass) return '';
    for (const cat of this._alleCats || []) {
      for (const t of cat.tiles || []) {
        if (!t.image_entity || t.uri !== uri) continue;
        const st = this._hass.states[t.image_entity];
        const b = VEILIG(st && st.attributes && (st.attributes.entity_picture_local || st.attributes.entity_picture));
        if (b) return b;
      }
    }
    return '';
  }

  _syncSpeler() {
    const sr = this.shadowRoot;
    if (!sr || !sr.getElementById('np')) return;
    const ent = this._actief();
    const eigen = this._speler();
    const zones = this._zoneLijst();
    const zs = sr.querySelectorAll('#zones button');
    zs.forEach((b, i) => {
      b.classList.toggle('on', i === this._zone);
      const z = zones[i];
      const zst = z && this._st(this._maSpeler(z.entity).ent);
      b.classList.toggle('speelt', !!(zst && SPEELT.includes(zst.state)));
    });

    const vol = this._volNu() || 0;
    const fill = sr.getElementById('volfill');
    const lbl = sr.getElementById('vollbl');
    const knop = sr.getElementById('volknop');
    const pct = Math.round(vol * 100);
    const stand = Math.max(0, Math.min(100, pct / this._volMax() * 100));
    if (fill) fill.style.width = stand + '%';
    if (knop) knop.style.left = stand + '%';
    if (lbl) lbl.textContent = pct + '%';

    const s = this._st(ent);
    const np = sr.getElementById('np');
    const a = this._metaLater(ent, (s && s.attributes) || {});
    const pic = this._eigenHoes(a.media_content_id) || a.entity_picture_local || a.entity_picture || '';
    const t = this._taal();
    const nietMA = ent === eigen && !!this._maSpeler(this._zoneCfg().entity).nietMA;
    const titel = nietMA ? t.noMaInfo : (a.media_title || (s ? t.nothingPlaying : t.playerNotFound));
    const artiest = nietMA ? t.noMaInfoHelp
      : [a.media_artist, a.media_album_name].filter(Boolean).join(' · ');

    // Na een druk op play/pauze tonen we alvast de nieuwe stand, tot de speler
    // het echt bevestigt (of de tijd om is).
    let toon = s ? s.state : '';
    if (this._opt) {
      if (Date.now() > this._opt.tot || toon === this._opt.state) this._opt = null;
      else toon = this._opt.state;
    }
    this._toonState = toon;
    const speelt = toon === 'playing';

    // Alleen hertekenen als er iets veranderd is - anders bouwt de kaart het
    // hoesje bij elke statuswijziging in huis opnieuw op en wordt hij traag.
    const sig = [ent, eigen, toon, titel, artiest, a.media_content_id,
      pic.split('&cache=')[0].replace(/([?&])token=[^&]*/, '$1'), a.shuffle, a.repeat, a.media_duration].join('|');
    if (sig === this._npSig) { this._toonVoortgang(); return; }
    this._npSig = sig;
    // Speelt het ergens anders dan op de gekozen zone? Laat zien waar.
    // Always draw the "playing on" line, the artist line and the progress bar,
    // empty when there is nothing to show. In two columns they keep their room,
    // so the cover stays where it is when you switch from a track to a radio
    // station that has no artist or no progress.
    const elders = (ent && ent !== eigen && s && SPEELT.includes(s.state))
      ? `<div class="op">${t.playingOn} ${esc(a.friendly_name || ent)}</div>` : '<div class="op stil">&nbsp;</div>';
    const duur = parseInt(a.media_duration, 10) || 0;
    np.innerHTML = `
      ${pic && !nietMA ? `<div class="glow" style="background-image:url('${esc(pic)}')"></div>` : ''}
      ${pic && !nietMA ? `<img class="art" src="${esc(pic)}">`
            : `<div class="leegart">${svg('muziek')}</div>`}
      <div class="tx">
        <div class="t">${esc(titel)}</div>
        <div class="a">${(nietMA ? esc(artiest) : [a.media_artist, a.media_album_name].filter(Boolean)
          .map((x, i) => (i ? '<span class="sep"> · </span>' : '') + `<span class="d${i}">${esc(x)}</span>`).join('')) || '&nbsp;'}</div>
        ${elders}
      </div>
      ${duur ? `<div class="voort">
        <div class="vbaan${(a.supported_features & 2) ? ' spoel' : ''}" data-act="spoel"><div class="vfill" id="vfill"></div></div>
        <div class="vtijd"><span id="vnu">0:00</span><span>${mmss(duur)}</span></div>
      </div>` : `<div class="voort stil">
        <div class="vbaan"></div><div class="vtijd"><span>0:00</span><span>0:00</span></div>
      </div>`}
      <div class="ctr">
        <button class="shuf${a.shuffle ? ' on' : ''}" data-act="shuffle"
                title="${t.shuffle}">${svg('shuffle')}</button>
        <button data-act="prev">${svg('prev')}</button>
        <button class="hoofd" data-act="pp">${svg(speelt ? 'pause' : 'play')}</button>
        <button data-act="next">${svg('next')}</button>
        <button class="rep${a.repeat && a.repeat !== 'off' ? ' on' : ''}" data-act="repeat"
                title="${t.repeat}">${svg(a.repeat === 'one' ? 'mdi:repeat-once' : 'mdi:repeat')}</button>
      </div>`;
    this._toonVoortgang();
  }

  // Afspeelpositie. Home Assistant stuurt alleen af en toe een nieuwe stand,
  // dus tellen we er tussendoor zelf bij op.
  _spoelNaar(ev) {
    const sp = this._spoel;
    if (!sp) return;
    const r = sp.baan.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (ev.clientX - r.left) / (r.width || 1)));
    sp.pos = Math.round(f * sp.duur);
    this._toonPositie(sp.pos, sp.duur);
  }

  _spoelLos(sturen) {
    const sp = this._spoel;
    if (!sp) return;
    this._spoel = null;
    sp.baan.classList.remove('sleept');
    if (!sturen) { this._toonVoortgang(); return; }
    // Show the new place straight away and hold it for a few seconds, until
    // the speaker reports its own new position.
    this._spoelVast = { pos: sp.pos, sinds: Date.now() };
    this._toonPositie(sp.pos, sp.duur);
    this._bedien('media_seek', { seek_position: sp.pos });
  }

  _toonPositie(pos, duur) {
    const sr = this.shadowRoot;
    const fill = sr && sr.getElementById('vfill');
    if (fill) fill.style.width = (pos / duur * 100) + '%';
    const nu = sr && sr.getElementById('vnu');
    if (nu) nu.textContent = mmss(Math.round(pos)) || '0:00';
  }

  _toonVoortgang() {
    const sr = this.shadowRoot;
    const fill = sr && sr.getElementById('vfill');
    if (!fill || this._spoel) return;
    const s = this._st(this._actief());
    const a = (s && s.attributes) || {};
    const duur = parseInt(a.media_duration, 10) || 0;
    if (!duur) return;
    let pos = parseFloat(a.media_position) || 0;
    if (s && s.state === 'playing' && a.media_position_updated_at) {
      pos += (Date.now() - new Date(a.media_position_updated_at).getTime()) / 1000;
    }
    // Just sought: keep showing that place until the speaker reports a
    // position from after the jump, or at most four seconds.
    const vast = this._spoelVast;
    if (vast) {
      const bijgewerkt = a.media_position_updated_at ? new Date(a.media_position_updated_at).getTime() : 0;
      if (bijgewerkt > vast.sinds || Date.now() - vast.sinds > 4000) this._spoelVast = null;
      else pos = vast.pos + (s && s.state === 'playing' ? (Date.now() - vast.sinds) / 1000 : 0);
    }
    pos = Math.max(0, Math.min(duur, pos));
    this._toonPositie(pos, duur);
  }

  _startTik() {
    clearInterval(this._tikTimer);
    this._tikTimer = setInterval(() => {
      this._toonVoortgang(); this._pasTegels(); this._toonRail(); this._pasHoes();
    }, 1000);
  }

  _luisterMaat() {
    if (this._maatLuister) return;
    this._maatLuister = () => { this._pasSchaal(); this._vulHoogte(); };
    window.addEventListener('resize', this._maatLuister);
  }

  // Back on the page: a dashboard view that was left and opened again, or a
  // card that got its data before it was placed. Measure the theme and the
  // size again and restart the clock that disconnectedCallback stopped.
  connectedCallback() {
    if (!this._hass || !this.shadowRoot || !this.shadowRoot.firstChild) return;
    this._luisterMaat();
    this._startTik();
    requestAnimationFrame(() => {
      if (!this.isConnected) return;
      this._themaKleur = null;
      this._pasThemaToe();
      this._pasLayout();
      this._syncSpeler();
    });
  }

  disconnectedCallback() {
    this._sleepLos();
    clearInterval(this._tikTimer);
    clearInterval(this._scrollTimer);
    if (this._maatLuister) {
      window.removeEventListener('resize', this._maatLuister);
      this._maatLuister = null;
    }
  }
}


// ---------------------------------------------------------------------------
// Visuele instellingen. Alles met keuzelijsten en invulvelden; YAML hoeft niet.
// ---------------------------------------------------------------------------

const EDSTYLE = `
:host { display:block; }
.vak { margin-bottom:18px; }
.kop { font-size:15px; font-weight:700; margin:0 0 8px; display:flex;
       align-items:center; justify-content:space-between; gap:10px; }
ha-expansion-panel { margin-bottom:8px; --expansion-panel-summary-padding:0 12px; }
.rij { display:flex; align-items:center; gap:8px; }
.blok { padding:4px 4px 12px; }
.knop { border:0; cursor:pointer; font:inherit; font-size:13px; font-weight:600;
        border-radius:999px; padding:7px 14px;
        background:var(--primary-color); color:var(--text-primary-color,#fff); }
.knop.weg { background:transparent; color:var(--error-color,#db4437); padding:6px 4px; }
.leeg { opacity:.6; font-size:13px; padding:4px 2px 10px; }
.tegels { padding-left:4px; }
.tegel { border-top:1px solid var(--divider-color); padding:10px 0 2px; }
.tegel:first-child { border-top:0; }
`;

const ED_LABEL = { radio_mode: 'radio', vullen: 'tilesFrom' };

// Hint line under a field in the editor. Only for the fields where a new user
// has nothing to go on - the media id above all: it is a plain text box and
// nothing on screen says what belongs in it or where to find it.
const ED_HINT = { uri: 'uriHint', scale: 'scaleHint', player_width: 'playerWidthHint' };

class MusicAssistantTouchCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  setConfig(config) {
    const j = JSON.stringify(config || {});
    this._cfg = JSON.parse(j);
    if (j === this._laatst) return;   // onze eigen wijziging: niet herbouwen
    this._laatst = j;
    this._vuil = true;
    this._teken();
  }

  set hass(hass) {
    const eerste = !this._hass;
    this._hass = hass;
    if (eerste || this._vuil) this._teken();
    else this.shadowRoot.querySelectorAll('ha-form').forEach((f) => { f.hass = hass; });
    this._zoekMassQueue();
  }

  // Is de HACS-integratie mass_queue er, dan vult de editor zelf in welke het
  // is (mass_queue_entry). Daarmee haalt de kaart de volledige discografie van
  // een artiest op, ook voor gebruikers zonder beheerdersrechten (Nest Hub).
  // Alleen een beheerder kan dit opzoeken; in de editor is dat altijd zo.
  async _zoekMassQueue() {
    const h = this._hass;
    if (this._mqGezocht || !this._cfg || !h || !h.services || !h.services.mass_queue) return;
    this._mqGezocht = true;
    if (!h.user || !h.user.is_admin) return;
    try {
      const l = await h.callWS({ type: 'config_entries/get', domain: 'mass_queue' });
      const e = (l || []).find((x) => x.state === 'loaded');
      if (e && e.entry_id !== this._cfg.mass_queue_entry) {
        this._cfg = { ...this._cfg, mass_queue_entry: e.entry_id };
        this._melden();
      }
    } catch (e) { /* niet erg: dan zonder mass_queue */ }
  }

  _ed() {
    const g = ((this._cfg && this._cfg.language)
      || (this._hass && this._hass.language) || 'en').slice(0, 2).toLowerCase();
    return (TAAL[g] || TAAL.en).editor;
  }

  _soortNaam() {
    const g = ((this._cfg && this._cfg.language)
      || (this._hass && this._hass.language) || 'en').slice(0, 2).toLowerCase();
    return (TAAL[g] || TAAL.en).types;
  }

  _melden() {
    this._laatst = JSON.stringify(this._cfg);
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: this._cfg }, bubbles: true, composed: true,
    }));
  }

  _herbouw() {
    this._melden();
    this._vuil = true;
    this._teken();
  }

  _mdi(naam) {
    const n = String(naam || '');
    if (!n) return '';
    return n.indexOf(':') > 0 ? n : (KORT[n] || '');
  }

  // Een ha-form met eigen labels. Data wordt eenmalig gezet; ha-form houdt
  // daarna zijn eigen invoer bij, dus typen verliest nooit de focus.
  _form(schema, data, bij) {
    const ed = this._ed();
    const f = document.createElement('ha-form');
    f.hass = this._hass;
    f.schema = schema;
    f.data = data;
    f.computeLabel = (sch) => ed[ED_LABEL[sch.name] || sch.name] || sch.name;
    f.computeHelper = (sch) => ed[ED_HINT[sch.name]] || '';
    f.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      bij(ev.detail.value);
    });
    return f;
  }

  _knop(tekst, cls, bij) {
    const b = document.createElement('button');
    b.className = 'knop' + (cls ? ' ' + cls : '');
    b.textContent = tekst;
    b.addEventListener('click', bij);
    return b;
  }

  _paneel(titel, inhoud, weg) {
    const p = document.createElement('ha-expansion-panel');
    p.outlined = true;
    p.header = titel;
    const blok = document.createElement('div');
    blok.className = 'blok';
    blok.appendChild(inhoud);
    if (weg) {
      const r = document.createElement('div');
      r.className = 'rij';
      r.appendChild(this._knop(this._ed().remove, 'weg', weg));
      blok.appendChild(r);
    }
    p.appendChild(blok);
    return p;
  }

  _teken() {
    if (!this._hass || !this._cfg) return;
    this._vuil = false;
    const ed = this._ed();
    const sn = this._soortNaam();
    const c = this._cfg;
    const sr = this.shadowRoot;
    sr.innerHTML = `<style>${EDSTYLE}</style>`;
    const wortel = document.createElement('div');
    sr.appendChild(wortel);

    // ---- algemeen ----
    //
    // Only the one field you cannot do without sits in the open. The rest is
    // grouped by the question it answers - how it looks, how it plays, how it
    // searches - because a single column of fourteen settings tells a newcomer
    // nothing about which three of them matter.
    const algVak = document.createElement('div');
    algVak.className = 'vak';
    algVak.innerHTML = `<div class="kop">${ed.general}</div>`;
    algVak.appendChild(this._form(
      [{ name: 'config_entry_id', required: true,
        selector: { config_entry: { integration: 'music_assistant' } } }],
      { config_entry_id: c.config_entry_id || '' },
      (v) => { this._cfg.config_entry_id = v.config_entry_id; this._melden(); }
    ));
    const mqEr = !!(this._hass.services && this._hass.services.mass_queue);
    const mqTip = document.createElement('ha-alert');
    mqTip.setAttribute('alert-type', mqEr ? 'success' : 'info');
    mqTip.style.cssText = 'display:block;margin:8px 0';
    mqTip.innerHTML = mqEr ? esc(ed.massQueueFound)
      : `${esc(ed.massQueueTip)} <a href="https://github.com/droans/mass_queue" target="_blank" rel="noopener">mass_queue</a>`;
    algVak.appendChild(mqTip);

    algVak.appendChild(this._paneel(ed.display, this._form(
      [
        { name: '', type: 'grid', schema: [
          { name: 'height', selector: { number: { min: 240, max: 1400, step: 2, mode: 'box' } } },
          { name: 'fill_margin', selector: { number: { min: 0, max: 200, step: 1, mode: 'box' } } },
        ] },
        { name: 'layout', selector: { select: { mode: 'dropdown', options: [
          { value: 'auto', label: ed.layoutAuto },
          { value: 'columns', label: ed.layoutColumns },
          { value: 'stacked', label: ed.layoutStacked },
        ] } } },
        { name: 'scale', selector: { select: { mode: 'dropdown', options: [
          { value: 'auto', label: ed.scaleAuto },
          ...[0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2].map((n) => ({
            value: String(n), label: n === 1 ? ed.scaleOff : '×' + String(n).replace('.', ed.decimal || '.') })),
        ] } } },
        { name: 'player_width', selector: { number: { min: 15, max: 50, step: 1, mode: 'slider', unit_of_measurement: '%' } } },
        { name: 'fill', selector: { boolean: {} } },
        { name: 'arrows', selector: { boolean: {} } },
        { name: 'zone_labels', selector: { boolean: {} } },
        { name: 'zone_icons', selector: { boolean: {} } },
        { name: 'two_line_names', selector: { boolean: {} } },
        { name: 'profile_entity', selector: { entity: { domain: ['input_select', 'select'] } } },
        { name: 'profile_reset', selector: { number: { min: 0, max: 240, step: 5, mode: 'box', unit_of_measurement: 'min' } } },
        { name: 'language', selector: { select: { mode: 'dropdown', options: [
          { value: '', label: ed.followHa },
          ...Object.keys(TAAL).map((k) => ({ value: k, label: TAAL[k].languageName })),
        ] } } },
      ],
      {
        height: c.height == null ? 556 : c.height,
        fill_margin: c.fill_margin == null ? 8 : c.fill_margin,
        layout: c.layout || 'auto',
        scale: c.scale == null || c.scale === 'auto' ? 'auto' : String(c.scale),
        player_width: c.player_width == null ? 28 : c.player_width,
        fill: c.fill === true,
        arrows: c.arrows !== false,
        zone_labels: c.zone_labels === true,
        zone_icons: c.zone_icons !== false,
        two_line_names: c.two_line_names === true,
        profile_entity: c.profile_entity || '',
        profile_reset: c.profile_reset == null ? 30 : c.profile_reset,
        language: c.language || '',
      },
      (v) => {
        this._cfg.height = v.height;
        if (v.fill_margin == null || v.fill_margin === '' || v.fill_margin === 8) {
          delete this._cfg.fill_margin;
        } else this._cfg.fill_margin = v.fill_margin;
        if (v.layout && v.layout !== 'auto') this._cfg.layout = v.layout;
        else delete this._cfg.layout;
        if (v.scale && v.scale !== 'auto') this._cfg.scale = Number(v.scale);
        else delete this._cfg.scale;
        // 28% is the old fixed player at 1024 wide: leave it unset, so the
        // card keeps its own column sizes until you actually move the slider.
        if (v.player_width && v.player_width !== 28) this._cfg.player_width = v.player_width;
        else delete this._cfg.player_width;
        if (v.fill) this._cfg.fill = true; else delete this._cfg.fill;
        this._cfg.arrows = !!v.arrows;
        if (v.zone_labels) this._cfg.zone_labels = true; else delete this._cfg.zone_labels;
        if (v.zone_icons === false) this._cfg.zone_icons = false; else delete this._cfg.zone_icons;
        if (v.two_line_names) this._cfg.two_line_names = true; else delete this._cfg.two_line_names;
        if (v.profile_entity) this._cfg.profile_entity = v.profile_entity; else delete this._cfg.profile_entity;
        if (v.profile_reset != null && v.profile_reset !== '' && Number(v.profile_reset) !== 30) {
          this._cfg.profile_reset = Number(v.profile_reset);
        } else delete this._cfg.profile_reset;
        if (v.language) this._cfg.language = v.language; else delete this._cfg.language;
        this._melden();
      }
    )));

    algVak.appendChild(this._paneel(ed.playingHeader, this._form(
      [
        { name: '', type: 'grid', schema: [
          { name: 'volume_max', selector: { number: { min: 5, max: 100, step: 1, mode: 'box' } } },
          { name: 'volume_start', selector: { number: { min: 0, max: 100, step: 1, mode: 'box' } } },
          { name: 'volume_step', selector: { number: { min: 0.5, max: 25, step: 0.5, mode: 'box' } } },
        ] },
        { name: 'tile_action', selector: { select: { mode: 'dropdown', options: [
          { value: 'open', label: ed.showTracks }, { value: 'play', label: ed.playIt },
        ] } } },
        { name: 'show_volume', selector: { boolean: {} } },
        { name: 'transfer_on_switch', selector: { boolean: {} } },
        { name: 'retry_next', selector: { boolean: {} } },
      ],
      {
        volume_max: c.volume_max == null ? 100 : c.volume_max,
        volume_start: c.volume_start == null ? null : c.volume_start,
        volume_step: c.volume_step == null ? null : c.volume_step,
        tile_action: c.tile_action || 'open',
        show_volume: c.show_volume !== false,
        transfer_on_switch: c.transfer_on_switch !== false,
        retry_next: c.retry_next !== false,
      },
      (v) => {
        if (v.volume_max && v.volume_max !== 100) this._cfg.volume_max = v.volume_max;
        else delete this._cfg.volume_max;
        if (v.volume_start == null || v.volume_start === '') delete this._cfg.volume_start;
        else this._cfg.volume_start = v.volume_start;
        if (v.volume_step == null || v.volume_step === '') delete this._cfg.volume_step;
        else this._cfg.volume_step = v.volume_step;
        this._cfg.tile_action = v.tile_action;
        if (v.show_volume === false) this._cfg.show_volume = false; else delete this._cfg.show_volume;
        this._cfg.transfer_on_switch = !!v.transfer_on_switch;
        this._cfg.retry_next = !!v.retry_next;
        this._melden();
      }
    )));

    algVak.appendChild(this._paneel(ed.searchHeader, this._form(
      [
        { name: 'keyboard', selector: { boolean: {} } },
        { name: 'keyboard_layout', selector: { select: { mode: 'dropdown', options: [
          { value: 'qwerty', label: 'QWERTY' }, { value: 'azerty', label: 'AZERTY' },
          { value: 'nb', label: 'QWERTY Norsk (ÆØÅ)' },
          { value: 'abc', label: 'ABC' },
        ] } } },
        { name: 'limit', selector: { number: { min: 6, max: 100, step: 1, mode: 'box' } } },
        { name: 'search_types', selector: { select: { multiple: true, mode: 'list', options: [
          { value: 'track', label: sn.track }, { value: 'album', label: sn.album },
          { value: 'artist', label: sn.artist }, { value: 'playlist', label: sn.playlist },
        ] } } },
      ],
      {
        keyboard: c.keyboard !== false,
        keyboard_layout: c.keyboard_layout || 'qwerty',
        limit: c.limit == null ? 24 : c.limit,
        search_types: c.search_types || ['track', 'album', 'artist', 'playlist'],
      },
      (v) => {
        this._cfg.keyboard = !!v.keyboard;
        if (v.keyboard_layout && v.keyboard_layout !== 'qwerty') this._cfg.keyboard_layout = v.keyboard_layout;
        else delete this._cfg.keyboard_layout;
        this._cfg.limit = v.limit;
        this._cfg.search_types = v.search_types;
        this._melden();
      }
    )));
    wortel.appendChild(algVak);

    // ---- speakers ----
    const zVak = document.createElement('div');
    zVak.className = 'vak';
    zVak.innerHTML = `<div class="kop">${ed.speakers}</div>`;
    const zones = c.zones || [];
    const zSchema = [
      { name: '', type: 'grid', schema: [
        { name: 'name', selector: { text: {} } },
        { name: 'icon', selector: { icon: {} } },
      ] },
      { name: 'entity', selector: { entity: { filter: { domain: 'media_player' } } } },
      { name: 'volume', selector: { entity: { filter: { domain: ['media_player', 'input_number', 'number'] } } } },
      { name: '', type: 'grid', schema: [
        { name: 'volume_max', selector: { number: { min: 5, max: 100, step: 1, mode: 'box' } } },
        { name: 'volume_start', selector: { number: { min: 0, max: 100, step: 1, mode: 'box' } } },
        { name: 'volume_step', selector: { number: { min: 0.5, max: 25, step: 0.5, mode: 'box' } } },
      ] },
      { name: 'turn_off', selector: { entity: { filter: { domain: 'media_player' } } } },
      { name: 'unjoin', selector: { entity: { filter: { domain: 'media_player' } } } },
      { name: 'joinLeader', selector: { entity: { filter: { domain: 'media_player' } } } },
      { name: 'joinMembers',
        selector: { entity: { multiple: true, filter: { domain: 'media_player' } } } },
    ];
    zones.forEach((z, i) => {
      const b = z.before || {};
      const plat = {
        name: z.name || '', icon: this._mdi(z.icon), entity: z.entity || '',
        volume: z.volume || '', volume_max: z.volume_max == null ? null : z.volume_max,
        volume_start: z.volume_start == null ? null : z.volume_start,
        volume_step: z.volume_step == null ? null : z.volume_step,
        turn_off: b.turn_off || '', unjoin: b.unjoin || '',
        joinLeader: (b.join && b.join.leader) || '',
        joinMembers: (b.join && b.join.members) || [],
      };
      const form = this._form(zSchema, plat, (v) => {
        const zn = { name: v.name, entity: v.entity };
        if (v.icon) zn.icon = v.icon;
        if (v.volume) zn.volume = v.volume;
        if (v.volume_max != null && v.volume_max !== '') zn.volume_max = v.volume_max;
        if (v.volume_start != null && v.volume_start !== '') zn.volume_start = v.volume_start;
        if (v.volume_step != null && v.volume_step !== '') zn.volume_step = v.volume_step;
        const voor = {};
        if (v.turn_off) voor.turn_off = v.turn_off;
        if (v.unjoin) voor.unjoin = v.unjoin;
        if (v.joinLeader && (v.joinMembers || []).length) {
          voor.join = { leader: v.joinLeader, members: v.joinMembers };
        }
        if (Object.keys(voor).length) zn.before = voor;
        this._cfg.zones = (this._cfg.zones || []).slice();
        this._cfg.zones[i] = zn;
        this._melden();
      });
      zVak.appendChild(this._paneel(z.name || ed.unnamed, form, () => {
        this._cfg.zones = zones.filter((x, k) => k !== i);
        if (!this._cfg.zones.length) delete this._cfg.zones;
        this._herbouw();
      }));
    });
    zVak.appendChild(this._knop(ed.addSpeaker, '', () => {
      this._cfg.zones = (this._cfg.zones || []).concat([{ name: '', entity: '' }]);
      this._herbouw();
    }));
    wortel.appendChild(zVak);

    // ---- categorieen ----
    const cVak = document.createElement('div');
    cVak.className = 'vak';
    cVak.innerHTML = `<div class="kop">${ed.categories}</div>`;
    const cats = c.categories || [];
    const tSchema = [
      { name: '', type: 'grid', schema: [
        { name: 'name', selector: { text: {} } },
        { name: 'icon', selector: { icon: {} } },
      ] },
      { name: 'uri', required: true, selector: { text: {} } },
      { name: 'image', selector: { text: {} } },
      { name: 'image_entity', selector: { entity: { filter: { domain: 'image' } } } },
      { name: '', type: 'grid', schema: [
        { name: 'play', selector: { boolean: {} } },
        { name: 'radio_mode', selector: { boolean: {} } },
      ] },
    ];
    cats.forEach((cat, ci) => {
      const binnen = document.createElement('div');
      const auto = !!cat.source;
      // The one question that decides what the rest of this panel looks like:
      // do you write the list, or does Music Assistant.
      binnen.appendChild(this._form(
        [
          { name: 'name', selector: { text: {} } },
          { name: 'vullen', selector: { select: { mode: 'dropdown', options: [
            { value: 'hand', label: ed.sourceManual },
            { value: 'auto', label: ed.sourceAuto },
          ] } } },
        ],
        { name: cat.name || '', vullen: auto ? 'auto' : 'hand' },
        (v) => {
          const lijst = (this._cfg.categories || []).slice();
          const nw = Object.assign({}, lijst[ci], { name: v.name });
          const wilAuto = v.vullen === 'auto';
          if (wilAuto && !nw.source) {
            nw.source = { media_type: 'playlist', limit: 12, order_by: 'last_played_desc' };
            delete nw.tiles;
          } else if (!wilAuto && nw.source) {
            delete nw.source;
            nw.tiles = nw.tiles || [];
          }
          lijst[ci] = nw;
          this._cfg.categories = lijst;
          if (wilAuto !== auto) this._herbouw(); else this._melden();
        }
      ));
      if (auto) {
        const br = cat.source || {};
        binnen.appendChild(this._form(
          [
            { name: '', type: 'grid', schema: [
              { name: 'media_type', selector: { select: { mode: 'dropdown', options: [
                { value: 'playlist', label: sn.playlist }, { value: 'album', label: sn.album },
                { value: 'artist', label: sn.artist }, { value: 'track', label: sn.track },
                { value: 'radio', label: sn.radio },
              ] } } },
              { name: 'count', selector: { number: { min: 1, max: 100, step: 1, mode: 'box' } } },
            ] },
            { name: 'order_by', selector: { select: { mode: 'dropdown', options: [
              { value: '', label: ed.orderDefault },
              { value: 'last_played_desc', label: ed.orderRecent },
              { value: 'timestamp_added_desc', label: ed.orderNew },
              { value: 'random', label: ed.orderRandom },
            ] } } },
            { name: 'favorite', selector: { boolean: {} } },
            { name: 'play', selector: { boolean: {} } },
          ],
          {
            media_type: br.media_type || 'playlist',
            count: br.limit == null ? 12 : br.limit,
            order_by: br.order_by || '',
            favorite: br.favorite === true,
            play: br.play === true,
          },
          (v) => {
            const bron = { media_type: v.media_type, limit: v.count || 12 };
            if (v.order_by) bron.order_by = v.order_by;
            if (v.favorite) bron.favorite = true;
            if (v.play) bron.play = true;
            const lijst = (this._cfg.categories || []).slice();
            lijst[ci] = Object.assign({}, lijst[ci], { source: bron });
            this._cfg.categories = lijst;
            this._melden();
          }
        ));
      }
      const tegels = document.createElement('div');
      tegels.className = 'tegels';
      (auto ? [] : cat.tiles || []).forEach((tg, ti) => {
        const rij = document.createElement('div');
        rij.className = 'tegel';
        rij.appendChild(this._form(tSchema, {
          name: tg.name || '', icon: this._mdi(tg.icon), uri: tg.uri || '',
          image: tg.image || '', image_entity: tg.image_entity || '',
          play: !!tg.play, radio_mode: !!tg.radio_mode,
        }, (v) => {
          const nt = { name: v.name, uri: v.uri };
          if (v.image_entity) nt.image_entity = v.image_entity;
          else if (v.image) nt.image = v.image;
          else if (v.icon) nt.icon = v.icon;
          if (v.play) nt.play = true;
          if (v.radio_mode) nt.radio_mode = true;
          const lijst = (this._cfg.categories[ci].tiles || []).slice();
          lijst[ti] = nt;
          this._cfg.categories[ci] = Object.assign({}, this._cfg.categories[ci], { tiles: lijst });
          this._melden();
        }));
        const wr = document.createElement('div');
        wr.className = 'rij';
        wr.appendChild(this._knop(ed.remove, 'weg', () => {
          this._cfg.categories[ci].tiles = (cat.tiles || []).filter((x, k) => k !== ti);
          this._herbouw();
        }));
        rij.appendChild(wr);
        tegels.appendChild(rij);
      });
      binnen.appendChild(tegels);
      if (!auto) {
        binnen.appendChild(this._knop(ed.addTile, '', () => {
          this._cfg.categories[ci].tiles = (cat.tiles || []).concat([{ name: '', uri: '' }]);
          this._herbouw();
        }));
      }
      const kop = (cat.name || ed.unnamed) + '  ·  ' + (auto
        ? ed.autoTiles
        : ((cat.tiles || []).length) + ' ' + ed.tiles.toLowerCase());
      cVak.appendChild(this._paneel(kop, binnen, () => {
        this._cfg.categories = cats.filter((x, k) => k !== ci);
        if (!this._cfg.categories.length) delete this._cfg.categories;
        this._herbouw();
      }));
    });
    cVak.appendChild(this._knop(ed.addCategory, '', () => {
      this._cfg.categories = (this._cfg.categories || []).concat([{ name: '', tiles: [] }]);
      this._herbouw();
    }));
    wortel.appendChild(cVak);

    // ---- navigatieknoppen ----
    const lVak = document.createElement('div');
    lVak.className = 'vak';
    lVak.innerHTML = `<div class="kop">${ed.navigation}</div>`;
    const links = c.links || [];
    const lSchema = [
      { name: '', type: 'grid', schema: [
        { name: 'name', selector: { text: {} } },
        { name: 'icon', selector: { icon: {} } },
      ] },
      { name: 'path', selector: { text: {} } },
    ];
    links.forEach((l, li) => {
      const form = this._form(lSchema,
        { name: l.name || '', icon: this._mdi(l.icon), path: l.path || '' },
        (v) => {
          this._cfg.links = (this._cfg.links || []).slice();
          this._cfg.links[li] = { name: v.name, icon: v.icon, path: v.path };
          this._melden();
        });
      lVak.appendChild(this._paneel(l.name || ed.unnamed, form, () => {
        this._cfg.links = links.filter((x, k) => k !== li);
        if (!this._cfg.links.length) delete this._cfg.links;
        this._herbouw();
      }));
    });
    lVak.appendChild(this._knop(ed.addButton, '', () => {
      this._cfg.links = (this._cfg.links || []).concat([{ name: '', icon: 'mdi:home', path: '' }]);
      this._herbouw();
    }));
    wortel.appendChild(lVak);
  }
}

customElements.define('touch-music-card-t21-editor', MusicAssistantTouchCardEditor);

customElements.define('touch-music-card-t21', MusicAssistantTouchCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'touch-music-card-t21',
  name: 'Touch music card',
  preview: false,
  description: 'Music Assistant player, library and search in one card, built for touch panels',
  documentationURL: 'https://github.com/mnrgrrt/touch-music-card',
});

console.info(
  `%c TOUCH-MUSIC-CARD %c ${VERSIE} `,
  'color:#fff;background:#1DB954;font-weight:700',
  'color:#1DB954;background:#222'
);

