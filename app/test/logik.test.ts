process.env.TZ = 'Europe/Berlin';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/logik.ts';

const um = (s: string) => new Date(s).getTime();
const e = (art: L.Art, zeit: string, x: Partial<L.Eintrag> = {}): L.Eintrag => ({ id: art + zeit, art, zeit: um(zeit), ...x });
const basis = (x: Partial<L.Daten> = {}): L.Daten => ({ ...L.leer(um('2026-03-01T00:00')), eingerichtet: true, tarife: [{ ab: um('2026-03-01T00:00'), proTag: 20, preis: 8, stueck: 20 }], ...x });

test('Ersparnis: Verbrauch mal Zeit minus Gerauchtes', () => {
  const b = L.bilanz(basis(), um('2026-03-03T00:00')); assert.equal(b.stueck, 40); assert.ok(Math.abs(b.geld - 16) < 1e-6);
  const c = L.bilanz(basis({ eintraege: [e('geraucht', '2026-03-02T10:00'), e('widerstanden', '2026-03-02T11:00')] }), um('2026-03-03T00:00')); assert.equal(c.stueck, 39); assert.ok(Math.abs(c.geld - 15.6) < 1e-6);
});
test('Ersparnis fällt nie unter null', () => {
  const b = L.bilanz(basis({ eintraege: [e('geraucht', '2026-03-01T00:01'), e('geraucht', '2026-03-01T00:02')] }), um('2026-03-01T00:10')); assert.deepEqual(b, { stueck: 0, geld: 0 });
});
test('Neuer Preis wirkt nicht rückwirkend', () => {
  const d = basis(); d.tarife.push({ ab: um('2026-03-02T00:00'), proTag: 20, preis: 10, stueck: 20 }); assert.ok(Math.abs(L.bilanz(d, um('2026-03-03T00:00')).geld - 18) < 1e-6);
});
test('Rauchfreie Zeit und längste Strecke', () => {
  const d = basis({ eintraege: [e('geraucht', '2026-03-05T12:00')] }), j = um('2026-03-06T12:00');
  assert.equal(L.rauchfreiSeit(d, j), L.TAG); assert.equal(L.laengsteStrecke(d, j), 4.5 * L.TAG);
});
test('Ausrutscher nimmt keine rauchfreien Tage weg', () => {
  const d = basis({ eintraege: [e('geraucht', '2026-03-05T12:00')] }); assert.equal(L.guteTage(d, um('2026-03-08T09:00')), 6);
});
test('Kalendertage halten die Sommerzeit aus', () => {
  assert.equal(L.tageZwischen(um('2026-03-28T10:00'), um('2026-03-30T01:00')), 2); assert.equal(L.plusTage(um('2026-03-28T00:00'), 2), um('2026-03-30T00:00'));
  assert.equal(L.tageZwischen(um('2026-10-24T10:00'), um('2026-10-26T01:00')), 2);
});
test('Tagesziel sinkt stetig vom Verbrauch auf null', () => {
  for (const von of [1, 7, 15, 40]) for (const w of [4, 8, 12]) {
    const p = L.neuerPlan(von, w, um('2026-03-10T15:00')); let v = L.tagesziel(p, p.start); assert.equal(v, von);
    for (let i = 1; i <= w * 7; i++) { const z = L.tagesziel(p, L.plusTage(p.start, i)); assert.ok(z <= v); v = z; } assert.equal(v, 0); assert.equal(L.tagesziel(p, L.planEnde(p)), 0); assert.equal(L.tagesziel(p, L.plusTage(L.planEnde(p), 90)), 0);
  }
});
test('Pause hält das Ziel und verschiebt das Ende', () => {
  const p = L.neuerPlan(14, 4, um('2026-03-01T08:00')), am = (i: number) => L.tagesziel(p, L.plusTage(p.start, i)), vor = am(10), ende = L.planEnde(p);
  p.pausen.push({ ab: 10, tage: 7 }); for (let i = 10; i <= 17; i++) assert.equal(am(i), vor); assert.ok(am(20) < vor); assert.equal(L.planEnde(p), L.plusTage(ende, 7));
  assert.ok(L.pausiert(p, L.plusTage(p.start, 12))); assert.ok(!L.pausiert(p, L.plusTage(p.start, 17))); assert.equal(L.tagesziel(p, L.planEnde(p)), 0);
});
test('Nächster Schritt passt zum Ziel', () => {
  const p = L.neuerPlan(15, 8, um('2026-03-01T08:00')), n = L.naechsterSchritt(p, um('2026-03-01T08:00'))!; assert.equal(n.ziel, 14); assert.equal(L.tagesziel(p, n.tag), 14); assert.equal(L.naechsterSchritt(p, L.planEnde(p)), null);
});
test('Gute Tage im Langsam-Modus richten sich nach dem Ziel', () => {
  const d = basis({ modus: 'langsam', plan: L.neuerPlan(2, 4, um('2026-03-01T00:00')), eintraege: [e('geraucht', '2026-03-01T09:00'), e('geraucht', '2026-03-01T10:00'), ...[9, 10, 11].map((h) => e('geraucht', `2026-03-02T${String(h).padStart(2, '0')}:00`))] });
  assert.equal(L.guteTage(d, um('2026-03-04T09:00')), 2);
});
test('Auswertung nach Uhrzeit und Auslöser', () => {
  const l = [e('geraucht', '2026-03-01T08:30', { ausloeser: 'Kaffee', staerke: 4 }), e('widerstanden', '2026-03-02T07:00', { ausloeser: 'Kaffee', staerke: 2 }), e('widerstanden', '2026-03-02T23:59', { ausloeser: 'Stress' })];
  const u = L.nachUhrzeit(l); assert.equal(u[2].geraucht + u[2].widerstanden, 2); assert.equal(u[7].widerstanden, 1); const a = L.nachAusloeser(l); assert.equal(a[0].name, 'Kaffee'); assert.equal(a[0].schnitt, 3); assert.equal(a[1].schnitt, null);
});
test('Sicherung: hin und zurück bleibt alles gleich', () => {
  const d = basis({ modus: 'langsam', plan: L.neuerPlan(20, 8, um('2026-03-01T00:00')), eintraege: [e('geraucht', '2026-03-01T08:30', { ausloeser: 'Kaffee', staerke: 4, stimmung: 'mies', notiz: 'ä€' })], gruende: ['Kinder'], sparweg: 'paypal' });
  assert.deepEqual(L.lies(JSON.parse(JSON.stringify(d)), 0), d);
});
test('Kaputte Sicherungen werden abgelehnt oder bereinigt', () => {
  for (const x of [null, 5, 'x', [], {}, { version: 1 }, { version: 2, start: 'a', eintraege: [], tarife: [] }, { ...basis(), tarife: [{ ab: 0, proTag: 0, preis: 8, stueck: 0 }] }]) assert.equal(L.lies(x, 0), null);
  const g = e('geraucht', '2026-03-01T08:30'), d = L.lies({ ...basis(), eintraege: [g, g, { art: 'x' }, null, { ...g, id: 'b', staerke: 99 }], plan: 'quatsch', modus: 'langsam' }, 0)!;
  assert.equal(d.eintraege.length, 2); assert.equal(d.eintraege[1].staerke, undefined); assert.equal(d.modus, 'stopp');
});
test('Zahlen mit Komma', () => { assert.equal(L.leseZahl('8,50'), 8.5); assert.equal(L.leseZahl(' 9.2 € '), 9.2); for (const x of ['', 'abc', '-3', '1,2,3']) assert.ok(Number.isNaN(L.leseZahl(x))); });
test('Moduswechsel schreibt frühere Tage nicht um', () => {
  const d = basis({ modus: 'langsam', plan: L.neuerPlan(10, 4, um('2026-03-01T00:00')), eintraege: [e('geraucht', '2026-03-01T09:00'), e('geraucht', '2026-03-02T09:00')] }), n = { ...d, ...L.wechsle(d, null, um('2026-03-03T12:00')) };
  assert.equal(n.modus, 'stopp'); assert.equal(L.guteTage(n, um('2026-03-05T09:00')), 4); assert.equal(L.zielAm(n, um('2026-03-04T00:00')), null); assert.ok(L.zielAm(n, um('2026-03-02T00:00'))! > 0);
  assert.deepEqual(L.lies(JSON.parse(JSON.stringify(n)), 0), n);
});
test('Stadium steigt mit den rauchfreien Tagen und fällt nach einem Ausrutscher nicht auf Anfang', () => {
  const nach = (t: string, x = {}) => L.stadium(basis(x), um(t));
  assert.deepEqual([nach('2026-03-01T09:00'), nach('2026-03-03T23:00'), nach('2026-03-04T00:01'), nach('2026-03-15T09:00'), nach('2026-03-31T09:00'), nach('2026-05-30T09:00')], [1, 1, 2, 3, 4, 5]);
  assert.equal(nach('2026-03-16T09:00', { eintraege: [e('geraucht', '2026-03-10T12:00')] }), 3);
});

test('Stadien wechseln bei 3, 14, 30 und 90 Tagen, ein Ausrutscher wirft nicht zurück', () => {
  const d = basis(), am = (n: number) => L.plusTage(d.start, n) + 36e5;
  assert.deepEqual([0, 2, 3, 13, 14, 29, 30, 89, 90, 400].map((n) => L.stadium(d, am(n))), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  const vorher = L.stadium(d, am(20)); d.eintraege.push(e('geraucht', '2026-03-21T00:30')); assert.equal(L.stadium(d, am(21)), vorher);
});
test('Ruß: steigt mit Ausrutschern, ist begrenzt und verschwindet in zwei Tagen', () => {
  const d = basis({ eintraege: [e('geraucht', '2026-03-05T12:00')] });
  assert.equal(L.frischerRuss(basis(), um('2026-03-05T12:00')), 0); assert.equal(L.frischerRuss(d, um('2026-03-05T12:00')), .35);
  assert.ok(Math.abs(L.frischerRuss(d, um('2026-03-06T12:00')) - .175) < 1e-9); assert.equal(L.frischerRuss(d, um('2026-03-07T12:00')), 0);
  for (let i = 10; i < 30; i++) d.eintraege.push(e('geraucht', `2026-03-05T12:${i}`)); assert.equal(L.frischerRuss(d, um('2026-03-05T12:30')), .7);
});
test('Ruß: Zigaretten im Tagesziel zählen nicht', () => {
  const plan = L.neuerPlan(2, 4, um('2026-03-05T00:00')), d = basis({ modus: 'langsam', plan, eintraege: [e('geraucht', '2026-03-05T08:00'), e('geraucht', '2026-03-05T09:00')] });
  assert.equal(L.frischerRuss(d, um('2026-03-05T09:00')), 0); d.eintraege.push(e('geraucht', '2026-03-05T10:00')); assert.equal(L.frischerRuss(d, um('2026-03-05T10:00')), .35);
});
test('Gezeigtes Stadium: ältere Daten beginnen bei 1, Unsinn wird verworfen', () => {
  const alt = JSON.parse(JSON.stringify(basis())); delete alt.gesehen; assert.equal(L.lies(alt, 0)!.gesehen, 1);
  assert.equal(L.lies(alt, 0)!.gesten, false); assert.equal(L.lies({ ...alt, gesten: true }, 0)!.gesten, true);
  assert.equal(L.lies({ ...alt, gesehen: 4 }, 0)!.gesehen, 4); assert.equal(L.lies({ ...alt, gesehen: 9 }, 0)!.gesehen, 1);
});
test('Heute: zählt seit Mitternacht, zieht Gerauchtes ab und fällt nie unter null', () => {
  const d = basis(), h = L.heute(d, um('2026-03-05T12:00')); assert.equal(h.stueck, 10); assert.ok(Math.abs(h.geld - 4) < 1e-6); assert.equal(h.gut, true);
  d.eintraege.push(e('geraucht', '2026-03-04T23:00'), e('geraucht', '2026-03-05T09:00')); const g = L.heute(d, um('2026-03-05T12:00')); assert.equal(g.stueck, 9); assert.equal(g.gut, false);
  assert.equal(L.heute(d, um('2026-03-05T00:00')).stueck, 0);
});
test('Heute im Langsam-Modus: gut, solange das Tagesziel hält', () => {
  const d = basis({ modus: 'langsam', plan: { start: um('2026-03-01T00:00'), von: 20, wochen: 8, pausen: [] } }), j = um('2026-03-01T20:00');
  for (let i = 0; i < 20; i++) d.eintraege.push(e('geraucht', `2026-03-01T0${i % 10}:${10 + i}`)); assert.equal(L.heute(d, j).gut, true);
  d.eintraege.push(e('geraucht', '2026-03-01T19:00')); assert.equal(L.heute(d, j).gut, false);
});
test('Wochenerfolge: je sieben gute Tage, ein Ausrutscher verschiebt nur um einen Tag', () => {
  const d = basis(); assert.deepEqual(L.wochen(d, um('2026-03-07T23:59')), { fertig: [], tage: 6 });
  const w = L.wochen(d, um('2026-03-08T00:00')); assert.equal(w.fertig.length, 1); assert.equal(w.tage, 0); assert.equal(w.fertig[0].stueck, 140);
  d.eintraege.push(e('geraucht', '2026-03-10T12:00'), e('widerstanden', '2026-03-11T12:00'));
  assert.equal(L.wochen(d, um('2026-03-15T00:00')).fertig.length, 1); assert.equal(L.wochen(d, um('2026-03-15T00:00')).tage, 6);
  const x = L.wochen(d, um('2026-03-16T00:00')); assert.equal(x.fertig.length, 2); assert.equal(x.fertig[1].stueck, 159); assert.equal(x.fertig[1].widerstanden, 1); assert.equal(x.fertig[1].von, um('2026-03-08T00:00')); assert.equal(x.fertig[1].bis, um('2026-03-15T00:00'));
});
test('Wochenerfolge zählen über die Zeitumstellung richtig', () => {
  const w = L.wochen(basis(), um('2026-04-05T00:00')); assert.equal(w.fertig.length, 5); assert.equal(w.fertig[4].bis, um('2026-04-04T00:00'));
});
test('Gemeldete Wochen überstehen Speichern und Laden', () => {
  const j = um('2026-03-20T00:00'); assert.equal(L.lies(JSON.parse(JSON.stringify(basis({ wochen: 2 }))), j)!.wochen, 2); assert.equal(L.lies({ ...basis(), wochen: 'x' }, j)!.wochen, 0);
});
test('Bewegung in den Reitern ist an, bis man sie ausschaltet', () => {
  const j = um('2026-03-20T00:00'), alt = { ...basis() } as Record<string, unknown>; delete alt.regung; assert.equal(L.lies(alt, j)!.regung, true); assert.equal(L.lies({ ...basis(), regung: false }, j)!.regung, false);
});
test('Animationen trotz Handy-Einstellung: Wahl bleibt erhalten, sonst wird gefragt', () => {
  const j = um('2026-03-20T00:00'); assert.equal(L.lies({ ...basis(), bewegung: 'voll' }, j)!.bewegung, 'voll'); assert.equal(L.lies({ ...basis(), bewegung: 'quatsch' }, j)!.bewegung, null);
});
