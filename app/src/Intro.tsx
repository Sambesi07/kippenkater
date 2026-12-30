import { useEffect, useRef, useState } from 'react';
import { App } from './App.tsx';
import { ruhig } from './bewegung.ts';
import { Schriftzug } from './Schriftzug.tsx';
import { daten } from './speicher.ts';

const bild = (src: string) => { const b = new Image(); b.src = src; return b.decode().catch(() => {}); };
/** Start der App: rußiger Smokey, ein Schnitt, rechts der Muskelkater. Beim ersten Öffnen ausführlich, danach flott, immer antippbar. */
export function Start() {
  const [stand, setze] = useState<'laedt' | 'los' | 'geht' | 'weg'>('laedt'), [app, setzeApp] = useState(false), [erstes] = useState(() => !daten().eingerichtet), z = erstes ? 1 : .68, uhren = useRef<number[]>([]);
  const gehe = () => { uhren.current.forEach(clearTimeout); setzeApp(true); setze('geht'); uhren.current = [window.setTimeout(() => setze('weg'), 380)]; };
  useEffect(() => {
    let da = true; const nach = (ms: number, f: () => void) => uhren.current.push(window.setTimeout(f, ms));
    Promise.race([Promise.all([bild('./bilder/start-russ.webp'), bild('./bilder/start-rein.webp'), document.fonts.load('800 60px "Bricolage Grotesque Variable"')]), new Promise((r) => setTimeout(r, 1500))]).then(() => {
      if (!da) return; setze((s) => (s === 'laedt' ? 'los' : s));
      // Die Szene lädt erst, wenn die Bewegung vorbei ist, damit nichts ruckelt
      nach(ruhig() ? 300 : 1950 * z, () => setzeApp(true)); nach(ruhig() ? 1300 : 2750 * z, gehe);
    });
    return () => { da = false; uhren.current.forEach(clearTimeout); };
  }, []);
  return <>{app && <App />}{stand !== 'weg' && <button className={`intro ${stand}`} style={{ '--z': z } as React.CSSProperties} aria-label="Kippenkater. Schnips dich rauchfrei. Tippen zum Überspringen." onClick={gehe}>
    <span className="introbild"><span className="haelften"><img src="./bilder/start-russ.webp" alt="" /><img className="rein" src="./bilder/start-rein.webp" alt="" /><svg viewBox="0 0 941 1672" aria-hidden="true"><path pathLength="1" d="M568-10 506 1682" /></svg></span>
      <Schriftzug mitKippe={!ruhig()} /><b className="motto">Schnips dich rauchfrei.</b></span></button>}</>;
}
