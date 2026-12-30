// Gezeichnete Bilder fürs Sparen: Zielmotive, Schritte der Anleitungen, Münzglas
import type { ReactNode } from 'react';
import { MOTIVE, type Zielmotiv } from './sparen.ts';

const T = '#16202b', L = { stroke: T, strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const, N = { ...L, fill: 'none' } as const;
export const MOTIVNAME: Record<Zielmotiv, string> = { stern: 'Stern', kopfhoerer: 'Kopfhörer', reise: 'Koffer', rad: 'Fahrrad', handy: 'Handy', schuhe: 'Schuh', konsole: 'Spielkonsole', kamera: 'Kamera', sofa: 'Sofa', essen: 'Fischdose', geschenk: 'Geschenk' };
const GRUND: Record<Zielmotiv, string> = { stern: '#cfe3ff', kopfhoerer: '#ffdccb', reise: '#cdeedd', rad: '#ffe9b0', handy: '#e4dcff', schuhe: '#cfe3ff', konsole: '#ffd3d6', kamera: '#ffe9b0', sofa: '#cdeedd', essen: '#cfe3ff', geschenk: '#ffd3d6' };
const BILD: Record<Zielmotiv, ReactNode> = {
  stern: <path d="M32 9l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 26l16-2z" fill="#ffc93c" {...L} />,
  kopfhoerer: <><path d="M13 40V32a19 19 0 0 1 38 0v8" {...N} strokeWidth="6" /><path d="M13 40V32a19 19 0 0 1 38 0v8" fill="none" stroke="#f0764f" strokeWidth="1.500" /><rect x="8" y="34" width="12" height="19" rx="5" fill="#f0764f" {...L} /><rect x="44" y="34" width="12" height="19" rx="5" fill="#f0764f" {...L} /></>,
  reise: <><path d="M24 20v-7h16v7" {...N} /><rect x="9" y="20" width="46" height="32" rx="6" fill="#3fbf8a" {...L} /><path d="M20 20v32M44 20v32" {...N} /><path d="M27 32h10v8H27z" fill="#fff" {...L} strokeWidth="2.500" /></>,
  rad: <><circle cx="16" cy="42" r="10.500" fill="#fff" {...L} /><circle cx="48" cy="42" r="10.500" fill="#fff" {...L} /><path d="M16 42l8-18h17l7 18M24 24l8 18h-16M32 42l9-18-2-7h7M20 20h8" {...N} /><circle cx="32" cy="42" r="3" fill="#ffc93c" {...L} strokeWidth="2.500" /></>,
  handy: <><rect x="18" y="7" width="28" height="50" rx="6" fill="#33404e" {...L} /><rect x="22" y="13" width="20" height="33" rx="2" fill="#a98cf5" /><path d="M29 51.500h6" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" /><path d="M26 20l8-4" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" /></>,
  schuhe: <><path d="M9 26c4 3 10 3 14-3l14 13c5 3 18 2 18 11v3H9z" fill="#4d93f0" {...L} /><path d="M7 47h50v6a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" fill="#fff" {...L} /><path d="M29 28l-5 5M34 33l-5 5" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></>,
  konsole: <><path d="M20 20h24c9 0 13 12 13 22 0 9-8 10-12 3l-3-4H22l-3 4c-4 7-12 6-12-3 0-10 4-22 13-22z" fill="#f4606a" {...L} /><path d="M21 26v9M16.500 30.500h9" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" /><circle cx="41" cy="33" r="2.600" fill="#fff" /><circle cx="46" cy="27.500" r="2.600" fill="#ffc93c" /></>,
  kamera: <><path d="M8 20h12l4-7h16l4 7h12v32H8z" fill="#5c6b7b" {...L} /><circle cx="32" cy="35" r="11" fill="#fff" {...L} /><circle cx="32" cy="35" r="5.500" fill="#4d93f0" {...L} strokeWidth="2.500" /><circle cx="49" cy="27" r="2.200" fill="#ffc93c" /></>,
  sofa: <><path d="M14 30V20a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v10" fill="#3fbf8a" {...L} /><path d="M32 15v18" {...N} strokeWidth="2.500" /><path d="M6 33a5 5 0 0 1 10 0v5h32v-5a5 5 0 0 1 10 0v16H6zM12 49v5M52 49v5" fill="#63d3a5" {...L} /></>,
  essen: <><path d="M8 28v13c0 7 11 12 24 12s24-5 24-12V28" fill="#4d93f0" {...L} /><ellipse cx="32" cy="27" rx="24" ry="11" fill="#e8eef4" {...L} /><path d="M20 27c4-6 14-6 18 0-4 6-14 6-18 0zM38 27l7-5v10z" fill="#f0764f" {...L} strokeWidth="2.500" /><circle cx="25.500" cy="26" r="1.500" fill={T} /></>,
  geschenk: <><path d="M12 30h40v24H12z" fill="#f4606a" {...L} /><path d="M8 20h48v10H8z" fill="#ff8b92" {...L} /><path d="M28 20h8v34h-8z" fill="#ffc93c" {...L} strokeWidth="2.500" /><path d="M32 20c-3-9-15-11-14-4 0 3 6 4 14 4zM32 20c3-9 15-11 14-4 0 3-6 4-14 4z" fill="#ffc93c" {...L} /></>,
};
/** Bild eines Ziels: Motiv auf farbigem Grund oder eigenes Foto */
export function Zielbild({ bild, klasse = '' }: { bild: string; klasse?: string }) {
  if (bild.startsWith('data:')) return <img className={`zielbild ${klasse}`} src={bild} alt="" draggable={false} />;
  const m = (MOTIVE as readonly string[]).includes(bild) ? bild as Zielmotiv : 'stern';
  return <svg className={`zielbild ${klasse}`} viewBox="-6 -6 76 76" aria-hidden="true"><rect x="-6" y="-6" width="76" height="76" fill={GRUND[m]} />{BILD[m]}</svg>;
}

const MUENZE = (x: number, y: number, r = 9) => <><circle cx={x} cy={y} r={r} fill="#ffc93c" {...L} strokeWidth="3" /><text x={x} y={y + r * .5} textAnchor="middle" fontSize={r * 1.400} fontWeight="800" fill={T}>1</text></>;
const SCHRITT: Record<string, ReactNode> = {
  bank: <><path d="M32 8l25 13H7z" fill="#4d93f0" {...L} /><path d="M14 26v20M26 26v20M38 26v20M50 26v20" {...N} strokeWidth="5" /><path d="M7 50h50v6H7z" fill="#fff" {...L} /></>,
  schild: <><path d="M12 18h28l14 14-14 14H12z" fill="#ffc93c" {...L} /><circle cx="41" cy="32" r="3" fill="#fff" {...L} strokeWidth="2.500" /><path d="M19 28h13M19 36h9" {...N} strokeWidth="3" /></>,
  senden: <><rect x="7" y="13" width="23" height="40" rx="5" fill="#33404e" {...L} /><rect x="11" y="19" width="15" height="25" rx="2" fill="#cfe3ff" /><path d="M23 32h17M35 26l6 6-6 6" {...N} />{MUENZE(50, 32)}</>,
  kalender: <><rect x="9" y="13" width="46" height="42" rx="5" fill="#fff" {...L} /><path d="M9 25h46" {...N} /><path d="M9 25V18a5 5 0 0 1 5-5h36a5 5 0 0 1 5 5v7z" fill="#f4606a" {...L} /><path d="M20 8v9M44 8v9" {...N} /><path d="M22 40l7 7 13-14" {...N} strokeWidth="4.500" stroke="#1f8a5c" /></>,
  dose: <><path d="M13 24c0-5 8-9 19-9s19 4 19 9v24c0 5-8 9-19 9s-19-4-19-9z" fill="#4d93f0" {...L} /><ellipse cx="32" cy="24" rx="19" ry="8" fill="#a9cdff" {...L} /><path d="M25 24h14" {...N} strokeWidth="4" /><path d="M23 42l3-3v6zM26 42c4-4 10-4 14 0-4 4-10 4-14 0z" fill="#fff" {...L} strokeWidth="2.200" /></>,
  platz: <><path d="M6 46h52v8H6z" fill="#c78a5a" {...L} /><path d="M22 28c0-3 4-5 10-5s10 2 10 5v18H22z" fill="#4d93f0" {...L} /><path d="M32 6v10M27 12l5 5 5-5" {...N} stroke="#c4321f" /><path d="M28 28h8" {...N} strokeWidth="3" /></>,
  einwurf: <><path d="M13 36c0-5 8-8 19-8s19 3 19 8v14c0 4-8 8-19 8s-19-4-19-8z" fill="#4d93f0" {...L} /><ellipse cx="32" cy="36" rx="19" ry="7.500" fill="#a9cdff" {...L} /><path d="M24 36h16" {...N} strokeWidth="4" />{MUENZE(32, 16, 10)}</>,
  schein: <><rect x="6" y="18" width="52" height="29" rx="4" fill="#63d3a5" {...L} /><circle cx="32" cy="32.500" r="8" fill="#fff" {...L} strokeWidth="2.800" /><path d="M35.500 29.500c-4-1.500-6.500 0-6.500 3s2.500 4.500 6.500 3M27.500 32.500h5" {...N} strokeWidth="1.800" /><path d="M13 25h4M47 40h4" {...N} strokeWidth="3" /></>,
  lupe: <><circle cx="27" cy="27" r="17" fill="#cfe3ff" {...L} /><path d="M40 40l15 15" {...N} strokeWidth="7" /><path d="M20 27.500l5 5 9-11" {...N} strokeWidth="4.500" stroke="#1f8a5c" /></>,
  mail: <><path d="M7 15h50v35H7z" fill="#fff" {...L} /><path d="M7 16l25 20 25-20" {...N} /><circle cx="50" cy="48" r="10" fill="#ffc93c" {...L} strokeWidth="3" /><path d="M50 43v10M45 48h10" {...N} strokeWidth="3" /></>,
  konto: <><rect x="16" y="6" width="32" height="52" rx="6" fill="#33404e" {...L} /><rect x="20.500" y="12" width="23" height="38" rx="2" fill="#fff" /><circle cx="32" cy="23" r="5.500" fill="#4d93f0" {...L} strokeWidth="2.500" /><path d="M23.500 39c1-8 16-8 17 0z" fill="#4d93f0" {...L} strokeWidth="2.500" /><path d="M25 45h14" stroke="#1f8a5c" strokeWidth="4" strokeLinecap="round" /></>,
};
export const Schrittbild = ({ name }: { name: keyof typeof SCHRITT & string }) => <svg className="schrittbild" viewBox="0 0 64 64" aria-hidden="true">{SCHRITT[name]}</svg>;

// Feste Plätze im Glas, von unten nach oben, je Reihe leicht versetzt
const PLATZ = Array.from({ length: 48 }, (_, i) => { const r = Math.floor(i / 6), k = i % 6, w = Math.sin(i * 12.9) * 3; return { x: 39 + k * 24.500 + (r % 2 ? 4 : -2) + w, y: 203 - r * 17.500 + Math.cos(i * 7.700) * 2, d: Math.sin(i * 5.300) * 22 }; });
export const plaetze = (a: number) => (a <= 0 ? 0 : Math.max(1, Math.round(a * PLATZ.length)));
/** Münzglas. Münzen ab Platz "vorher" fallen neu hinein. */
export function Muenzglas({ anteil, vorher }: { anteil: number; vorher: number }) {
  // Auch eine kleine Einzahlung soll man sehen: mindestens drei Münzen fallen
  const n = plaetze(anteil), alt = Math.max(0, Math.min(plaetze(vorher), n - 3));
  return <svg className="muenzglas" viewBox="0 0 200 230" aria-hidden="true">
    <path d="M42 26h116v12c14 8 22 18 22 32v128a22 22 0 0 1-22 22H42a22 22 0 0 1-22-22V70c0-14 8-24 22-32z" fill="#e8f3ff" />
    <clipPath id="glas"><path d="M44-240h112V38c14 8 22 18 22 32v128a20 20 0 0 1-20 20H42a20 20 0 0 1-20-20V70c0-14 8-24 22-32z" /></clipPath>
    <g clipPath="url(#glas)">{PLATZ.slice(0, n).map((p, i) => <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.d.toFixed(0)})`}><g className={i >= alt ? 'faellt' : ''} style={{ '--i': i - alt } as React.CSSProperties}><ellipse rx="14" ry="11.500" cy="3" fill="#c78410" stroke={T} strokeWidth="2.800" /><ellipse rx="14" ry="11.500" fill="#ffc93c" stroke={T} strokeWidth="2.800" />{i % 3 ? <ellipse rx="8" ry="6" fill="none" stroke="#c78410" strokeWidth="2" /> : <path d="M-7 0c3-5 8-5 11 0-3 5-8 5-11 0zM4 0l4-3.500v7z" fill="#c78410" />}</g></g>)}</g>
    <path d="M42 26h116v12c14 8 22 18 22 32v128a22 22 0 0 1-22 22H42a22 22 0 0 1-22-22V70c0-14 8-24 22-32z" fill="none" stroke={T} strokeWidth="5" strokeLinejoin="round" /><rect x="36" y="16" width="128" height="16" rx="7" fill="#fff" stroke={T} strokeWidth="5" />
    <path d="M36 78v76" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".9" />
  </svg>;
}
