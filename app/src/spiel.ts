// Regeln für Mäuse und Abzeichen. Reine Rechnung, ohne Oberfläche.
// Grundsatz: Rauchen bringt nie etwas ein. Ein verliehenes Abzeichen bleibt für immer.
import { bilanz, guteTage, laengsteStrecke, TAG, type Daten } from './logik.ts';
import { SCHRITTE } from './gesundheit.ts';

const widerstanden = (d: Daten) => d.eintraege.filter((e) => e.art === 'widerstanden');

// ---------- Auslöser-Mäuse ----------
export interface Maus { name: string; gefangen: number; frei: number; entwischt: number }
/** Jede widerstandene Zigarette mit Auslöser lässt eine Maus laufen, die Smokey fangen kann */
export function maeuse(d: Daten): Maus[] {
  const m = new Map<string, Maus>();
  for (const e of d.eintraege) if (e.ausloeser) { const x = m.get(e.ausloeser) ?? { name: e.ausloeser, gefangen: 0, frei: 0, entwischt: 0 }; if (e.art === 'geraucht') x.entwischt++; else x.frei++; m.set(e.ausloeser, x); }
  for (const x of m.values()) { x.gefangen = Math.min(x.frei, d.maeuse[x.name] ?? 0); x.frei -= x.gefangen; }
  return [...m.values()].sort((a, b) => b.gefangen + b.frei - a.gefangen - a.frei || b.entwischt - a.entwischt);
}
export const gefangen = (d: Daten) => maeuse(d).reduce((s, m) => s + m.gefangen, 0);

// ---------- Abzeichen ----------
export interface Zahlen { schnips: number; tage: number; strecke: number; geld: number; maeuse: number; alarme: number; brief: number }
export type Art = 'tage' | 'gesundheit' | 'schnips' | 'geld' | 'krise';
export type Motiv = 'grimmig' | 'vorne' | 'zufrieden' | 'links' | 'stolz' | 'gluecklich' | 'lachend' | 'erfolge' | 'herz' | 'lunge' | 'blut' | 'sinne' | 'krebs' | 'kippe' | 'geld' | 'maus' | 'flamme' | 'brief';
/** band: kurze Aufschrift. stufe: Farbe von 0 (Kupfer) bis 7 (Rubin) */
export interface Abzeichen { id: string; art: Art; name: string; text: string; band: string; motiv: Motiv; stufe: number; zahl: keyof Zahlen; ab: number }
export const ARTEN: { art: Art; name: string }[] = [{ art: 'tage', name: 'Gute Tage' }, { art: 'gesundheit', name: 'Gesundheit' }, { art: 'schnips', name: 'Widerstanden' }, { art: 'geld', name: 'Erspart' }, { art: 'krise', name: 'Schmacht und Auslöser' }];
const reihe = <T,>(l: T[], f: (x: T, stufe: number) => Omit<Abzeichen, 'stufe'>): Abzeichen[] => l.map((x, i) => ({ ...f(x, i), stufe: i }));
const koerper = (id: string) => SCHRITTE.find((s) => s.id === id)!;
export const ABZEICHEN: Abzeichen[] = [
  ...reihe<[number, string, Motiv]>([[1, 'Tag eins', 'grimmig'], [3, 'Dreitagebart', 'vorne'], [7, 'Siebenschläfer', 'zufrieden'], [14, 'Langer Atem', 'links'], [30, 'Monatskater', 'stolz'], [90, 'Vierteljahr', 'gluecklich'], [180, 'Halbzeit', 'lachend'], [365, 'Ein ganzes Jahr', 'erfolge']], ([n, name, motiv]) => ({ id: `tag${n}`, art: 'tage', name, text: n === 1 ? 'Der erste gute Tag' : `${n} gute Tage gesammelt`, band: n === 1 ? '1 TAG' : `${n} TAGE`, motiv, zahl: 'tage', ab: n })),
  ...reihe<[string, string, string]>([['co', 'Durchgelüftet', '12 STD'], ['nikotin', 'Nikotinfrei', '24 STD'], ['nase', 'Feine Nase', '3 TAGE'], ['kreislauf', 'Runder Lauf', '2 WO'], ['husten', 'Freie Bahn', '1 MON'], ['kopf', 'Heller Kopf', '6 WO'], ['infarkt', 'Starkes Herz', '1 JAHR'], ['rachen', 'Klare Kehle', '5 JAHRE']], ([id, name, band]) => ({ id: `koerper-${id}`, art: 'gesundheit', name, text: koerper(id).was, band, motiv: koerper(id).bereich, zahl: 'strecke', ab: koerper(id).ab })),
  ...reihe<[number, string]>([[1, 'Erster Schnips'], [10, 'Warmgeschnipst'], [25, 'Fingerfertig'], [50, 'Halbes Hundert'], [100, 'Schnipsmeister'], [250, 'Scharfschütze'], [500, 'Weltrekord'], [1000, 'Legende']], ([n, name]) => ({ id: `schnips${n}`, art: 'schnips', name, text: n === 1 ? 'Eine Zigarette widerstanden' : `${n.toLocaleString('de-DE')} Zigaretten widerstanden`, band: n.toLocaleString('de-DE'), motiv: 'kippe', zahl: 'schnips', ab: n })),
  ...reihe<[number, string]>([[10, 'Taschengeld'], [50, 'Dosenfutter'], [100, 'Hunderter'], [250, 'Lachsfilet'], [500, 'Dicke Beute'], [1000, 'Goldesel']], ([n, name]) => ({ id: `geld${n}`, art: 'geld', name, text: `${n.toLocaleString('de-DE')} Euro nicht verraucht`, band: `${n.toLocaleString('de-DE')} €`, motiv: 'geld', zahl: 'geld', ab: n })),
  ...reihe<[string, string, string, string, Motiv, keyof Zahlen, number]>([['brief', 'Post an mich', 'Einen Brief an dich geschrieben', 'BRIEF', 'brief', 'brief', 1], ['alarm1', 'Welle geritten', 'Einen Schmacht-Alarm durchgestanden', '3 MIN', 'flamme', 'alarme', 1], ['maus1', 'Erste Maus', 'Einen Auslöser gefangen', '1', 'maus', 'maeuse', 1], ['alarm10', 'Fels in der Brandung', '10 Schmacht-Alarme durchgestanden', '30 MIN', 'flamme', 'alarme', 10], ['maus25', 'Mäuseschreck', '25 Auslöser gefangen', '25', 'maus', 'maeuse', 25], ['maus100', 'Kammerjäger', '100 Auslöser gefangen', '100', 'maus', 'maeuse', 100]], ([id, name, text, band, motiv, zahl, ab]) => ({ id, art: 'krise', name, text, band, motiv, zahl, ab })),
];
export const zahlen = (d: Daten, jetzt: number): Zahlen => ({ schnips: widerstanden(d).length, tage: guteTage(d, jetzt), strecke: laengsteStrecke(d, jetzt), geld: Math.floor(bilanz(d, jetzt).geld), maeuse: gefangen(d), alarme: d.alarme.length, brief: +!!d.brief });
/** Abzeichen, die erreicht, aber noch nicht verliehen sind. Einmal verliehen bleibt verliehen. */
export function neueAbzeichen(d: Daten, jetzt: number) { const z = zahlen(d, jetzt); return ABZEICHEN.filter((a) => !d.abzeichen[a.id] && z[a.zahl] >= a.ab); }
/** Das offene Abzeichen, dem man am nächsten ist */
export function naechstes(d: Daten, z: Zahlen) { return ABZEICHEN.filter((a) => !d.abzeichen[a.id]).sort((a, b) => z[b.zahl] / b.ab - z[a.zahl] / a.ab)[0] ?? null; }
/** Noch fehlende Menge in Worten */
export function fehlt(a: Abzeichen, z: Zahlen) {
  const n = a.ab - z[a.zahl]; if (a.zahl === 'strecke') { const t = Math.floor(n / TAG); return t > 1 ? `noch ${t} Tage ohne Zigarette` : `noch ${Math.max(1, Math.ceil(n / 36e5))} Stunden ohne Zigarette`; }
  return { tage: `noch ${n} ${n === 1 ? 'guter Tag' : 'gute Tage'}`, schnips: `noch ${n} widerstehen`, geld: `noch ${n} Euro`, maeuse: `noch ${n} ${n === 1 ? 'Maus' : 'Mäuse'} fangen`, alarme: `noch ${n} ${n === 1 ? 'Alarm' : 'Alarme'} durchstehen`, brief: 'Schreib ihn im Schmacht-Alarm oder in den Einstellungen' }[a.zahl];
}
