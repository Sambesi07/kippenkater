// Gezeichnete Embleme: Form je Reihe, Farbe je Stufe, Smokey oder Motiv in der Mitte, Aufschrift auf dem Band
import { useId, type ReactNode } from 'react';
import type { Abzeichen, Art, Motiv } from './spiel.ts';
import { ORGANE } from './Organ.tsx';

const T = '#16202b';
const zacken = (n: number, a: number, b: number) => Array.from({ length: n * 2 }, (_, i) => { const w = Math.PI * i / n - Math.PI / 2, r = i % 2 ? b : a; return `${i ? 'L' : 'M'}${(50 + r * Math.cos(w)).toFixed(1)} ${(50 + r * Math.sin(w)).toFixed(1)}`; }).join('') + 'Z';
const FORM: Record<Art, string> = {
  tage: 'M50 3L90 14V50C90 74 73 89 50 97 27 89 10 74 10 50V14Z', gesundheit: 'M50 3L91 26V74L50 97 9 74V26Z', schnips: zacken(14, 47, 41),
  geld: 'M50 4A46 46 0 1 1 49.900 4Z', krise: 'M50 3C58 3 62 10 70 13S86 17 90 26 87 42 90 50 95 66 90 74 78 84 70 87 58 97 50 97 38 90 30 87 14 83 10 74 13 58 10 50 5 34 10 26 22 16 30 13 42 3 50 3Z',
};
// Rand hell, Rand dunkel, Feld hell, Feld dunkel
const FARBE = [['#f6b48c', '#a3522a', '#ffe3cf', '#ee9a68'], ['#f4f8fb', '#8597a8', '#ffffff', '#b9c8d6'], ['#ffe48a', '#c78410', '#fff6d2', '#ffc93c'], ['#8ff0bd', '#0e8a5c', '#dcfbe9', '#3fcf93'], ['#8fe9f2', '#0c7f95', '#dcfafc', '#37bfd3'], ['#a9cdff', '#1f5fc4', '#e2efff', '#5b9cf5'], ['#d9b8ff', '#6d3bc4', '#f1e6ff', '#a677f0'], ['#ffb0ad', '#b3202f', '#ffe5e3', '#f4606a']];
const MOTIV: Partial<Record<Motiv, ReactNode>> = {
  kippe: <><g transform="rotate(-24 32 32)"><path d="M8 26h22l-3 6 4 6H8zM36 26h20v12H37l3-6z" fill="#fff" stroke={T} strokeWidth="3.500" strokeLinejoin="round" /><path d="M8 26h11v12H8z" fill="#f08c3a" stroke={T} strokeWidth="3.500" strokeLinejoin="round" /></g><path d="M30 12l2 6M40 13l-4 5M24 50l3-4" stroke={T} strokeWidth="3.500" strokeLinecap="round" /></>,
  geld: <><path d="M12 36v9c0 4 9 8 20 8s20-4 20-8v-9" fill="#ffc93c" stroke={T} strokeWidth="3.500" /><ellipse cx="32" cy="36" rx="20" ry="8" fill="#ffe28a" stroke={T} strokeWidth="3.500" /><path d="M12 24v9c0 4 9 8 20 8s20-4 20-8v-9" fill="#ffc93c" stroke={T} strokeWidth="3.500" /><ellipse cx="32" cy="23" rx="20" ry="8" fill="#fff0b8" stroke={T} strokeWidth="3.500" /><path d="M37 20c-6-2-9 0-9 3s3 5 9 3M25 22h7M25 25h7" fill="none" stroke={T} strokeWidth="2.200" strokeLinecap="round" /></>,
  maus: <g transform="translate(-2 9) scale(.62)"><path d="M26 48C8 50 4 36 12 30" fill="none" stroke={T} strokeWidth="6" strokeLinecap="round" /><path d="M22 50C20 30 38 18 58 21c14 2 26 12 36 24 3 4 1 8-4 8-20 4-54 5-68-3z" fill="#8a97a6" stroke={T} strokeWidth="6" strokeLinejoin="round" /><circle cx="64" cy="20" r="12" fill="#f3b8ae" stroke={T} strokeWidth="6" /><circle cx="80" cy="35" r="4.500" fill={T} /><circle cx="96" cy="46" r="4.500" fill="#f08c80" stroke={T} strokeWidth="4" /></g>,
  flamme: <><path d="M33 5c2 12 17 18 17 33a18 18 0 0 1-36 0c0-8 4-12 8-16 1 5 3 8 6 9-1-10 0-19 5-26z" fill="#f2682a" stroke={T} strokeWidth="3.500" strokeLinejoin="round" /><path d="M33 31c1 5 7 8 7 14a8 8 0 0 1-16 0c0-6 6-8 9-14z" fill="#ffd35c" /></>,
  brief: <><path d="M8 17h48v32H8z" fill="#fff" stroke={T} strokeWidth="3.500" strokeLinejoin="round" /><path d="M8 18l24 18 24-18" fill="none" stroke={T} strokeWidth="3.500" strokeLinejoin="round" /><path d="M32 47c-6-4-8-7-8-10 0-5 6-6 8-2 2-4 8-3 8 2 0 3-2 6-8 10z" fill="#e5484d" stroke={T} strokeWidth="2.800" strokeLinejoin="round" /></>,
};
export function Emblem({ a, da, glanz }: { a: Abzeichen; da: boolean; glanz?: boolean }) {
  const id = useId(), f = FORM[a.art], [rh, rd, fh, fd] = FARBE[a.stufe], b = Math.max(34, a.band.length * 7.600 + 16), organ = ORGANE[a.motiv as keyof typeof ORGANE], bild = MOTIV[a.motiv] ?? (organ && organ('#fff', '#ff6f61'));
  return <svg className={`emblem ${da ? '' : 'zu'} ${glanz ? 'glanz' : ''}`} viewBox="0 0 100 108" aria-hidden="true">
    <defs><linearGradient id={id + 'r'} x1="0" y1="0" x2=".7" y2="1"><stop stopColor={rh} /><stop offset="1" stopColor={rd} /></linearGradient><radialGradient id={id + 'f'} cx=".5" cy=".3" r=".8"><stop stopColor={fh} /><stop offset="1" stopColor={fd} /></radialGradient><clipPath id={id + 'c'}><path d={f} transform="translate(8 8) scale(.84)" /></clipPath></defs>
    <path className="rand" d={f} fill={`url(#${id}r)`} stroke={T} strokeWidth="3" strokeLinejoin="round" />
    <path className="feld-innen" d={f} transform="translate(8 8) scale(.84)" fill={`url(#${id}f)`} stroke={T} strokeOpacity=".55" strokeWidth="1.800" strokeLinejoin="round" />
    <g clipPath={`url(#${id}c)`}>
      <path className="strahl" d="M50 48L20-10h16zM50 48L64-10h16zM50 48L110 20v18zM50 48L-10 20v18z" fill="#fff" opacity=".38" />
      {bild ? <g className="motiv" transform="translate(23 15) scale(.85)">{bild}</g> : <image className="motiv" href={`./posen/${a.motiv}.webp`} x="17" y="16" width="66" height="66" preserveAspectRatio="xMidYMax meet" />}
      <path className="schein" d="M-60 0h26L-4 110h-26z" fill="#fff" opacity=".55" />
    </g>
    <path d={`M${50 - b / 2 - 5} 81h12v17H${50 - b / 2 - 5}l5-8.500zM${50 + b / 2 + 5} 81h-12v17h12l-5-8.500z`} fill={rd} stroke={T} strokeWidth="2.500" strokeLinejoin="round" className="band-ende" /><rect className="band" x={50 - b / 2} y="77" width={b} height="19" rx="4" fill={T} /><text x="50" y="91" textAnchor="middle" fontSize="12" fontWeight="800" letterSpacing=".3" fill="#fff">{a.band}</text>
  </svg>;
}
