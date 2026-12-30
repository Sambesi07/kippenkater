// Speichert alles nur auf diesem Gerät und meldet Änderungen an die Oberfläche.
import { useSyncExternalStore, useEffect, useState } from 'react';
import { leer, lies, stadium, type Art, type Daten, type Eintrag } from './logik.ts';
import type { Spar } from './sparen.ts';
import { setzeVoll } from './bewegung.ts';

const ORT = 'kippenkater.v2';
const hoerer = new Set<() => void>();
let stand: Daten, fehler = false;

const laden = () => { try { const roh = localStorage.getItem(ORT); if (roh) { const d = lies(JSON.parse(roh), Date.now()); if (d) return d; localStorage.setItem(ORT + '.unlesbar', roh); } } catch { /* mit leerem Stand weiter */ } return leer(Date.now()); };
stand = laden(); setzeVoll(stand.bewegung === 'voll');

export const daten = () => stand;
export const speicherFehler = () => fehler;
export function aendere(x: Partial<Daten>) {
  stand = { ...stand, ...x };
  try { localStorage.setItem(ORT, JSON.stringify(stand)); fehler = false; } catch { fehler = true; }
  setzeVoll(stand.bewegung === 'voll'); hoerer.forEach((h) => h());
}
const abo = (h: () => void) => { hoerer.add(h); return () => { hoerer.delete(h); }; };
export const useDaten = () => useSyncExternalStore(abo, daten);
export const useSpeicherFehler = () => useSyncExternalStore(abo, speicherFehler);
// Änderungen aus einem zweiten Fenster übernehmen, statt sie zu überschreiben
addEventListener('storage', (e) => { if (e.key === ORT) { stand = laden(); setzeVoll(stand.bewegung === 'voll'); hoerer.forEach((h) => h()); } });

const kennung = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
export function eintragen(art: Art, x: Partial<Eintrag> = {}) {
  const e: Eintrag = { zeit: Date.now(), ...x, id: kennung(), art };
  aendere({ eintraege: [...stand.eintraege, e].sort((a, b) => a.zeit - b.zeit) }); return e;
}
/** Ändert die Spardaten. Gibt false zurück, wenn die Änderung nicht möglich war. */
export const spare = (f: (s: Spar) => Spar | null) => { const s = f(stand.spar); if (s) aendere({ spar: s }); return !!s; };
export const bearbeite = (id: string, x: Partial<Eintrag>) => aendere({ eintraege: stand.eintraege.map((e) => (e.id === id ? { ...e, ...x } : e)).sort((a, b) => a.zeit - b.zeit) });
export const loesche = (id: string) => aendere({ eintraege: stand.eintraege.filter((e) => e.id !== id) });
export function allesLoeschen() { try { localStorage.removeItem(ORT + '.unlesbar'); } catch { /* egal */ } stand = leer(Date.now()); aendere({}); }

/** Smokeys Stadium nach echtem Fortschritt und das, in dem er zuletzt zu sehen war */
export const aktuellesStadium = () => stadium(stand, Date.now());
export const vorigesStadium = () => stand.gesehen;
export const verwandelt = (n: number) => { if (n > stand.gesehen) aendere({ gesehen: n }); };

/** Aktuelle Zeit, die sich von selbst erneuert, auch nach dem Aufwecken des Handys */
export function useJetzt(takt = 1000) {
  const [t, setze] = useState(Date.now);
  useEffect(() => { const n = () => setze(Date.now()), i = setInterval(n, takt); document.addEventListener('visibilitychange', n); return () => { clearInterval(i); document.removeEventListener('visibilitychange', n); }; }, [takt]);
  return t;
}
