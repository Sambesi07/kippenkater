process.env.TZ = 'Europe/Berlin';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/logik.ts';
import * as S from '../src/spiel.ts';
import * as G from '../src/gesundheit.ts';

const um = (s: string) => new Date(s).getTime(); let nr = 0;
const e = (art: L.Art, zeit: string, x: Partial<L.Eintrag> = {}): L.Eintrag => ({ id: String(nr++), art, zeit: um(zeit), ...x });
const basis = (x: Partial<L.Daten> = {}): L.Daten => ({ ...L.leer(um('2026-03-01T00:00')), eingerichtet: true, tarife: [{ ab: um('2026-03-01T00:00'), proTag: 12, preis: 8, stueck: 20 }], ...x });

test('Rauchen bringt nie Abzeichen oder Mäuse', () => {
  const j = um('2026-03-01T20:00'), d = basis(); for (let i = 10; i < 20; i++) d.eintraege.push(e('geraucht', `2026-03-01T${i}:00`, { ausloeser: 'Stress', notiz: 'x' }));
  assert.deepEqual(S.neueAbzeichen(d, j).filter((a) => a.art !== 'gesundheit' && a.art !== 'geld'), []); assert.equal(S.gefangen(d), 0);
});
test('Gesundheits-Abzeichen zählen die längste Strecke und bleiben nach einem Ausrutscher', () => {
  const d = basis(), ids = (j: string) => S.neueAbzeichen(d, um(j)).filter((a) => a.art === 'gesundheit').map((a) => a.id);
  assert.deepEqual(ids('2026-03-01T11:00'), []); assert.deepEqual(ids('2026-03-02T01:00'), ['koerper-co', 'koerper-nikotin']);
  d.eintraege.push(e('geraucht', '2026-03-05T12:00')); assert.deepEqual(ids('2026-03-05T13:00'), ['koerper-co', 'koerper-nikotin', 'koerper-nase']);
});
test('Abzeichen: Grenzen steigen je Reihe, jede Aufschrift ist kurz, das nächste ist das nächstgelegene', () => {
  for (const { art } of S.ARTEN.slice(0, 4)) { const l = S.ABZEICHEN.filter((a) => a.art === art).map((a) => a.ab); assert.deepEqual(l, [...l].sort((a, b) => a - b)); }
  assert.ok(S.ABZEICHEN.every((a) => a.band.length <= 8 && a.stufe < 8)); const d = basis(), z = { ...S.zahlen(d, d.start), schnips: 9 }; d.abzeichen = { schnips1: 1 }; assert.equal(S.naechstes(d, z)!.id, 'schnips10'); assert.equal(S.fehlt(S.naechstes(d, z)!, z), 'noch 1 widerstehen');
});
test('Gesundheit: nächster Schritt, Anteil und Stand je Bereich', () => {
  const T = L.TAG, n = G.naechster(7 * T)!; assert.equal(n.schritt.id, 'kreislauf'); assert.ok(Math.abs(n.anteil - 4 / 11) < 1e-9); assert.equal(n.rest, 7 * T);
  assert.equal(G.naechster(0)!.anteil, 0); assert.equal(G.naechster(30 * 366 * T), null); assert.ok(G.SCHRITTE.every((s, i, l) => !i || s.ab >= l[i - 1].ab)); assert.equal(new Set(G.SCHRITTE.map((s) => s.id)).size, G.SCHRITTE.length);
  const h = G.bereichStand('herz', 15 * T); assert.equal(h.da, 2); assert.equal(h.liste.length, 5); assert.ok(h.anteil > .4 && h.anteil < .41); assert.equal(G.bereichStand('blut', 5 * T).anteil, 1);
});
test('Mäuse: laufen nach dem Widerstehen, gefangen zählt höchstens so viele, wie es gibt', () => {
  const d = basis({ eintraege: [e('widerstanden', '2026-03-01T10:00', { ausloeser: 'Kaffee' }), e('widerstanden', '2026-03-01T11:00', { ausloeser: 'Kaffee' }), e('geraucht', '2026-03-01T12:00', { ausloeser: 'Kaffee' }), e('widerstanden', '2026-03-01T13:00')] });
  assert.deepEqual(S.maeuse(d), [{ name: 'Kaffee', gefangen: 0, frei: 2, entwischt: 1 }]); d.maeuse = { Kaffee: 9 }; assert.deepEqual(S.maeuse(d), [{ name: 'Kaffee', gefangen: 2, frei: 0, entwischt: 1 }]);
});
test('Abzeichen: einmal verliehen, nicht noch einmal neu', () => {
  const d = basis({ eintraege: [e('widerstanden', '2026-03-01T10:00')] }), j = um('2026-03-01T11:00'); assert.deepEqual(S.neueAbzeichen(d, j).map((a) => a.id), ['schnips1']);
  d.abzeichen = { schnips1: j }; d.eintraege = []; assert.deepEqual(S.neueAbzeichen(d, j), []); assert.equal(new Set(S.ABZEICHEN.map((a) => a.id)).size, S.ABZEICHEN.length);
});
test('Ausrutscher im Langsam-Modus: erst über dem Tagesziel', () => {
  const plan = L.neuerPlan(2, 4, um('2026-03-05T00:00')), d = basis({ modus: 'langsam', plan, eintraege: ['08', '09', '10'].map((h) => e('geraucht', `2026-03-05T${h}:00`)) }); assert.deepEqual(L.ausrutscher(d).map((x) => x.zeit), [um('2026-03-05T10:00')]);
  assert.equal(L.ausrutscher({ ...d, modus: 'stopp', plan: null }).length, 3);
});
test('Sicherung: neue Felder überstehen Lesen, Unsinn fällt heraus', () => {
  const d = basis({ maeuse: { Kaffee: 3 }, alarme: [5], abzeichen: { tag1: 7 }, brief: { text: 'Hallo', zeit: 9 } }), k = L.lies(JSON.parse(JSON.stringify(d)), 0)!;
  for (const n of ['maeuse', 'alarme', 'abzeichen', 'brief'] as const) assert.deepEqual(k[n], d[n]);
  const u = L.lies({ ...d, maeuse: [1], alarme: 'x', abzeichen: { a: 'b' }, brief: { text: 5 } }, 0)!; assert.deepEqual([u.maeuse, u.alarme, u.abzeichen, u.brief], [{}, [], {}, null]);
});
