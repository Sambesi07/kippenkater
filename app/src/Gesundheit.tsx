// Gesundheit im Fortschritt: nächster Schritt, Körperbereiche mit Einzelheiten, was nicht eingeatmet wurde
import { useState } from 'react';
import { BEREICHE, IM_RAUCH, LEBENSJAHRE, QUELLEN, SCHRITTE, bereichStand, naechster, type Bereich, type Quelle, type Schritt } from './gesundheit.ts';
import { laengsteStrecke, letzteZigarette } from './logik.ts';
import { useDaten } from './speicher.ts';
import { Blatt, Symbol, datum, dauer } from './teile.tsx';
import { Organ } from './Organ.tsx';

const Q = ({ l }: { l: Quelle[] }) => <>{l.map((q, i) => <span key={q}>{i > 0 && ', '}<a href={QUELLEN[q].url} target="_blank" rel="noreferrer">{QUELLEN[q].name}</a></span>)}</>;
export const menge = (mg: number) => (mg < 1000 ? `${Math.round(mg)} mg` : `${(mg / 1000).toLocaleString('de-DE', { maximumFractionDigits: mg < 1e4 ? 1 : 0 })} g`);
export const noch = (ms: number) => `noch ${dauer(ms + 6e4, true)}`;

export function Gesundheit({ frei, stueck, langsam, jetzt }: { frei: number; stueck: number; langsam: boolean; jetzt: number }) {
  const d = useDaten(), n = naechster(frei), [offen, setze] = useState<Bereich | 'alle' | null>(null), da = SCHRITTE.filter((s) => s.ab <= frei).length, laengste = laengsteStrecke(d, jetzt);
  return <>
    <section className="gesund"><h2>Deine Gesundheit</h2>
      {n ? <button className="kommt" onClick={() => setze(n.schritt.bereich)}><Organ art={n.schritt.bereich} stand={n.anteil} /><span><small>{noch(n.rest).replace('noch', 'Noch')}, dann:</small><b>{n.schritt.kurz}</b><span className="balken" role="img" aria-label={`${Math.floor(n.anteil * 100)} Prozent des Wegs dorthin`}><i style={{ width: `${n.anteil * 100}%` }} /></span></span></button> : <p>Alle {SCHRITTE.length} Schritte geschafft. Dein Körper sagt danke.</p>}
      <ul className="bereiche">{(Object.keys(BEREICHE) as Bereich[]).map((b) => { const s = bereichStand(b, frei); return <li key={b}><button onClick={() => setze(b)}><Organ art={b} stand={s.anteil} /><span><b>{BEREICHE[b].name}</b><small>{s.da === s.liste.length ? 'Alles geschafft' : `${s.da} von ${s.liste.length} geschafft`}</small></span><Symbol name="weiter" /></button></li>; })}</ul>
      <button className="neben" onClick={() => setze('alle')}>Alle {SCHRITTE.length} Schritte ansehen</button>
      <p className="leise">{langsam ? 'Die Zeiten zählen ab deiner letzten Zigarette. Richtig los geht es, wenn du bei null bist.' : `${da} von ${SCHRITTE.length} Schritten, gezählt ab ${datum(letzteZigarette(d))}.`} Durchschnittswerte, bei dir kann es anders sein. Die App ersetzt keine ärztliche Beratung.</p>
    </section>
    <section><h2>Nicht eingeatmet</h2>
      <dl className="gifte"><div><dt>Teer</dt><dd>{menge(stueck * IM_RAUCH.teer)}</dd></div><div><dt>Kohlen&shy;monoxid</dt><dd>{menge(stueck * IM_RAUCH.co)}</dd></div><div><dt>Nikotin</dt><dd>{menge(stueck * IM_RAUCH.nikotin)}</dd></div></dl>
      <p className="leise">Höchstens so viel: gerechnet mit den erlaubten Grenzwerten je Zigarette (<Q l={['gesetz']} />). Die Werte misst eine Maschine, beim echten Rauchen kann es mehr oder weniger sein.</p></section>
    <section><h2>Aufhören lohnt sich in jedem Alter</h2><p>So viele Lebensjahre gewinnt man im Schnitt gegenüber Weiterrauchen.</p>
      <ul className="jahre">{LEBENSJAHRE.map((x) => <li key={x.alter}><span>mit {x.alter}</span><i style={{ width: `${x.jahre * 5.6}%` }} /><b>{x.jahre} Jahre</b></li>)}</ul><p className="leise">Gerundet, nach <Q l={['who']} />.</p></section>
    {offen && <Blatt titel={offen === 'alle' ? 'Was dein Körper davon hat' : BEREICHE[offen].name} zu={() => setze(null)}>
      {offen !== 'alle' && <div className="organkopf"><Organ art={offen} stand={bereichStand(offen, frei).anteil} /><p>{(() => { const s = bereichStand(offen, frei); return s.naechster ? <><b>{s.da} von {s.liste.length}</b> geschafft.<br />Weiter geht es in {dauer(s.naechster.rest + 6e4, true).replace(/Tage$/, 'Tagen').replace(/Jahre$/, 'Jahren')}.</> : <><b>Alles geschafft.</b><br />Hier gibt es nichts mehr zu tun.</>; })()}</p></div>}
      <Schritte liste={offen === 'alle' ? SCHRITTE : bereichStand(offen, frei).liste} frei={frei} laengste={laengste} />
      {offen !== 'alle' && BEREICHE[offen].ohneZeit && <div className="ergebnis"><h3>Außerdem, ohne festen Zeitpunkt</h3><p>{BEREICHE[offen].ohneZeit}</p><small>Quelle: <Q l={[BEREICHE[offen].quelle!]} /></small></div>}
      <p className="leise">Bei Zeitspannen steht der Haken für den Anfang der Spanne.</p>
    </Blatt>}
  </>;
}
function Schritte({ liste, frei, laengste }: { liste: Schritt[]; frei: number; laengste: number }) {
  const n = naechster(frei, liste);
  return <ol className="koerper">{liste.map((s) => { const da = frei >= s.ab, dran = s === n?.schritt; return <li key={s.id} className={da ? 'da' : dran ? 'dran' : ''}><span className="marke">{da && <Symbol name="haken" />}</span><div>
    <h3>{s.wann}{da && <span className="nur-vorlesen">, erreicht</span>}</h3><p>{s.was}</p>
    {dran && <><div className="balken" role="img" aria-label={`${Math.floor(n!.anteil * 100)} Prozent des Wegs dorthin`}><i style={{ width: `${n!.anteil * 100}%` }} /></div><small>{noch(n!.rest)}</small></>}
    {!da && laengste >= s.ab && <p className="schonmal">Das hattest du schon einmal geschafft.</p>}
    <p className="mehr">{s.mehr}</p><small>Quelle: <Q l={s.quellen} /></small></div></li>; })}</ol>;
}
