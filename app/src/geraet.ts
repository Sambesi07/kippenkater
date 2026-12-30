// Was das Handy angeht: Zurück-Taste, Bildschirm wach halten, neue Fassung übernehmen
import { useEffect, useRef } from 'react';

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
/** Offline-Speicher anmelden. Eine neue Fassung wird übernommen, sobald die App im Hintergrund ist und nichts offen ist. */
export function offline() {
  if (!('serviceWorker' in navigator)) return; const sw = navigator.serviceWorker; let hatte = !!sw.controller, neu = false;
  sw.addEventListener('controllerchange', () => { neu = hatte; hatte = true; });
  sw.register('./sw.js').then((r) => document.addEventListener('visibilitychange', () => {
    if (!document.hidden) r.update().catch(() => {}); else if (neu && !document.querySelector('dialog[open], .einrichtung, input:focus, textarea:focus')) location.reload();
  })).catch((e) => console.warn('Offline-Speicher nicht verfügbar', e));
}
