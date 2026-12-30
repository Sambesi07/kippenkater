import { useEffect, useRef, useState } from 'react';
import { ruhig } from './bewegung.ts';
import { naechster } from './gesundheit.ts';
import { Organ } from './Organ.tsx';
import { noch } from './Gesundheit.tsx';
import { Smokey } from './szene/smokey.js';
import { Start } from './szene/start.js';
import { HUB } from './szene/schau.js';
import { STADIEN, amTag, bilanz, frischerRuss, geraucht, guteTage, rauchfreiSeit, zielAm, type Art } from './logik.ts';
import { aendere, aktuellesStadium, daten, eintragen, loesche, useDaten, useJetzt, verwandelt, vorigesStadium } from './speicher.ts';
import { dauer, euro, uhrzeit } from './teile.tsx';
import { EintragBlatt } from './EintragBlatt.tsx';
import { AlarmKnopf } from './Alarm.tsx';
import { Zielbild } from './Zielbild.tsx';
import { anteil, faellig, hauptziel, offen as offenerBetrag, prozent } from './sparen.ts';

// Kurzes Vibrieren bei Berührungen, wo das Handy es kann
const fuehlen = { an: true, brumm: (ms: number) => { if (fuehlen.an) navigator.vibrate?.(ms); } };
// Die Szene ist reines JavaScript und bleibt außerhalb von React, damit nichts die 60 Bilder pro Sekunde stört.

export function Szene({ sichtbar, gruss, zurGesundheit, zumSparen, beiSchau }: { beiSchau: (an: '' | 'schau' | 'lehre') => void; sichtbar: boolean; gruss: string; zurGesundheit: () => void; zumSparen: (kasse: boolean) => void }) {
  const d = useDaten(), jetzt = useJetzt(), rahmen = useRef<HTMLElement>(null), szene = useRef<HTMLCanvasElement>(null), vorn = useRef<HTMLCanvasElement>(null), blase = useRef<HTMLParagraphElement>(null), leiste = useRef<HTMLElement>(null), kopf = useRef<HTMLDivElement>(null);
  const motor = useRef<{ f: any; start: any } | null>(null), an = useRef(sichtbar), [fehler, setzeFehler] = useState(''), [letzte, setzeLetzte] = useState<string | null>(() => { const e = daten().eintraege.at(-1); return e && Date.now() - e.zeit < 432e5 ? e.id : null; });
  const [entfernt, setzeEntfernt] = useState(false), [offen, setzeOffen] = useState(false), [imMaul, setzeImMaul] = useState(true), [alarm, setzeAlarm] = useState(false), [schau, setzeSchau] = useState<{ n: number; titel: boolean } | null>(null), [lehre, setzeLehre] = useState<number | null>(null), eintrag = d.eintraege.find((e) => e.id === letzte) ?? null;
  // Zeigt einmalig mit einem gezeichneten Finger, was in der Szene geht. Auch bei „Bewegung reduzieren“, denn ohne Bewegung lässt sich ein Wisch nicht erklären.
  const zeigGesten = () => { const m = motor.current; if (!m || daten().gesten || m.start.wandel || m.start.schau.an || m.start.gesten.an) return false; m.start.gesten.beginne(); return true; };
  const endeLehre = () => { aendere({ gesten: true }); motor.current?.start.gesten.weg(); setzeLehre(null); };

  useEffect(() => {
    let uhr = 0, weg = false; const f: any = new Smokey(szene.current!, vorn.current!), b = blase.current!;
    // Sprechblase sitzt über dem Kopf, auch wenn Smokey liegt oder sich duckt
    const stelle = () => {
      const r = rahmen.current!.getBoundingClientRect(), [x, y] = f.kopfOben(), k = f.s / (f.szene.width / r.width), halb = b.offsetWidth / 2 + 12;
      b.style.left = `${Math.min(r.width - halb, Math.max(halb, (f.ox / f.s + x) * k))}px`; b.style.bottom = `${Math.min(r.height - (f.auftritt ? 14 : kopf.current!.offsetTop + kopf.current!.offsetHeight + 6) - b.offsetHeight, r.height - (f.oy / f.s + y - (f.auftritt && !f.ruhig ? HUB : 0)) * k)}px`;
    };
    const sage = (text: string, bleibt = false) => { clearTimeout(uhr); if (!text) { b.classList.remove('da'); return; } b.textContent = text; stelle(); b.classList.add('da'); if (!bleibt) uhr = window.setTimeout(() => b.classList.remove('da'), 2200 + text.length * 45); };
    const melde = (art: Art) => { const e = eintragen(art); setzeLetzte(e.id); setzeEntfernt(false); return daten().eintraege.filter((x) => x.art === 'widerstanden').length; };
    const passe = () => {
      const r = rahmen.current!.getBoundingClientRect(); if (!r.width) return;
      f.rand = { oben: kopf.current!.offsetTop + kopf.current!.offsetHeight + 4, unten: r.height - leiste.current!.offsetTop + 4 }; f.groesse(); f.vornLeer = false; f.zeichne();
      stelle();
    };
    const beob = new ResizeObserver(() => { if (motor.current) passe(); });
    f.laden('./bilder/').then(() => {
      if (weg) return; const start: any = new Start(f, { melde, sage, brumm: fuehlen.brumm, stadium: aktuellesStadium, vorher: vorigesStadium, verwandelt, russ: () => frischerRuss(daten(), Date.now()), knaeuelDran: () => { const knaeuel = !daten().knaeuel; aendere({ knaeuel }); return knaeuel; }, beiMaul: setzeImMaul, beiSchau: setzeSchau, beiGesten: setzeLehre }); motor.current = { f, start }; passe(); beob.observe(rahmen.current!); beob.observe(kopf.current!);
      if (an.current) { f.start(); if (!zeigGesten() && !start.wandel) setTimeout(() => sage(gruss), 700); }
      if (import.meta.env.DEV) (window as any).kk = { f, start };
    }).catch((e: Error) => { console.error(e); verwandelt(aktuellesStadium()); if (!weg) setzeFehler('Smokey konnte nicht geladen werden. Eintragen geht trotzdem mit den Knöpfen.'); });
    return () => { weg = true; clearTimeout(uhr); beob.disconnect(); motor.current?.f.stopp(); motor.current?.start.weg(); motor.current = null; };
  }, []);
  useEffect(() => { const laeuft = sichtbar && !alarm; an.current = laeuft; const m = motor.current; if (!m) return; m.f.stopp(); if (laeuft) m.f.start(); else m.start.still(); }, [sichtbar, alarm]);
  useEffect(() => { const m = motor.current; if (m) m.f.zusatz = frischerRuss(d, Date.now()); }, [d]);
  useEffect(() => { fuehlen.an = d.vibration; }, [d.vibration]);
  useEffect(() => { beiSchau(schau ? 'schau' : lehre !== null ? 'lehre' : ''); }, [!!schau, lehre !== null]);
  useEffect(() => { if (sichtbar && !d.gesten) zeigGesten(); }, [sichtbar, d.gesten]);

  const knopf = (art: Art) => { if (motor.current) motor.current.start.knopf(art); else { const e = eintragen(art); setzeLetzte(e.id); setzeEntfernt(false); } };
  const sparziel = hauptziel(d.spar), dran = faellig(d, jetzt) || !!d.spar.wartet, schritt = naechster(rauchfreiSeit(d, jetzt)), geld = bilanz(d, jetzt).geld, ziel = d.modus === 'langsam' ? zielAm(d, jetzt) : null;
  // Nach einem Ausrutscher am ersten Tag die gesammelten Tage zeigen, statt wieder bei null zu beginnen
  const insgesamt = ziel === null && rauchfreiSeit(d, jetzt) < 864e5 && geraucht(d).some((e) => e.zeit > d.start) ? guteTage(d, jetzt) : 0;
  return <section ref={rahmen} className="szene" hidden={!sichtbar} aria-label="Smokey">
    <canvas ref={szene} role="img" aria-label="Kater Smokey auf einer Dachmauer. Links liegt eine Zigarettenschachtel, rechts steht ein Feuerzeug." /><canvas ref={vorn} className="vorn" aria-hidden="true" />
    <div ref={kopf} className="kopf" inert={!!schau || lehre !== null}><dl className="werte">
      {ziel !== null ? <div><dt>von {ziel} heute</dt><dd>{amTag(d, jetzt, 'geraucht')}</dd></div> : <div><dt>{insgesamt === 1 ? 'rauchfreier Tag' : insgesamt ? 'rauchfreie Tage' : 'rauchfrei'}</dt><dd>{insgesamt || dauer(rauchfreiSeit(d, jetzt), true)}</dd></div>}
      <Wert name="widerstanden" wert={String(d.eintraege.filter((e) => e.art === 'widerstanden').length)} /><div><dt>erspart</dt><dd>{geld < 100 ? euro(geld) : `${Math.floor(geld).toLocaleString('de-DE')} €`}</dd></div>
    </dl><div className="kopfzeile">{schritt && <button className="koerperzeile" onClick={zurGesundheit}><Organ art={schritt.schritt.bereich} stand={schritt.anteil} /><span><b>{schritt.schritt.kurz}</b><span className="balken" aria-hidden="true"><i style={{ width: `${schritt.anteil * 100}%` }} /></span></span><small>{noch(schritt.rest)}</small></button>}<AlarmKnopf rund beiWechsel={setzeAlarm} /></div>
      {(sparziel || dran) && <button className={`zielzeile ${dran ? 'dran' : ''}`} onClick={() => zumSparen(dran)}>{sparziel && <Zielbild bild={sparziel.bild} />}{dran ? <b>{d.spar.wartet ? 'Hast du es gesendet?' : `Zahltag: ${euro(offenerBetrag(d, jetzt) / 100)} weglegen`}</b> : <><b>{sparziel!.name}</b><span className="balken" aria-hidden="true"><i style={{ width: `${anteil(d.spar, sparziel!) * 100}%` }} /></span><small>{prozent(anteil(d.spar, sparziel!))} %</small></>}</button>}</div>
    <p ref={blase} className="blase szenenblase" role="status" />{fehler && <p className="szenenfehler" role="alert">{fehler}</p>}
    <nav ref={leiste} aria-label="Eintragen" inert={!!schau || lehre !== null}><button onClick={() => knopf('widerstanden')}>Widerstanden</button><button onClick={() => knopf('geraucht')}>Geraucht</button>
      <div className="zuletzt">{eintrag ? <><span>{eintrag.art === 'geraucht' ? 'Geraucht' : 'Widerstanden'}, {uhrzeit(eintrag.zeit)}</span><button onClick={() => setzeOffen(true)}>Notieren</button><button onClick={() => { loesche(eintrag.id); setzeEntfernt(true); }}>Rückgängig</button></> : <span className="hinweis">{entfernt ? 'Eintrag entfernt.' : imMaul ? 'Kippe wegwischen oder anzünden' : aktuellesStadium() > 2 ? 'Stark geblieben? Tippe auf Widerstanden.' : 'Die nächste Kippe liegt links bereit'}</span>}</div></nav>
    {schau && !schau.titel && <button className="ueberspringen" onClick={() => motor.current?.start.schau.ueberspringe()}>Überspringen</button>}
    {schau?.titel && <Aufstieg n={schau.n} nochmal={() => motor.current?.start.nochmal()} weiter={() => motor.current?.start.schau.weiter()} />}
    {lehre !== null && <Lehre n={lehre} nochmal={() => motor.current?.start.gesten.beginne()} zu={endeLehre} />}
    {offen && eintrag && <EintragBlatt eintrag={eintrag} start={d.start} zu={() => setzeOffen(false)} />}
  </section>;
}
const GESTEN = [['Wegschnipsen', 'Wisch die Kippe weg. Zählt als widerstanden.'], ['Neue Kippe', 'Zieh eine aus der Schachtel zu Smokeys Maul.'], ['Anzünden', 'Feuerzeug an die Kippe halten. Zählt als geraucht.']];
/** Karte zur Fingerführung: drei Schritte, dann die Übergabe */
function Lehre({ n, nochmal, zu }: { n: number; nochmal: () => void; zu: () => void }) {
  return <div className={`lehrkarte ${n < 3 ? 'himmel' : ''}`}>{n < 3 && <button className="spaeter" onClick={zu}>Überspringen</button>}<div role="status">{n < 3 ? <div key={n}><ol aria-hidden="true">{GESTEN.map((g, i) => <li key={g[0]} className={i < n ? 'war' : i === n ? 'ist' : ''} />)}</ol><h2>{GESTEN[n][0]}</h2><p>{GESTEN[n][1]}</p></div>
      : <div key={n}><p><b>Jetzt du.</b> Das eben war nur gezeigt, nichts ist eingetragen.</p>
        <p className="wahl"><button onClick={nochmal}>Nochmal</button><button className="los" onClick={zu}>Verstanden</button></p></div>}</div></div>;
}
/** Titel am Ende des Aufstiegs: Der neue Name schlägt Buchstabe für Buchstabe ein */
function Aufstieg({ n, nochmal, weiter }: { n: number; nochmal: () => void; weiter: () => void }) {
  const name = STADIEN[n - 1].name;
  return <div className="aufstieg" role="status"><h2 aria-label={`Smokey ist jetzt ${name}`}>{[...name].map((b, i) => <span key={i} aria-hidden="true" style={{ '--i': i } as React.CSSProperties}>{b}</span>)}</h2>
    <div className="sterne" role="img" aria-label={`Stufe ${n} von ${STADIEN.length}`}>{STADIEN.map((s, i) => <svg key={s.name} viewBox="0 0 24 24" className={i + 1 < n ? 'an' : i + 1 === n ? 'an neu' : ''}><path d="M12 2l3 6.600 7.200.8-5.400 4.900 1.500 7.100L12 17.800l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z" /></svg>)}</div>
    <p><button onClick={nochmal}>Nochmal</button><button className="los" onClick={weiter} autoFocus>Weiter</button></p></div>;
}
/** Zahl, die beim Steigen kurz hüpft */
function Wert({ name, wert }: { name: string; wert: string }) {
  const r = useRef<HTMLElement>(null), alt = useRef(wert);
  useEffect(() => { if (Number(wert) > Number(alt.current) && !ruhig()) r.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .3 }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); alt.current = wert; }, [wert]);
  return <div><dt>{name}</dt><dd ref={r}>{wert}</dd></div>;
}
