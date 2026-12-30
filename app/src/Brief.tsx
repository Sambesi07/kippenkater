// Brief an mich: aus den eigenen Gründen, frei änderbar. Smokey liest ihn Satz für Satz vor.
import { ruhig } from './bewegung.ts';
import { useEffect, useState } from 'react';
import type { Daten } from './logik.ts';
import { aendere, useDaten } from './speicher.ts';
import { datum } from './teile.tsx';

export const vorlage = (d: Daten) => ['Hallo du,', `am ${datum(d.start)} hast du beschlossen: ${d.modus === 'langsam' ? 'Es werden weniger, bis keine mehr übrig ist.' : 'Schluss mit den Zigaretten.'}`, d.gruende.length ? `Das waren deine Gründe:\n${d.gruende.join('\n')}` : '', 'Die stimmen immer noch. Auch wenn dir das Verlangen gerade etwas anderes erzählt.', 'Warte noch drei Minuten. Du hast schon Schlimmeres geschafft.', 'Dein Ich vom ersten Tag'].filter(Boolean).join('\n\n');
export function Brief({ vorlesen }: { vorlesen?: boolean }) {
  const d = useDaten(), text = d.brief?.text ?? vorlage(d), saetze = text.split(/\n+|(?<=[^\d\s][.!?])\s+(?=\S)/).filter((s) => s.trim());
  const [schreibt, setzeSchreibt] = useState(false), [neu, setzeNeu] = useState(text), still = ruhig(), [bis, setzeBis] = useState(vorlesen && !still ? 1 : 999), alle = bis >= saetze.length;
  useEffect(() => { if (alle || schreibt) return; const t = setTimeout(() => setzeBis(bis + 1), 900 + saetze[bis - 1].length * 38); return () => clearTimeout(t); }, [bis, alle, schreibt]);
  if (schreibt) return <form className="brief-schreiben" onSubmit={(e) => { e.preventDefault(); const t = neu.trim(); aendere({ brief: t ? { text: t, zeit: Date.now() } : null }); setzeSchreibt(false); setzeBis(999); }}>
    <div className="feld"><label htmlFor="brief">Dein Brief an dich</label><textarea id="brief" rows={11} maxLength={4000} value={neu} onChange={(e) => setzeNeu(e.target.value)} /></div><p className="leise">Schreib, was du in einem schwachen Moment hören willst. Leer gespeichert kommt die Vorlage zurück.</p>
    <button className="haupt">Speichern</button><button type="button" className="textknopf" onClick={() => setzeSchreibt(false)}>Abbrechen</button></form>;
  return <><div className="brief" onClick={() => setzeBis(999)}><p className="nur-vorlesen">{text}</p><div aria-hidden="true">{saetze.slice(0, bis).map((s, i) => <p key={i}>{s}</p>)}</div></div>
    <div className="reihe">{!alle && <button type="button" className="textknopf" onClick={() => setzeBis(999)}>Ganzen Brief zeigen</button>}{alle && <button type="button" className="neben" onClick={() => { setzeNeu(text); setzeSchreibt(true); }}>{d.brief ? 'Brief ändern' : 'Selbst schreiben'}</button>}</div></>;
}
