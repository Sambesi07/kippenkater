// Auslöser-Mäuse und Fellknäuel-Sammlung im Tagebuch
import { ruhig } from './bewegung.ts';
import { useEffect, useRef, useState } from 'react';
import { ausrutscher, type Eintrag } from './logik.ts';
import { maeuse } from './spiel.ts';
import { aendere, bearbeite, daten, useDaten } from './speicher.ts';
import { maleKnaeuel } from './szene/knaeuel.js';
import { Maus, Pfote } from './kunst.tsx';
import { Blatt, datum, uhrzeit } from './teile.tsx';

export function Maeuse() {
  const d = useDaten(), l = maeuse(d), frei = l.reduce((s, m) => s + m.frei, 0), feld = useRef<HTMLDivElement>(null), pfote = useRef<HTMLDivElement>(null), [platt, setzePlatt] = useState<{ schluessel: string; x: number } | null>(null), [text, setzeText] = useState('');
  // Höchstens fünf Mäuse gleichzeitig, reihum aus allen Auslösern
  const lauf: { name: string; schluessel: string }[] = []; for (let n = 0; lauf.length < 5 && n < 5; n++) for (const m of l) if (m.frei > n && lauf.length < 5) lauf.push({ name: m.name, schluessel: `${m.name}:${m.gefangen + n}` });
  const fange = (name: string, schluessel: string, el: HTMLElement) => {
    if (platt) return; const r = el.getBoundingClientRect(), f = feld.current!.getBoundingClientRect(), x = r.left + r.width / 2 - f.left, y = r.top + r.height / 2 - f.top; setzePlatt({ schluessel, x: r.left - f.left });
    const still = ruhig(); pfote.current!.animate([{ transform: `translate(${x - 45}px, -230px)`, opacity: 1 }, { transform: `translate(${x - 45}px, ${y - 190}px)`, opacity: 1, offset: .28, easing: 'ease-out' }, { transform: `translate(${x - 45}px, ${y - 196}px)`, opacity: 1, offset: .6 }, { transform: `translate(${x - 45}px, -230px)`, opacity: 1 }], { duration: still ? 1 : 620, easing: 'cubic-bezier(.5, 0, .9, .4)' });
    if (daten().vibration) setTimeout(() => navigator.vibrate?.(25), 170);
    setTimeout(() => { const g = daten().maeuse; aendere({ maeuse: { ...g, [name]: Math.min((maeuse(daten()).find((m) => m.name === name)?.gefangen ?? 0) + 1, 1e5) } }); setzePlatt(null); setzeText(`${name} gefangen.`); }, still ? 250 : 600);
  };
  return <>
    <div ref={feld} className="jagd"><span className="loch" aria-hidden="true" />{lauf.map((m, i) => { const p = platt?.schluessel === m.schluessel; return <button type="button" key={m.schluessel} className={p ? 'platt' : ''} style={{ '--dauer': `${8 + (i * 7) % 5}s`, '--ab': `${-i * 2.7}s`, '--zeile': `${22 + (i % 3) * 50}px`, ...(p ? { left: platt!.x } : {}) } as React.CSSProperties} aria-label={`Maus ${m.name} fangen`} onClick={(e) => fange(m.name, m.schluessel, e.currentTarget)}><Maus art={m.name} platt={p} /></button>; })}
      <div ref={pfote} className="hieb"><Pfote /></div>{!lauf.length && <p>{l.length ? 'Alle gefangen. Hier herrscht Ordnung.' : 'Noch keine Maus in Sicht.'}</p>}</div>
    <p role="status" className="leise">{text || (frei ? `${frei} ${frei === 1 ? 'Maus läuft' : 'Mäuse laufen'} noch frei herum. Tippe sie an.` : '')}</p>
    <p>Jede Maus ist ein Auslöser, dem du widerstanden hast. Trage bei einem Eintrag den Auslöser ein, dann läuft hier die nächste.</p>
    {l.length > 0 && <section><h2>Deine Auslöser</h2><ul className="mausliste">{l.map((m) => <li key={m.name}><Maus art={m.name} /><span><b>{m.name}</b><small>{m.gefangen} gefangen{m.frei > 0 && `, ${m.frei} frei`}{m.entwischt > 0 && `, ${m.entwischt} entwischt`}</small></span></li>)}</ul></section>}
  </>;
}

const saat = (id: string) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 2147483646; return h + 1; };
function Ball({ id }: { id: string }) { const r = useRef<HTMLSpanElement>(null); useEffect(() => { const c = maleKnaeuel(saat(id)), g = .78 + saat(id) % 23 / 100; c.style.transform = `scale(${g}) rotate(${saat(id) % 360}deg)`; r.current!.replaceChildren(c); }, [id]); return <span ref={r} className="ball" aria-hidden="true" />; }
export function Fellknaeuel() {
  const d = useDaten(), l = ausrutscher(d).reverse(), [offen, setze] = useState<Eintrag | null>(null), [mehr, setzeMehr] = useState(24), ohne = l.filter((e) => !e.notiz).length;
  if (!l.length) return <p>Hier landet nach jedem Ausrutscher ein Fellknäuel mit einer Notiz, was los war. Bleibt das Regal leer, umso besser.</p>;
  return <><p>Jeder Ausrutscher ist ein Fellknäuel. Schreib dazu, was los war. Dann erkennst du die Stelle beim nächsten Mal früher.{d.modus === 'langsam' && ' Zigaretten innerhalb deines Tagesziels zählen hier nicht.'}</p>
    <ul className="regal">{l.slice(0, mehr).map((e) => <li key={e.id}><button type="button" onClick={() => setze(e)} aria-label={`Fellknäuel vom ${datum(e.zeit, { day: 'numeric', month: 'long' })}, ${e.notiz ? 'mit Notiz' : 'ohne Notiz'}`}><Ball id={e.id} /><span className={e.notiz ? 'zettel' : ''}>{datum(e.zeit, { day: 'numeric', month: 'numeric' })}</span></button></li>)}</ul>
    {l.length > mehr && <button className="neben" onClick={() => setzeMehr(mehr + 24)}>Ältere anzeigen</button>}
    <p className="leise">{l.length} {l.length === 1 ? 'Fellknäuel' : 'Fellknäuel insgesamt'}{ohne > 0 && `, ${ohne} noch ohne Notiz`}.</p>
    {offen && <KnaeuelBlatt eintrag={offen} zu={() => setze(null)} />}</>;
}
function KnaeuelBlatt({ eintrag, zu }: { eintrag: Eintrag; zu: () => void }) {
  const [text, setze] = useState(eintrag.notiz ?? '');
  return <Blatt titel={`Fellknäuel vom ${datum(eintrag.zeit, { day: 'numeric', month: 'long' })}`} zu={zu}><form onSubmit={(e) => { e.preventDefault(); bearbeite(eintrag.id, { notiz: text.trim() || undefined }); zu(); }}>
    <p className="grossball"><Ball id={eintrag.id} /><span>{uhrzeit(eintrag.zeit)} Uhr{eintrag.ausloeser && <><br />Auslöser: {eintrag.ausloeser}</>}</span></p>
    <div className="feld"><label htmlFor="knaeuel">Was war los?</label><textarea id="knaeuel" rows={4} maxLength={500} value={text} onChange={(e) => setze(e.target.value)} /></div><button className="haupt">Speichern</button></form></Blatt>;
}
