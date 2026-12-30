// Was das Handy angeht: Zurück-Taste, Bildschirm wach halten, neue Fassung übernehmen
import { useEffect, useRef, useSyncExternalStore } from 'react';

let eigen = false;
/** Zurück-Taste und Wischgeste führen in der App zurück, statt sie zu schließen. Offene Blätter schließen zuerst. */
export function useZurueck(aktiv: boolean, zurueck: () => void) {
  const an = useRef(aktiv), f = useRef(zurueck); an.current = aktiv; f.current = zurueck;
  useEffect(() => { if (aktiv && !history.state?.tiefer) history.pushState({ tiefer: true }, ''); else if (!aktiv && history.state?.tiefer) { eigen = true; history.back(); } }, [aktiv]);
  useEffect(() => {
    const h = () => {
      if (eigen) eigen = false; else if (an.current) { const b = [...document.querySelectorAll('dialog[open]')].at(-1); if (b) b.dispatchEvent(new Event('cancel', { cancelable: true })); else f.current(); }
      setTimeout(() => { if (an.current && !history.state?.tiefer) history.pushState({ tiefer: true }, ''); }, 50);
    };
    addEventListener('popstate', h); return () => { removeEventListener('popstate', h); if (an.current && history.state?.tiefer) { eigen = true; history.back(); } };
  }, []);
}
/** Hält den Bildschirm an, solange etwas läuft, bei dem niemand tippt */
export function useWach(an: boolean) {
  useEffect(() => {
    if (!an || !navigator.wakeLock) return; let sperre: WakeLockSentinel | null = null, weg = false;
    const hole = () => { if (!document.hidden) navigator.wakeLock.request('screen').then((s) => { if (weg) s.release(); else sperre = s; }).catch(() => {}); };
    hole(); document.addEventListener('visibilitychange', hole); return () => { weg = true; document.removeEventListener('visibilitychange', hole); sperre?.release().catch(() => {}); };
  }, [an]);
}
const hoerer = new Set<() => void>(); let neu = false, beruehrt = false;
const inRuhe = () => !document.querySelector('dialog[open], .einrichtung, .schau, input:focus, textarea:focus');
/** Offline-Speicher anmelden. Eine neue Fassung wird gleich nach dem Öffnen oder im Hintergrund übernommen, sonst meldet sich ein Knopf. */
export function offline() {
  if (!('serviceWorker' in navigator)) return; const sw = navigator.serviceWorker; let hatte = !!sw.controller;
  addEventListener('pointerdown', () => { beruehrt = true; }, { once: true, capture: true });
  sw.addEventListener('message', (e) => e.ports[0]?.postMessage('ja'));
  sw.addEventListener('controllerchange', () => { if (!hatte) { hatte = true; return; } if (!beruehrt && inRuhe()) location.reload(); else { neu = true; hoerer.forEach((h) => h()); } });
  sw.register('./sw.js').then((r) => document.addEventListener('visibilitychange', () => {
    if (neu && inRuhe()) location.reload(); else if (!document.hidden) r.update().catch(() => {});
  })).catch((e) => console.warn('Offline-Speicher nicht verfügbar', e));
}
export const useNeueFassung = () => useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h); }; }, () => neu);
/** Von Hand suchen. Gibt es etwas Neues, lädt die App es und startet damit neu. */
export async function sucheFassung(): Promise<'aktuell' | 'fehler'> {
  try {
    const r = await navigator.serviceWorker?.getRegistration(); if (neu || !r) { location.reload(); return await new Promise(() => {}); }
    await r.update(); const s = r.installing ?? r.waiting; if (!s) return neu ? await new Promise(() => location.reload()) : 'aktuell';
    return await new Promise((fertig) => { const pruefe = () => { if (s.state === 'activated') location.reload(); else if (s.state === 'redundant') fertig('fehler'); }; s.addEventListener('statechange', pruefe); pruefe(); });
  } catch { return 'fehler'; }
}
