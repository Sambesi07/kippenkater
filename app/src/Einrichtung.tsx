import { useEffect, useRef, useState, type ReactNode } from 'react';
import { leseZahl, neuerPlan, tagesziel, plusTage, planEnde, type Daten, type Sparweg } from './logik.ts';
import { aendere, daten } from './speicher.ts';
import { Feld, Spricht, Symbol, Wahl, Zaehler, datum, euro, type Pose } from './teile.tsx';
import { Gruende, WEGE, Wochen } from './Formulare.tsx';
import { Schriftzug } from './Schriftzug.tsx';
import { Wiederherstellen } from './Sicherung.tsx';
import { Installieren } from './Installieren.tsx';
import { useZurueck } from './geraet.ts';
import { cent, leerSpar, neuesZiel } from './sparen.ts';

const lokal = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
export function Einrichtung() {
  const [nr, setzeNr] = useState(0), [geprueft, setzeGeprueft] = useState(false), kopf = useRef<HTMLHeadingElement>(null), erst = useRef(true);
  const [proTag, setzeProTag] = useState(15), [preis, setzePreis] = useState('8,50'), [stueck, setzeStueck] = useState(20);
  const [modus, setzeModus] = useState<Daten['modus'] | null>(null), [wochen, setzeWochen] = useState(8), [schon, setzeSchon] = useState<'jetzt' | 'schon'>('jetzt'), [seit, setzeSeit] = useState(() => lokal(Date.now()));
  const [gruende, setzeGruende] = useState<string[]>([]), [weg, setzeWeg] = useState<Sparweg | null>(null), [ziel, setzeZiel] = useState(''), [betrag, setzeBetrag] = useState('');
  useEffect(() => { if (erst.current) { erst.current = false; return; } kopf.current?.focus(); document.querySelector('.einrichtung main')?.scrollTo(0, 0); }, [nr]);

  useZurueck(nr > 0, () => { setzeGeprueft(false); setzeNr((n) => Math.max(0, n - 1)); });
  const p = leseZahl(preis), b = leseZahl(betrag), s = new Date(seit).getTime(), jetzt = Date.now();
  const fPreis = !(p > 0 && p <= 1000) ? 'Bitte einen Preis eingeben, zum Beispiel 8,50.' : '', fSeit = modus === 'stopp' && schon === 'schon' && !(s <= jetzt + 6e4 && s > 0) ? 'Bitte einen Zeitpunkt in der Vergangenheit wählen.' : '';
  const fZiel = !ziel.trim() && betrag.trim() ? 'Wofür soll das Geld sein?' : '', fBetrag = (ziel.trim() || betrag.trim()) && !(b > 0 && b <= 1e6) ? 'Bitte einen Betrag eingeben, zum Beispiel 150.' : '';
  const monat = proTag * p / stueck * 30, plan = neuerPlan(proTag, wochen, jetzt);
  const fertig = () => {
    const start = modus === 'stopp' && schon === 'schon' ? Math.min(s, Date.now()) : Date.now();
    const erstes = ziel.trim() && b > 0 ? [neuesZiel(ziel.trim(), cent(b))] : [];
    aendere({ eingerichtet: true, start, modus: modus!, tarife: [{ ab: start, proTag, preis: p, stueck }], plan: modus === 'langsam' ? neuerPlan(proTag, wochen, start) : null, altePlaene: [], eintraege: daten().eintraege, gruende, sparweg: weg, spar: { ...leerSpar(), ziele: erstes, haupt: erstes[0]?.id ?? null } });
    navigator.storage?.persist?.().catch(() => {});
  };
  const seiten: { titel: string; pose: Pose; spruch: ReactNode; ok: boolean; weiter?: string; inhalt: ReactNode }[] = [
    { titel: 'Kippenkater', pose: 'grimmig', spruch: 'Ich bin Smokey. Du willst aufhören? Ich auch.', ok: true, weiter: 'Los geht’s', inhalt: <>
      <Installieren anfang />
      <p>Vier kurze Schritte, dann sitzt Smokey auf seiner Mauer und rechnet mit.</p>
      <p>Alles, was du eingibst, bleibt auf diesem Handy. Es gibt kein Konto und keine Anmeldung.</p>
      <p className="leise">Die App ersetzt keine ärztliche Beratung.</p><Wiederherstellen /></> },
    { titel: 'Wie viel rauchst du?', pose: 'vorne', spruch: 'Ehrlich sein. Ich petze nicht.', ok: !fPreis, inhalt: <>
      <Zaehler name="Zigaretten pro Tag" wert={proTag} setze={setzeProTag} /><Feld name="Preis pro Packung" wert={preis} setze={setzePreis} nach="€" inputMode="decimal" fehler={geprueft ? fPreis : ''} /><Zaehler name="Zigaretten pro Packung" wert={stueck} setze={setzeStueck} />
      {!fPreis && <p className="ergebnis">Das sind rund <b>{euro(monat)}</b> im Monat.</p>}</> },
    { titel: 'Wie willst du aufhören?', pose: 'rechts', spruch: modus === 'langsam' ? 'Langsam zählt auch. Hauptsache abwärts.' : modus === 'stopp' ? 'Mutig. Gefällt mir. Sag’s keinem.' : 'Beides geht. Such dir was aus.', ok: !!modus && !fSeit, inhalt: <>
      <Wahl name="Weg" wert={modus} setze={setzeModus} liste={[{ wert: 'stopp', titel: 'Sofort aufhören', text: 'Ab jetzt keine mehr.' }, { wert: 'langsam', titel: 'Langsam reduzieren', text: 'Ein Tagesziel, das Schritt für Schritt auf null sinkt.' }]} />
      {geprueft && !modus && <p className="fehler" role="alert">Bitte wähle einen Weg.</p>}
      {modus === 'stopp' && <><h2>Wann war die letzte Zigarette?</h2><Wahl name="Beginn" wert={schon} setze={setzeSchon} liste={[{ wert: 'jetzt', titel: 'Eben gerade' }, { wert: 'schon', titel: 'Ist schon länger her' }]} />{schon === 'schon' && <Feld name="Letzte Zigarette" type="datetime-local" max={lokal(jetzt)} wert={seit} setze={setzeSeit} fehler={geprueft ? fSeit : ''} />}</>}
      {modus === 'langsam' && <><h2>Wie lange bis null?</h2><Wochen wert={wochen} setze={setzeWochen} /><p className="ergebnis">Heute höchstens <b>{tagesziel(plan, jetzt)}</b>, in zwei Wochen <b>{tagesziel(plan, plusTage(jetzt, 14))}</b>, ab {datum(planEnde(plan))} <b>keine</b> mehr.</p></>}</> },
    { titel: 'Warum hörst du auf?', pose: 'zufrieden', spruch: 'Ich erinnere dich daran, wenn’s eng wird.', ok: true, weiter: gruende.length ? 'Weiter' : 'Überspringen', inhalt: <Gruende liste={gruende} setze={setzeGruende} /> },
    { titel: 'Wohin mit dem Geld?', pose: 'links', spruch: weg === 'spardose' ? 'Einmal pro Woche Bargeld rein. Ich will es klappern hören.' : weg === 'sparkonto' ? 'Gute Wahl. Aus den Augen, aus der Pizzeria.' : weg === 'paypal' ? 'Zweites Konto, andere E-Mail. Und nur fürs Gesparte, ja?' : 'Leg das Zigarettengeld wirklich weg. Sonst ist es Pizza.', ok: !fZiel && !fBetrag, weiter: 'Fertig', inhalt: <>
      <Wahl name="Sparweg" wert={weg} setze={setzeWeg} liste={WEGE} /><h2>Dein erstes Sparziel</h2>
      <Feld name="Wofür?" wert={ziel} setze={setzeZiel} maxLength={60} placeholder="Neue Kopfhörer" fehler={geprueft ? fZiel : ''} /><Feld name="Wie viel?" wert={betrag} setze={setzeBetrag} nach="€" inputMode="decimal" fehler={geprueft && fBetrag ? fBetrag : ''} />
      {!fPreis && b > 0 && !fBetrag && <p className="ergebnis">{modus === 'langsam' ? 'Ganz ohne Zigaretten wären das' : 'Das schaffst du in'} etwa <b>{Math.max(1, Math.ceil(b / (monat / 30)))} {Math.ceil(b / (monat / 30)) <= 1 ? 'Tag' : modus === 'langsam' ? 'Tage' : 'Tagen'}</b>{modus === 'langsam' ? ', mit dem Tagesziel dauert es länger.' : '.'}</p>}
      <p className="leise">Beides kannst du leer lassen und später ändern. Die App bewegt nie selbst Geld und fragt nie nach Bankdaten.</p></> },
  ];
  const x = seiten[nr];
  return <form className="einrichtung" noValidate onSubmit={(e) => { e.preventDefault(); if (!x.ok) { setzeGeprueft(true); return; } setzeGeprueft(false); if (nr < seiten.length - 1) setzeNr(nr + 1); else fertig(); }}>
    <header className="oben">{nr > 0 ? <button type="button" className="rund" aria-label="Zurück" onClick={() => { setzeGeprueft(false); setzeNr(nr - 1); }}><Symbol name="zurueck" /></button> : null}{nr > 0 && <span className="schritt">Schritt {nr} von {seiten.length - 1}</span>}</header>
    <main className={nr ? '' : 'willkommen'} key={nr}><h1 ref={kopf} tabIndex={-1}>{nr ? x.titel : <Schriftzug />}</h1>{nr === 0 && <p className="slogan">Schnips dich rauchfrei.</p>}<Spricht pose={x.pose}>{x.spruch}</Spricht>{x.inhalt}</main>
    <footer><button className="haupt">{x.weiter ?? 'Weiter'}</button></footer>
  </form>;
}
