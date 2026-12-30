// Rechenlogik fürs Sparen, ohne Oberfläche. Alle Beträge in ganzen Cent. Wird in test/sparen.test.ts geprüft.
// Erspart = nicht verraucht (aus logik.ts). Weggelegt = vom Nutzer bestätigte Einzahlungen. Nur Weggelegtes zählt für Ziele.
import { TAG, bilanz, mitternacht, plusTage, stueckpreis, tarifAm, type Daten } from './logik.ts';

export interface Ziel { id: string; name: string; cent: number; /** Motivname oder eigenes Foto als data:-Adresse */ bild: string; bis?: number; gefeiert?: number; gekauft?: number }
/** ein: weggelegt, um: umverteilt (Summe null), kauf: ausgegeben. teile: Ziel-Kennung oder FREI → Cent */
export interface Buchung { id: string; zeit: number; art: 'ein' | 'um' | 'kauf'; teile: Record<string, number> }
export interface Spar {
  ziele: Ziel[]; haupt: string | null; buchungen: Buchung[];
  /** Kassensturz: Wochentag (0 = Sonntag) und Minute des Tages; bis spaeter nicht erinnern */
  tag: number; minute: number; spaeter: number;
  /** PayPal wurde geöffnet, das Ja des Nutzers fehlt noch */
  wartet: Record<string, number> | null;
  /** Abgehakte Schritte der Anleitungen */
  schritte: string[];
  /** Nutzer hat schon PayPal und legt fürs Sparen ein zweites Konto an */
  zweitkonto: boolean;
}
export const FREI = 'frei';
export const leerSpar = (): Spar => ({ ziele: [], haupt: null, buchungen: [], tag: 0, minute: 1080, spaeter: 0, wartet: null, schritte: [], zweitkonto: true });
export const kennung = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
export const cent = (euro: number) => Math.round(euro * 100);

const summe = (t: Record<string, number>) => Object.values(t).reduce((a, b) => a + b, 0);
export const stand = (s: Spar, id: string) => s.buchungen.reduce((n, b) => n + (b.teile[id] ?? 0), 0);
/** Alles, was gerade im Glas liegt */
export const topf = (s: Spar) => s.buchungen.reduce((n, b) => n + summe(b.teile), 0);
/** Alles, was je weggelegt wurde. Ausrutscher und Käufe ändern daran nichts. */
export const weggelegt = (s: Spar) => s.buchungen.reduce((n, b) => n + (b.art === 'ein' ? summe(b.teile) : 0), 0);
export const erspart = (d: Daten, jetzt: number) => Math.floor(bilanz(d, jetzt).geld * 100 + 1e-6);
export const offen = (d: Daten, jetzt: number) => Math.max(0, erspart(d, jetzt) - weggelegt(d.spar));

export const offeneZiele = (s: Spar) => s.ziele.filter((z) => !z.gekauft);
export const hauptziel = (s: Spar) => offeneZiele(s).find((z) => z.id === s.haupt) ?? offeneZiele(s)[0] ?? null;
export const anteil = (s: Spar, z: Ziel) => Math.max(0, Math.min(1, stand(s, z.id) / z.cent));
/** Ganze Prozent. 100 erst, wenn wirklich alles da ist. */
export const prozent = (a: number) => Math.floor(a * 100 + 1e-9);
/** Höchste Marke, die zwischen zwei Ständen neu erreicht wurde, sonst 0 */
export const marke = (vor: number, nach: number) => [100, 75, 50, 25].find((m) => vor * 100 < m - 1e-9 && nach * 100 >= m - 1e-9) ?? 0;

/** Verteilt eine Einzahlung: andere Ziele bekommen ihren Teil, das Hauptziel den Rest. Ohne Ziel liegt es frei im Glas. */
export function teileAuf(s: Spar, betrag: number, andere: Record<string, number> = {}) {
  const h = hauptziel(s)?.id ?? FREI, t: Record<string, number> = {}; let rest = betrag;
  for (const [id, n] of Object.entries(andere)) if (n > 0 && id !== h) { t[id] = n; rest -= n; }
  if (rest > 0) t[h] = rest; return rest < 0 ? null : t;
}
const dazu = (s: Spar, art: Buchung['art'], teile: Record<string, number>, zeit: number): Spar => ({ ...s, buchungen: [...s.buchungen, { id: kennung(), zeit, art, teile }] });
export const zahleEin = (s: Spar, teile: Record<string, number>, jetzt: number): Spar => ({ ...dazu(s, 'ein', teile, jetzt), wartet: null, spaeter: 0 });
export const verteileUm = (s: Spar, von: string, nach: string, n: number, jetzt: number): Spar | null => (von === nach || n <= 0 || n > stand(s, von) ? null : dazu(s, 'um', { [von]: -n, [nach]: n }, jetzt));
/** Betrag des Ziels wird abgezogen, was darüber hinaus gespart war, bleibt frei im Glas */
export function kaufe(s: Spar, id: string, jetzt: number): Spar | null {
  const z = s.ziele.find((x) => x.id === id), da = stand(s, id); if (!z || z.gekauft || da < z.cent) return null;
  const n = dazu(s, 'kauf', { [id]: -da, ...(da > z.cent ? { [FREI]: da - z.cent } : {}) }, jetzt); n.ziele = s.ziele.map((x) => (x.id === id ? { ...x, gekauft: jetzt } : x));
  n.haupt = hauptziel({ ...n, haupt: s.haupt === id ? null : s.haupt })?.id ?? null; return n;
}
/** Nimmt eine Buchung zurück. null, wenn das Geld inzwischen woanders steckt. */
export function nimmZurueck(s: Spar, id: string): Spar | null {
  const b = s.buchungen.find((x) => x.id === id); if (!b) return null;
  const n = { ...s, buchungen: s.buchungen.filter((x) => x.id !== id) }; if (Object.keys(b.teile).some((k) => stand(n, k) < 0)) return null;
  if (b.art === 'kauf') n.ziele = n.ziele.map((z) => (b.teile[z.id] ? (({ gekauft: _, ...rest }) => rest)(z) : z));
  // Wieder unter dem Ziel: Beim nächsten Erreichen darf neu gejubelt werden
  n.ziele = n.ziele.map((z) => (z.gefeiert && !z.gekauft && stand(n, z.id) < z.cent ? (({ gefeiert: _, ...rest }) => rest)(z) : z)); return n;
}
/** Neues oder geändertes Ziel. Freies Geld wandert ins allererste Ziel. */
export function setzeZiel(s: Spar, z: Ziel, alsHaupt: boolean, jetzt: number): Spar {
  const gab = s.ziele.some((x) => x.id === z.id), erstes = !gab && !offeneZiele(s).length, frei = stand(s, FREI);
  if (z.gefeiert && stand(s, z.id) < z.cent) z = (({ gefeiert: _, ...rest }) => rest)(z);
  const n: Spar = { ...s, ziele: gab ? s.ziele.map((x) => (x.id === z.id ? z : x)) : [...s.ziele, z], haupt: alsHaupt || erstes ? z.id : s.haupt };
  return erstes && frei > 0 ? dazu(n, 'um', { [FREI]: -frei, [z.id]: frei }, jetzt) : n;
}
/** Löscht ein Ziel. Sein Geld bleibt weggelegt und liegt danach frei im Glas. */
export function loescheZiel(s: Spar, id: string): Spar {
  const buchungen = s.buchungen.map((b) => { if (!(id in b.teile)) return b; const { [id]: n, ...t } = b.teile, f = (t[FREI] ?? 0) + n; if (f) t[FREI] = f; else delete t[FREI]; return { ...b, teile: t }; }).filter((b) => Object.keys(b.teile).length);
  const w = s.wartet && id in s.wartet ? (({ [id]: n, ...t }) => ({ ...t, [FREI]: (t[FREI] ?? 0) + n }))(s.wartet) : s.wartet;
  const n = { ...s, ziele: s.ziele.filter((z) => z.id !== id), buchungen, wartet: w }; return { ...n, haupt: hauptziel({ ...n, haupt: s.haupt === id ? null : s.haupt })?.id ?? null };
}

/** So viele nicht gerauchte Zigaretten entsprechen dem Betrag, zum heutigen Stückpreis */
export const alsZigaretten = (d: Daten, c: number, jetzt: number) => Math.ceil(c / 100 / stueckpreis(tarifAm(d, jetzt)) - 1e-9);
/** Tempo aus den Einzahlungen der letzten vier Wochen, in Cent je Tag. Die erste Einzahlung gilt für die Zeit seit dem Start. */
export function tempo(d: Daten, jetzt: number) {
  const ein = d.spar.buchungen.filter((b) => b.art === 'ein'), seit = jetzt - 28 * TAG, im = ein.filter((b) => b.zeit > seit); if (!im.length) return 0;
  const erste = Math.min(...ein.map((b) => b.zeit)), von = erste > seit ? Math.min(d.start, erste) : seit; return im.reduce((n, b) => n + summe(b.teile), 0) / Math.max(7, (jetzt - von) / TAG);
}
/** Voraussichtlicher Tag, an dem das Ziel voll ist. null: noch keine Grundlage oder weiter weg als zehn Jahre */
export function voraussicht(d: Daten, z: Ziel, jetzt: number) {
  const rest = z.cent - stand(d.spar, z.id), t = tempo(d, jetzt); if (rest <= 0) return jetzt; if (!t) return null;
  const tage = Math.ceil(rest / t); return tage > 3650 ? null : plusTage(jetzt, tage);
}
/** Nötiger Betrag je Woche bis zum Wunschdatum, null wenn es vorbei ist */
export const jeWoche = (s: Spar, z: Ziel, jetzt: number) => (!z.bis || z.bis <= jetzt ? null : Math.ceil(Math.max(0, z.cent - stand(s, z.id)) / Math.max(1, (z.bis - jetzt) / (7 * TAG))));

// ---------- Kassensturz ----------
const amTage = (t: number, minute: number) => { const x = new Date(mitternacht(t)); x.setHours(0, minute); return x.getTime(); };
export function letzterTermin(s: Spar, jetzt: number) { for (let i = 0; i < 8; i++) { const t = plusTage(mitternacht(jetzt), -i), z = amTage(t, s.minute); if (new Date(t).getDay() === s.tag && z <= jetzt) return z; } return 0; }
export const naechsterTermin = (s: Spar, jetzt: number) => { for (let i = 0; ; i++) { const t = plusTage(mitternacht(jetzt), i), z = amTage(t, s.minute); if (new Date(t).getDay() === s.tag && z > jetzt) return z; } };
/** Kassensturz ist dran: Termin vorbei, seitdem nichts weggelegt, mindestens ein Euro offen, nicht verschoben */
export function faellig(d: Daten, jetzt: number) {
  const s = d.spar, t = letzterTermin(s, jetzt); return jetzt >= s.spaeter && t > d.start && offen(d, jetzt) >= 100 && !s.buchungen.some((b) => b.art === 'ein' && b.zeit >= t);
}
/** Morgen früh wieder */
export const morgen = (jetzt: number) => amTage(plusTage(jetzt, 1), 540);

/** Wöchentlicher Kalendereintrag. Ohne Beträge und ohne Ziele, weil Kalender oft geteilt sind. */
export function kalender(s: Spar, jetzt: number) {
  const t = new Date(naechsterTermin(s, jetzt)), z = (n: number) => String(n).padStart(2, '0'), ort = (x: Date) => `${x.getFullYear()}${z(x.getMonth() + 1)}${z(x.getDate())}T${z(x.getHours())}${z(x.getMinutes())}00`;
  const utc = new Date(jetzt).toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kippenkater//Kassensturz//DE', 'BEGIN:VEVENT', 'UID:kassensturz@kippenkater', `DTSTAMP:${utc}`, `DTSTART:${ort(t)}`, 'DURATION:PT10M', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Kassensturz mit Smokey', 'DESCRIPTION:Kippenkater öffnen und das Ersparte weglegen.', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Kassensturz mit Smokey', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

// ---------- Bilder ----------
export const MOTIVE = ['stern', 'kopfhoerer', 'reise', 'rad', 'handy', 'schuhe', 'konsole', 'kamera', 'sofa', 'essen', 'geschenk'] as const;
export type Zielmotiv = (typeof MOTIVE)[number];
const RATE: [RegExp, Zielmotiv][] = [[/kopfh|hörer|musik|lautspr|konzert|box/, 'kopfhoerer'], [/urlaub|reise|flug|meer|strand|hotel|wochenend|koffer/, 'reise'], [/rad\b|fahrr|bike|roller/, 'rad'], [/handy|phone|tablet|laptop|computer|uhr/, 'handy'], [/schuh|sneaker|stiefel|kleid|jacke/, 'schuhe'], [/konsole|playst|xbox|switch|spiel|controller/, 'konsole'], [/kamera|foto|objektiv/, 'kamera'], [/sofa|couch|sessel|möbel|bett|wohnung/, 'sofa'], [/essen|restaurant|thunfisch|fisch|dinner/, 'essen'], [/geschenk|geburtstag|weihnacht/, 'geschenk']];
/** Passendes Motiv zum Namen, solange der Nutzer keins gewählt hat */
export const rateBild = (name: string): Zielmotiv => RATE.find(([r]) => r.test(name.toLowerCase()))?.[1] ?? 'stern';
export const neuesZiel = (name: string, c: number): Ziel => ({ id: kennung(), name, cent: c, bild: rateBild(name) });

// ---------- Prüfen gespeicherter Daten ----------
const zahl = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const text = (v: unknown, max: number): v is string => typeof v === 'string' && !!v && v.length <= max;
export const FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const bildOk = (v: unknown): v is string => text(v, 2e5) && ((MOTIVE as readonly string[]).includes(v) || FOTO.test(v));
/** alt: Sparziel aus Sicherungen vor Etappe 8, Betrag in Euro */
export function liesSpar(roh: unknown, alt: unknown): Spar {
  const l = leerSpar();
  if (!roh || typeof roh !== 'object') { const a = alt as { name: string; betrag: number } | null | undefined; if (a && text(a.name, 80) && zahl(a.betrag, .01, 1e6)) { const z = { id: 'erstes', name: a.name, cent: Math.max(1, cent(a.betrag)), bild: rateBild(a.name) }; return { ...l, ziele: [z], haupt: z.id }; } return l; }
  const r = roh as Record<string, unknown>, ids = new Set<string>([FREI]), ziele: Ziel[] = [];
  for (const z of (Array.isArray(r.ziele) ? r.ziele : []) as Ziel[]) {
    if (!z || !text(z.id, 80) || ids.has(z.id) || !text(z.name, 80) || !zahl(z.cent, 1, 1e8) || !Number.isInteger(z.cent)) continue; ids.add(z.id);
    ziele.push({ id: z.id, name: z.name, cent: z.cent, bild: bildOk(z.bild) ? z.bild : rateBild(z.name), ...(zahl(z.bis, 1, 4e12) ? { bis: z.bis } : {}), ...(zahl(z.gefeiert, 1, 4e12) ? { gefeiert: z.gefeiert } : {}), ...(zahl(z.gekauft, 1, 4e12) ? { gekauft: z.gekauft } : {}) });
  }
  // Geld für unbekannte Ziele geht nicht verloren, es liegt dann frei
  const teile = (t: unknown) => { const n: Record<string, number> = {}; if (t && typeof t === 'object') for (const [k, v] of Object.entries(t)) if (zahl(v, -1e8, 1e8) && Number.isInteger(v)) { const z = ids.has(k) ? k : FREI; n[z] = (n[z] ?? 0) + v; } return n; };
  const da = new Set<string>(), buchungen: Buchung[] = [];
  for (const b of (Array.isArray(r.buchungen) ? r.buchungen : []) as Buchung[]) {
    if (!b || !text(b.id, 80) || da.has(b.id) || !zahl(b.zeit, 0, 4e12) || !['ein', 'um', 'kauf'].includes(b.art)) continue;
    const t = teile(b.teile), s = summe(t); if (!Object.keys(t).length || (b.art === 'ein' && Object.values(t).some((n) => n <= 0)) || (b.art === 'um' && s !== 0) || (b.art === 'kauf' && s >= 0)) continue;
    da.add(b.id); buchungen.push({ id: b.id, zeit: b.zeit, art: b.art, teile: t });
  }
  const w = r.wartet ? teile(r.wartet) : {};
  return { ziele, haupt: text(r.haupt, 80) && ids.has(r.haupt) && r.haupt !== FREI ? r.haupt : null, buchungen, tag: zahl(r.tag, 0, 6) ? Math.floor(r.tag) : l.tag, minute: zahl(r.minute, 0, 1439) ? Math.floor(r.minute) : l.minute, spaeter: zahl(r.spaeter, 0, 4e12) ? r.spaeter : 0, wartet: Object.keys(w).length && Object.values(w).every((n) => n > 0) ? w : null, schritte: Array.isArray(r.schritte) ? r.schritte.filter((x): x is string => text(x, 40)).slice(0, 50) : [], zweitkonto: r.zweitkonto !== false };
}
