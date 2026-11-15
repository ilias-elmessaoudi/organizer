// Organizer: Ideen, Aufgaben, Termine und Notizen – auf allen Geräten, Phoenix trägt per Sprache ein.
// Daten liegen im selben Supabase-Projekt wie Heft (Tabelle "eintraege", art = "organizer").

import { galaxie } from './galaxie.js';
import { diktatEinrichten, diktatEinstellungen } from './diktat.js';
import { wochenplanEinrichten, planAnsicht, planVerdrahten, trainingAnsicht, trainingVerdrahten, heutePanel, wochenCheck, cacheAktualisieren, planTage, tagWechsel } from './wochenplan.js';
import { mitteilungenEinrichten, mitteilungenEinstellungen, erinnerungenAktualisieren } from './mitteilungen.js';
import { berichtEinrichten, berichtAnsicht, berichtVerdrahten, berichtHinweis } from './berichtsheft.js';
import { zeitErkennen, vorkommen, wiederholungText } from './zeitparser.js';
import { istPruefung, klausurFach, tageBis, neueLernaufgaben, verschobeneLernaufgaben } from './lernplan.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ART = 'organizer';

const I = {
  heute: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  idee: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V17h5.2v-1.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  aufgabe: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12 3 3 5-6"/></svg>',
  termin: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  notiz: '<svg viewBox="0 0 24 24"><path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4"/></svg>',
  alle: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  lupe: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  mikro: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  haken: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  phoenix: '<svg viewBox="0 0 24 24"><path d="M12 3c2 3 5 4 5 8a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 0-5 1-7z"/></svg>',
  galaxie: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="8.5" ry="3.2" transform="rotate(-25 12 12)"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M8 3v3M16 3v3M7.5 13h4M7.5 16.5h7"/></svg>',
  training: '<svg viewBox="0 0 24 24"><path d="M3 10v4M6 7.5v9M18 7.5v9M21 10v4M6 12h12"/></svg>',
  bericht: '<svg viewBox="0 0 24 24"><path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v15a.5.5 0 0 1-.5.5H6.5a2 2 0 0 1 0-4H18.500M5 18.500V5a1.5 1.5 0 0 1 1-1.500M9 8h6M9 11.500h4"/></svg>',
  logo: '<svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h9M5 17h6"/><circle cx="18" cy="16" r="3"/></svg>',
  mehr: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/></svg>',
};

const BEREICHE = {
  business: { name: 'Business', farbe: 'var(--business)', hex: '#4c9dff' },
  stream: { name: 'Stream & Content', farbe: 'var(--stream)', hex: '#c46bff' },
  privat: { name: 'Privat', farbe: 'var(--privat)', hex: '#41f2a3' },
  volleyball: { name: 'Volleyball', farbe: 'var(--volleyball)', hex: '#ffa94d' },
  sonstiges: { name: 'Sonstiges', farbe: 'var(--sonstiges)', hex: '#9aa3c7' },
};
const TYPEN = { idee: 'Idee', aufgabe: 'Aufgabe', termin: 'Termin', notiz: 'Notiz' };

// Grobe Einordnung ohne KI (Phoenix sortiert genauer, wenn er einträgt)
const STICHWORTE = {
  stream: ['stream', 'twitch', 'tiktok', 'youtube', 'clip', 'video', 'content', 'overlay', 'kanal', 'follower', 'zuschauer', 'live', 'discord', 'shorts', 'reel', 'instagram'],
  business: ['business', 'kunde', 'webdesign', 'website', 'shop', 'dropshipping', 'geld', 'umsatz', 'verkauf', 'firma', 'rechnung', 'marketing', 'ads', 'produkt', 'bewerbung', 'ausbildung', 'investition'],
  volleyball: ['volleyball', 'training', 'spiel', 'turnier', 'mannschaft', 'aufschlag', 'block', 'pritschen', 'baggern'],
  privat: ['freund', 'familie', 'geburtstag', 'urlaub', 'essen', 'zimmer', 'outfit', 'friseur', 'arzt', 'einkaufen', 'film', 'serie', 'party', 'mama', 'papa'],
};
function bereichRaten(text) {
  const t = text.toLowerCase();
  let best = 'sonstiges', punkte = 0;
  for (const [b, worte] of Object.entries(STICHWORTE)) { const p = worte.filter((w) => t.includes(w)).length; if (p > punkte) { punkte = p; best = b; } }
  return best;
}

/* ================= Zustand ================= */

const zst = {
  ansicht: localStorage.getItem('org.ansicht') || 'heute',
  bereich: 'alle',
  suche: '',
  neuTyp: 'idee',
  eintraege: new Map(), // id -> eintrag
  uid: null,
  email: '',
  geladen: false, // erster Abgleich mit der Cloud ist durch
};
let client = null;

const cacheLaden = () => { try { for (const e of JSON.parse(localStorage.getItem('org.cache') || '[]')) zst.eintraege.set(e.id, e); } catch {} };
const cacheSichern = () => { try { localStorage.setItem('org.cache', JSON.stringify([...zst.eintraege.values()])); } catch {} };
const warteschlange = () => { try { return JSON.parse(localStorage.getItem('org.offen') || '[]'); } catch { return []; } };
const warteschlangeSetzen = (l) => localStorage.setItem('org.offen', JSON.stringify(l));

// Kurze Meldung oben; optional mit Knopf (aktion = { text, fn })
function hinweis(t, ms = 2500, aktion = null) {
  const h = $('#hinweis'); h.textContent = t; h.hidden = false;
  if (aktion) {
    const k = document.createElement('button');
    k.className = 'hinweis-knopf'; k.textContent = aktion.text;
    k.onclick = () => { h.hidden = true; clearTimeout(hinweis.t); aktion.fn(); };
    h.append(' ', k);
  }
  clearTimeout(hinweis.t); hinweis.t = setTimeout(() => (h.hidden = true), ms);
}

/* ================= Cloud ================= */

async function start() {
  cacheLaden();
  zeichnen();
  const { url, key } = window.HEFT_SUPABASE || {};
  client = window.supabase.createClient(url, key, { auth: { persistSession: true, storageKey: 'heft-anmeldung', autoRefreshToken: true } });
  const { data } = await client.auth.getSession();
  sitzung(data.session);
  client.auth.onAuthStateChange((_e, s) => sitzung(s));
}

// Statusanzeige oben rechts (wie bei Phoenix) und Uhr
function statusZeigen(text, unter, fehler = false) {
  $('#status-titel').textContent = text; $('#status-unter').textContent = unter;
  $('#status-unter').style.color = fehler ? 'var(--warn)' : '';
}
// Uhr (nur wenn sichtbar) und Tageswechsel/Minutentakt: Nach Mitternacht oder langer Pause stimmt "heute" wieder
const uhrFormat = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
let letzterTag = new Date().toDateString(), letzteMinute = new Date().getMinutes();
function uhrZeigen() { const u = $('#uhr'); if (u.offsetParent) { const t = uhrFormat.format(new Date()); if (u.textContent !== t) u.textContent = t; } }
function takt() {
  if (document.hidden) return;
  const jetzt = new Date(), k = jetzt.toDateString();
  if (k !== letzterTag) { letzterTag = k; tagWechsel(); spaeterZeichnen(); }
  else if (jetzt.getMinutes() !== letzteMinute && ['heute', 'plan', 'training'].includes(zst.ansicht)) spaeterZeichnen();
  letzteMinute = jetzt.getMinutes();
  uhrZeigen();
}
setInterval(takt, 10000); uhrZeigen();
const netzAnzeige = () => { const b = document.querySelector('.galaxie-fuss b'); if (b) b.textContent = zst.uid && navigator.onLine ? 'ONLINE' : 'OFFLINE'; };
addEventListener('offline', () => { statusZeigen('Offline-Modus', 'Änderungen warten', true); netzAnzeige(); });
addEventListener('online', () => { statusZeigen('Phoenix verbunden', 'Alles in Ordnung'); netzAnzeige(); });

function sitzung(s) {
  const vorher = zst.uid;
  zst.uid = s?.user?.id || null;
  zst.email = s?.user?.email || '';
  $('#konto').className = 'konto' + (zst.uid ? '' : ' aus');
  $('#konto').innerHTML = `<i></i>${zst.uid ? esc(zst.email) : 'Nicht angemeldet'}`;
  if (zst.uid && zst.uid !== vorher) { zst.geladen = false; laden(); live(); }
  if (!zst.uid) { zeichnen(); statusZeigen('Nicht verbunden', 'Anmeldung nötig', true); }
  else statusZeigen('Phoenix verbunden', navigator.onLine ? 'Alles in Ordnung' : 'Offline · Änderungen warten', !navigator.onLine);
}

async function laden() {
  // seitenweise holen (Supabase liefert sonst höchstens 1000 Zeilen)
  const data = [];
  for (let von = 0; ; von += 1000) {
    const { data: teil, error } = await client.from('eintraege').select('id, daten, geaendert, geloescht').eq('art', ART).order('id').range(von, von + 999);
    if (error) { statusZeigen('Sync-Fehler', error.message.slice(0, 40), true); return hinweis('Laden fehlgeschlagen: ' + error.message); }
    data.push(...teil);
    if (teil.length < 1000) break;
  }
  const offen = new Set(warteschlange().map((e) => e.id));
  let anders = false;
  for (const z of data) {
    if (offen.has(z.id)) continue;
    const lokal = zst.eintraege.get(z.id);
    if (z.geloescht) { if (lokal) { zst.eintraege.delete(z.id); anders = true; } }
    else if (!lokal || lokal.geaendert !== z.geaendert) { zst.eintraege.set(z.id, { ...z.daten, id: z.id, geaendert: z.geaendert }); anders = true; }
  }
  // Nur neu zeichnen, wenn sich wirklich etwas geändert hat (sonst flog alle 30 s das Getippte raus)
  const erst = !zst.geladen; zst.geladen = true;
  if (anders) { cacheSichern(); spaeterZeichnen(); }
  else if (erst) { cacheAktualisieren(); erinnerungenAktualisieren(); }
  nachholen();
}

// Live: Was Phoenix oder ein anderes Gerät einträgt, erscheint sofort
let kanal;
function live() {
  kanal?.unsubscribe();
  kanal = client.channel('organizer')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'eintraege', filter: `art=eq.${ART}` }, (p) => {
      // Bei DELETE ist p.new ein leeres Objekt, die ID steht in p.old
      const z = p.eventType === 'DELETE' ? p.old : p.new;
      if (!z?.id) return;
      if (warteschlange().some((o) => o.id === z.id)) return; // eigene ungesendete Änderung nicht überschreiben
      if (p.eventType === 'DELETE' || z.geloescht) { if (!zst.eintraege.has(z.id)) return; zst.eintraege.delete(z.id); }
      else {
        const lokal = zst.eintraege.get(z.id);
        if (lokal && lokal.geaendert === z.geaendert) return; // eigenes Echo
        zst.eintraege.set(z.id, { ...z.daten, id: z.id, geaendert: z.geaendert });
        if (!lokal && z.daten?.quelle === 'phoenix') hinweis(`Phoenix hat notiert: ${z.daten.titel}`, 4000);
      }
      cacheSichern(); spaeterZeichnen();
    })
    .subscribe();
}
// Ersatz, falls Live nicht durchkommt
setInterval(() => { if (zst.uid && !document.hidden) laden(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { takt(); if (zst.uid) laden(); } });
addEventListener('online', () => nachholen());

// Änderungen von außen erst zeichnen, wenn Ilias gerade nicht tippt oder zieht
let zuletztAktiv = 0, wartet = null;
for (const t of ['pointerdown', 'keydown', 'input']) addEventListener(t, () => { zuletztAktiv = Date.now(); }, { capture: true, passive: true });
function spaeterZeichnen() {
  clearTimeout(wartet);
  const tippt = document.activeElement?.matches?.('#inhalt input, #inhalt textarea, #inhalt select');
  if (tippt || Date.now() - zuletztAktiv < 4000) { wartet = setTimeout(spaeterZeichnen, 1500); return; }
  zeichnen();
}

// Mehrere Einträge auf einmal sichern (ein Neuzeichnen, ein Cloud-Aufruf). still = ohne Neuzeichnen.
async function sichern(liste, still = false) {
  const jetzt = Date.now();
  for (const e of liste) { e.geaendert = jetzt; zst.eintraege.set(e.id, e); }
  const ids = new Set(liste.map((e) => e.id));
  warteschlangeSetzen([...warteschlange().filter((x) => !ids.has(x.id)), ...liste.map((e) => ({ id: e.id, geloescht: false }))]);
  cacheSichern();
  if (!still) zeichnen();
  await nachholen();
}
async function speichern(e, opt = {}) {
  const alt = zst.eintraege.get(e.id);
  const folge = klausurFolgen(alt, e);
  await sichern([e, ...folge], !!opt.still);
}
async function loeschen(id) {
  const e = zst.eintraege.get(id);
  const ids = [id];
  // Klausur gelöscht: offene Lernaufgaben gehen mit, erledigte bleiben
  if (e?.typ === 'termin') for (const x of zst.eintraege.values()) if (x.klausur === id && x.status !== 'erledigt') ids.push(x.id);
  const zeit = Date.now();
  for (const i of ids) zst.eintraege.delete(i);
  warteschlangeSetzen([...warteschlange().filter((x) => !ids.includes(x.id)), ...ids.map((i) => ({ id: i, geloescht: true, zeit }))]);
  cacheSichern(); zeichnen();
  await nachholen();
}
// Immer nur ein Senden gleichzeitig, sonst könnte eine ältere Fassung nach einer neueren ankommen
let sendet = null, nochmal = false;
function nachholen() {
  if (sendet) { nochmal = true; return sendet; }
  sendet = (async () => { try { do { nochmal = false; await senden(); } while (nochmal); } finally { sendet = null; } })();
  return sendet;
}
async function senden() {
  if (!zst.uid || !navigator.onLine) return;
  const offen = warteschlange();
  if (!offen.length) return;
  const gesendet = new Map(); // id -> geaendert bzw. Löschzeit, so wie gerade verschickt
  const zeilen = offen.map((o) => {
    if (o.geloescht) { gesendet.set(o.id, o.zeit); return { besitzer: zst.uid, art: ART, id: o.id, daten: null, geloescht: true, geaendert: o.zeit }; }
    const e = zst.eintraege.get(o.id);
    if (!e) return null;
    gesendet.set(o.id, e.geaendert);
    const { id, ...daten } = e;
    return { besitzer: zst.uid, art: ART, id, daten, geloescht: false, geaendert: e.geaendert };
  }).filter(Boolean);
  if (zeilen.length) {
    const { error } = await client.from('eintraege').upsert(zeilen, { onConflict: 'besitzer,art,id' });
    if (error) return hinweis('Speichern in der Cloud fehlgeschlagen – wird später erneut versucht.');
  }
  // Nur entfernen, was unverändert verschickt wurde; neuere Änderungen bleiben für den nächsten Durchgang in der Schlange
  warteschlangeSetzen(warteschlange().filter((o) => {
    if (!offen.some((x) => x.id === o.id)) return true;
    if (o.geloescht) return gesendet.get(o.id) !== o.zeit;
    const e = zst.eintraege.get(o.id);
    return !!e && gesendet.get(o.id) !== e.geaendert;
  }));
  if (warteschlange().length) nochmal = true;
}

/* ================= Hilfen ================= */

const heuteStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const tagText = (iso, mitZeit = true) => {
  if (!iso) return '';
  const d = new Date(iso), h = heuteStart(), t = Math.round((new Date(d).setHours(0, 0, 0, 0) - h) / 864e5);
  const tag = t === 0 ? 'Heute' : t === 1 ? 'Morgen' : t === -1 ? 'Gestern' : d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
  const zeit = mitZeit && iso.length > 10 && !(d.getHours() === 0 && d.getMinutes() === 0) ? ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';
  return tag + zeit;
};
const ueberfaellig = (e) => e.faellig && e.status !== 'erledigt' && new Date(e.faellig) < heuteStart();
const istHeute = (iso) => iso && new Date(iso).toDateString() === new Date().toDateString();

// Phoenix speichert Serien in Worten ("jeden Dienstag") – hier in eine Regel umwandeln
const regelMerker = new Map();
function regel(e) {
  if (!e.wiederholung) return null;
  if (typeof e.wiederholung !== 'string') return e.wiederholung;
  // Text-Serien von Phoenix nur einmal auswerten (nicht bei jedem Zeichnen und jeder Zeile neu)
  const k = e.wiederholung + '|' + (e.beginn || new Date().toDateString());
  if (!regelMerker.has(k)) { if (regelMerker.size > 300) regelMerker.clear(); regelMerker.set(k, zeitErkennen(e.wiederholung, e.beginn ? new Date(e.beginn) : new Date()).wiederholung); }
  return regelMerker.get(k);
}
const zeitVon = (d, ganztags) => ganztags ? 'ganztags' : d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

// Alle Termin-Vorkommen in einem Zeitraum, Serien aufgefächert
// ungefiltert = true: ohne Bereichs-Filter und Suche (für die Erinnerungen auf dem Server)
function terminVorkommen(von, bis, ungefiltert = false) {
  const liste = [];
  const quelle = ungefiltert ? [...zst.eintraege.values()].filter((e) => e.typ === 'termin') : gefiltert('termin');
  for (const e of quelle) {
    if (!e.beginn) continue;
    for (const wann of vorkommen(e.beginn, regel(e), von, bis)) liste.push({ e, wann });
  }
  return liste.sort((a, b) => a.wann - b.wann);
}

function gefiltert(typ) {
  const q = zst.suche.toLowerCase();
  return [...zst.eintraege.values()].filter((e) => e.typ !== 'plan' &&
    (!typ || e.typ === typ) && (zst.bereich === 'alle' || e.bereich === zst.bereich)
    && (!q || [e.titel, e.text, e.ausbau, ...(e.stichworte || [])].join(' ').toLowerCase().includes(q)));
}

/* ================= Darstellung ================= */

const ANSICHTEN = { heute: ['Heute', I.heute], plan: ['Wochenplan', I.plan], training: ['Training', I.training], bericht: ['Berichtsheft', I.bericht], galaxie: ['Galaxie', I.galaxie], idee: ['Ideen', I.idee], aufgabe: ['Aufgaben', I.aufgabe], termin: ['Termine', I.termin], notiz: ['Notizen', I.notiz], alle: ['Alles', I.alle] };
// Am Handy nur fünf Tabs; alles andere steht hinter "Mehr"
const TABS = ['heute', 'plan', 'aufgabe', 'idee'];
const MEHR = ['termin', 'notiz', 'alle', 'training', 'bericht', 'galaxie'];

function zeichnen() {
  const zahl = (t) => [...zst.eintraege.values()].filter((e) => e.typ === t && e.status !== 'erledigt' && e.status !== 'archiv').length;
  $('#navi').innerHTML = Object.entries(ANSICHTEN).map(([k, [n, ic]]) => `<button data-ansicht="${k}" class="${k === zst.ansicht ? 'an' : ''}">${ic}${n}${TYPEN[k] ? `<span class="zahl">${zahl(k) || ''}</span>` : ''}</button>`).join('')
    + '<div class="titel">Bereiche</div>' + Object.entries(BEREICHE).map(([k, b]) => `<button data-bereich="${k}" class="${zst.bereich === k ? 'an' : ''}"><span class="punkt" style="background:${b.farbe}"></span>${b.name}</button>`).join('');
  $('#tabs').innerHTML = TABS.map((k) => `<button data-ansicht="${k}" class="${k === zst.ansicht ? 'an' : ''}">${ANSICHTEN[k][1]}${ANSICHTEN[k][0]}</button>`).join('')
    + `<button data-mehr class="${TABS.includes(zst.ansicht) ? '' : 'an'}">${I.mehr}Mehr</button>`;
  $('#titel').textContent = ANSICHTEN[zst.ansicht][0];
  $('#art-wahl').innerHTML = Object.entries(TYPEN).map(([k, n]) => `<button data-typ="${k}" class="${k === zst.neuTyp ? 'an' : ''}">${I[k]}${n}</button>`).join('');
  $('#neu-text').placeholder = { idee: 'Neue Idee …', aufgabe: 'Neue Aufgabe …', termin: 'Neuer Termin …', notiz: 'Neue Notiz …' }[zst.neuTyp];
  $('#filter').innerHTML = `<button data-bereich="alle" class="${zst.bereich === 'alle' ? 'an' : ''}">Alle</button>` + Object.entries(BEREICHE).map(([k, b]) => `<button data-bereich="${k}" class="${zst.bereich === k ? 'an' : ''}"><i style="background:${b.farbe}"></i>${b.name}</button>`).join('');
  const ziel = $('#inhalt');
  // Im Berichtsheft stören Schnelleingabe und Bereichs-Filter, das Mikrofon gehört dort dem eigenen Feld
  const imBericht = zst.ansicht === 'bericht';
  $('#schnell').style.display = imBericht ? 'none' : '';
  $('#filter').style.display = imBericht ? 'none' : '';
  if (!imBericht && zst.diktatHier) { zst.diktatHier = false; diktatEinrichten({ feld: $('#neu-text'), mikro: $('#mikro'), melden: hinweis }); }
  if (!zst.uid && !zst.eintraege.size) { ziel.innerHTML = anmeldeFormular(); return anmeldenVerdrahten(); }
  ziel.innerHTML = ({ heute: heuteAnsicht, plan: planAnsicht, training: trainingAnsicht, bericht: berichtAnsicht, galaxie: galaxieAnsicht, idee: ideenAnsicht, aufgabe: aufgabenAnsicht, termin: termineAnsicht, notiz: notizenAnsicht, alle: allesAnsicht })[zst.ansicht]();
  ziel.onclick = null; ziel.onchange = null;
  if (zst.ansicht === 'plan') planVerdrahten(ziel);
  if (zst.ansicht === 'training') trainingVerdrahten(ziel);
  if (imBericht) berichtVerdrahten(ziel);
  galaxieEinhaengen();
  cacheAktualisieren();
  erinnerungenAktualisieren();
}

/* ================= Ideen-Galaxie ================= */

let gx = null, gxSig = '';
const gxCanvas = document.createElement('canvas');
function galaxieFeld(gross = false) {
  return `<div class="panel galaxie-feld" id="galaxie-platz">
    <div class="galaxie-kopf"><span>Ideen-Galaxie</span><small id="gx-statistik"></small></div>
    <div class="legende">${Object.values(BEREICHE).map((b) => `<span><i style="background:${b.hex};box-shadow:0 0 6px ${b.hex}"></i>${b.name}</span>`).join('')}</div>
    <div class="galaxie-fuss"><small>${gross ? 'Ziehen dreht · Rad / zwei Finger zoomen · Stern antippen öffnet' : 'Ziehen dreht · Stern antippen öffnet'}</small><b>${zst.uid && navigator.onLine ? 'ONLINE' : 'OFFLINE'}</b></div></div>`;
}
function galaxieEinhaengen() {
  const platz = $('#galaxie-platz');
  if (!platz) return;
  platz.prepend(gxCanvas);
  gx ||= galaxie(gxCanvas, {
    farben: Object.fromEntries(Object.entries(BEREICHE).map(([k, b]) => [k, b.hex])),
    namen: Object.fromEntries(Object.entries(BEREICHE).map(([k, b]) => [k, b.name])),
    beiKlick: (e) => details(e.id),
  });
  // Nur neu aufbauen, wenn sich wirklich etwas an den Sternen geändert hat (der Aufbau ist aufwendig)
  const sterne = gefiltert().filter((e) => e.status !== 'archiv');
  const sig = sterne.map((e) => `${e.id}:${e.geaendert}:${e.bereich}:${e.status}:${e.typ}`).join('|');
  if (sig !== gxSig) { gxSig = sig; gx.setzen(sterne); }
  const st = gx.statistik;
  $('#gx-statistik').textContent = `${st.sterne} Sterne · ${st.verbindungen} Verbindungen`;
}
function galaxieAnsicht() { return `<div class="galaxie-gross">${galaxieFeld(true)}</div>`; }

function karte(e) {
  const b = BEREICHE[e.bereich] || BEREICHE.sonstiges;
  return `<div class="karte" data-id="${e.id}" style="--farbe:${b.farbe}"><b>${esc(e.titel)}</b>${e.text ? `<p>${esc(e.text)}</p>` : ''}
    <div class="fuss"><span class="marke-bereich">${b.name}</span>${(e.stichworte || []).slice(0, 4).map((s) => `<span class="tag">#${esc(s)}</span>`).join('')}
    ${e.ausbau ? '<span class="ausgebaut">✓ ausgebaut</span>' : ''}${e.quelle === 'phoenix' ? `<span class="phoenix">${I.phoenix}Phoenix</span>` : ''}</div></div>`;
}
function aufgabeZeile(e) {
  const b = BEREICHE[e.bereich] || BEREICHE.sonstiges;
  const unter = [e.faellig ? `<small class="${ueberfaellig(e) ? 'ueber' : ''}">${tagText(e.faellig)}</small>` : '', regel(e) ? `<small>↻ ${esc(wiederholungText(regel(e), e.faellig))}</small>` : '', `<small>${b.name}</small>`].filter(Boolean).join(' · ');
  return `<div class="zeile ${e.status === 'erledigt' ? 'erledigt' : ''}" data-id="${e.id}" style="--farbe:${b.farbe}"><button class="haken" data-haken="${e.id}" title="Erledigt">${I.haken}</button>
    <div class="mitte"><b>${e.prioritaet >= 3 ? '<span class="prio">!!! </span>' : e.prioritaet === 2 ? '<span class="prio">!! </span>' : ''}${esc(e.titel)}</b>${unter}</div>${e.quelle === 'phoenix' ? `<span class="phoenix">${I.phoenix}</span>` : ''}</div>`;
}
function terminZeile(e, wann) {
  const b = BEREICHE[e.bereich] || BEREICHE.sonstiges, d = wann || (e.beginn ? new Date(e.beginn) : null), r = regel(e);
  return `<div class="zeile" data-id="${e.id}" style="--farbe:${b.farbe}"><span class="streifen"></span><div class="uhr"><b>${d ? zeitVon(d, e.ganztags) : '–'}</b><small>${d ? d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) : ''}</small></div>
    <div class="mitte"><b>${esc(e.titel)}</b><small>${[d ? tagText(d.toISOString(), false) : '', r ? '↻ ' + wiederholungText(r, e.beginn) : '', e.ort, e.google ? 'in Google' : ''].filter(Boolean).map(esc).join(' · ')}</small></div>${e.quelle === 'phoenix' ? `<span class="phoenix">${I.phoenix}</span>` : ''}</div>`;
}
const liste = (zeilen, leer) => zeilen.length ? `<div class="liste">${zeilen.join('')}</div>` : `<div class="leer">${leer}</div>`;
const abschnitt = (t, unter = '') => `<div class="abschnitt"><h2>${t}</h2><small>${unter}</small></div>`;

/* ================= Lernplan aus Klausurterminen ================= */

const lernaufgaben = (pruefId) => [...zst.eintraege.values()].filter((x) => x.typ === 'aufgabe' && x.klausur === pruefId);

// Klausur auf anderen Tag gelegt: offene Lernaufgaben ziehen mit (wird von speichern() aufgerufen)
function klausurFolgen(alt, e) {
  if (!alt || e.typ !== 'termin' || !istPruefung(e.titel) || !e.beginn || !alt.beginn) return [];
  const neu = new Date(e.beginn);
  if (tageBis(neu, new Date(alt.beginn)) === 0) return [];
  return verschobeneLernaufgaben(lernaufgaben(e.id), neu, new Date());
}

async function lernplanAnlegen(pruefId) {
  const ex = zst.eintraege.get(pruefId);
  if (!ex?.beginn) return hinweis('Der Termin braucht erst ein Datum.');
  if (!zst.uid) return hinweis('Bitte zuerst anmelden (gleiches Konto wie Heft).');
  const neu = neueLernaufgaben(ex, new Set(zst.eintraege.keys()), new Date());
  if (!neu.length) return hinweis(lernaufgaben(pruefId).length ? 'Für diese Klausur gibt es schon einen Lernplan.' : 'Die Klausur ist schon vorbei – kein Lernplan nötig.', 3500);
  await sichern(neu);
  hinweis(`Lernplan angelegt · ${neu.length} Lernaufgaben bis zur Klausur`, 3500);
}

// Karte auf "Heute": kommende Klausuren mit Fortschritt oder Knopf "Lernplan anlegen"
function klausurKarten() {
  const heute = heuteStart();
  return [...zst.eintraege.values()]
    .filter((e) => e.typ === 'termin' && !e.klausur && istPruefung(e.titel) && e.beginn && tageBis(new Date(e.beginn), heute) >= 0)
    .sort((a, b) => new Date(a.beginn) - new Date(b.beginn)).slice(0, 4)
    .map((e) => {
      const n = tageBis(new Date(e.beginn), heute), aufg = lernaufgaben(e.id), fertig = aufg.filter((x) => x.status === 'erledigt').length;
      const wann = n === 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`;
      const unten = aufg.length
        ? `<div class="klausur-balken"><i style="width:${Math.round((fertig / aufg.length) * 100)}%"></i></div><small>${fertig} von ${aufg.length} Lernaufgaben erledigt</small>`
        : `<button class="btn haupt" data-lernplan="${e.id}">Lernplan anlegen</button>`;
      return `<div class="panel klausur" data-id="${e.id}"><div class="klausur-kopf"><b>Klausur: ${esc(klausurFach(e.titel))} ${wann}</b><small>${tagText(e.beginn)}</small></div>${unten}</div>`;
    }).join('');
}

// ✓ auf einer Aufgabe: Serien rücken zum nächsten Termin vor, sonst wird erledigt/wieder geöffnet. Gibt die Meldung zurück.
function abhakenWirkung(e) {
  const r = regel(e);
  if (r && e.status !== 'erledigt' && e.faellig) {
    const naechste = vorkommen(e.faellig, r, new Date(Math.max(Date.now(), new Date(e.faellig).getTime() + 60000)), new Date(Date.now() + 800 * 864e5), 1)[0];
    if (naechste) { e.faellig = naechste.toISOString(); return `Erledigt ✓ · nächstes Mal ${tagText(e.faellig)}`; }
  }
  e.status = e.status === 'erledigt' ? 'offen' : 'erledigt';
  return e.status === 'erledigt' ? 'Erledigt ✓' : null;
}

function heuteAnsicht() {
  const aufgaben = gefiltert('aufgabe').filter((e) => e.status !== 'erledigt' && (ueberfaellig(e) || istHeute(e.faellig) || (!e.faellig && e.prioritaet >= 3)))
    .sort((a, b) => (a.faellig || '9').localeCompare(b.faellig || '9'));
  const termine = terminVorkommen(heuteStart(), new Date(heuteStart().getTime() + 2 * 864e5));
  const ideen = gefiltert('idee').filter((e) => e.status !== 'archiv').sort((a, b) => b.erstellt - a.erstellt).slice(0, 5);
  const panel = (t, unter, inhalt) => `<div class="panel"><div class="panel-titel"><span>${t}</span><small>${unter}</small></div>${inhalt}</div>`;
  return `<div class="kommando">
    <div class="spalte">
      ${berichtHinweis()}${klausurKarten()}${heutePanel()}
      ${panel('Termine', 'heute & morgen', termine.length ? `<div class="liste">${termine.map((v) => terminZeile(v.e, v.wann)).join('')}</div>` : '<div class="leer">Keine Termine. Sag: „Phoenix, trag mir … ein“.</div>')}
      ${panel('Zu erledigen', aufgaben.length ? aufgaben.length + ' offen' : 'alles klar', aufgaben.length ? `<div class="liste">${aufgaben.map(aufgabeZeile).join('')}</div>` : '<div class="leer">Nichts fällig.</div>')}
    </div>
    <div class="spalte mitte-spalte">${galaxieFeld()}</div>
    <div class="spalte">
      ${panel('Neueste Ideen', ideen.length + ' neu', ideen.length ? `<div class="karten">${ideen.map(karte).join('')}</div>` : '<div class="leer">Sag einfach: „Phoenix, ich hab eine Idee: …“</div>')}
    </div>
  </div>`;
}
function ideenAnsicht() {
  const l = gefiltert('idee').filter((e) => e.status !== 'archiv').sort((a, b) => b.erstellt - a.erstellt);
  return l.length ? `<div class="karten">${l.map(karte).join('')}</div>` : '<div class="leer">Keine Ideen gefunden.</div>';
}
function aufgabenAnsicht() {
  const l = gefiltert('aufgabe');
  const offen = l.filter((e) => e.status !== 'erledigt');
  const gruppen = [
    ['Überfällig', offen.filter(ueberfaellig)],
    ['Heute', offen.filter((e) => istHeute(e.faellig))],
    ['Demnächst', offen.filter((e) => e.faellig && !ueberfaellig(e) && !istHeute(e.faellig))],
    ['Ohne Datum', offen.filter((e) => !e.faellig)],
  ];
  const sort = (a, b) => (b.prioritaet || 1) - (a.prioritaet || 1) || (a.faellig || '').localeCompare(b.faellig || '');
  const erledigt = l.filter((e) => e.status === 'erledigt').sort((a, b) => b.geaendert - a.geaendert).slice(0, 15);
  return gruppen.filter(([, g]) => g.length).map(([t, g]) => abschnitt(t, g.length) + liste(g.sort(sort).map(aufgabeZeile))).join('')
    + (offen.length ? '' : '<div class="leer" style="margin-top:12px">Keine offenen Aufgaben.</div>')
    + (erledigt.length ? abschnitt('Erledigt') + liste(erledigt.map(aufgabeZeile)) : '');
}
function termineAnsicht() {
  const kommend = terminVorkommen(heuteStart(), new Date(heuteStart().getTime() + 42 * 864e5));
  const tage = new Map();
  for (const v of kommend) { const k = tagText(v.wann.toISOString(), false); if (!tage.has(k)) tage.set(k, []); tage.get(k).push(v); }
  const serien = gefiltert('termin').filter((e) => regel(e));
  const ohne = gefiltert('termin').filter((e) => !e.beginn);
  const vorbei = gefiltert('termin').filter((e) => e.beginn && !regel(e) && new Date(e.beginn) < heuteStart()).sort((a, b) => b.beginn.localeCompare(a.beginn)).slice(0, 10);
  return (serien.length ? abschnitt('Serientermine', serien.length) + liste(serien.map((e) => terminZeile(e, vorkommen(e.beginn, regel(e), new Date(), new Date(Date.now() + 400 * 864e5), 1)[0]))) : '')
    + ([...tage].map(([t, g]) => abschnitt(t) + liste(g.map((v) => terminZeile(v.e, v.wann)))).join('') || '<div class="leer">Keine Termine in den nächsten sechs Wochen.</div>')
    + (ohne.length ? abschnitt('Ohne Datum') + liste(ohne.map((e) => terminZeile(e))) : '')
    + (vorbei.length ? abschnitt('Vergangen') + liste(vorbei.map((e) => terminZeile(e))) : '')
    + '<p style="color:var(--text-2);font-size:13px;margin-top:16px">Tipp: Schreib einfach „Training jeden Dienstag 19 Uhr“ – Zeit und Wiederholung werden erkannt. Termine, die du Phoenix sagst, landen zusätzlich in Google Kalender.</p>';
}
function notizenAnsicht() {
  const l = gefiltert('notiz').sort((a, b) => b.geaendert - a.geaendert);
  return l.length ? `<div class="karten">${l.map(karte).join('')}</div>` : '<div class="leer">Keine Notizen.</div>';
}
function allesAnsicht() {
  const l = gefiltert().sort((a, b) => b.geaendert - a.geaendert);
  return l.length ? liste(l.map((e) => e.typ === 'aufgabe' ? aufgabeZeile(e) : e.typ === 'termin' ? terminZeile(e) : `<div class="zeile" data-id="${e.id}" style="--farbe:${(BEREICHE[e.bereich] || BEREICHE.sonstiges).farbe}"><span class="streifen"></span><div class="mitte"><b>${esc(e.titel)}</b><small>${TYPEN[e.typ]} · ${(BEREICHE[e.bereich] || BEREICHE.sonstiges).name}${e.text ? ' · ' + esc(e.text.slice(0, 60)) : ''}</small></div></div>`)) : '<div class="leer">Nichts gefunden.</div>';
}

/* ================= Details bearbeiten ================= */

function ausbauHtml(md) {
  // Kleines Markdown: Überschriften, Listen, fett
  const zeilen = esc(md).split('\n');
  let html = '', liste = null;
  for (const z of zeilen) {
    const fett = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    let m;
    if ((m = z.match(/^#{1,4}\s+(.*)/))) { if (liste) { html += `</${liste}>`; liste = null; } html += `<h4>${fett(m[1])}</h4>`; }
    else if ((m = z.match(/^\s*[-*•]\s+(.*)/))) { if (liste !== 'ul') { if (liste) html += `</${liste}>`; html += '<ul>'; liste = 'ul'; } html += `<li>${fett(m[1])}</li>`; }
    else if ((m = z.match(/^\s*\d+[.)]\s+(.*)/))) { if (liste !== 'ol') { if (liste) html += `</${liste}>`; html += '<ol>'; liste = 'ol'; } html += `<li>${fett(m[1])}</li>`; }
    else { if (liste) { html += `</${liste}>`; liste = null; } if (z.trim()) html += `<p>${fett(z)}</p>`; }
  }
  return html + (liste ? `</${liste}>` : '');
}

const lokal = (iso) => { if (!iso) return ''; const d = new Date(iso); const p = (n) => String(n).padStart(2, '0'); return iso.length <= 10 ? `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T00:00` : `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

function details(id) {
  const e = structuredClone(zst.eintraege.get(id)); if (!e) return;
  const e0 = structuredClone(e); // Stand beim Öffnen: gespeichert werden nur die Felder, die du wirklich änderst
  const box = $('#blatt-box');
  const lernAufg = e.typ === 'termin' && istPruefung(e.titel) ? lernaufgaben(e.id) : null;
  box.innerHTML = `<div class="blatt-kopf"><button data-a="zu">Schließen</button><b>${TYPEN[e.typ]}</b><button data-a="sichern">Fertig</button></div>
    <label class="feld">Titel<input id="d-titel" value="${esc(e.titel)}"></label>
    <label class="feld">Text<textarea id="d-text">${esc(e.text || '')}</textarea></label>
    ${e.ausbau ? `<div class="ausbau"><h3>Ausgebaut von Phoenix</h3>${ausbauHtml(e.ausbau)}</div>` : ''}
    ${e.typ === 'idee' && !e.ausbau ? `<div class="tipp">Tipp: Sag „Phoenix, bau die Idee ${esc(e.titel.slice(0, 40))} aus“ – dann schreibt er erste Schritte, Vor- und Nachteile oder einen Plan dazu.</div>` : ''}
    <div class="feld">Bereich<div class="bereiche" id="d-bereich">${Object.entries(BEREICHE).map(([k, b]) => `<button data-b="${k}" class="${e.bereich === k ? 'an' : ''}"><i style="background:${b.farbe}"></i>${b.name}</button>`).join('')}</div></div>
    <div class="zweier">
      <label class="feld">Art<select id="d-typ">${Object.entries(TYPEN).map(([k, n]) => `<option value="${k}" ${k === e.typ ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${e.typ === 'aufgabe' ? `<label class="feld">Priorität<select id="d-prio">${[[1, 'Normal'], [2, 'Wichtig'], [3, 'Sehr wichtig']].map(([v, n]) => `<option value="${v}" ${(e.prioritaet || 1) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : '<span></span>'}
    </div>
    ${e.typ === 'aufgabe' ? `<label class="feld">Fällig<input id="d-faellig" type="datetime-local" value="${lokal(e.faellig)}"></label>` : ''}
    ${e.typ === 'termin' ? `<div class="zweier"><label class="feld">Beginn<input id="d-beginn" type="datetime-local" value="${lokal(e.beginn)}"></label><label class="feld">Ort<input id="d-ort" value="${esc(e.ort || '')}"></label></div>` : ''}
    ${e.typ === 'termin' || e.typ === 'aufgabe' ? `<label class="feld">Wiederholung (in Worten, leer = keine)<input id="d-wdh" placeholder="z. B. jeden Dienstag, werktags, alle 2 Wochen, monatlich" value="${esc(regel(e) ? wiederholungText(regel(e), e.beginn || e.faellig).replace(' · unbefristet', '') : '')}"></label>` : ''}
    <label class="feld">Stichworte (mit Komma)<input id="d-tags" value="${esc((e.stichworte || []).join(', '))}"></label>
    <div class="knoepfe">
      ${e.typ === 'aufgabe' ? `<button class="btn haupt" data-a="erledigt">${e.status === 'erledigt' ? 'Wieder öffnen' : 'Erledigt'}</button>` : ''}
      ${lernAufg ? (lernAufg.length ? `<span class="meta" style="margin:0">Lernplan: ${lernAufg.filter((x) => x.status === 'erledigt').length} von ${lernAufg.length} erledigt</span>` : '<button class="btn haupt" data-a="lernplan">Lernplan anlegen</button>') : ''}
      ${e.typ === 'idee' ? `<button class="btn" data-a="archiv">${e.status === 'archiv' ? 'Aus Archiv holen' : 'Archivieren'}</button><button class="btn" data-a="zuAufgabe">Als Aufgabe</button>` : ''}
      <button class="btn gefahr" data-a="loeschen">Löschen</button>
    </div>
    <p class="meta">${e.quelle === 'phoenix' ? 'Von Phoenix notiert · ' : ''}Erstellt ${new Date(e.erstellt).toLocaleString('de-DE')}${e.google ? ' · auch im Google Kalender' : ''}</p>`;
  $('#blatt').hidden = false;
  let bereich = e.bereich;
  $('#d-bereich').onclick = (ev) => { const b = ev.target.closest('[data-b]'); if (!b) return; bereich = b.dataset.b; box.querySelectorAll('#d-bereich button').forEach((x) => x.classList.toggle('an', x === b)); };
  const uebernehmen = () => {
    e.titel = $('#d-titel').value.trim() || e.titel; e.text = $('#d-text').value; e.bereich = bereich; e.typ = $('#d-typ').value;
    e.stichworte = $('#d-tags').value.split(',').map((s) => s.trim().replace(/^#/, '')).filter(Boolean);
    if ($('#d-prio')) e.prioritaet = +$('#d-prio').value;
    if ($('#d-faellig')) e.faellig = $('#d-faellig').value ? new Date($('#d-faellig').value).toISOString() : null;
    if ($('#d-beginn')) e.beginn = $('#d-beginn').value ? new Date($('#d-beginn').value).toISOString() : null;
    if ($('#d-ort') && $('#d-ort').value !== $('#d-ort').defaultValue) e.ort = $('#d-ort').value;
    if ($('#d-wdh') && $('#d-wdh').value !== $('#d-wdh').defaultValue) { const w = $('#d-wdh').value.trim(); e.wiederholung = w ? (zeitErkennen(w, new Date(e.beginn || e.faellig || Date.now())).wiederholung || e.wiederholung) : null; }
  };
  // Hat sich im Formular etwas geändert? (fürs Nachfragen beim Schließen)
  const feldStand = () => JSON.stringify([$('#d-titel').value, $('#d-text').value, bereich, $('#d-typ').value, $('#d-tags').value, $('#d-prio')?.value, $('#d-faellig')?.value, $('#d-beginn')?.value, $('#d-ort')?.value, $('#d-wdh')?.value]);
  const anfang = feldStand();
  zst.detailsDirty = () => !!$('#d-titel') && feldStand() !== anfang;
  // Nur geänderte Felder in den aktuellen Stand übernehmen (Phoenix/PC könnten inzwischen etwas anderes geändert haben)
  const speichereDetails = async () => {
    const jetzt = zst.eintraege.get(e.id);
    if (!jetzt) return speichern(e);
    const neu = structuredClone(jetzt); let geaendert = false;
    for (const k of new Set([...Object.keys(e), ...Object.keys(e0)])) {
      if (k === 'geaendert' || JSON.stringify(e[k]) === JSON.stringify(e0[k])) continue;
      geaendert = true;
      if (e[k] === undefined) delete neu[k]; else neu[k] = e[k];
    }
    if (geaendert) await speichern(neu);
  };
  box.onclick = async (ev) => {
    const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'zu') { if (zst.detailsDirty() && !confirm('Änderungen verwerfen?')) return; zst.detailsDirty = null; return ($('#blatt').hidden = true); }
    uebernehmen();
    let meldung = null;
    if (a === 'erledigt') meldung = abhakenWirkung(e); // Serien rücken vor, genau wie der ✓-Kreis
    if (a === 'archiv') e.status = e.status === 'archiv' ? 'offen' : 'archiv';
    if (a === 'zuAufgabe') { e.typ = 'aufgabe'; e.status = 'offen'; }
    if (a === 'loeschen') { if (!confirm(`„${e.titel}“ löschen?`)) return; zst.detailsDirty = null; $('#blatt').hidden = true; return loeschen(e.id); }
    zst.detailsDirty = null;
    $('#blatt').hidden = true;
    await speichereDetails();
    if (a === 'lernplan') await lernplanAnlegen(e.id);
    else if (meldung) hinweis(meldung);
  };
}
$('.blatt-hinter').onclick = () => {
  if (zst.detailsDirty?.() && !confirm('Änderungen verwerfen?')) return;
  zst.detailsDirty = null; $('#blatt').hidden = true;
};

/* ================= Eingaben ================= */

// Was gerade im Text erkannt wird (live beim Tippen)
let erkannt = null, datumManuell = false, keineZeit = false;
function erkennungZeigen() {
  const text = $('#neu-text').value.trim();
  if (!text) keineZeit = false;
  const roh = text ? zeitErkennen(text) : null;
  const box = $('#erkannt');
  if (!roh || (!roh.datum && !roh.wiederholung)) { erkannt = null; box.hidden = true; if (!datumManuell) $('#neu-datum').value = ''; return; }
  // "Nicht als Termin": der Text bleibt genau so, wie er getippt wurde
  if (keineZeit) {
    erkannt = null;
    box.innerHTML = '<button class="chip-nicht" data-zeit-wieder>↺ Zeit wieder erkennen</button>'; box.hidden = false;
    if (!datumManuell) $('#neu-datum').value = '';
    return;
  }
  erkannt = roh;
  const typ = zielTyp();
  if (!datumManuell && erkannt.datum) $('#neu-datum').value = lokal(erkannt.datum.toISOString());
  const d = erkannt.datum;
  box.innerHTML = `<span class="erkannt-ic">${I.termin}</span>`
    + (d ? `<b>${d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}${erkannt.mitZeit ? ', ' + zeitVon(d) : ''}</b>` : '')
    + (erkannt.wiederholung ? `<span class="serie">↻ ${esc(wiederholungText(erkannt.wiederholung, d?.toISOString()))}</span>` : '')
    + `<span class="als">→ ${TYPEN[typ]}${erkannt.rest ? ` „${esc(erkannt.rest.slice(0, 40))}“` : ''}</span>`
    + '<button class="chip-nicht" data-nicht-termin>Nicht als Termin</button>';
  box.hidden = false;
}
// Idee/Notiz mit Uhrzeit oder Serie wird automatisch ein Termin
const zielTyp = () => (zst.neuTyp === 'idee' || zst.neuTyp === 'notiz') && erkannt && (erkannt.mitZeit || erkannt.wiederholung) ? 'termin' : zst.neuTyp;
$('#neu-text').addEventListener('input', erkennungZeigen);
$('#neu-datum').addEventListener('input', () => { datumManuell = !!$('#neu-datum').value; });

async function hinzufuegen() {
  const roh = $('#neu-text').value.trim();
  if (!roh) return;
  if (!zst.uid) return hinweis('Bitte zuerst anmelden (gleiches Konto wie Heft).');
  erkennungZeigen();
  const typ = zielTyp();
  const text = erkannt?.rest || roh;
  const datum = $('#neu-datum').value ? new Date($('#neu-datum').value).toISOString() : null;
  const [titel, ...rest] = text.split(/\s+[–-]\s+|:\s+/);
  const e = {
    id: crypto.randomUUID(), typ, titel: rest.length && titel.length < 70 ? titel : text.slice(0, 120), text: rest.length && titel.length < 70 ? rest.join(': ') : (text.length > 120 ? text : ''),
    bereich: zst.bereich !== 'alle' ? zst.bereich : bereichRaten(roh), stichworte: [], status: 'offen', prioritaet: 1, quelle: 'app', erstellt: Date.now(),
  };
  if (typ === 'aufgabe') e.faellig = datum;
  if (typ === 'termin') e.beginn = datum;
  if ((typ === 'termin' || typ === 'aufgabe') && erkannt?.wiederholung) e.wiederholung = erkannt.wiederholung;
  if (typ === 'termin' && erkannt && erkannt.datum && !erkannt.mitZeit && !datumManuell) e.ganztags = true;
  $('#neu-text').value = ''; $('#neu-datum').value = ''; datumManuell = false; erkennungZeigen();
  await speichern(e);
  if (e.typ === 'termin' && e.beginn && istPruefung(e.titel) && tageBis(new Date(e.beginn), heuteStart()) >= 0)
    return hinweis(`Klausur eingetragen · ${tagText(e.beginn)}`, 9000, { text: 'Lernplan anlegen', fn: () => lernplanAnlegen(e.id) });
  hinweis(`${TYPEN[e.typ]} gespeichert · ${BEREICHE[e.bereich].name}${e.wiederholung ? ' · ↻ ' + wiederholungText(e.wiederholung, e.beginn || e.faellig) : ''}`);
}
$('#hinzu').onclick = hinzufuegen;
wochenplanEinrichten({ zst, speichern, hinweis, $, esc, zeichnen });
berichtEinrichten({ zst, speichern, hinweis, $, esc, zeichnen });
mitteilungenEinrichten({
  zst, speichern, hinweis, $, esc, client: () => client,
  terminListe: (von, bis) => terminVorkommen(von, bis, true).map(({ e, wann }) => ({ e, wann, ganztags: !!e.ganztags || (e.beginn || '').length <= 10 })),
  aufgabenListe: (von, bis) => [...zst.eintraege.values()].filter((e) => e.typ === 'aufgabe' && e.status !== 'erledigt' && e.faellig)
    .flatMap((e) => vorkommen(e.faellig, regel(e), von, bis).map((wann) => ({ e, wann, nurTag: e.faellig.length <= 10 || (wann.getHours() === 0 && wann.getMinutes() === 0) }))),
  planListe: (n) => planTage(n),
});
$('#glocke').onclick = () => { $('#blatt').hidden = false; mitteilungenEinstellungen($('#blatt-box'), () => ($('#blatt').hidden = true)); };
$('#neu-text').onkeydown = (e) => { if (e.key === 'Enter') hinzufuegen(); };

// Diktieren: Mikrofon wählbar, am PC über Phoenix, sonst Browser (diktat.js)
diktatEinrichten({ feld: $('#neu-text'), mikro: $('#mikro'), melden: hinweis });
$('#mikro-einst').onclick = async () => {
  $('#blatt').hidden = false;
  const aufraeumen = await diktatEinstellungen($('#blatt-box'), () => ($('#blatt').hidden = true));
  $('#blatt').addEventListener('click', function weg(ev) { if (ev.target.closest('.blatt-hinter')) { aufraeumen?.(); this.removeEventListener('click', weg); } });
};

document.addEventListener('click', async (ev) => {
  if (zst.ansicht === 'heute' && ev.target.closest('[data-check]')) return wochenCheck();
  if (ev.target.closest('[data-nicht-termin]')) { keineZeit = true; return erkennungZeigen(); }
  if (ev.target.closest('[data-zeit-wieder]')) { keineZeit = false; return erkennungZeigen(); }
  const lp = ev.target.closest('[data-lernplan]'); if (lp) return lernplanAnlegen(lp.dataset.lernplan);
  if (ev.target.closest('[data-mehr]')) return mehrOeffnen();
  if (ev.target.closest('[data-konto]')) { $('#blatt').hidden = true; return kontoKlick(); }
  if (ev.target.closest('[data-planlink]')) { zst.ansicht = 'plan'; localStorage.setItem('org.ansicht', 'plan'); zeichnen(); scrollTo(0, 0); return; }
  const an = ev.target.closest('[data-ansicht]'); if (an) { zst.ansicht = an.dataset.ansicht; localStorage.setItem('org.ansicht', zst.ansicht); if (TYPEN[zst.ansicht]) zst.neuTyp = zst.ansicht; if (an.closest('.mehr')) $('#blatt').hidden = true; zeichnen(); scrollTo(0, 0); return; }
  const be = ev.target.closest('#filter [data-bereich], #navi [data-bereich], .mehr [data-bereich]'); if (be) { zst.bereich = zst.bereich === be.dataset.bereich ? 'alle' : be.dataset.bereich; zeichnen(); if (be.closest('.mehr')) mehrOeffnen(); return; }
  const ty = ev.target.closest('[data-typ]'); if (ty) { zst.neuTyp = ty.dataset.typ; zeichnen(); $('#neu-text').focus(); return; }
  const ha = ev.target.closest('[data-haken]');
  if (ha) {
    const e = structuredClone(zst.eintraege.get(ha.dataset.haken));
    const meldung = abhakenWirkung(e); // Serien rücken zum nächsten Termin vor, statt zu verschwinden
    await speichern(e); if (meldung) hinweis(meldung); return;
  }
  const k = ev.target.closest('#inhalt [data-id]'); if (k) details(k.dataset.id);
});
// Suche: erst kurz nach dem letzten Tastendruck neu zeichnen
let sucheTimer = 0;
$('#suche').oninput = (e) => { zst.suche = e.target.value; clearTimeout(sucheTimer); sucheTimer = setTimeout(zeichnen, 180); };

/* ================= Mehr (Handy) ================= */

function mehrOeffnen() {
  const box = $('#blatt-box');
  box.innerHTML = `<div class="blatt-kopf"><button data-a="zu">Schließen</button><b>Mehr</b><span></span></div>
    <div class="mehr">
      ${MEHR.map((k) => `<button class="mehr-eintrag ${k === zst.ansicht ? 'an' : ''}" data-ansicht="${k}">${ANSICHTEN[k][1]}${ANSICHTEN[k][0]}</button>`).join('')}
      <div class="feld" style="margin-top:18px">Bereiche</div>
      <div class="filter"><button data-bereich="alle" class="${zst.bereich === 'alle' ? 'an' : ''}">Alle</button>${Object.entries(BEREICHE).map(([k, b]) => `<button data-bereich="${k}" class="${zst.bereich === k ? 'an' : ''}"><i style="background:${b.farbe}"></i>${b.name}</button>`).join('')}</div>
      <div class="feld" style="margin-top:18px">Konto</div>
      <button class="mehr-eintrag" data-konto><i class="konto-punkt ${zst.uid ? '' : 'aus'}"></i>${zst.uid ? `${esc(zst.email)} · Abmelden` : 'Nicht angemeldet'}</button>
    </div>`;
  box.onclick = (ev) => { if (ev.target.closest('[data-a="zu"]')) $('#blatt').hidden = true; };
  box.onchange = null;
  $('#blatt').hidden = false;
}

/* ================= Anmeldung (gleiches Konto wie Heft) ================= */

function anmeldeFormular() {
  return `<div class="anmelden"><h2>Anmelden</h2><p>Mit demselben Konto wie in Heft. Danach siehst du hier alles, was du Phoenix sagst.</p>
    <label class="feld">E-Mail<input id="a-mail" type="email" autocomplete="username"></label>
    <label class="feld">Passwort<input id="a-pw" type="password" autocomplete="current-password"></label>
    <p id="a-fehler" style="color:#ff6b6b" hidden></p>
    <div class="knoepfe"><button class="btn haupt" id="a-los">Anmelden</button></div></div>`;
}
function anmeldenVerdrahten() {
  $('#a-los').onclick = async () => {
    const { error } = await client.auth.signInWithPassword({ email: $('#a-mail').value.trim(), password: $('#a-pw').value });
    if (error) { $('#a-fehler').textContent = /invalid/i.test(error.message) ? 'E-Mail oder Passwort stimmt nicht.' : error.message; $('#a-fehler').hidden = false; }
  };
}
async function kontoKlick() {
  if (!zst.uid) { zst.eintraege.clear(); return zeichnen(); }
  if (confirm('Abmelden? Deine Einträge bleiben in der Cloud.')) { await client.auth.signOut(); zst.eintraege.clear(); localStorage.removeItem('org.cache'); zeichnen(); }
}
$('#konto').onclick = kontoKlick;

/* ================= Start ================= */

$('#lupe').innerHTML = I.lupe; $('#mikro').innerHTML = I.mikro; $('#hinzu').innerHTML = I.plus; $('.logo').innerHTML = I.logo;
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
start();
