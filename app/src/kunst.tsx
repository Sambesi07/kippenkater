// Gezeichnete Kleinteile: Mäuse und Pfote. Kräftige dunkle Kontur wie bei Smokey.
const T = '#0f0c0b', K = { stroke: T, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
// ---------- Mäuse ----------
const FELL: Record<string, string> = { Kaffee: '#8a5a3c', Stress: '#c2501c', Feierabend: '#4f6f8f', 'Nach dem Essen': '#7f8a4a', Alkohol: '#8f4a63', Langeweile: '#8b8178', Gesellschaft: '#b98a2f', Autofahrt: '#3f7f78', Ärger: '#a83420' };
const ZEICHEN: Record<string, string> = {
  Kaffee: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 6V4M12 6V4', Stress: 'M13 3L6 13h5l-1 8 8-11h-5z', Feierabend: 'M17 14.500A7.500 7.500 0 1 1 10 5a6 6 0 0 0 7 9.500z',
  'Nach dem Essen': 'M7 4v16M4.500 4v5a2.500 2.500 0 0 0 5 0V4M16 20V4c-3 2-3.500 6-3 9h3', Alkohol: 'M6 4h12l-1 5a5 5 0 0 1-10 0zM12 14v6M8.500 20h7', Langeweile: 'M6 6h6l-6 7h6M14 13h4l-4 5h4', Gesellschaft: 'M4 5h16v10h-9l-4 4v-4H4z',
  Autofahrt: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4.500 11h15M12 13v7', Ärger: 'M7 7l3 3-3 3M17 7l-3 3 3 3M8 18q4-3 8 0',
};
export const Maus = ({ art, platt }: { art: string; platt?: boolean }) => <svg className="maus" viewBox="0 0 104 64" aria-hidden="true">
  <path d="M26 48C8 50 4 36 12 30" fill="none" {...K} strokeWidth="4.500" /><g className="beine"><path d="M38 54v5M50 55v5M66 55v5M76 53v5" {...K} /></g>
  <path d="M22 50C20 30 38 18 58 21c14 2 26 12 36 24 3 4 1 8-4 8-20 4-54 5-68-3z" fill={FELL[art] ?? '#76695e'} {...K} strokeWidth="4.500" /><circle cx="66" cy="21" r="11" fill={FELL[art] ?? '#76695e'} {...K} strokeWidth="4.500" /><circle cx="66" cy="22" r="4.500" fill="#e9b9a4" />
  {platt ? <path d="M77 32l6 6M83 32l-6 6" {...K} strokeWidth="3" /> : <><circle cx="80" cy="35" r="5" fill="#f8ecdb" /><circle cx="81.500" cy="35" r="2.800" fill={T} /></>}<circle cx="95" cy="46" r="4" fill="#e08f7c" {...K} strokeWidth="3" />
  <circle cx="42" cy="39" r="12.500" fill="#f8ecdb" />{ZEICHEN[art] ? <path d={ZEICHEN[art]} transform="translate(32.500 29.500) scale(.79)" fill="none" stroke={T} strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /> : <text x="42" y="45" textAnchor="middle" fontSize="17" fontWeight="800" fill={T}>{art[0]?.toUpperCase()}</text>}
</svg>;
export const Pfote = () => <svg className="pfote" viewBox="0 0 90 220" aria-hidden="true"><path d="M20-10V150C8 158 4 172 8 188c4 18 20 26 37 26s33-8 37-26c4-16 0-30-12-38V-10z" fill="#262221" {...K} strokeWidth="6" /><path d="M32 208v-20M46 211v-22M60 208v-20" fill="none" {...K} /><path d="M30 0v120" stroke="#3a3433" strokeWidth="6" strokeLinecap="round" /></svg>;
