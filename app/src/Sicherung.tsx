import { useRef, useState } from 'react';
import { lies, type Daten } from './logik.ts';
import { aendere, daten, useDaten } from './speicher.ts';
import { datum, uhrzeit } from './teile.tsx';

/** Gibt eine Datei weiter: auf dem Handy über das Teilen-Menü, sonst als Download */
export async function gibWeiter(datei: File) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) await navigator.share({ files: [datei] });
  else { const a = document.createElement('a'), u = URL.createObjectURL(datei); a.href = u; a.download = datei.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3e4); }
}
export function Sichern() {
  const d = useDaten(), [text, setze] = useState('');
  const sichern = async () => {
    const t = new Date(), tag = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const datei = new File([JSON.stringify({ ...daten(), gesichert: Date.now() }, null, 1)], `kippenkater-sicherung-${tag}.json`, { type: 'application/json' });
    try {
      await gibWeiter(datei); aendere({ gesichert: Date.now() }); setze('Sicherung erstellt.');
    } catch (e) { setze((e as Error).name === 'AbortError' ? 'Abgebrochen. Es wurde nichts gesichert.' : 'Das hat nicht geklappt. Versuch es bitte noch einmal.'); }
  };
  return <><p>{d.gesichert ? `Letzte Sicherung: ${datum(d.gesichert)}, ${uhrzeit(d.gesichert)} Uhr.` : 'Noch keine Sicherung. Geht das Handy verloren, sind sonst alle Einträge weg.'}</p><button type="button" className="neben" onClick={sichern}>Sicherung speichern</button><p role="status" className="leise">{text}</p></>;
}
export function Wiederherstellen() {
  const feld = useRef<HTMLInputElement>(null), [neu, setzeNeu] = useState<Daten | null>(null), [text, setze] = useState(''), da = useDaten();
  const waehle = async (f?: File) => {
    setzeNeu(null); setze(''); if (!f) return;
    try { if (f.size > 2e7) throw 0; const d = lies(JSON.parse(await f.text()), Date.now()); if (!d) throw 0; setzeNeu(d); } catch { setze('Das ist keine Kippenkater-Sicherung. Deine Daten sind unverändert.'); }
  };
  return <div className="wiederher"><input ref={feld} type="file" accept=".json,application/json" hidden onChange={(e) => { waehle(e.target.files?.[0]); e.target.value = ''; }} />
    {!neu && <button type="button" className={da.eingerichtet ? 'neben' : 'textknopf'} onClick={() => feld.current!.click()}>Sicherung wiederherstellen</button>}
    {text && <p className="fehler" role="alert">{text}</p>}
    {neu && <div className="nachfrage"><p>Sicherung mit {neu.eintraege.length} {neu.eintraege.length === 1 ? 'Eintrag' : 'Einträgen'}{neu.gesichert ? ` vom ${datum(neu.gesichert)}` : ''} laden?{da.eingerichtet && ' Deine jetzigen Daten auf diesem Gerät werden dadurch ersetzt.'}</p><button type="button" className="neben" onClick={() => setzeNeu(null)}>Abbrechen</button><button type="button" className="neben rot" onClick={() => { aendere({ ...neu, eingerichtet: true }); setzeNeu(null); }}>{da.eingerichtet ? 'Ersetzen' : 'Laden'}</button></div>}
  </div>;
}
