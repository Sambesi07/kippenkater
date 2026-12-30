import { useState } from 'react';
import { mitternacht, nachAusloeser, nachUhrzeit, tageZwischen, TAG, type Eintrag } from './logik.ts';
import { useDaten, useJetzt } from './speicher.ts';
import { Chips, Saeulen, Spricht, Symbol, datum, uhrzeit } from './teile.tsx';
import { EintragBlatt } from './EintragBlatt.tsx';
import { AlarmKnopf } from './Alarm.tsx';
import { Fellknaeuel, Maeuse } from './Jagd.tsx';

const STAERKE = ['', 'kaum Verlangen', 'leichtes Verlangen', 'mittleres Verlangen', 'starkes Verlangen', 'heftiges Verlangen'];
export function Tagebuch() {
  const d = useDaten(), jetzt = useJetzt(60000), [teil, setzeTeil] = useState('Einträge'), [raum, setzeRaum] = useState('30 Tage'), [blatt, setzeBlatt] = useState<Eintrag | 'neu' | null>(null), [mehr, setzeMehr] = useState(60);
  const l = d.eintraege.toReversed().slice(0, mehr), tage = new Map<number, Eintrag[]>(); for (const e of l) { const t = mitternacht(e.zeit); tage.set(t, [...(tage.get(t) ?? []), e]); }
  const name = (t: number) => { const n = tageZwischen(t, jetzt); return n === 0 ? 'Heute' : n === 1 ? 'Gestern' : datum(t, { weekday: 'long', day: 'numeric', month: 'long' }); };
  return <>
    <Spricht pose="tagebuch">{teil === 'Auswertung' ? befund(d.eintraege, raum, jetzt) : teil === 'Mäuse' ? 'Still. Ich hör da was trippeln.' : teil === 'Fellknäuel' ? 'Die sind alle von mir. Kein Kommentar.' : l.length ? 'Ich schreibe mit. Auch das Peinliche.' : 'Noch nichts zu lesen. Schnips was weg.'}</Spricht>
    <AlarmKnopf />
    <Chips gleich name="Ansicht" liste={['Einträge', 'Auswertung', 'Mäuse', 'Fellknäuel']} an={[teil]} tippe={setzeTeil} />
    {teil === 'Auswertung' ? <Auswertung liste={d.eintraege} jetzt={jetzt} raum={raum} setzeRaum={setzeRaum} /> : teil === 'Mäuse' ? <Maeuse /> : teil === 'Fellknäuel' ? <Fellknaeuel /> : <>
      <button className="neben" onClick={() => setzeBlatt('neu')}><Symbol name="plus" />Eintrag nachtragen</button>
      {!l.length && <p>Jede weggeschnipste und jede gerauchte Zigarette landet hier. Tippe danach auf einen Eintrag und notiere Auslöser, Stärke und Stimmung.</p>}
      {[...tage].map(([t, e]) => <section key={t}><h2>{name(t)}</h2><ul className="eintraege">{e.map((x) => <li key={x.id}><button onClick={() => setzeBlatt(x)}><time>{uhrzeit(x.zeit)}</time><i className={x.art === 'geraucht' ? 'g' : 'w'} aria-hidden="true" /><span><b>{x.art === 'geraucht' ? 'Geraucht' : 'Widerstanden'}{x.ausloeser && `, ${x.ausloeser}`}</b><small>{[x.staerke && STAERKE[x.staerke], x.stimmung && `Stimmung ${x.stimmung}`].filter(Boolean).join(', ') || (x.ausloeser ? '' : 'Auslöser ergänzen')}</small>{x.notiz && <small className="notiz">{x.notiz}</small>}</span><Symbol name="stift" /></button></li>)}</ul></section>)}
      {d.eintraege.length > mehr && <button className="neben" onClick={() => setzeMehr(mehr + 60)}>Ältere anzeigen</button>}</>}
    {blatt && <EintragBlatt eintrag={blatt === 'neu' ? null : blatt} start={d.start} zu={() => setzeBlatt(null)} />}
  </>;
}
const ZEIT: Record<string, number> = { '7 Tage': 7, '30 Tage': 30, Alles: 1e5 };
const imRaum = (liste: Eintrag[], raum: string, jetzt: number) => liste.filter((e) => e.zeit > jetzt - ZEIT[raum] * TAG);
const spanne = (i: number) => `${i * 3} bis ${i * 3 + 3} Uhr`, vollste = (u: ReturnType<typeof nachUhrzeit>) => u.reduce((m, x, i) => (x.geraucht + x.widerstanden > u[m].geraucht + u[m].widerstanden ? i : m), 0);
/** Was Smokey aus den Einträgen im Zeitraum herausliest */
function befund(liste: Eintrag[], raum: string, jetzt: number) {
  const l = imRaum(liste, raum, jetzt), a = nachAusloeser(l);
  return l.length < 5 ? 'Zu wenig zum Schnüffeln. Sammle ein paar Einträge.' : a.length ? `${a[0].name}. Hab ich doch gerochen.` : `Meistens ${spanne(vollste(nachUhrzeit(l)))}. Verdächtig.`;
}
function Auswertung({ liste, jetzt, raum, setzeRaum }: { liste: Eintrag[]; jetzt: number; raum: string; setzeRaum: (s: string) => void }) {
  const l = imRaum(liste, raum, jetzt), u = nachUhrzeit(l), a = nachAusloeser(l), ohne = l.filter((e) => !e.ausloeser).length;
  const spitze = vollste(u), [wahl, setzeWahl] = useState<number | null>(null), max = Math.max(1, ...a.map((x) => x.summe));
  return <>
    <Chips name="Zeitraum" liste={Object.keys(ZEIT)} an={[raum]} tippe={setzeRaum} />
    {!l.length ? <p>In diesem Zeitraum gibt es keine Einträge.</p> : <>
      <section><h2>Nach Uhrzeit</h2><Saeulen wahl={wahl ?? spitze} setze={setzeWahl} liste={u.map((x, i) => ({ name: String(x.von), lang: spanne(i), geraucht: x.geraucht, widerstanden: x.widerstanden }))} /></section>
      <section><h2>Nach Auslöser</h2>{!a.length ? <p>Noch ohne Auslöser. Tippe bei einem Eintrag auf den Stift und ergänze ihn.</p> : <><p className="legende"><span className="g">geraucht</span><span className="w">widerstanden</span></p><ul className="ausloeser">{a.map((x) => <li key={x.name}><p><b>{x.name}</b><span>{x.geraucht} geraucht, {x.widerstanden} widerstanden</span></p><div className="stapel" aria-hidden="true">{x.geraucht > 0 && <i className="g" style={{ width: `${x.geraucht / max * 100}%` }} />}{x.widerstanden > 0 && <i className="w" style={{ width: `${x.widerstanden / max * 100}%` }} />}</div>{x.schnitt !== null && <small>Verlangen im Schnitt {x.schnitt.toLocaleString('de-DE', { maximumFractionDigits: 1 })} von 5</small>}</li>)}</ul>{ohne > 0 && <p className="leise">{ohne} {ohne === 1 ? 'Eintrag' : 'Einträge'} ohne Auslöser.</p>}</>}</section></>}
  </>;
}
