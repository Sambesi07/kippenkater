// Memory mit sechs Smokey-Paaren. Nach dem letzten Paar beginnt eine neue Runde.
import { useEffect, useState } from 'react';
import { SmokeyBild, type Pose } from './teile.tsx';

const MOTIVE: [Pose, string][] = [['erfolge', 'Pokal'], ['sparen', 'Geldscheine'], ['tagebuch', 'Tagebuch'], ['fortschritt', 'Brille'], ['weinend', 'weint'], ['lachend', 'lacht']];
const mische = () => { const l = [...MOTIVE.keys(), ...MOTIVE.keys()]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export function Memory() {
  const [karten, setzeKarten] = useState(mische), [offen, setzeOffen] = useState<number[]>([]), [weg, setzeWeg] = useState<number[]>([]), [zuege, setzeZuege] = useState(0), fertig = weg.length === karten.length;
  useEffect(() => {
    if (offen.length < 2) return; const paar = karten[offen[0]] === karten[offen[1]];
    const t = setTimeout(() => { if (paar) setzeWeg([...weg, ...offen]); setzeOffen([]); }, paar ? 350 : 900); return () => clearTimeout(t);
  }, [offen]);
  const tippe = (i: number) => { if (weg.includes(i) || offen.includes(i) || offen.length > 1) return; setzeOffen([...offen, i]); if (offen.length) setzeZuege(zuege + 1); };
  return <><div className="memory">{karten.map((m, i) => { const auf = offen.includes(i) || weg.includes(i); return <button type="button" key={i} className={`${auf ? 'auf' : ''} ${weg.includes(i) ? 'gefunden' : ''}`} aria-label={`Karte ${i + 1}${auf ? `: ${MOTIVE[m][1]}` : ', verdeckt'}`} onClick={() => tippe(i)}><span><i /><SmokeyBild pose={MOTIVE[m][0]} /></span></button>; })}</div>
    <p className="leise" role="status">{fertig ? `Alle Paare in ${zuege} Zügen.` : `${weg.length / 2} von 6 Paaren`}</p>{fertig && <button type="button" className="neben" onClick={() => { setzeKarten(mische()); setzeWeg([]); setzeZuege(0); }}>Neue Runde</button>}</>;
}
