process.env.TZ = 'Europe/Berlin';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/logik.ts';
import * as S from '../src/sparen.ts';

const um = (s: string) => new Date(s).getTime(), START = um('2026-03-01T00:00');
const z = (id: string, cent: number, x: Partial<S.Ziel> = {}): S.Ziel => ({ id, name: id, cent, bild: 'stern', ...x });
const spar = (x: Partial<S.Spar> = {}): S.Spar => ({ ...S.leerSpar(), ...x });
// 20 Zigaretten am Tag, 8 € je Packung: 8 € am Tag, 0,40 € je Stück. Der 1. März 2026 ist ein Sonntag.
const basis = (x: Partial<S.Spar> = {}, eintraege: L.Eintrag[] = []): L.Daten => ({ ...L.leer(START), eingerichtet: true, tarife: [{ ab: START, proTag: 20, preis: 8, stueck: 20 }], eintraege, spar: spar(x) });
const ein = (s: S.Spar, n: number, zeit = '2026-03-05T12:00', andere = {}) => S.zahleEin(s, S.teileAuf(s, n, andere)!, um(zeit));

test('Erspart, weggelegt und noch wegzulegen sind getrennt', () => {
  const d = basis({ ziele: [z('a', 15000)], haupt: 'a' }), j = um('2026-03-11T00:00'); assert.equal(S.erspart(d, j), 8000); assert.equal(S.offen(d, j), 8000);
  d.spar = ein(d.spar, 3000); assert.equal(S.weggelegt(d.spar), 3000); assert.equal(S.offen(d, j), 5000); assert.equal(S.anteil(d.spar, d.spar.ziele[0]), .2);
});
test('Ausrutscher verringern nie weggelegtes Geld', () => {
  const raucht = Array.from({ length: 150 }, (_, i): L.Eintrag => ({ id: 'g' + i, art: 'geraucht', zeit: um('2026-03-10T10:00') + i })), j = um('2026-03-11T00:00');
  const d = basis({ ziele: [z('a', 15000)], haupt: 'a' }, raucht); d.spar = ein(d.spar, 6000);
  assert.equal(S.erspart(d, j), 2000); assert.equal(S.weggelegt(d.spar), 6000); assert.equal(S.stand(d.spar, 'a'), 6000); assert.equal(S.offen(d, j), 0);
});
test('Einzahlung geht ans Hauptziel, Aufteilen ist möglich', () => {
  let s = spar({ ziele: [z('a', 10000), z('b', 5000)], haupt: 'b' }); s = ein(s, 1000); assert.equal(S.stand(s, 'b'), 1000);
  s = ein(s, 1000, undefined, { a: 300 }); assert.equal(S.stand(s, 'a'), 300); assert.equal(S.stand(s, 'b'), 1700); assert.equal(S.teileAuf(s, 1000, { a: 1001 }), null); assert.deepEqual(S.teileAuf(s, 1000, { a: 1000 }), { a: 1000 });
});
test('Ohne Ziel liegt das Geld frei und wandert ins erste Ziel', () => {
  let s = ein(spar(), 2500); assert.equal(S.stand(s, S.FREI), 2500); s = S.setzeZiel(s, z('a', 9000), false, 1); assert.equal(s.haupt, 'a'); assert.equal(S.stand(s, 'a'), 2500); assert.equal(S.stand(s, S.FREI), 0); assert.equal(S.weggelegt(s), 2500);
  s = S.setzeZiel(s, z('b', 500), false, 2); assert.equal(s.haupt, 'a'); assert.equal(S.setzeZiel(s, z('b', 500), true, 2).haupt, 'b');
});
test('Kauf zieht den Betrag ab, der Rest bleibt frei, rückgängig geht', () => {
  let s = spar({ ziele: [z('a', 1000), z('b', 5000)], haupt: 'a' }); s = ein(s, 900); assert.equal(S.kaufe(s, 'a', 9), null); s = ein(s, 350);
  const k = S.kaufe(s, 'a', 9)!; assert.equal(S.topf(k), 250); assert.equal(S.stand(k, S.FREI), 250); assert.equal(S.stand(k, 'a'), 0); assert.equal(k.haupt, 'b'); assert.equal(k.ziele[0].gekauft, 9); assert.equal(S.weggelegt(k), 1250);
  assert.equal(S.nimmZurueck(k, k.buchungen[0].id), null); const r = S.nimmZurueck(k, k.buchungen.at(-1)!.id)!; assert.equal(S.stand(r, 'a'), 1250); assert.equal(r.ziele[0].gekauft, undefined);
});
test('Buchung zurücknehmen senkt den Stand und erlaubt neuen Jubel', () => {
  let s = ein(spar({ ziele: [z('a', 1000, { gefeiert: 5 })], haupt: 'a' }), 1000); s = S.nimmZurueck(s, s.buchungen[0].id)!; assert.equal(S.stand(s, 'a'), 0); assert.equal(s.ziele[0].gefeiert, undefined); assert.equal(S.nimmZurueck(s, 'gibtsnicht'), null);
});
test('Umverteilen und Ziel löschen verlieren keinen Cent', () => {
  let s = ein(spar({ ziele: [z('a', 1000), z('b', 5000)], haupt: 'a' }), 800); assert.equal(S.verteileUm(s, 'a', 'b', 801, 1), null); s = S.verteileUm(s, 'a', 'b', 300, 1)!; assert.equal(S.stand(s, 'b'), 300);
  s = S.loescheZiel(s, 'a'); assert.equal(S.topf(s), 800); assert.equal(S.stand(s, S.FREI), 500); assert.equal(s.haupt, 'b'); assert.equal(S.weggelegt(s), 800);
  s = S.loescheZiel(s, 'b'); assert.equal(S.stand(s, S.FREI), 800); assert.equal(s.haupt, null);
});
test('Marken bei 25, 50, 75 und 100 Prozent', () => {
  assert.equal(S.marke(.1, .24), 0); assert.equal(S.marke(.1, .25), 25); assert.equal(S.marke(.25, .3), 0); assert.equal(S.marke(.2, .8), 75); assert.equal(S.marke(.9, 1), 100); assert.equal(S.prozent(.9999), 99);
});
test('Umrechnung in Zigaretten und Voraussicht aus Einzahlungen', () => {
  const j = um('2026-03-11T00:00'), d = basis({ ziele: [z('a', 15000, { bis: um('2026-03-25T00:00') })], haupt: 'a' }); assert.equal(S.alsZigaretten(d, 6180, j), 155); assert.equal(S.voraussicht(d, d.spar.ziele[0], j), null);
  d.spar = ein(d.spar, 5000, '2026-03-10T00:00'); // 50 € in 10 Tagen: 5 € am Tag, fehlen 100 €: 20 Tage
  assert.equal(S.voraussicht(d, d.spar.ziele[0], j), um('2026-03-31T00:00')); assert.equal(S.jeWoche(d.spar, d.spar.ziele[0], j), 5000); assert.equal(S.tempo(d, um('2026-06-01T00:00')), 0);
});
test('Kassensturz: fällig ab dem Termin, bis etwas weggelegt oder verschoben ist', () => {
  const d = basis(); assert.equal(S.faellig(d, um('2026-03-08T17:59')), true); // der erste Sonntag um 18 Uhr liegt schon hinter dem Start
  assert.equal(S.faellig(d, um('2026-03-01T17:59')), false); d.spar = ein(d.spar, 500, '2026-03-02T09:00'); assert.equal(S.faellig(d, um('2026-03-08T17:59')), false); assert.equal(S.faellig(d, um('2026-03-08T18:00')), true);
  assert.equal(S.faellig({ ...d, spar: { ...d.spar, spaeter: S.morgen(um('2026-03-08T18:05')) } }, um('2026-03-09T08:59')), false); assert.equal(S.faellig({ ...d, spar: { ...d.spar, spaeter: S.morgen(um('2026-03-08T18:05')) } }, um('2026-03-09T09:00')), true);
  d.spar = ein(d.spar, 500, '2026-03-08T18:10'); assert.equal(S.faellig(d, um('2026-03-09T09:00')), false); assert.equal(S.naechsterTermin(d.spar, um('2026-03-08T18:10')), um('2026-03-15T18:00'));
});
test('Termine halten die Sommerzeit aus', () => { const s = spar(); assert.equal(S.letzterTermin(s, um('2026-03-29T18:00')), um('2026-03-29T18:00')); assert.equal(S.naechsterTermin(s, um('2026-03-23T00:00')), um('2026-03-29T18:00')); });
test('Kalendereintrag wiederholt sich wöchentlich und verrät keine Beträge', () => { const k = S.kalender(spar({ ziele: [z('Geheim', 100)] }), um('2026-03-23T00:00')); assert.match(k, /DTSTART:20260329T180000\r\n/); assert.match(k, /RRULE:FREQ=WEEKLY/); assert.doesNotMatch(k, /Geheim|€/); });
test('Altes Sparziel wird übernommen, Sicherung bleibt gleich', () => {
  const { spar: _, ...alt } = basis(), d = L.lies({ ...alt, sparziel: { name: 'Neue Kopfhörer', betrag: 249.99 } }, 0)!; assert.deepEqual(d.spar.ziele, [{ id: 'erstes', name: 'Neue Kopfhörer', cent: 24999, bild: 'kopfhoerer' }]); assert.equal(d.spar.haupt, 'erstes');
  let s = spar({ ziele: [z('a', 1000, { bis: 5e11, bild: 'data:image/jpeg;base64,AAAA' }), z('b', 700)], haupt: 'a', wartet: { a: 5 }, schritte: ['x-1'], zweitkonto: false }); s = S.kaufe(ein(s, 1200), 'a', 9)!; const g = basis(s); assert.deepEqual(L.lies(JSON.parse(JSON.stringify(g)), 0), g);
});
test('Kaputte Spardaten werden bereinigt', () => {
  const s = S.liesSpar({ ziele: [z('a', 100, { bild: 'javascript:x' }), z('a', 5), { id: 'c', name: 'c', cent: -1 }, null], haupt: 'weg', buchungen: [{ id: '1', zeit: 1, art: 'ein', teile: { fremd: 50 } }, { id: '2', zeit: 1, art: 'ein', teile: { a: -5 } }, { id: '3', zeit: 1, art: 'um', teile: { a: 5 } }, 7], tag: 9, minute: 'x', wartet: { a: -1 } }, null);
  assert.equal(s.ziele.length, 1); assert.equal(s.ziele[0].bild, 'stern'); assert.equal(s.haupt, null); assert.equal(s.buchungen.length, 1); assert.equal(S.stand(s, S.FREI), 50); assert.equal(s.tag, 0); assert.equal(s.minute, 1080); assert.equal(s.wartet, null);
});
