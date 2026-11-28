// Nachrücken im Tagesplan – Wunsch Ilias, Wochen-Check 21.11.2026:
// „Wenn ich was am Kalender ändere – später mit der Arbeit angefangen, Urlaub, oder ich schiebe was zwischen –,
//  soll sich der Rest des Tages von selbst anpassen.“
//
// Reine Logik ohne DOM (mit node testbar: node --test test/). Phoenix rechnet in
// jarvis-os/kern/integrationen/wochenplan.py (_nachruecken) genau dasselbe – bei Änderungen hier dort mitziehen;
// jarvis-os/werkzeuge/pruefen/wochenplan_nachruecken.py vergleicht beide an vielen Zufallstagen.
//
// Regeln:
// 1. Wird ein Block später/länger oder neu dazwischengeschoben, rücken die folgenden nicht festen Blöcke um die
//    Differenz nach – bis zum nächsten festen Block. Feste Blöcke bleiben stehen; was davor nicht mehr passt,
//    springt dahinter.
// 2. Passt es nicht: erst Lücken nutzen, dann optionale Blöcke kürzen/streichen, dann Puffer/Freizeit.
//    Was dann vor dem Schlafen keinen Platz mehr hat, fällt heraus (→ an einem anderen Tag anbieten).
//    Der Schlafblock ist fest und wird nie verschoben.
// 3. Wird ein Block kürzer oder gelöscht, bleibt die Lücke frei – außer mit { aufruecken: true }.
// Fahrten direkt vor/nach einem festen Block gehören zu ihm (Fahrt zum Volleyball bleibt vor dem Volleyball).
// Fahrten und Aufstehen springen nie hinter einen festen Block; passt so etwas nicht, wird die Überschneidung gemeldet.

export const FREIRAUM = new Set(['puffer', 'frei', 'zocken']); // „Puffer/Freizeit“: wird nach den optionalen gekürzt
const BLEIBT = new Set(['fahrt', 'morgen']);
const KLEBT = 10; // Minuten Abstand, bis zu dem eine Fahrt zu einem festen Block gehört
export const MIN = 15; // kürzer als das lohnt sich ein Block nicht mehr
const TAG = 1440;

const dauer = (x) => x.bis - x.von;
const entfernen = (liste, x) => { const i = liste.indexOf(x); if (i >= 0) liste.splice(i, 1); };

/**
 * Passt den Tag an, nachdem `neu` geändert oder eingefügt wurde (ändert `liste` direkt).
 * @param liste  alle Blöcke des Tages; `neu` steht schon mit der neuen Zeit darin
 * @param neu    der geänderte/neue Block – oder null, wenn ein Block gelöscht wurde
 * @param alt    {von, bis} vor der Änderung – null bei einem neuen Block; beim Löschen der gelöschte Block
 * @returns { verschoben, gekuerzt, gestrichen, ohnePlatz, ueberschneidung } – ohnePlatz: an einem anderen Tag anbieten
 */
export function nachruecken(liste, neu, alt = null, { aufruecken = false } = {}) {
  const bericht = { verschoben: [], gekuerzt: [], gestrichen: [], ohnePlatz: [], ueberschneidung: [] };
  if (!neu && !(alt && aufruecken)) return bericht;
  const vorher = new Map(liste.map((x) => [x, x.von]));

  // Anker: der geänderte Block, alle festen und die Fahrten, die an einem festen Block hängen
  const fixe = liste.filter((x) => x !== neu && x.fest);
  const klebt = (x) => x.kat === 'fahrt' && fixe.some((a) => (a.von - x.bis >= 0 && a.von - x.bis <= KLEBT) || (x.von - a.bis >= 0 && x.von - a.bis <= KLEBT));
  const anker = liste.filter((x) => x === neu || x.fest || klebt(x));
  const beweglich = liste.filter((x) => !anker.includes(x));
  const betroffen = new Set();
  const naechsterAnker = (p) => Math.min(TAG, ...anker.filter((a) => a !== neu && a.von >= p).map((a) => a.von));

  if (neu) {
    // Freizeit/Puffer, in den etwas hineingeschoben wird, wird geteilt – der Rest danach bleibt frei
    for (const y of [...beweglich]) {
      if (!FREIRAUM.has(y.kat) || !(y.von < neu.von && y.bis > neu.bis)) continue;
      let id = y.id + '-b';
      while (liste.some((z) => z.id === id)) id += 'b';
      const rest = { ...y, id, von: neu.bis };
      y.bis = neu.von;
      if (dauer(rest) >= MIN) { liste.push(rest); beweglich.push(rest); vorher.set(rest, rest.von); }
      if (dauer(y) < MIN) { entfernen(liste, y); entfernen(beweglich, y); bericht.gestrichen.push(y); }
    }
    for (const y of beweglich) if (y.von < neu.bis && y.bis > neu.von) betroffen.add(y);
  }

  // Regel 1 und 3: um die Differenz nachrücken (später/länger) oder auf Wunsch die Lücke schließen
  let p = null, delta = 0;
  if (neu && alt && neu.bis > alt.bis) { p = alt.bis; delta = neu.bis - alt.bis; }
  else if (aufruecken) {
    p = neu ? neu.bis : alt.von;
    const grenze = naechsterAnker(p);
    const erste = beweglich.filter((y) => y.von >= p && y.von < grenze).sort((a, b) => a.von - b.von)[0];
    if (erste) delta = p - erste.von;
  }
  if (delta) {
    const grenze = naechsterAnker(p);
    for (const y of beweglich) {
      if (y.von < p || y.von >= grenze) continue;
      y.von += delta; y.bis += delta; betroffen.add(y);
    }
  }

  // Abschnitte zwischen den Ankern; jeder bewegliche Block gehört zu dem Abschnitt, in dem er vorher begann
  // (was nachrückt, bleibt also vor dem nächsten festen Block, solange es dort Platz hat)
  const ank = [...anker].sort((a, b) => a.von - b.von || a.bis - b.bis);
  const abschnitte = [];
  let cur = 0;
  for (const a of ank) { abschnitte.push({ s: cur, e: Math.max(cur, a.von), vor: a }); cur = Math.max(cur, a.bis); }
  abschnitte.push({ s: cur, e: Math.max(cur, TAG), vor: null });
  const zuordnung = new Map(abschnitte.map((ab) => [ab, []]));
  for (const y of beweglich) zuordnung.get(abschnitte.find((ab) => vorher.get(y) < ab.e) || abschnitte[abschnitte.length - 1]).push(y);

  let springer = [];
  for (const ab of abschnitte) {
    const eigene = zuordnung.get(ab).sort((a, b) => a.von - b.von);
    if (!springer.length && !eigene.some((y) => betroffen.has(y))) continue; // unberührt: bleibt genau so
    const bl = [...springer, ...eigene];
    springer = [];
    // Kein Block landet früher als vorher (außer beim Aufrücken) und keiner vor dem Abschnittsanfang
    const unten = new Map(bl.map((y) => [y, Math.max(ab.s, Math.min(vorher.get(y), y.von))]));
    const ende = () => bl.reduce((t, y) => Math.max(unten.get(y), t) + dauer(y), ab.s); // frühestmögliches Ende
    // Regel 2: erst optionale Blöcke, dann Puffer/Freizeit kürzen – jeweils vom Ende her und nur, wenn es etwas bringt
    for (const stufe of [(y) => y.optional, (y) => !y.optional && FREIRAUM.has(y.kat)]) {
      for (let k = bl.length - 1; k >= 0; k--) {
        const ueber = ende() - ab.e;
        if (ueber <= 0) break;
        const y = bl[k];
        if (!stufe(y)) continue;
        const d = dauer(y);
        y.bis = y.von + Math.max(0, d - ueber);
        const gewinn = ueber - (ende() - ab.e);
        if (gewinn <= 0) { y.bis = y.von + d; continue; }
        if (d - gewinn >= MIN) { y.bis = y.von + d - gewinn; bericht.gekuerzt.push(y); }
        else { bl.splice(k, 1); entfernen(liste, y); bericht.gestrichen.push(y); }
      }
    }
    // Was immer noch nicht passt, springt hinter den nächsten festen Block (Fahrten und Aufstehen nie)
    for (let k = bl.length - 1; k >= 0; k--) {
      const ueber = ende() - ab.e;
      if (ueber <= 0) break;
      const y = bl[k];
      if (BLEIBT.has(y.kat)) continue;
      bl.splice(k, 1);
      if (ende() - ab.e < ueber) springer.unshift(y); else bl.splice(k, 0, y);
    }
    // Hinlegen: nicht früher als gewünscht; reicht der Platz, so wenig wie nötig nach vorn, bis alles vor den Anker passt
    let t = ab.s;
    if (ende() <= ab.e) {
      for (const y of bl) { const d = dauer(y); y.von = Math.max(y.von, t); y.bis = y.von + d; t = y.bis; }
      let g = ab.e;
      for (let k = bl.length - 1; k >= 0; k--) {
        const y = bl[k], d = dauer(y);
        if (y.bis > g) { y.bis = g; y.von = g - d; }
        g = y.von;
      }
    } else {
      for (const y of bl) { const d = dauer(y); y.von = Math.max(unten.get(y), t); y.bis = y.von + d; t = y.bis; }
    }
    // Nach Mitternacht gibt es nichts: was hinausragt, wird gekürzt oder fällt weg
    for (const y of [...bl]) {
      if (y.bis <= TAG) continue;
      y.bis = TAG;
      if (dauer(y) < MIN) { bl.splice(bl.indexOf(y), 1); entfernen(liste, y); bericht.gestrichen.push(y); } else bericht.gekuerzt.push(y);
    }
    if (ab.vor) for (const y of bl) if (y.bis > ab.e) bericht.ueberschneidung.push({ titel: y.titel, mit: ab.vor.titel });
  }
  // Kein Platz mehr vor dem Schlafen (bzw. Mitternacht): raus aus dem Tag, woanders anbieten
  for (const y of springer) { entfernen(liste, y); bericht.ohnePlatz.push(y); }
  if (neu) for (const a of anker) if (a !== neu && a.von < neu.bis && a.bis > neu.von) bericht.ueberschneidung.push({ titel: neu.titel, mit: a.titel });
  for (const y of liste) if (y !== neu && vorher.has(y) && vorher.get(y) !== y.von) bericht.verschoben.push(y);
  bericht.gekuerzt = bericht.gekuerzt.filter((y, i, a) => a.indexOf(y) === i && !bericht.gestrichen.includes(y));
  return bericht;
}

// Kurzer Satz für Hinweis (App) und Antwort (Phoenix)
const namen = (l) => l.map((x) => `„${x.titel}“`).join(', ');
export function berichtText(b) {
  const n = b.verschoben.length;
  return [
    n ? `${n} ${n === 1 ? 'Block' : 'Blöcke'} nachgerückt` : '',
    b.gekuerzt.length ? `gekürzt: ${namen(b.gekuerzt)}` : '',
    b.gestrichen.length ? `fällt weg: ${namen(b.gestrichen)}` : '',
    b.ohnePlatz.length ? `kein Platz mehr vor dem Schlafen für ${namen(b.ohnePlatz)}` : '',
    ...b.ueberschneidung.map((u) => `Achtung: „${u.titel}“ überschneidet sich mit „${u.mit}“`),
  ].filter(Boolean).join(' · ');
}
