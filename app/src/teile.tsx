// Gemeinsame Bausteine: Symbole, Sprechblase, Eingaben, Blatt von unten, Säulen
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { SmokeyRegung, type Auftritt } from './SmokeyRegung.tsx';

export const euro = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);
export const uhrzeit = (t: number) => new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' }).format(t);
export const datum = (t: number, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) => new Intl.DateTimeFormat('de-DE', o).format(t);
const mz = (n: number, e: string, m: string) => `${n} ${n === 1 ? e : m}`;
export function dauer(ms: number, kurz = false) {
  const min = Math.floor(ms / 6e4), std = Math.floor(min / 60), tage = Math.floor(std / 24), jahre = Math.floor(tage / 365);
  if (kurz) return tage ? mz(tage, 'Tag', 'Tage') : std ? `${std} Std` : `${min} Min`;
  if (jahre) return `${mz(jahre, 'Jahr', 'Jahre')}, ${mz(tage % 365, 'Tag', 'Tage')}`;
  if (tage) return `${mz(tage, 'Tag', 'Tage')}, ${mz(std % 24, 'Stunde', 'Stunden')}`;
  if (std) return `${mz(std, 'Stunde', 'Stunden')}, ${mz(min % 60, 'Minute', 'Minuten')}`;
  return mz(min, 'Minute', 'Minuten');
}

const PFADE = {
  smokey: 'M4 4.500l4 3.200a9 9 0 0 1 8 0l4-3.200v8.500a8 7.500 0 0 1-16 0zM8.500 12.500h1.500M14 12.500h1.500M10.500 16.500q1.500-1.200 3 0',
  fortschritt: 'M4 20h16M6.500 16v-4M12 16V8M17.500 16V4',
  tagebuch: 'M6 3.500h12v17H6zM6 3.500v17M9.500 8.500h5M9.500 12.500h5',
  sparen: 'M8 3.500h8M9 3.500v2.500a6 6 0 0 0-3 5.200V18a2.500 2.500 0 0 0 2.500 2.500h7A2.500 2.500 0 0 0 18 18v-6.800A6 6 0 0 0 15 6V3.500M6 13.500h12',
  erfolge: 'M7.500 4h9v5.500a4.500 4.500 0 0 1-9 0zM7.500 6H4.500v1.500a3 3 0 0 0 3 3M16.500 6h3v1.500a3 3 0 0 1-3 3M12 14v3.500M8.500 20h7',
  zahnrad: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  zu: 'M6 6l12 12M18 6L6 18', zurueck: 'M14.500 5l-7 7 7 7', weiter: 'M9.500 5l7 7-7 7', haken: 'M5 12.500l4.500 4.500L19 7.500', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', stift: 'M5 19l1-4L16 5l3 3L9 18z',
};
export const Symbol = ({ name }: { name: keyof typeof PFADE }) => <svg className="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d={PFADE[name]} /></svg>;

export type Pose = 'einstellungen' | 'vorne' | 'grimmig' | 'zufrieden' | 'stolz' | 'gluecklich' | 'lachend' | 'links' | 'rechts' | 'hinten' | 'weinend' | 'fortschritt' | 'tagebuch' | 'sparen' | 'erfolge';
const AUFTRITTE = ['fortschritt', 'tagebuch', 'sparen', 'erfolge', 'einstellungen'];
export const SmokeyBild = ({ pose, klasse = '' }: { pose: Pose; klasse?: string }) => <img className={`smokeybild ${klasse}`} src={`./posen/${pose}.webp`} alt="" draggable={false} />;
export const Spricht = ({ pose, children }: { pose: Pose; children: ReactNode }) => <div className="spricht">{AUFTRITTE.includes(pose) ? <SmokeyRegung name={pose as Auftritt} /> : <SmokeyBild pose={pose} />}<p className="blase">{children}</p></div>;

export function Zaehler({ name, wert, setze, min = 1, max = 99, einheit }: { name: string; wert: number; setze: (n: number) => void; min?: number; max?: number; einheit?: string }) {
  const id = useId(), [roh, setzeRoh] = useState(String(wert)), k = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  useEffect(() => setzeRoh((r) => (Number(r) === wert ? r : String(wert))), [wert]);
  return (
    <div className="feld zeile"><label htmlFor={id}>{name}</label>
      <div className="zaehler">
        <button type="button" aria-label={`${name}: weniger`} disabled={wert <= min} onClick={() => setze(k(wert - 1))}><Symbol name="minus" /></button>
        <input id={id} inputMode="numeric" autoComplete="off" value={roh} onFocus={(e) => e.target.select()} onChange={(e) => { const r = e.target.value.replace(/\D/g, '').slice(0, 3); setzeRoh(r); if (r && Number(r) >= min && Number(r) <= max) setze(Number(r)); }} onBlur={() => { const n = roh ? k(Number(roh)) : wert; setze(n); setzeRoh(String(n)); }} />
        <button type="button" aria-label={`${name}: mehr`} disabled={wert >= max} onClick={() => setze(k(wert + 1))}><Symbol name="plus" /></button>
      </div>{einheit && <small>{einheit}</small>}
    </div>);
}
export function Feld({ name, wert, setze, fehler, nach, ...rest }: { name: string; wert: string; setze: (s: string) => void; fehler?: string; nach?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'name'>) {
  const id = useId();
  return <div className="feld"><label htmlFor={id}>{name}</label><div className="eingabe"><input id={id} autoComplete="off" value={wert} aria-invalid={!!fehler} aria-describedby={fehler ? id + 'f' : undefined} onChange={(e) => setze(e.target.value)} {...rest} />{nach && <span>{nach}</span>}</div>{fehler && <p className="fehler" id={id + 'f'}>{fehler}</p>}</div>;
}
/** Auswahl aus großen Zeilen, genau eine */
export function Wahl<T extends string | number>({ name, wert, setze, liste }: { name: string; wert: T | null; setze: (w: T) => void; liste: { wert: T; titel: string; text?: string; marke?: string }[] }) {
  const id = useId();
  return <fieldset className="wahl"><legend className="nur-vorlesen">{name}</legend>{liste.map((o) => <label key={o.wert}><input type="radio" name={id} checked={wert === o.wert} onChange={() => setze(o.wert)} /><span className="punkt" /><span><b>{o.titel}</b>{o.marke && <em>{o.marke}</em>}{o.text && <small>{o.text}</small>}</span></label>)}</fieldset>;
}
export function Chips({ name, liste, an, tippe, gleich }: { gleich?: boolean; name: string; liste: string[]; an: string[]; tippe: (s: string) => void }) {
  return <div className={`chips ${gleich ? 'gleich' : ''}`} role="group" aria-label={name}>{liste.map((s) => <button type="button" key={s} aria-pressed={an.includes(s)} onClick={() => tippe(s)}>{s}</button>)}</div>;
}
export const Schalter = ({ name, an, setze, text }: { name: string; an: boolean; setze: (b: boolean) => void; text?: string }) => <label className="schalter"><span>{name}{text && <small>{text}</small>}</span><input type="checkbox" role="switch" checked={an} onChange={(e) => setze(e.target.checked)} /></label>;

/** Blatt von unten. Schließt mit Knopf, Escape oder Tipp daneben. */
export function Blatt({ titel, zu, hoch, children }: { titel: string; zu: () => void; hoch?: boolean; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = r.current!; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={r} className={`blatt ${hoch ? 'hoch' : ''}`} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); zu(); }} onPointerDown={(e) => { if (e.target === r.current) zu(); }}><div className="blatt-innen"><header><h2 id={id}>{titel}</h2><button type="button" className="rund" aria-label="Schließen" onClick={zu}><Symbol name="zu" /></button></header>{children}</div></dialog>;
}

export interface Saeule { name: string; lang: string; geraucht: number; widerstanden: number; ziel?: number | null; blass?: boolean }
/** Säulen für geraucht und widerstanden. Antippen zeigt die genauen Werte. */
export function Saeulen({ liste, wahl, setze, hatZiel }: { liste: Saeule[]; wahl: number; setze: (i: number) => void; hatZiel?: boolean }) {
  const max = Math.max(4, ...liste.map((s) => Math.max(s.geraucht, s.widerstanden, s.ziel ?? 0))), h = (n: number) => `${n / max * 100}%`, s = liste[wahl];
  const text = (x: Saeule) => `${x.geraucht} geraucht, ${x.widerstanden} widerstanden${x.ziel != null ? `, Ziel höchstens ${x.ziel}` : ''}`;
  return <div className="diagramm">
    <p className="legende"><span className="g">geraucht</span><span className="w">widerstanden</span>{hatZiel && <span className="z">Tagesziel</span>}</p>
    <div className="saeulen">{liste.map((x, i) => <button type="button" key={i} aria-pressed={i === wahl} aria-label={`${x.lang}: ${text(x)}`} onClick={() => setze(i)} className={x.blass ? 'blass' : ''}>
      <span className="flaeche"><i className="g" style={{ height: h(x.geraucht) }} /><i className="w" style={{ height: h(x.widerstanden) }} />{x.ziel != null && <u style={{ bottom: h(x.ziel) }} />}</span><span className="achse">{x.name}</span></button>)}</div>
    <p className="ablesen" aria-live="polite"><b>{s.lang}:</b> {s.blass ? 'vor deinem Start' : text(s)}</p>
  </div>;
}
