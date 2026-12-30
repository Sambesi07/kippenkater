// Anleitung, wie die App auf den Home-Bildschirm kommt
import { useSyncExternalStore } from 'react';

const alsApp = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
interface Angebot extends Event { prompt: () => Promise<unknown> }
let angebot: Angebot | null = null; const hoerer = new Set<() => void>(), melde = () => hoerer.forEach((h) => h());
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); angebot = e as Angebot; melde(); });
addEventListener('appinstalled', () => { angebot = null; melde(); });

/** `anfang`: vor der Einrichtung. Sonst in den Einstellungen, wenn schon Einträge da sind. */
export function Installieren({ anfang }: { anfang?: boolean }) {
  const a = useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h); }; }, () => angebot);
  if (alsApp() || (!a && !matchMedia('(pointer: coarse)').matches)) return null;
  return <section className="installieren"><h2>{anfang ? 'Hol dir Smokey aufs Handy' : 'Als App aufs Handy'}</h2>
    {APPLE ? <><p>Tippe in Safari auf Teilen, bei neueren iPhones hinter den drei Punkten. Wähle dann „Zum Home-Bildschirm“.</p><p>{anfang ? 'Öffne Kippenkater von dort und richte ihn erst dann ein.' : 'Dort fängt die App leer an. Speichere vorher unten eine Sicherung und lade sie in der neuen App.'}</p></>
      : <><p>{a ? 'Dann startet er wie jede andere App, auch ohne Internet.' : 'Öffne das Menü deines Browsers und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.'}{!anfang && ' Deine Einträge bleiben erhalten.'}</p>{a && <button type="button" className="neben" onClick={() => { a.prompt().catch(() => {}); angebot = null; melde(); }}>App installieren</button>}</>}
  </section>;
}
