import { useState } from 'react';
import { bearbeite, eintragen, loesche } from './speicher.ts';
import type { Art, Eintrag, Stimmung } from './logik.ts';
import { Blatt, Chips, Feld } from './teile.tsx';

export const AUSLOESER = ['Kaffee', 'Stress', 'Feierabend', 'Nach dem Essen', 'Alkohol', 'Langeweile', 'Gesellschaft', 'Autofahrt', 'Ärger'];
const lokal = (t: number) => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

/** Eintrag ergänzen, ändern oder nachtragen */
export function EintragBlatt({ eintrag, start, zu }: { eintrag: Eintrag | null; start: number; zu: () => void }) {
  const [art, setzeArt] = useState<Art>(eintrag?.art ?? 'geraucht'), [zeit, setzeZeit] = useState(lokal(eintrag?.zeit ?? Date.now()));
  const [aus, setzeAus] = useState(eintrag?.ausloeser ?? ''), eigen = !!aus && !AUSLOESER.includes(aus), [zeigEigen, setzeZeigEigen] = useState(eigen);
  const [staerke, setzeStaerke] = useState(eintrag?.staerke), [stimmung, setzeStimmung] = useState(eintrag?.stimmung), [notiz, setzeNotiz] = useState(eintrag?.notiz ?? '');
  const [sicher, setzeSicher] = useState(false);
  const alt = eintrag && zeit === lokal(eintrag.zeit), t = alt ? eintrag.zeit : new Date(zeit).getTime();
  const fehler = !Number.isFinite(t) ? 'Bitte Datum und Uhrzeit angeben.' : t > Date.now() + 6e4 ? 'Das liegt in der Zukunft.' : !alt && t < start ? 'Das liegt vor deinem Start.' : '';
  const speichern = () => { if (fehler) return; const x = { zeit: t, ausloeser: aus.trim() || undefined, staerke, stimmung, notiz: notiz.trim() || undefined }; if (eintrag) bearbeite(eintrag.id, { ...x, art }); else eintragen(art, x); zu(); };
  return <Blatt titel={eintrag ? 'Eintrag ergänzen' : 'Eintrag nachtragen'} zu={zu}>
    <form onSubmit={(e) => { e.preventDefault(); speichern(); }}>
      <Chips name="Art" liste={['Geraucht', 'Widerstanden']} an={[art === 'geraucht' ? 'Geraucht' : 'Widerstanden']} tippe={(s) => setzeArt(s === 'Geraucht' ? 'geraucht' : 'widerstanden')} />
      <h3>Was war der Auslöser?</h3>
      <Chips name="Auslöser" liste={[...AUSLOESER, 'Etwas anderes']} an={[zeigEigen ? 'Etwas anderes' : aus]} tippe={(s) => { if (s === 'Etwas anderes') { setzeZeigEigen(!zeigEigen); setzeAus(''); } else { setzeZeigEigen(false); setzeAus(aus === s ? '' : s); } }} />
      {zeigEigen && <Feld name="Eigener Auslöser" wert={aus} setze={setzeAus} maxLength={40} />}
      <h3>Wie stark war das Verlangen?</h3>
      <div className="staerke" role="group" aria-label="Stärke von 1, kaum, bis 5, heftig">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-pressed={staerke === n} onClick={() => setzeStaerke(staerke === n ? undefined : n)}>{n}</button>)}<span>kaum</span><span>heftig</span></div>
      <h3>Wie war deine Stimmung?</h3>
      <Chips name="Stimmung" liste={['Gut', 'Geht so', 'Mies']} an={stimmung ? [stimmung[0].toUpperCase() + stimmung.slice(1)] : []} tippe={(s) => { const n = s.toLowerCase() as Stimmung; setzeStimmung(stimmung === n ? undefined : n); }} />
      <div className="feld"><label htmlFor="notiz">Notiz</label><textarea id="notiz" rows={2} maxLength={500} value={notiz} onChange={(e) => setzeNotiz(e.target.value)} /></div>
      <Feld name="Zeitpunkt" type="datetime-local" wert={zeit} setze={setzeZeit} fehler={fehler} max={lokal(Date.now())} />
      <button className="haupt">Speichern</button>
      {eintrag && (sicher ? <div className="nachfrage"><p>Eintrag endgültig löschen?</p><button type="button" className="neben" onClick={() => setzeSicher(false)}>Behalten</button><button type="button" className="neben rot" onClick={() => { loesche(eintrag.id); zu(); }}>Löschen</button></div> : <button type="button" className="textknopf" onClick={() => setzeSicher(true)}>Eintrag löschen</button>)}
    </form>
  </Blatt>;
}
