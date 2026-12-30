// Eine Stelle für „Bewegung reduzieren“: Die Einstellung des Handys gilt, außer jemand schaltet in der App alle Animationen frei.
import { useSyncExternalStore } from 'react';

const wunsch = matchMedia('(prefers-reduced-motion: reduce)'), hoerer = new Set<() => void>(), urtext = new Map<CSSMediaRule, string>(); let voll = false;
export const handyRuhig = () => wunsch.matches;
export const ruhig = () => wunsch.matches && !voll;
/** Dieselbe Entscheidung für die Stildatei: Regeln für ruhige Handys abschalten, die für alle anderen einschalten */
function stile() {
  for (const blatt of document.styleSheets) { let l: CSSRuleList; try { l = blatt.cssRules; } catch { continue; } for (const r of l) if (r instanceof CSSMediaRule && (urtext.has(r) || r.media.mediaText.includes('prefers-reduced-motion'))) {
    const u = urtext.get(r) ?? r.media.mediaText; urtext.set(r, u); r.media.mediaText = !voll ? u : u.includes('no-preference') ? 'all' : 'not all'; } }
}
export function setzeVoll(v: boolean) { if (v === voll) return; voll = v; stile(); hoerer.forEach((h) => h()); }
wunsch.addEventListener('change', () => hoerer.forEach((h) => h())); addEventListener('load', () => { if (voll) stile(); });
const abo = (h: () => void) => { hoerer.add(h); return () => { hoerer.delete(h); }; };
export const useRuhig = () => useSyncExternalStore(abo, ruhig);
export const useHandyRuhig = () => useSyncExternalStore(abo, handyRuhig);
