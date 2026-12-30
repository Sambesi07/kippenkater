// Reine Rechenlogik ohne Oberfläche und ohne Speicher. Wird in test/logik.test.ts geprüft.
import { leerSpar, liesSpar, type Spar } from './sparen.ts';

export type Art = 'widerstanden' | 'geraucht';
export type Stimmung = 'gut' | 'geht so' | 'mies';
export interface Eintrag {
  id: string; art: Art; zeit: number;
  ausloeser?: string; staerke?: number; stimmung?: Stimmung; notiz?: string;
}
/** Verbrauch und Preis gelten ab einem Zeitpunkt. Änderungen wirken nie rückwirkend. */
export interface Tarif { ab: number; proTag: number; preis: number; stueck: number }
export interface Plan {
  /** Mitternacht des ersten Tages */
  start: number; von: number; wochen: number;
  /** Tage, an denen das Ziel stehen bleibt; ab zählt in Kalendertagen seit start */
  pausen: { ab: number; tage: number }[];
  /** Gesetzt, sobald der Plan beendet oder ersetzt wurde */
  bis?: number;
}
export type Sparweg = 'spardose' | 'paypal' | 'sparkonto';
export interface Daten {
  version: 2; eingerichtet: boolean; start: number; modus: 'stopp' | 'langsam';
  tarife: Tarif[]; plan: Plan | null; altePlaene: Plan[]; eintraege: Eintrag[];
  gruende: string[]; sparweg: Sparweg | null; spar: Spar;
  vibration: boolean; gesichert: number | null;
  /** Höchstes Stadium, dessen Verwandlung schon gezeigt wurde */
  gesehen: number;
  /** Smokey bewegt sich oben in den Reitern */
  regung: boolean;
  /** Nach dem letzten Rauchen kam ein Fellknäuel, beim nächsten Mal also Kopfschütteln, immer im Wechsel */
  knaeuel: boolean;
  /** voll: alle Animationen, auch wenn das Handy Bewegung reduziert. null: noch nicht gefragt */
  bewegung: 'handy' | 'voll' | null;
  /** So viele Wochenerfolge wurden schon gemeldet */
  wochen: number;
  /** Fingerführung in der Szene schon gezeigt */
  gesten: boolean;
  /** Gefangene Mäuse je Auslöser, durchgestandene Schmacht-Alarme, Abzeichen mit Zeitpunkt */
  maeuse: Record<string, number>; alarme: number[]; abzeichen: Record<string, number>;
  brief: { text: string; zeit: number } | null;
}

export const TAG = 864e5;
export const leer = (jetzt: number): Daten => ({
  version: 2, eingerichtet: false, start: jetzt, modus: 'stopp', tarife: [{ ab: jetzt, proTag: 15, preis: 8.5, stueck: 20 }], plan: null, altePlaene: [],
  eintraege: [], gruende: [], sparweg: null, spar: leerSpar(), vibration: true, gesichert: null, gesehen: 1, regung: true, knaeuel: true, bewegung: null, wochen: 0, gesten: false, maeuse: {}, alarme: [], abzeichen: {}, brief: null,
});

// ---------- Kalendertage (sommerzeitfest) ----------
export const mitternacht = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const plusTage = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const tageZwischen = (a: number, b: number) => Math.round((mitternacht(b) - mitternacht(a)) / TAG);

// ---------- Geld und Zigaretten ----------
export const geraucht = (d: Daten) => d.eintraege.filter((e) => e.art === 'geraucht');
export const tarifAm = (d: Daten, t: number) => d.tarife.findLast((x) => x.ab <= t) ?? d.tarife[0];
export const stueckpreis = (t: Tarif) => t.preis / t.stueck;

/** Gewohnter Verbrauch minus wirklich Gerauchtes in einem Zeitraum, von eingeschlossen, bis ausgeschlossen. Kann unter null liegen. */
export function saldo(d: Daten, ab: number, jetzt: number) {
  let stueck = 0, geld = 0; ab = Math.max(ab, d.start);
  d.tarife.forEach((t, i) => {
    const von = Math.max(t.ab, ab), bis = Math.min(d.tarife[i + 1]?.ab ?? jetzt, jetzt);
    if (bis > von) { const n = (bis - von) / TAG * t.proTag; stueck += n; geld += n * stueckpreis(t); }
  });
  for (const e of geraucht(d)) if (e.zeit >= ab && e.zeit < jetzt) { stueck--; geld -= stueckpreis(tarifAm(d, e.zeit)); }
  return { stueck, geld };
}
const ganz = (x: { stueck: number; geld: number }) => ({ stueck: Math.max(0, Math.floor(x.stueck + 1e-9)), geld: Math.max(0, x.geld) });
/** Alles seit dem Start. Fällt nie unter null. */
export const bilanz = (d: Daten, jetzt: number) => ganz(saldo(d, d.start, jetzt + 1));

// ---------- Rauchfreie Zeit ----------
export const letzteZigarette = (d: Daten) => geraucht(d).reduce((m, e) => Math.max(m, e.zeit), d.start);
export const rauchfreiSeit = (d: Daten, jetzt: number) => Math.max(0, jetzt - letzteZigarette(d));
/** Längste rauchfreie Strecke, die laufende eingeschlossen */
export function laengsteStrecke(d: Daten, jetzt: number) {
  const z = [d.start, ...geraucht(d).map((e) => e.zeit).filter((t) => t > d.start).sort((a, b) => a - b), jetzt];
  let m = 0; for (let i = 1; i < z.length; i++) m = Math.max(m, z[i] - z[i - 1]); return m;
}
export const amTag = (d: Daten, tag: number, art: Art) => { const a = mitternacht(tag), b = plusTage(a, 1); return d.eintraege.filter((e) => e.art === art && e.zeit >= a && e.zeit < b).length; };
/** Volle Kalendertage ohne Zigarette seit dem Start; im Langsam-Modus Tage mit eingehaltenem Ziel. Der laufende Tag zählt noch nicht. */
export function guteTage(d: Daten, jetzt: number) {
  const n = tageZwischen(d.start, jetzt), raucht = new Map<number, number>(); let gut = 0;
  for (const e of geraucht(d)) { const t = mitternacht(e.zeit); raucht.set(t, (raucht.get(t) ?? 0) + 1); }
  for (let i = 0; i < n; i++) { const tag = plusTage(mitternacht(d.start), i), menge = raucht.get(tag) ?? 0; if (menge <= (zielAm(d, tag) ?? 0)) gut++; }
  return gut;
}

// ---------- Heute und Wochen ----------
/** Der laufende Tag: Bilanz seit Mitternacht und ob er bisher als guter Tag zählt */
export function heute(d: Daten, jetzt: number) {
  const menge = amTag(d, jetzt, 'geraucht'), ziel = zielAm(d, jetzt); return { ...ganz(saldo(d, mitternacht(jetzt), jetzt + 1)), menge, ziel, gut: menge <= (ziel ?? 0) };
}
export interface Wochenerfolg { nr: number; von: number; bis: number; stueck: number; geld: number; widerstanden: number }
/** Je sieben gute Tage gibt es einen Stempel. Tage dazwischen unterbrechen nichts, sie zählen nur nicht mit. */
export function wochen(d: Daten, jetzt: number) {
  const n = tageZwischen(d.start, jetzt), raucht = new Map<number, number>(), fertig: Wochenerfolg[] = []; let gut = 0, von = mitternacht(d.start);
  for (const e of geraucht(d)) { const t = mitternacht(e.zeit); raucht.set(t, (raucht.get(t) ?? 0) + 1); }
  for (let i = 0; i < n; i++) {
    const tag = plusTage(mitternacht(d.start), i); if ((raucht.get(tag) ?? 0) > (zielAm(d, tag) ?? 0) || ++gut < 7) continue;
    const bis = plusTage(tag, 1); fertig.push({ nr: fertig.length + 1, von, bis: tag, ...ganz(saldo(d, von, bis)), widerstanden: d.eintraege.filter((e) => e.art === 'widerstanden' && e.zeit >= von && e.zeit < bis).length }); gut = 0; von = bis;
  }
  return { fertig, tage: gut };
}

/** Stadium 1 bis 5 nach rauchfreien Tagen: Anfang, 3 Tage, 2 Wochen, 1 Monat, 3 Monate */
export const STADIEN = [{ name: 'Aschenbecher', ab: 0 }, { name: 'Straßenkater', ab: 3 }, { name: 'Stubentiger', ab: 14 }, { name: 'Sportskater', ab: 30 }, { name: 'Muskelkater', ab: 90 }];
export const stadium = (d: Daten, jetzt: number) => { const n = guteTage(d, jetzt); return STADIEN.filter((s) => n >= s.ab).length; };

/** Zigaretten, die nicht vorgesehen waren: beim Sofort-Stopp alle, im Langsam-Modus nur die über dem Tagesziel */
export function ausrutscher(d: Daten) {
  const jeTag = new Map<number, number>();
  return geraucht(d).sort((a, b) => a.zeit - b.zeit).filter((e) => { const tag = mitternacht(e.zeit), n = (jeTag.get(tag) ?? 0) + 1; jeTag.set(tag, n); return e.zeit >= d.start && n > (zielAm(d, e.zeit) ?? 0); });
}
/** Frischer Ruß nach Ausrutschern, 0 bis 0,7. Verschwindet in zwei Tagen von selbst. */
export const frischerRuss = (d: Daten, jetzt: number) => Math.min(.7, ausrutscher(d).reduce((r, e) => r + (e.zeit > jetzt ? 0 : .35 * Math.max(0, 1 - (jetzt - e.zeit) / (2 * TAG))), 0));

// ---------- Langsam-Modus ----------
const planTage = (p: Plan, t: number) => { const n = tageZwischen(p.start, t); return n - p.pausen.reduce((s, x) => s + Math.min(x.tage, Math.max(0, n - x.ab)), 0); };
/** Höchstzahl für den Tag: sinkt gleichmäßig vom gewohnten Verbrauch auf null */
export const tagesziel = (p: Plan, t: number) => Math.max(0, Math.min(p.von, Math.ceil(p.von * (1 - planTage(p, t) / (p.wochen * 7)) - 1e-9)));
/** Ziel, das an einem Tag galt, auch aus früheren Plänen. null: kein Langsam-Modus an diesem Tag */
export function zielAm(d: Daten, t: number) {
  const p = [...d.altePlaene, ...(d.plan ? [d.plan] : [])].findLast((x) => t >= x.start && (x.bis === undefined || t < x.bis)); return p ? tagesziel(p, t) : null;
}
/** Modus wechseln, ohne die Vergangenheit umzuschreiben. Der heutige Tag gehört schon zum neuen Modus. */
export function wechsle(d: Daten, neu: Plan | null, jetzt: number): Partial<Daten> {
  const alt = d.plan && d.plan.start < mitternacht(jetzt) ? [{ ...d.plan, bis: mitternacht(jetzt) }] : [];
  return { modus: neu ? 'langsam' : 'stopp', plan: neu, altePlaene: [...d.altePlaene, ...alt] };
}
/** Nächster Tag, an dem das Ziel sinkt */
export function naechsterSchritt(p: Plan, jetzt: number) {
  const heute = tagesziel(p, jetzt); if (heute === 0) return null;
  for (let i = 1; i < 800; i++) { const tag = plusTage(mitternacht(jetzt), i), z = tagesziel(p, tag); if (z < heute) return { tag, ziel: z, in: i }; } return null;
}
export const planEnde = (p: Plan) => plusTage(p.start, p.wochen * 7 + p.pausen.reduce((s, x) => s + x.tage, 0));
export const pausiert = (p: Plan, jetzt: number) => { const n = tageZwischen(p.start, jetzt), x = p.pausen.at(-1); return !!x && n >= x.ab && n < x.ab + x.tage; };
export const neuerPlan = (von: number, wochen: number, jetzt: number): Plan => ({ start: mitternacht(jetzt), von, wochen, pausen: [] });
export const woche = (d: Daten, jetzt: number) => Array.from({ length: 7 }, (_, i) => {
  const tag = plusTage(mitternacht(jetzt), i - 6);
  return { tag, geraucht: amTag(d, tag, 'geraucht'), widerstanden: amTag(d, tag, 'widerstanden'), vorher: tag < mitternacht(d.start), ziel: zielAm(d, tag) };
});

// ---------- Auswertung ----------
export function nachUhrzeit(l: Eintrag[]) {
  const b = Array.from({ length: 8 }, (_, i) => ({ von: i * 3, geraucht: 0, widerstanden: 0 }));
  for (const e of l) b[Math.floor(new Date(e.zeit).getHours() / 3)][e.art]++; return b;
}
export function nachAusloeser(l: Eintrag[]) {
  const m = new Map<string, { name: string; geraucht: number; widerstanden: number; staerke: number[] }>();
  for (const e of l) if (e.ausloeser) { const x = m.get(e.ausloeser) ?? { name: e.ausloeser, geraucht: 0, widerstanden: 0, staerke: [] }; x[e.art]++; if (e.staerke) x.staerke.push(e.staerke); m.set(e.ausloeser, x); }
  return [...m.values()].map((x) => ({ ...x, summe: x.geraucht + x.widerstanden, schnitt: x.staerke.length ? x.staerke.reduce((a, b) => a + b, 0) / x.staerke.length : null })).sort((a, b) => b.summe - a.summe);
}

// ---------- Prüfen und Übernehmen gespeicherter Daten ----------
const zahl = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const liesZahlen = (v: unknown, max: number): Record<string, number> => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([k, n]) => k.length <= 60 && zahl(n, 0, max)).slice(0, 500)) as Record<string, number> : {});
/** Wandelt gespeicherte oder eingelesene Daten um. Gibt null zurück, wenn sie nicht zu gebrauchen sind. */
export function lies(roh: unknown, jetzt: number): Daten | null {
  if (!roh || typeof roh !== 'object') return null;
  const r = roh as Record<string, unknown>, d = leer(jetzt);
  if (r.version !== 2) return null;
  if (!zahl(r.start, 0, 4e12) || !Array.isArray(r.eintraege) || !Array.isArray(r.tarife) || !r.tarife.length) return null;
  const tarife = (r.tarife as Tarif[]).filter((t) => t && zahl(t.ab, 0, 4e12) && zahl(t.proTag, 1, 200) && zahl(t.preis, .01, 1000) && zahl(t.stueck, 1, 500)).map(({ ab, proTag, preis, stueck }) => ({ ab, proTag, preis, stueck })).sort((a, b) => a.ab - b.ab);
  if (!tarife.length) return null;
  const ids = new Set<string>(), eintraege: Eintrag[] = [];
  for (const e of r.eintraege as Eintrag[]) {
    if (!e || !text(e.id, 80) || ids.has(e.id) || !['widerstanden', 'geraucht'].includes(e.art) || !zahl(e.zeit, 0, 4e12)) continue; ids.add(e.id);
    const n: Eintrag = { id: e.id, art: e.art, zeit: e.zeit };
    if (text(e.ausloeser, 60) && e.ausloeser) n.ausloeser = e.ausloeser; if (zahl(e.staerke, 1, 5)) n.staerke = e.staerke; if (['gut', 'geht so', 'mies'].includes(e.stimmung as string)) n.stimmung = e.stimmung; if (text(e.notiz, 1000) && e.notiz) n.notiz = e.notiz;
    eintraege.push(n);
  }
  const liesPlan = (p: Plan | null | undefined): Plan | null => (p && zahl(p.start, 0, 4e12) && zahl(p.von, 1, 200) && zahl(p.wochen, 1, 104) && Array.isArray(p.pausen) ? { start: p.start, von: p.von, wochen: p.wochen, pausen: p.pausen.filter((x) => x && zahl(x.ab, 0, 5000) && zahl(x.tage, 1, 366)).map(({ ab, tage }) => ({ ab, tage })), ...(zahl(p.bis, 0, 4e12) ? { bis: p.bis } : {}) } : null);
  const plan = r.modus === 'langsam' ? liesPlan(r.plan as Plan) : null;
  return {
    ...d, eingerichtet: r.eingerichtet === true, start: r.start as number, tarife, eintraege: eintraege.sort((a, b) => a.zeit - b.zeit), plan, modus: plan ? 'langsam' : 'stopp', altePlaene: (Array.isArray(r.altePlaene) ? r.altePlaene as Plan[] : []).map(liesPlan).filter((x): x is Plan => !!x && x.bis !== undefined),
    gruende: Array.isArray(r.gruende) ? (r.gruende as unknown[]).filter((g): g is string => text(g, 200) && !!g).slice(0, 20) : [],
    sparweg: ['spardose', 'paypal', 'sparkonto'].includes(r.sparweg as string) ? r.sparweg as Sparweg : null,
    spar: liesSpar(r.spar, r.sparziel),
    vibration: r.vibration !== false, gesichert: zahl(r.gesichert, 0, 4e12) ? r.gesichert as number : null, gesehen: zahl(r.gesehen, 1, 5) ? Math.floor(r.gesehen as number) : 1, gesten: r.gesten === true, regung: r.regung !== false, knaeuel: r.knaeuel !== false, bewegung: r.bewegung === 'voll' || r.bewegung === 'handy' ? r.bewegung : null, wochen: zahl(r.wochen, 0, 1e4) ? Math.floor(r.wochen as number) : 0,
    maeuse: liesZahlen(r.maeuse, 1e5), abzeichen: liesZahlen(r.abzeichen, 4e12), alarme: Array.isArray(r.alarme) ? (r.alarme as unknown[]).filter((t): t is number => zahl(t, 0, 4e12)).slice(-2000) : [],
    brief: r.brief && typeof r.brief === 'object' && text((r.brief as Daten['brief'])!.text, 4000) && zahl((r.brief as Daten['brief'])!.zeit, 0, 4e12) ? { text: (r.brief as Daten['brief'])!.text, zeit: (r.brief as Daten['brief'])!.zeit } : null,
  };
}

/** Zahl aus einem Eingabefeld, mit Komma oder Punkt */
export const leseZahl = (s: string) => { const t = s.trim().replace(/\s|€/g, ''); return /^\d+([.,]\d{1,2})?$/.test(t) ? Number(t.replace(',', '.')) : NaN; };
