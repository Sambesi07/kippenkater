// Schmacht-Alarm: drei Minuten überbrücken. Bürsten, Atmen, Memory oder der Brief an mich.
import { useEffect, useRef, useState } from 'react';
import { aendere, aktuellesStadium, daten, eintragen, useDaten, useJetzt } from './speicher.ts';
import { Pflege } from './szene/pflege.js';
import { Blatt, Chips, Spricht } from './teile.tsx';
import { Memory } from './Memory.tsx';
import { Brief } from './Brief.tsx';
import { useWach } from './geraet.ts';

export const Hotline = () => <p className="hotline"><a className="haupt" href="tel:08008313131">0800 8 31 31 31 anrufen</a><small>Kostenlose Rauchstopp-Beratung. Mo bis Do 10 bis 22 Uhr, Fr bis So 10 bis 18 Uhr.</small></p>;
/** Öffnet den Alarm: als Zeile im Tagebuch, als rundes Symbol auf der Smokey-Seite */
export function AlarmKnopf({ rund, beiWechsel }: { rund?: boolean; beiWechsel?: (offen: boolean) => void }) {
  const [offen, merke] = useState(false), setze = (o: boolean) => { merke(o); beiWechsel?.(o); };
  return <><button className={rund ? 'alarmrund' : 'alarm'} aria-label={rund ? 'Schmacht-Alarm' : undefined} onClick={() => setze(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c.6 3.6 5.5 5.6 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.2 1.2-3.6 2.3-4.8.3 1.5 1 2.3 1.9 2.6-.4-3.2.1-6 1.3-8.3z" /></svg>{!rund && <span><b>Schmacht-Alarm</b><small>Wenn du gerade unbedingt eine willst</small></span>}</button>{offen && <Alarm zu={() => setze(false)} />}</>;
}
const TEILE = ['Bürsten', 'Atmen', 'Memory', 'Brief'] as const, DAUER = 18e4;
type Teil = (typeof TEILE)[number];
const WAHL: [Teil, string, string][] = [['Bürsten', 'Smokey bürsten', 'Der Ruß muss raus.'], ['Atmen', 'Mit Smokey atmen', 'Vier Sekunden ein, sechs aus.'], ['Memory', 'Memory spielen', 'Sechs Paare, ein Kater.'], ['Brief', 'Brief an mich lesen', 'Von dir, für genau jetzt.']];

function Alarm({ zu }: { zu: () => void }) {
  const [teil, setzeTeil] = useState<Teil | null>(null), [bis, setzeBis] = useState(0), [fertig, setzeFertig] = useState(false), jetzt = useJetzt(250), rest = Math.max(0, bis - jetzt);
  useWach(!!teil && !fertig);
  const beginne = (t: Teil) => { setzeTeil(t); setzeFertig(false); setzeBis(Date.now() + DAUER); };
  useEffect(() => { if (teil && !fertig && Date.now() >= bis) { setzeFertig(true); aendere({ alarme: [...daten().alarme, Date.now()] }); } }, [jetzt]);
  const min = Math.floor(Math.ceil(rest / 1e3) / 60), sek = String(Math.ceil(rest / 1e3) % 60).padStart(2, '0');
  if (fertig) return <Blatt titel="Drei Minuten geschafft" zu={zu}>
    <Spricht pose="stolz">Die Welle ist durch. Und wir sitzen noch hier.</Spricht>
    <div className="stapelknoepfe"><button className="haupt" onClick={() => { eintragen('widerstanden'); zu(); }}>Widerstanden eintragen</button><button className="neben" onClick={() => beginne(teil!)}>Noch drei Minuten</button><button className="textknopf" onClick={zu}>Schließen, ohne einzutragen</button></div>
    <h3>Immer noch schwer?</h3><Hotline />
  </Blatt>;
  if (!teil) return <Blatt titel="Schmacht-Alarm" zu={zu}>
    <Spricht pose="grimmig">Drei Minuten. Die sitzen wir zwei aus.</Spricht>
    <p>Der Drang legt sich meist nach 30 Sekunden bis drei Minuten von selbst. So lange lenken wir dich ab.</p>
    <ul className="auswahl">{WAHL.map(([t, name, text]) => <li key={t}><button onClick={() => beginne(t)}><b>{name}</b><small>{text}</small></button></li>)}</ul>
    <h3>Mit einem Menschen reden</h3><Hotline />
    <p className="leise">Zeitangabe nach <a href="https://www.tk.de/techniker/krankheit-und-behandlungen/erkrankungen/behandlungen-und-medizin/sucht/rauchen/rauchenentwoehnung-dem-rueckfall-vorbeugen-2015690" target="_blank" rel="noreferrer">Techniker Krankenkasse</a>. Die App ersetzt keine ärztliche Beratung.</p>
  </Blatt>;
  return <Blatt titel={`Noch ${min}:${sek}`} zu={zu} hoch>
    <div className="uhr" aria-hidden="true"><i style={{ transform: `scaleX(${rest / DAUER})` }} /></div>
    <Chips name="Ablenkung" liste={[...TEILE]} an={[teil]} tippe={(s) => setzeTeil(s as Teil)} />
    {teil === 'Memory' ? <Memory /> : teil === 'Brief' ? <Brief vorlesen /> : <Buehne key={teil} was={teil === 'Atmen' ? 'atmen' : 'buersten'} />}
  </Blatt>;
}
function Buehne({ was }: { was: 'buersten' | 'atmen' }) {
  const a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), d = useDaten(), an = useRef(d.vibration), [fehler, setzeFehler] = useState(false); an.current = d.vibration;
  const [stand, setze] = useState<{ anteil?: number; text?: string; ein?: boolean; rest?: number }>({});
  useEffect(() => {
    const p = new Pflege(a.current!, b.current!, { was, stadium: aktuellesStadium(), melde: (x: object) => setze((s) => ({ ...s, ...x })), brumm: (m: number | number[]) => { if (an.current) navigator.vibrate?.(m); } } as any);
    p.bereit.catch(() => setzeFehler(true)); return () => p.ende();
  }, []);
  return <><div className="buehne"><canvas ref={a} role="img" aria-label={was === 'atmen' ? 'Smokey atmet ruhig mit' : 'Smokey sitzt da und wartet auf die Bürste'} /><canvas ref={b} className="vorn" aria-hidden="true" /></div>
    {fehler && <p className="fehler" role="alert">Smokey konnte nicht geladen werden. Memory und Brief gehen trotzdem.</p>}
    {was === 'atmen' ? <div className="atem" data-ein={!!stand.ein}><i aria-hidden="true" /><p><b>{stand.ein === undefined ? 'Gleich geht’s los' : stand.ein ? 'Einatmen' : 'Ausatmen'}</b><span>{stand.rest}</span></p></div>
      : <><div className="balken" role="img" aria-label={`Fell zu ${Math.round((stand.anteil ?? 0) * 100)} Prozent gebürstet`}><i style={{ width: `${(stand.anteil ?? 0) * 100}%` }} /></div><p className="buerstenspruch" role="status">{stand.text ?? 'Zieh mit dem Finger über sein Fell.'}</p></>}</>;
}
