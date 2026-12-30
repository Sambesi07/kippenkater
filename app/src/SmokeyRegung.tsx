// Smokey mit eigener kurzer Animation oben im Reiter. Antippen spielt sie noch einmal.
import { useEffect, useRef, useState } from 'react';
import { useRuhig } from './bewegung.ts';
import { Regung } from './szene/regung.js';
import { aktuellesStadium, useDaten } from './speicher.ts';

export type Auftritt = 'fortschritt' | 'tagebuch' | 'sparen' | 'erfolge' | 'einstellungen';
// Beim ersten Öffnen eines Reiters kommt die große Aktion sicher, danach nur ab und zu
const schonDa = new Set<string>();

export function SmokeyRegung({ name }: { name: Auftritt }) {
  const l = useRef<HTMLCanvasElement>(null), spiel = useRef<Regung | null>(null), [fehler, setzeFehler] = useState(false), an = useDaten().regung, stadium = aktuellesStadium(), still = useRuhig();
  useEffect(() => {
    let uhr = 0, r: Regung;
    const beginne = () => {
      clearTimeout(uhr); r?.ende(); const ruhig = !an || still; r = spiel.current = new Regung(l.current!, name, { stadium, ruhig }); r.bereit.catch(() => setzeFehler(true)); if (ruhig) return;
      const plane = (ms: number) => { uhr = window.setTimeout(() => { if (!document.hidden) r.spiele(); plane(35e3 + Math.random() * 3e4); }, ms); }, neu = !schonDa.has(name); schonDa.add(name); plane(neu || Math.random() < .3 ? 1300 : 25e3);
    };
    beginne(); return () => { clearTimeout(uhr); r.ende(); };
  }, [name, an, still, stadium]);
  if (fehler && name !== 'einstellungen') return <img className="smokeybild" src={`./posen/${name}.webp`} alt="" draggable={false} />;
  return <button type="button" className={`regung ${name}`} aria-label="Smokey antippen" onClick={() => spiel.current?.spiele()}><canvas ref={l} aria-hidden="true" /></button>;
}
