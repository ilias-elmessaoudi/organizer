// Lernplan aus Klausurterminen: reine Datumslogik ohne DOM (mit node testbar).
// Aus einem Klausurtermin entstehen normale Aufgaben (typ "aufgabe") mit festen IDs lern-<Klausur-ID>-<Nr>,
// damit nichts doppelt entsteht – auch nicht von zwei Geräten aus.

export const PRUEFUNG = /klassenarbeit|klausur|\btest\b|prüfung|lzk|lernzielkontrolle|arbeit schreiben/i;
export const istPruefung = (titel) => PRUEFUNG.test(titel || '');

// Wiederholen mit wachsendem Abstand, rückwärts vom Klausurtag gezählt
const SCHRITTE = [
  { n: 1, vor: 7, text: 'Stoff sammeln: Was kommt dran? Unterlagen ins Heft' },
  { n: 2, vor: 5, text: 'Zusammenfassung schreiben (1 Seite)' },
  { n: 3, vor: 3, text: 'Aufgaben selbst lösen, Lücken notieren' },
  { n: 4, vor: 2, text: 'Probeklausur unter Zeit' },
  { n: 5, vor: 1, text: 'Lücken schließen, früh schlafen' },
  { n: 6, vor: 0, text: '15 Minuten Kurzabfrage', stunde: 7 },
];

export const lernId = (pruefId, n) => `lern-${pruefId}-${n}`;
// Kalendertage von "von" bis "ziel" (Sommerzeit-sicher)
export const tageBis = (ziel, von) => Math.round((Date.UTC(ziel.getFullYear(), ziel.getMonth(), ziel.getDate()) - Date.UTC(von.getFullYear(), von.getMonth(), von.getDate())) / 864e5);
const tagAnfang = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// "Mathe Klausur" -> "Mathe"
export function klausurFach(titel) {
  const fach = String(titel || '').replace(/\b(klausur|klassenarbeit|test)\b/gi, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s,.:–-]+|[\s,.:–-]+$/g, '').trim();
  return fach || String(titel || '').trim() || 'Klausur';
}

export function schrittTag(n, pruefung) {
  const s = SCHRITTE.find((x) => x.n === n);
  return new Date(pruefung.getFullYear(), pruefung.getMonth(), pruefung.getDate() - s.vor, s.stunde || 0, 0, 0, 0);
}

// Welche Schritte passen noch? Liegt die Klausur näher als 7 Tage, werden es weniger (mindestens die letzten drei, solange noch ein Tag bleibt).
export function lernschritte(pruefung, heute) {
  const rest = tageBis(pruefung, heute);
  if (rest < 0) return [];
  let schritte = SCHRITTE.filter((s) => s.vor <= rest);
  if (rest >= 1 && schritte.length < 3) schritte = SCHRITTE.slice(-3);
  const h0 = tagAnfang(heute);
  return schritte.map((s) => { let d = schrittTag(s.n, pruefung); if (d < h0) d = h0; return { n: s.n, text: s.text, datum: d }; });
}

// Neue Aufgaben für einen Klausurtermin – schon vorhandene IDs werden übersprungen
export function neueLernaufgaben(pruefung, vorhandeneIds, heute) {
  if (!pruefung?.beginn) return [];
  const fach = klausurFach(pruefung.titel);
  return lernschritte(new Date(pruefung.beginn), heute)
    .filter((s) => !vorhandeneIds.has(lernId(pruefung.id, s.n)))
    .map((s) => ({
      id: lernId(pruefung.id, s.n), typ: 'aufgabe', titel: `${fach}: ${s.text}`, text: '', bereich: pruefung.bereich || 'sonstiges',
      stichworte: [], status: 'offen', prioritaet: 1, quelle: 'app', erstellt: heute.getTime(), faellig: s.datum.toISOString(), klausur: pruefung.id,
    }));
}

// Klausur verschoben: offene Lernaufgaben ziehen mit (erledigte bleiben). Gibt nur geänderte Kopien zurück.
export function verschobeneLernaufgaben(aufgaben, neuerTag, heute) {
  const h0 = tagAnfang(heute), aus = [];
  for (const a of aufgaben) {
    if (a.status === 'erledigt') continue;
    const m = /-(\d+)$/.exec(a.id || '');
    if (!m || !SCHRITTE.some((s) => s.n === +m[1])) continue;
    let d = schrittTag(+m[1], neuerTag); if (d < h0) d = h0;
    const f = d.toISOString();
    if (f !== a.faellig) aus.push({ ...a, faellig: f });
  }
  return aus;
}
