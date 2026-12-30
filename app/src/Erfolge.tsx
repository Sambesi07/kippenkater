// Erfolge: Abzeichen in fünf Reihen
import { useState } from 'react';
import { useDaten, useJetzt } from './speicher.ts';
import { ABZEICHEN, ARTEN, fehlt, naechstes, zahlen, type Abzeichen } from './spiel.ts';
import { Emblem } from './Abzeichen.tsx';
import { Blatt, Spricht, datum } from './teile.tsx';

export function Erfolge() {
  const d = useDaten(), z = zahlen(d, useJetzt(60000)), [offen, setze] = useState<Abzeichen | null>(null), da = ABZEICHEN.filter((a) => d.abzeichen[a.id]).length, n = naechstes(d, z);
  return <><Spricht pose="erfolge">{da === ABZEICHEN.length ? 'Alle. Du hast alle. Ich brauch ein größeres Regal.' : da ? `${da} Stück. Hab ich alle selbst poliert.` : 'Der Pokal ist leer. Noch.'}</Spricht>
    {n && <button className="fast" onClick={() => setze(n)}><Emblem a={n} da={false} /><span><small>Als Nächstes</small><b>{n.name}</b><span className="balken" aria-hidden="true"><i style={{ width: `${Math.min(1, z[n.zahl] / n.ab) * 100}%` }} /></span><small>{fehlt(n, z)}</small></span></button>}
    {ARTEN.map(({ art, name }) => { const l = ABZEICHEN.filter((a) => a.art === art); return <section key={art}><header className="reihenkopf"><h2>{name}</h2><span>{l.filter((a) => d.abzeichen[a.id]).length} von {l.length}</span></header>
      <ul className="embleme">{l.map((a) => { const hat = !!d.abzeichen[a.id]; return <li key={a.id}><button onClick={() => setze(a)} aria-label={`${a.name}: ${a.text}. ${hat ? 'Verdient' : 'Noch offen'}`}><Emblem a={a} da={hat} /><span>{a.name}</span></button></li>; })}</ul></section>; })}
    {offen && <Blatt titel={offen.name} zu={() => setze(null)}><div className="emblemblatt"><Emblem a={offen} da={!!d.abzeichen[offen.id]} glanz={!!d.abzeichen[offen.id]} /><p className="gross">{offen.text}</p>
      {d.abzeichen[offen.id] ? <p className="leise">Verdient am {datum(d.abzeichen[offen.id])}. Das bleibt für immer deins.</p> : <><div className="balken" aria-hidden="true"><i style={{ width: `${Math.min(1, z[offen.zahl] / offen.ab) * 100}%` }} /></div><p className="leise">{fehlt(offen, z)}</p></>}</div></Blatt>}
  </>;
}
