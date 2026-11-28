// Prüfungen fürs Nachrücken im Wochenplan (Wunsch Ilias, Wochen-Check 21.11.2026).
//   cd projekte/organizer && node --test test/
// Die Beispieltage sind ausgedacht, haben aber die Form echter Arbeitstage (Arbeit fest, Fahrten, Volleyball/Training fest, Schlaf fest).
import test from 'node:test';
import assert from 'node:assert/strict';
import { nachruecken, berichtText, MIN } from '../nachruecken.js';
import { wochenplanEinrichten, tagPlan, tagArt, nachrueckenAn } from '../wochenplan.js';

const m = (s) => { const [h, mm] = s.split(':').map(Number); return h * 60 + mm; };
const hm = (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
const B = (id, von, bis, kat, extra = {}) => ({ id, von: m(von), bis: m(bis), kat, titel: id, ...extra });

const montag = () => [ // Volleyball-Tag
  B('aufstehen', '5:45', '6:20', 'morgen'), B('zug', '6:30', '8:00', 'fahrt'), B('arbeit', '8:00', '16:30', 'arbeit', { fest: true }),
  B('heimfahrt', '16:30', '18:00', 'fahrt'), B('essen', '18:00', '18:30', 'essen'), B('ankommen', '18:30', '19:30', 'frei'),
  B('fahrt-vb', '19:35', '20:00', 'fahrt'), B('volleyball', '20:00', '22:00', 'volleyball', { fest: true }),
  B('heim-vb', '22:00', '22:30', 'fahrt'), B('schlaf', '22:30', '24:00', 'schlaf', { fest: true }),
];
const dienstag = () => [ // Training + Stream
  B('aufstehen', '5:45', '6:20', 'morgen'), B('zug', '6:30', '8:00', 'fahrt'), B('arbeit', '8:00', '16:30', 'arbeit', { fest: true }),
  B('heimfahrt', '16:30', '18:00', 'fahrt'), B('essen', '18:00', '18:30', 'essen'), B('training', '18:30', '19:00', 'training', { fest: true }),
  B('stream', '19:15', '21:45', 'stream'), B('runterkommen', '21:45', '22:15', 'puffer'), B('schlaf', '22:15', '24:00', 'schlaf', { fest: true }),
];
const donnerstag = () => [ // Training + Freunde (optional)
  B('arbeit', '8:00', '16:30', 'arbeit', { fest: true }), B('heimfahrt', '16:30', '18:00', 'fahrt'), B('essen', '18:00', '18:30', 'essen'),
  B('training', '18:30', '19:00', 'training', { fest: true }), B('freunde', '19:00', '21:45', 'freunde', { optional: true }),
  B('runterkommen', '21:45', '22:15', 'puffer'), B('schlaf', '22:15', '24:00', 'schlaf', { fest: true }),
];
const lerntag = () => [
  B('arbeit', '8:00', '16:30', 'arbeit', { fest: true }), B('heimfahrt', '16:30', '18:00', 'fahrt'), B('stream', '18:00', '20:00', 'stream'),
  B('lernen', '20:00', '21:30', 'lernen'), B('puffer', '21:30', '22:00', 'puffer'), B('schlaf', '22:00', '24:00', 'schlaf', { fest: true }),
];

// Einen Block ändern wie im Bearbeiten-Fenster: alte Zeit merken, neue setzen, nachrücken
function aendern(liste, id, von, bis, opt) {
  const x = liste.find((y) => y.id === id), alt = { von: x.von, bis: x.bis };
  x.von = m(von); x.bis = m(bis);
  return nachruecken(liste, x, alt, opt);
}
const zeiten = (liste) => Object.fromEntries([...liste].sort((a, b) => a.von - b.von).map((x) => [x.id, `${hm(x.von)}-${hm(x.bis)}`]));
const ids = (l) => l.map((x) => x.id);

test('Später angefangen (Volleyball-Tag, +1 h): Heimfahrt und Essen rücken nach, Freizeit fällt weg, Volleyball und Schlaf bleiben', () => {
  const l = montag();
  const b = aendern(l, 'arbeit', '9:00', '17:30');
  assert.deepEqual(zeiten(l), {
    aufstehen: '5:45-6:20', zug: '6:30-8:00', arbeit: '9:00-17:30', heimfahrt: '17:30-19:00', essen: '19:00-19:30',
    'fahrt-vb': '19:35-20:00', volleyball: '20:00-22:00', 'heim-vb': '22:00-22:30', schlaf: '22:30-24:00',
  });
  assert.deepEqual(ids(b.verschoben), ['heimfahrt', 'essen']);
  assert.deepEqual(ids(b.gestrichen), ['ankommen']);
  assert.deepEqual(b.ohnePlatz, []);
  assert.deepEqual(b.ueberschneidung, []);
  assert.equal(berichtText(b), '2 Blöcke nachgerückt · fällt weg: „ankommen“');
});

test('Später angefangen (Trainings-Tag, +30 Min): Essen springt hinter das feste Training, Stream rückt 15 Min, Runterkommen wird kürzer', () => {
  const l = dienstag();
  const b = aendern(l, 'arbeit', '8:30', '17:00');
  assert.deepEqual(zeiten(l), {
    aufstehen: '5:45-6:20', zug: '6:30-8:00', arbeit: '8:30-17:00', heimfahrt: '17:00-18:30', training: '18:30-19:00',
    essen: '19:00-19:30', stream: '19:30-22:00', runterkommen: '22:00-22:15', schlaf: '22:15-24:00',
  });
  assert.deepEqual(ids(b.gekuerzt), ['runterkommen']);
  assert.deepEqual(b.ueberschneidung, []);
});

test('Fahrten springen nie hinter einen festen Block – die Überschneidung wird gemeldet, das Training bleibt stehen', () => {
  const l = dienstag();
  const b = aendern(l, 'arbeit', '9:00', '17:30');
  const z = zeiten(l);
  assert.equal(z.heimfahrt, '17:30-19:00');
  assert.equal(z.training, '18:30-19:00');
  assert.equal(z.essen, '19:00-19:30');
  assert.deepEqual(b.ueberschneidung, [{ titel: 'heimfahrt', mit: 'training' }]);
  assert.match(berichtText(b), /Achtung: „heimfahrt“ überschneidet sich mit „training“/);
});

test('Etwas in die Freizeit schieben: die Freizeit wird geteilt, sonst rückt nichts', () => {
  const l = montag();
  const zahnarzt = B('zahnarzt', '18:45', '19:15', 'frei', { fest: true });
  l.push(zahnarzt);
  const b = nachruecken(l, zahnarzt, null);
  const z = zeiten(l);
  assert.equal(z.ankommen, '18:30-18:45');
  assert.equal(z['ankommen-b'], '19:15-19:30');
  assert.equal(z.essen, '18:00-18:30');
  assert.deepEqual(b.verschoben, []);
});

test('Vor dem Essen etwas dazwischenschieben: Essen rückt nach, die Freizeit danach wird kürzer', () => {
  const l = montag();
  const tel = B('telefonat', '18:00', '18:30', 'frei', { fest: true });
  l.push(tel);
  const b = nachruecken(l, tel, null);
  const z = zeiten(l);
  assert.equal(z.essen, '18:30-19:00');
  assert.equal(z.ankommen, '19:00-19:35');
  assert.equal(z['fahrt-vb'], '19:35-20:00');
  assert.deepEqual(ids(b.verschoben), ['essen', 'ankommen']);
});

test('Mitten in einen Block etwas schieben: der Block springt dahinter, Puffer/Freizeit danach geben nach', () => {
  const l = [B('arbeit', '8:00', '16:30', 'arbeit', { fest: true }), B('heimfahrt', '16:30', '18:00', 'fahrt'), B('essen', '18:00', '18:30', 'essen'),
    B('business', '18:30', '19:30', 'business'), B('frei', '19:30', '21:45', 'frei'), B('puffer', '21:45', '22:15', 'puffer'), B('schlaf', '22:15', '24:00', 'schlaf', { fest: true })];
  const arzt = B('arzt', '19:00', '20:00', 'frei', { fest: true });
  l.push(arzt);
  const b = nachruecken(l, arzt, null);
  assert.deepEqual(zeiten(l), {
    arbeit: '8:00-16:30', heimfahrt: '16:30-18:00', essen: '18:00-18:30', arzt: '19:00-20:00', business: '20:00-21:00', frei: '21:00-22:15', schlaf: '22:15-24:00',
  });
  assert.deepEqual(ids(b.gestrichen), ['puffer']);
  assert.deepEqual(ids(b.gekuerzt), ['frei']);
});

test('Länger: zuerst wird der optionale Block gekürzt, der Puffer bleibt', () => {
  const l = donnerstag();
  const b = aendern(l, 'training', '18:30', '19:30');
  const z = zeiten(l);
  assert.equal(z.freunde, '19:30-21:45');
  assert.equal(z.runterkommen, '21:45-22:15');
  assert.equal(z.schlaf, '22:15-24:00');
  assert.deepEqual(ids(b.gekuerzt), ['freunde']);
});

test('Passt nicht mehr vor das Schlafen: erst Puffer weg, dann woanders anbieten – der Schlaf wird nie verschoben', () => {
  const l = lerntag();
  const b = aendern(l, 'stream', '18:00', '21:45');
  const z = zeiten(l);
  assert.equal(z.schlaf, '22:00-24:00');
  assert.equal(z.lernen, undefined);
  assert.deepEqual(ids(b.gestrichen), ['puffer']);
  assert.deepEqual(ids(b.ohnePlatz), ['lernen']);
  assert.equal(b.ohnePlatz[0].bis - b.ohnePlatz[0].von, 90, 'die Dauer bleibt fürs Nachholen erhalten');
  assert.match(berichtText(b), /kein Platz mehr vor dem Schlafen für „lernen“/);
});

test('Kürzer: die Lücke bleibt frei – mit „aufrücken“ rückt der Rest bis zum nächsten festen Block nach vorn', () => {
  const ohne = montag();
  const b1 = aendern(ohne, 'arbeit', '8:00', '15:30');
  assert.deepEqual(b1.verschoben, []);
  assert.equal(zeiten(ohne).heimfahrt, '16:30-18:00');
  const mit = montag();
  const b2 = aendern(mit, 'arbeit', '8:00', '15:30', { aufruecken: true });
  const z = zeiten(mit);
  assert.equal(z.heimfahrt, '15:30-17:00');
  assert.equal(z.essen, '17:00-17:30');
  assert.equal(z.ankommen, '17:30-18:30');
  assert.equal(z['fahrt-vb'], '19:35-20:00', 'Fahrt zum Volleyball hängt am Volleyball');
  assert.equal(b2.verschoben.length, 3);
});

test('Gelöscht: die Lücke bleibt frei – mit „aufrücken“ schließt sie sich', () => {
  const ohne = montag();
  const [essen] = ohne.splice(ohne.findIndex((x) => x.id === 'essen'), 1);
  assert.deepEqual(nachruecken(ohne, null, essen).verschoben, []);
  assert.equal(zeiten(ohne).ankommen, '18:30-19:30');
  const mit = montag();
  const [essen2] = mit.splice(mit.findIndex((x) => x.id === 'essen'), 1);
  const b = nachruecken(mit, null, essen2, { aufruecken: true });
  assert.equal(zeiten(mit).ankommen, '18:00-19:00');
  assert.deepEqual(ids(b.verschoben), ['ankommen']);
});

test('Nichts geändert: alles bleibt, kein Bericht', () => {
  const l = montag(), vorher = zeiten(l);
  const b = aendern(l, 'essen', '18:00', '18:30');
  assert.deepEqual(zeiten(l), vorher);
  assert.equal(berichtText(b), '');
});

/* ===== Viele Zufallstage: Grundregeln gelten immer ===== */

function zufall(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
const KATS = ['fahrt', 'essen', 'business', 'lernen', 'stream', 'frei', 'puffer', 'zocken', 'freunde', 'haushalt', 'training', 'volleyball', 'morgen'];
function zufallsTag(r) {
  const l = [];
  let t = 300 + Math.floor(r() * 8) * 15, n = 0;
  const schlaf = 1320 + Math.floor(r() * 5) * 15;
  while (t < schlaf - 15) {
    if (r() < 0.2) t += 5 * Math.floor(r() * 4); // kleine Lücke
    const d = Math.min(schlaf - t, 15 + Math.floor(r() * 10) * 15);
    if (d < 15) break;
    const kat = KATS[Math.floor(r() * KATS.length)];
    l.push({ id: `x${n++}`, von: t, bis: t + d, kat, titel: `${kat} ${n}`, fest: r() < 0.2, optional: r() < 0.15 });
    t += d;
  }
  l.push({ id: 'schlaf', von: schlaf, bis: 1440, kat: 'schlaf', titel: 'Schlafen', fest: true, optional: false });
  return l;
}
// Zufällige Änderung: verschieben, verlängern, kürzen, einfügen oder löschen – mit oder ohne Aufrücken
function zufallsAenderung(l, r) {
  const art = Math.floor(r() * 5), aufruecken = r() < 0.3;
  const kandidaten = l.filter((x) => x.kat !== 'schlaf');
  if (art === 3 || !kandidaten.length) {
    const von = 360 + Math.floor(r() * 60) * 15, d = 15 + Math.floor(r() * 8) * 15;
    const neu = { id: 'neu', von, bis: Math.min(1440, von + d), kat: 'frei', titel: 'Neu', fest: r() < 0.7, optional: false };
    l.push(neu);
    return { neu, alt: null, aufruecken };
  }
  const x = kandidaten[Math.floor(r() * kandidaten.length)], alt = { von: x.von, bis: x.bis };
  if (art === 4) { l.splice(l.indexOf(x), 1); return { neu: null, alt: x, aufruecken }; }
  const s = (1 + Math.floor(r() * 8)) * 15;
  if (art === 0) { x.von = Math.min(1425, x.von + s); x.bis = Math.min(1440, x.bis + s); }
  if (art === 1) x.bis = Math.min(1440, x.bis + s);
  if (art === 2) x.bis = Math.max(x.von + 15, x.bis - s);
  return { neu: x, alt, aufruecken };
}

test('Zufallstage: feste Blöcke und Schlaf bleiben, nichts geht verloren, nichts ragt über Mitternacht', () => {
  // mehr Fälle: FAELLE=50000 SAAT=7 node --test test/nachruecken.test.js
  const r = zufall(+(process.env.SAAT || 21112026));
  for (let fall = 0; fall < +(process.env.FAELLE || 2000); fall++) {
    const l = zufallsTag(r), { neu, alt, aufruecken } = zufallsAenderung(l, r);
    const vorher = new Map(l.map((x) => [x.id, { ...x }]));
    const b = nachruecken(l, neu, alt, { aufruecken });
    const nachher = new Map(l.map((x) => [x.id, x]));
    const info = `Fall ${fall}`;
    for (const [id, x] of vorher) {
      if (x.fest && (!neu || id !== neu.id)) assert.deepEqual([nachher.get(id)?.von, nachher.get(id)?.bis], [x.von, x.bis], `${info}: fester Block ${id} bleibt`);
      if (!nachher.has(id)) assert.ok([...b.gestrichen, ...b.ohnePlatz].some((y) => y.id === id), `${info}: ${id} ist nur weg, wenn es gemeldet wird`);
    }
    for (const y of b.ohnePlatz) assert.ok(!['fahrt', 'morgen'].includes(y.kat) && !y.fest, `${info}: nur Verschiebbares wird woanders angeboten`);
    for (const y of b.gestrichen) assert.ok(y.optional || ['puffer', 'frei', 'zocken'].includes(y.kat) || y.bis >= 1440, `${info}: gestrichen wird nur Optionales, Puffer/Freizeit oder was nach Mitternacht läge`);
    for (const x of l) {
      assert.ok(x.von >= 0 && x.bis <= 1440 && x.bis > x.von, `${info}: ${x.id} liegt im Tag`);
      const v = vorher.get(x.id);
      // Freizeit/Puffer, in die etwas geschoben wurde, wird geteilt oder kürzer
      const geteilt = v && neu && ['puffer', 'frei', 'zocken'].includes(x.kat) && v.von < neu.bis && v.bis > neu.von;
      if (v && !b.gekuerzt.includes(x) && !geteilt) assert.equal(x.bis - x.von, v.bis - v.von, `${info}: ${x.id} behält seine Dauer`);
      if (v && b.gekuerzt.includes(x)) assert.ok(x.bis - x.von >= MIN, `${info}: gekürzt, aber mindestens ${MIN} Minuten`);
    }
    // Was vor der Änderung lag, bleibt genau so
    const ab = Math.min(neu ? neu.von : 1440, alt ? alt.von : 1440);
    for (const [id, x] of vorher) if (x.bis <= ab && nachher.has(id)) assert.deepEqual([nachher.get(id).von, nachher.get(id).bis], [x.von, x.bis], `${info}: ${id} vor der Änderung bleibt`);
    // Überschneidungen gibt es nur mit dem geänderten Block oder sie werden gemeldet
    const gemeldet = new Set(b.ueberschneidung.flatMap((u) => [u.titel, u.mit]));
    const s = [...l].sort((p, q) => p.von - q.von);
    for (let i = 0; i < s.length; i++) for (let k = i + 1; k < s.length && s[k].von < s[i].bis; k++) {
      const paar = [s[i], s[k]];
      assert.ok(paar.includes(neu) || paar.some((y) => gemeldet.has(y.titel)), `${info}: ${s[i].id}/${s[k].id} überschneiden sich ungemeldet`);
    }
    // Ohne Aufrücken rückt nichts nach vorn
    if (!aufruecken) for (const x of l) { const v = vorher.get(x.id); if (v && x !== neu) assert.ok(x.von >= v.von, `${info}: ${x.id} ist nicht nach vorn gerückt`); }
  }
});

/* ===== Regel 4: Urlaub/Feiertag ersetzt den Tag durch den freien Tagesplan ===== */

const eintraege = new Map();
wochenplanEinrichten({ zst: { eintraege } });
const tag = (s) => { const [y, mo, d] = s.split('-').map(Number); return new Date(y, mo - 1, d); };
const vorlage = (extra) => eintraege.set('plan-vorlage', { id: 'plan-vorlage', typ: 'plan', wochen: {}, standard: 'arbeit', anpassung: {}, ...extra });

test('Urlaubswoche und Feiertag: freier Tagesplan statt Arbeit', () => {
  eintraege.clear();
  assert.equal(tagArt(tag('2026-11-24')).art, 'arbeit');
  assert.ok(tagPlan(tag('2026-11-24')).some((x) => x.kat === 'arbeit'));
  vorlage({ wochen: { '2026-11-23': 'urlaub' } });
  assert.deepEqual(tagArt(tag('2026-11-24')), { art: 'frei', grund: 'Urlaub' });
  assert.ok(!tagPlan(tag('2026-11-24')).some((x) => x.kat === 'arbeit'));
  assert.ok(tagPlan(tag('2026-11-24')).some((x) => x.titel === 'Business-Block (freier Tag)'));
  assert.equal(tagArt(tag('2026-12-25')).grund, '1. Weihnachtstag');
  assert.ok(!tagPlan(tag('2026-12-25')).some((x) => x.kat === 'arbeit'));
});

test('Tagesänderung von vorher (Arbeitstag) gilt nicht mehr, wenn die Woche danach Urlaub wird', () => {
  eintraege.clear();
  const arbeitstag = [B('arbeit', '9:00', '17:30', 'arbeit', { fest: true }), B('heimfahrt', '17:30', '19:00', 'fahrt')];
  eintraege.set('plan-tag-2026-11-24', { id: 'plan-tag-2026-11-24', typ: 'plan', unterart: 'tag', art: 'arbeit', bloecke: arbeitstag });
  eintraege.set('plan-tag-2026-11-25', { id: 'plan-tag-2026-11-25', typ: 'plan', unterart: 'tag', bloecke: arbeitstag }); // älterer Eintrag ohne Art
  assert.ok(tagPlan(tag('2026-11-24')).some((x) => x.id === 'heimfahrt'), 'im Arbeitswoche gilt die Änderung');
  assert.ok(tagPlan(tag('2026-11-25')).some((x) => x.id === 'heimfahrt'), 'ältere Änderung gilt in der Arbeitswoche auch');
  vorlage({ wochen: { '2026-11-23': 'urlaub' } });
  assert.ok(!tagPlan(tag('2026-11-24')).some((x) => x.kat === 'arbeit'), 'Urlaub: Arbeitsblöcke von vorher sind weg');
  assert.ok(!tagPlan(tag('2026-11-25')).some((x) => x.kat === 'arbeit'), 'Urlaub: auch beim älteren Eintrag ohne Art');
  // eine Änderung, die im Urlaub gemacht wurde, gilt
  eintraege.set('plan-tag-2026-11-26', { id: 'plan-tag-2026-11-26', typ: 'plan', unterart: 'tag', art: 'frei', bloecke: [B('ausflug', '10:00', '16:00', 'freunde')] });
  assert.deepEqual(tagPlan(tag('2026-11-26')).map((x) => x.id), ['ausflug']);
});

test('Einstellung „Nachrücken“: Standard an, abschaltbar über plan-vorlage', () => {
  eintraege.clear();
  assert.equal(nachrueckenAn(), true);
  vorlage({ nachruecken: false });
  assert.equal(nachrueckenAn(), false);
  vorlage({ nachruecken: true });
  assert.equal(nachrueckenAn(), true);
});
