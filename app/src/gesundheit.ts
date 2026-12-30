// Was sich nach dem Rauchstopp im Körper bessert. Sinngemäß nach WHO (Stand 25.02.2020), BIÖG (07.02.2025), CDC (15.05.2024) und NHS, geprüft am 29.12.2026.
// Bei Zeitspannen steht `ab` für den Anfang der Spanne.
const M = 6e4, STD = 36e5, TAG = 864e5, JAHR = 365.25 * TAG;
export const QUELLEN = {
  who: { name: 'WHO', url: 'https://www.who.int/news-room/questions-and-answers/item/tobacco-health-benefits-of-smoking-cessation' },
  bioeg: { name: 'BIÖG, rauchfrei-info.de', url: 'https://rauchfrei-info.de/der-rauchstopp/vorteile/gesundheit/' },
  cdc: { name: 'CDC (USA)', url: 'https://www.cdc.gov/tobacco/about/benefits-of-quitting.html' },
  nhs: { name: 'NHS (Großbritannien)', url: 'https://www.nhs.uk/better-health/quit-smoking/benefits-of-quitting-smoking/' },
  ucl: { name: 'Jackson u. a., Addiction 2024', url: 'https://discovery.ucl.ac.uk/id/eprint/10203237' },
  gesetz: { name: '§ 4 Tabakerzeugnisgesetz', url: 'https://www.gesetze-im-internet.de/tabakerzg/__4.html' },
};
export type Quelle = keyof typeof QUELLEN;
export type Bereich = 'herz' | 'lunge' | 'blut' | 'sinne' | 'krebs';
export const BEREICHE: Record<Bereich, { name: string; ohneZeit?: string; quelle?: Quelle }> = {
  herz: { name: 'Herz und Kreislauf', ohneZeit: 'Herz und Muskeln werden besser durchblutet. Bewegung fällt dir leichter.', quelle: 'nhs' },
  lunge: { name: 'Lunge und Atmung', ohneZeit: 'Das Risiko für Bronchitis und Lungenentzündung sinkt.', quelle: 'cdc' },
  blut: { name: 'Blut und Sauerstoff' },
  sinne: { name: 'Sinne, Haut und Stimmung', ohneZeit: 'Mehr Sauerstoff erreicht deine Haut, sie wirkt frischer. Teer verfärbt deine Zähne nicht weiter.', quelle: 'nhs' },
  krebs: { name: 'Krebsrisiko', ohneZeit: 'Auch das Risiko für Krebs an Magen, Leber und Darm wird kleiner.', quelle: 'cdc' },
};
export interface Schritt { id: string; bereich: Bereich; ab: number; wann: string; kurz: string; was: string; mehr: string; quellen: Quelle[] }
export const SCHRITTE: Schritt[] = [
  { id: 'puls', bereich: 'herz', ab: 20 * M, wann: '20 Minuten', kurz: 'Puls und Blutdruck sinken', was: 'Herzfrequenz und Blutdruck sinken.', mehr: 'Nikotin treibt dein Herz an. Ohne Nachschub darf es wieder ruhiger schlagen.', quellen: ['who'] },
  { id: 'co', bereich: 'blut', ab: 12 * STD, wann: '12 Stunden', kurz: 'Kohlenmonoxid ist raus', was: 'Der Kohlenmonoxid-Wert im Blut ist wieder normal.', mehr: 'Kohlenmonoxid besetzt im Blut den Platz für Sauerstoff. Jetzt ist er wieder frei. CDC und BIÖG rechnen mit etwas mehr Zeit, von einem bis zu einigen Tagen.', quellen: ['who', 'bioeg', 'cdc'] },
  { id: 'nikotin', bereich: 'blut', ab: TAG, wann: '1 Tag bis wenige Tage', kurz: 'Nikotin ist abgebaut', was: 'Das Nikotin im Blut ist abgebaut.', mehr: 'Dein Körper verlangt jetzt danach, das macht die ersten Tage schwer. Genau dafür ist der Schmacht-Alarm da.', quellen: ['cdc', 'bioeg'] },
  { id: 'nase', bereich: 'sinne', ab: 3 * TAG, wann: 'Tage bis Wochen', kurz: 'Geschmack und Geruch kommen zurück', was: 'Du schmeckst und riechst wieder besser.', mehr: 'Probier etwas, das du lange nicht richtig geschmeckt hast. Kaffee, Brot, eine Orange.', quellen: ['nhs'] },
  { id: 'atem', bereich: 'lunge', ab: 3 * TAG, wann: 'Tage bis Wochen', kurz: 'Atmen fällt leichter', was: 'Du atmest leichter und hast mehr Energie.', mehr: 'Nimm die Treppe als Test. Und in zwei Wochen noch einmal.', quellen: ['nhs'] },
  { id: 'kreislauf', bereich: 'herz', ab: 14 * TAG, wann: '2 bis 12 Wochen', kurz: 'Der Kreislauf wird besser', was: 'Dein Kreislauf wird besser.', mehr: 'Das Blut kommt leichter überall an. Ein guter Zeitpunkt, dich mehr zu bewegen.', quellen: ['who'] },
  { id: 'lunge', bereich: 'lunge', ab: 14 * TAG, wann: '2 bis 12 Wochen', kurz: 'Die Lunge leistet mehr', was: 'Deine Lunge leistet mehr.', mehr: 'Das merkst du beim Spazieren, Tragen und Treppensteigen.', quellen: ['who'] },
  { id: 'husten', bereich: 'lunge', ab: 30 * TAG, wann: '1 bis 12 Monate', kurz: 'Husten und Atemnot lassen nach', was: 'Husten und Kurzatmigkeit lassen nach.', mehr: 'Das geht langsam und nicht jeden Tag gleich gut. Wird der Husten schlimmer oder bleibt er, lass ihn ärztlich ansehen.', quellen: ['bioeg', 'cdc', 'who'] },
  { id: 'kopf', bereich: 'sinne', ab: 42 * TAG, wann: '6 Wochen', kurz: 'Die Stimmung wird stabiler', was: 'Viele spüren jetzt weniger Angst, Stress und Niedergeschlagenheit.', mehr: 'Rauchen beruhigt vor allem den Entzug, den es selbst auslöst. Dieser Kreis ist jetzt durchbrochen.', quellen: ['nhs'] },
  { id: 'infarkt', bereich: 'herz', ab: JAHR, wann: '1 Jahr', kurz: 'Das Herzinfarktrisiko sinkt stark', was: 'Das Risiko für einen Herzinfarkt ist etwa halb so hoch wie bei Menschen, die weiterrauchen.', mehr: 'BIÖG und CDC schreiben vorsichtiger: In den ersten 1 bis 2 Jahren sinkt es deutlich.', quellen: ['nhs', 'bioeg', 'cdc'] },
  { id: 'schlaganfall', bereich: 'herz', ab: 5 * JAHR, wann: '5 bis 10 Jahre', kurz: 'Das Schlaganfallrisiko sinkt', was: 'Das Risiko für einen Schlaganfall sinkt.', mehr: 'Deine Gefäße profitieren über Jahre davon, dass kein Rauch mehr nachkommt.', quellen: ['bioeg', 'cdc'] },
  { id: 'rachen', bereich: 'krebs', ab: 5 * JAHR, wann: '5 bis 10 Jahre', kurz: 'Mund, Rachen und Kehlkopf', was: 'Das zusätzliche Risiko für Krebs in Mund, Rachen und Kehlkopf halbiert sich.', mehr: 'Gemeint ist der Teil des Risikos, der durch das Rauchen dazukam.', quellen: ['bioeg', 'cdc'] },
  { id: 'lungenkrebs', bereich: 'krebs', ab: 10 * JAHR, wann: '10 Jahre', kurz: 'Das Lungenkrebsrisiko halbiert sich', was: 'Das Lungenkrebsrisiko ist etwa halb so hoch wie bei Menschen, die weiterrauchen.', mehr: 'Die CDC rechnet mit 10 bis 15 Jahren.', quellen: ['who', 'bioeg', 'cdc'] },
  { id: 'blase', bereich: 'krebs', ab: 10 * JAHR, wann: '10 Jahre', kurz: 'Blase, Speiseröhre und Niere', was: 'Das Risiko für Krebs an Blase, Speiseröhre und Niere sinkt.', mehr: 'Auch diese Organe kommen mit den Giften aus dem Rauch in Kontakt.', quellen: ['bioeg', 'cdc'] },
  { id: 'khk', bereich: 'herz', ab: 15 * JAHR, wann: '15 Jahre', kurz: 'Das Herz fast wie nie geraucht', was: 'Das Risiko für eine koronare Herzkrankheit ist fast so niedrig wie bei Menschen, die nicht rauchen.', mehr: 'Koronare Herzkrankheit heißt: verengte Gefäße am Herzen, die häufigste Ursache für Herzinfarkte.', quellen: ['who', 'bioeg', 'cdc'] },
  { id: 'bauch', bereich: 'krebs', ab: 20 * JAHR, wann: '20 Jahre', kurz: 'Fast wie nie geraucht', was: 'Das Risiko für Krebs in Mund, Rachen, Kehlkopf und Bauchspeicheldrüse liegt nahe an dem von Menschen, die nicht rauchen.', mehr: 'Für die Bauchspeicheldrüse nennt die WHO schon nach 10 Jahren einen Rückgang.', quellen: ['bioeg', 'cdc'] },
];
/** Gewonnene Lebensjahre gegenüber Weiterrauchen, nach Alter beim Aufhören (WHO) */
export const LEBENSJAHRE = [{ alter: 30, jahre: 10 }, { alter: 40, jahre: 9 }, { alter: 50, jahre: 6 }, { alter: 60, jahre: 3 }];
/** Je Zigarette im Schnitt rund 20 Minuten Lebenszeit (Männer 17, Frauen 22) */
export const LEBENSZEIT = 20 * M;
/** Gesetzliche Höchstwerte im Rauch einer Zigarette, in Milligramm */
export const IM_RAUCH = { teer: 10, co: 10, nikotin: 1 };

const vorher = (l: Schritt[], frei: number) => l.reduce((m, s) => (s.ab <= frei ? Math.max(m, s.ab) : m), 0);
/** Nächster Schritt im Körper und wie weit der Weg dorthin schon ist (0 bis 1) */
export function naechster(frei: number, l = SCHRITTE) {
  const s = l.find((x) => x.ab > frei); if (!s) return null; const von = vorher(l, frei);
  return { schritt: s, anteil: (frei - von) / (s.ab - von), rest: s.ab - frei };
}
/** Stand eines Bereichs: erreichte Schritte, dazu der angefangene als Bruchteil */
export function bereichStand(b: Bereich, frei: number) {
  const l = SCHRITTE.filter((s) => s.bereich === b), da = l.filter((s) => s.ab <= frei).length, n = naechster(frei, l);
  return { liste: l, da, naechster: n, anteil: (da + (n?.anteil ?? 0)) / l.length };
}
