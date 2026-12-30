// Körperbereiche als Bild, das sich mit dem Fortschritt von unten füllt
import { useId } from 'react';
import type { Bereich } from './gesundheit.ts';

const T = '#16202b', L = { stroke: T, strokeWidth: 3.2, strokeLinejoin: 'round', strokeLinecap: 'round', fill: 'none' } as const;
const FORM: Record<Bereich, string> = {
  herz: 'M32 57C14 44 5 34 5 22 5 13 12 7 20 7c5 0 10 3 12 8 2-5 7-8 12-8 8 0 15 6 15 15 0 12-9 22-27 35z',
  lunge: 'M27 25C25 15 17 13 12 24 6 36 3 47 6 54c2 5 11 3 17-1 4-2 5-5 5-10V29c0-2 0-3-1-4zM37 25c2-10 10-12 15-1 6 12 9 23 6 30-2 5-11 3-17-1-4-2-5-5-5-10V29c0-2 0-3 1-4z',
  blut: 'M32 4c10 14 20 24 20 36a20 20 0 0 1-40 0C12 28 22 18 32 4z',
  sinne: 'M8 8l15 11a28 28 0 0 1 18 0L56 8v28a24 21 0 0 1-48 0z',
  krebs: 'M32 4l24 8v19c0 14-10 24-24 29C18 55 8 45 8 31V12z',
};
const DETAIL: Record<Bereich, string> = {
  herz: 'M8 32h12l4-8 7 16 5-12 3 4h17', lunge: 'M32 4v16M32 20l-7 7M32 20l7 7', blut: 'M22 41a10 10 0 0 0 8 9', sinne: 'M28 34h8l-4 4zM32 38v4M24 45q8-5 16 0M20 28v2M44 28v2M2 34l10 2M2 44l10-2M62 34l-10 2M62 44l-10-2', krebs: 'M21 32l8 8 15-16',
};
const zeichne = (b: Bereich) => (hell: string, voll: string) => <><path d={FORM[b]} fill={b === 'sinne' ? hell : voll} {...{ stroke: T, strokeWidth: 3.2, strokeLinejoin: 'round' }} /><path d={DETAIL[b]} {...L} /></>;
export const ORGANE: Record<Bereich, (hell: string, voll: string) => React.ReactNode> = { herz: zeichne('herz'), lunge: zeichne('lunge'), blut: zeichne('blut'), sinne: zeichne('sinne'), krebs: (h) => zeichne('krebs')(h, '#7cc4ff') };
export function Organ({ art, stand }: { art: Bereich; stand: number }) {
  const id = useId(), y = 60 - 56 * Math.min(1, Math.max(0, stand));
  return <svg className="organ" viewBox="0 0 64 64" aria-hidden="true"><clipPath id={id}><path d={FORM[art]} /></clipPath><path d={FORM[art]} className="leer" /><g clipPath={`url(#${id})`}><path className="fuell" d={`M-4 ${y}q9-4 18 0t18 0 18 0 18 0V70H-4z`} /></g><path d={FORM[art]} {...L} className="kontur" /><path d={DETAIL[art]} {...L} className="kontur" /></svg>;
}
