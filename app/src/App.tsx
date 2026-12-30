import { useEffect, useRef, useState } from 'react';
import { aendere, aktuellesStadium, daten, useDaten, useJetzt, useSpeicherFehler, vorigesStadium } from './speicher.ts';
import { rauchfreiSeit, wochen } from './logik.ts';
import { Symbol, euro } from './teile.tsx';
import { Szene } from './Szene.tsx';
import { Einrichtung } from './Einrichtung.tsx';
import { Fortschritt } from './Fortschritt.tsx';
import { Tagebuch } from './Tagebuch.tsx';
import { Einstellungen } from './Einstellungen.tsx';
import { Sparen } from './Sparen.tsx';
import { faellig, offen } from './sparen.ts';
import { Erfolge } from './Erfolge.tsx';
import { neueAbzeichen, type Abzeichen } from './spiel.ts';
import { Emblem } from './Abzeichen.tsx';
import { Stempel } from './Wochen.tsx';
import { useRuhig } from './bewegung.ts';
import { FassungDa } from './Fassung.tsx';
import { Bewegungsfrage } from './Bewegungsfrage.tsx';
import { useZurueck } from './geraet.ts';

const REITER = [['smokey', 'Smokey'], ['fortschritt', 'Fortschritt'], ['tagebuch', 'Tagebuch'], ['sparen', 'Sparen'], ['erfolge', 'Erfolge']] as const;
// Himmel über jeder Seite: verraucht am Anfang, mit jedem Stadium klarer
const HIMMEL = ['#d6cbc0', '#d3d2d0', '#c9dbec', '#b9d8f7', '#a5cffb'];
type Seite = (typeof REITER)[number][0] | 'einstellungen';

export function App() {
  const d = useDaten(), voll = useSpeicherFehler(), [seite, setze] = useState<Seite>('smokey'), davor = useRef<Seite>('smokey'), inhalt = useRef<HTMLElement>(null), [schau, setzeSchau] = useState<'' | 'schau' | 'lehre'>(''), [kasse, setzeKasse] = useState(false);
  const [neu] = useState(!d.eingerichtet), [gruss] = useState(() => (neu ? 'Na gut. Fangen wir an.' : faellig(d, Date.now()) ? `Klingelbeutel auf! ${euro(offen(d, Date.now()) / 100)} warten.` : rauchfreiSeit(d, Date.now()) > 864e5 ? 'Du schon wieder. Gut.' : 'Ach. Du bist das.'));
  useEffect(() => { inhalt.current?.scrollTo(0, 0); }, [seite]);
  useEffect(() => { if (!d.eingerichtet) { setze('smokey'); davor.current = 'smokey'; } }, [d.eingerichtet]);
  useZurueck(d.eingerichtet && seite !== 'smokey', () => setze(seite === 'einstellungen' ? davor.current : 'smokey'));
  const still = useRuhig(), himmel = HIMMEL[aktuellesStadium() - 1];
  useEffect(() => { document.querySelector('meta[name=theme-color]')?.setAttribute('content', himmel); if (d.eingerichtet) document.documentElement.style.setProperty('--himmel', himmel); else document.documentElement.style.removeProperty('--himmel'); }, [himmel, d.eingerichtet]);
  if (!d.eingerichtet) return <><Einrichtung /><Bewegungsfrage /></>;
  const geh = (s: Seite) => { if (seite !== 'einstellungen') davor.current = seite; setze(s); setzeKasse(false); }, name = seite === 'einstellungen' ? 'Einstellungen' : REITER.find((r) => r[0] === seite)![1];
  return <div className={`app ${seite === 'smokey' ? 'auf-szene' : ''} ${schau}`} style={{ '--himmel': himmel } as React.CSSProperties}>
    <header className="oben" inert={!!schau}>
      {seite === 'einstellungen' && <button className="rund" aria-label="Zurück" onClick={() => setze(davor.current)}><Symbol name="zurueck" /></button>}
      <h1 className={seite === 'smokey' ? 'nur-vorlesen' : ''}>{name}</h1>
      {seite !== 'einstellungen' && <button className="rund" aria-label="Einstellungen" onClick={() => geh('einstellungen')}><Symbol name="zahnrad" /></button>}
    </header>
    {voll && <p className="warnung" role="alert">Das Handy konnte nichts speichern. Schaffe Speicherplatz oder verlasse den privaten Modus.</p>}
    <Szene key={still ? 'still' : 'voll'} sichtbar={seite === 'smokey'} gruss={gruss} zurGesundheit={() => geh('fortschritt')} zumSparen={(k) => { geh('sparen'); setzeKasse(k); }} beiSchau={setzeSchau} />
    {seite !== 'smokey' && <main ref={inhalt} className="seite" key={seite}>
      {seite === 'fortschritt' && <Fortschritt />}{seite === 'tagebuch' && <Tagebuch />}{seite === 'sparen' && <Sparen kasse={kasse} />}{seite === 'erfolge' && <Erfolge />}{seite === 'einstellungen' && <Einstellungen zeigGesten={() => { aendere({ gesten: false }); geh('smokey'); }} />}
    </main>}
    {seite === 'smokey' && <div className="quer"><img src="./posen/grimmig.webp" alt="" /><p>Halt dein Handy hochkant. So passe ich nicht drauf.</p></div>}
    {!schau && <FassungDa />}<Bewegungsfrage /><Meldung warte={!!schau} oeffne={(woche) => { geh(woche ? 'fortschritt' : 'erfolge'); if (woche) setTimeout(() => document.querySelector('.wochen')?.scrollIntoView({ block: 'center' }), 60); }} />
    <nav className="reiter" aria-label="Bereiche" inert={!!schau}>{REITER.map(([s, n]) => <button key={s} aria-current={seite === s ? 'page' : undefined} onClick={() => geh(s)}><Symbol name={s} /><span>{n}</span></button>)}</nav>
  </div>;
}
/** Verleiht neue Abzeichen und Wochenstempel und zeigt sie nacheinander kurz an */
function Meldung({ oeffne, warte }: { oeffne: (woche: boolean) => void; warte: boolean }) {
  const d = useDaten(), jetzt = useJetzt(30000), [neu, setze] = useState<{ a: Abzeichen; mehr: number } | null>(null), [woche, setzeWoche] = useState(0);
  useEffect(() => {
    const w = wochen(daten(), Date.now()).fertig.length; if (w > daten().wochen) { aendere({ wochen: w }); setzeWoche(w); }
    const l = neueAbzeichen(daten(), Date.now()); if (!l.length) return; const t = Date.now();
    aendere({ abzeichen: { ...daten().abzeichen, ...Object.fromEntries(l.map((a) => [a.id, t])) } }); setze({ a: l.at(-1)!, mehr: l.length - 1 });
  }, [d, jetzt]);
  // Smokeys Aufstieg hat Vortritt, das Abzeichen erscheint danach
  const zeig = (!!neu || !!woche) && !warte && aktuellesStadium() <= vorigesStadium();
  useEffect(() => { if (!zeig) return; const t = setTimeout(() => (neu ? setze(null) : setzeWoche(0)), 6000); return () => clearTimeout(t); }, [neu, woche, zeig]);
  return <div className="meldung" role="status">{zeig && !neu && <button onClick={() => { setzeWoche(0); oeffne(true); }}><Stempel nr={woche} /><span><small>Neuer Stempel</small><b>Woche {woche} geschafft</b></span></button>}{zeig && neu && <button onClick={() => { setze(null); oeffne(false); }}><Emblem a={neu.a} da glanz /><span><small>{neu.mehr ? `${neu.mehr + 1} neue Abzeichen` : 'Neues Abzeichen'}</small><b>{neu.a.name}{neu.mehr ? ' und mehr' : ''}</b></span></button>}</div>;
}
