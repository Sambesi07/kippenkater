// Tageskarte und Wochenerfolge im Fortschritt: gerechnet nur mit den eigenen Zahlen
import { useState } from 'react';
import { heute, mitternacht, tageZwischen, wochen, type Wochenerfolg } from './logik.ts';
import { useDaten } from './speicher.ts';
import { IM_RAUCH, LEBENSZEIT } from './gesundheit.ts';
import { menge } from './Gesundheit.tsx';
import { Blatt, Symbol, datum, euro } from './teile.tsx';

const SPRUECHE = ['Notiert. Nicht gelobt, nur notiert.', 'Der Aschenbecher langweilt sich. Gut so.', 'Ich hab heute nur aus Prinzip gehustet.', 'Weiter so. Aber bild dir nichts ein.', 'Riecht hier fast nach Frischluft.', 'Kann man so machen. Mach morgen mit.', 'Mein Fell sagt danke. Ich sag nichts.'];
const n = (x: number) => x.toLocaleString('de-DE'), zig = (x: number) => (x === 1 ? 'Zigarette' : 'Zigaretten');
const zeit = (ms: number) => { const min = Math.round(ms / 6e4); return min < 60 ? `${min} Min` : min < 2880 ? `${(min / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Std` : `${(min / 1440).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Tage`; };
const Werte = ({ stueck, geld }: { stueck: number; geld: number }) => <dl className="gifte"><div><dt>nicht verraucht</dt><dd>{euro(geld)}</dd></div><div><dt>Teer, höchstens</dt><dd>{menge(stueck * IM_RAUCH.teer)}</dd></div><div><dt>Lebenszeit im Schnitt</dt><dd>{zeit(stueck * LEBENSZEIT)}</dd></div></dl>;

export function Heute({ jetzt }: { jetzt: number }) {
  // Solange heute noch nichts zusammengekommen ist, steht hier das Ergebnis von gestern
  const d = useDaten(), jetzig = heute(d, jetzt), tag = tageZwischen(d.start, jetzt), gestern = tag > 0 ? heute(d, mitternacht(jetzt) - 1) : null, rueck = !jetzig.stueck && jetzig.gut && !!gestern?.stueck, h = rueck ? gestern! : jetzig, wann = rueck ? 'Gestern' : 'Heute';
  const spruch = !h.gut ? (h.ziel ? `${wann} war es mehr als geplant. ${rueck ? 'Heute' : 'Morgen'} neu.` : h.menge === 1 ? 'Eine ist durchgerutscht. Der Rest zählt trotzdem.' : 'Lief nicht rund. Was du ausgelassen hast, zählt trotzdem.') : rueck ? 'Neuer Tag. Der von gestern bleibt dir.' : h.stueck ? SPRUECHE[tag % 7] : 'Der Tag ist noch jung. Im Gegensatz zu mir.';
  return <section className="heute"><header className="reihenkopf"><h2>{h.stueck ? `${wann} geschafft` : wann}</h2>{h.gut && <span className="gut"><Symbol name="haken" />{h.ziel ? 'im Ziel' : 'rauchfrei'}</span>}</header>
    {h.stueck ? <><p className="tageszahl"><b>{n(h.stueck)}</b> {zig(h.stueck)} nicht geraucht</p><Werte stueck={h.stueck} geld={h.geld} /></> : <p>Hier sammelt sich über den Tag, was du nicht rauchst.</p>}
    <p className="leise">Smokey: „{spruch}“{!rueck && !!gestern?.stueck && <><br />Gestern waren es {n(gestern.stueck)}.</>}</p></section>;
}

/** Pfotenstempel. Jede vierte Woche ist golden. Offen: Ring mit sieben Abschnitten */
export function Stempel({ nr, tage }: { nr: number; tage?: number }) {
  const offen = tage !== undefined;
  return <svg className={`stempel ${offen ? 'offen' : nr % 4 ? '' : 'gold'}`} viewBox="0 0 100 100" aria-hidden="true" style={offen ? undefined : { rotate: `${[-7, 4, -3, 8][nr % 4]}deg` }}>
    {offen ? Array.from({ length: 7 }, (_, i) => <circle key={i} className={i < tage ? 'voll' : 'leer'} cx="50" cy="50" r="43" pathLength="70" strokeDasharray="7 63" strokeDashoffset={-i * 10 - 1.5} transform="rotate(-90 50 50)" />)
      : <><circle className="ring" cx="50" cy="50" r="45" /><circle className="fein" cx="50" cy="50" r="38.500" /></>}
    <g className="pfote"><ellipse cx="29" cy="37" rx="6" ry="8" transform="rotate(-24 29 37)" /><ellipse cx="42" cy="27" rx="6.500" ry="8.500" transform="rotate(-8 42 27)" /><ellipse cx="58" cy="27" rx="6.500" ry="8.500" transform="rotate(8 58 27)" /><ellipse cx="71" cy="37" rx="6" ry="8" transform="rotate(24 71 37)" /><path d="M50 41c13 0 23 12 23 22 0 8-6 11-12 11-4 0-7-1-11-1s-7 1-11 1c-6 0-12-3-12-11 0-10 10-22 23-22z" /></g>
    <text x="50" y="67" textAnchor="middle" fontSize={nr > 99 ? 17 : 22} fontWeight="800">{nr}</text>
  </svg>;
}
export function Wochen({ jetzt }: { jetzt: number }) {
  const d = useDaten(), { fertig, tage } = wochen(d, jetzt), [offen, setze] = useState<Wochenerfolg | null>(null), [alle, zeigAlle] = useState(false), nr = fertig.length + 1, fehlen = 7 - tage;
  const liste = [...fertig].reverse(), sicht = alle ? liste : liste.slice(0, 8), plan = d.modus === 'langsam';
  return <><section className="wochen"><header className="reihenkopf"><h2>Deine Wochen</h2>{fertig.length > 0 && <span>{fertig.length} Stempel</span>}</header>
    <div className="laufend"><Stempel nr={nr} tage={tage} /><p><b>Noch {fehlen} {fehlen === 1 ? 'guter Tag' : 'gute Tage'}</b><br />bis zum Stempel für Woche {nr}</p></div>
    {sicht.length > 0 && <ul className="stempelreihe">{sicht.map((w) => <li key={w.nr}><button onClick={() => setze(w)} aria-label={`Woche ${w.nr}: ${n(w.stueck)} ${zig(w.stueck)} nicht geraucht`}><Stempel nr={w.nr} /><b>{n(w.stueck)}</b></button></li>)}</ul>}
    {liste.length > 8 && <button className="neben" onClick={() => zeigAlle(!alle)}>{alle ? 'Weniger zeigen' : `Alle ${liste.length} Wochen ansehen`}</button>}
    <p className="leise">{fertig.length > 0 && 'Die Zahl zeigt, wie viele Zigaretten du in der Woche nicht geraucht hast. '}Sieben gute Tage ergeben einen Stempel. {plan ? 'Gut ist ein Tag, an dem du dein Tagesziel hältst.' : 'Gut ist ein Tag ohne Zigarette.'} Nach einem Ausrutscher geht es da weiter, wo du warst.</p></section>
    {offen && <Blatt titel={`Woche ${offen.nr} geschafft`} zu={() => setze(null)}><div className="emblemblatt"><Stempel nr={offen.nr} /><p className="gross">{n(offen.stueck)} {zig(offen.stueck)} nicht geraucht</p><p className="leise">{datum(offen.von, { day: 'numeric', month: 'long' })} bis {datum(offen.bis)}</p></div>
      <Werte stueck={offen.stueck} geld={offen.geld} />{offen.widerstanden > 0 && <p>{offen.widerstanden === 1 ? 'Einmal' : `${n(offen.widerstanden)}-mal`} hast du dem Drang bewusst widerstanden.</p>}</Blatt>}
  </>;
}
