// Reiter Sparen: Ziel mit Weg, Kassensturz, weitere Ziele, Sparweg, Buchungen und Galerie. Die App bewegt nie selbst Geld.
import { ruhig } from './bewegung.ts';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { leseZahl, plusTage, stueckpreis, tarifAm, type Sparweg } from './logik.ts';
import { aendere, aktuellesStadium, spare, useDaten, useJetzt } from './speicher.ts';
import { Blatt, Chips, Feld, Schalter, Spricht, Symbol, Wahl, datum, euro, uhrzeit, type Pose } from './teile.tsx';
import { WEGE, inFeld } from './Formulare.tsx';
import { gibWeiter } from './Sicherung.tsx';
import { Anleitung, eingerichtet } from './Anleitung.tsx';
import { MOTIVNAME, Muenzglas, Zielbild } from './Zielbild.tsx';
import { Jubel } from './szene/jubel.js';
import { FREI, MOTIVE, alsZigaretten, anteil, cent, erspart, faellig, hauptziel, jeWoche, kalender, kaufe, kennung, loescheZiel, marke, morgen, naechsterTermin, nimmZurueck, offen, offeneZiele, prozent, rateBild, setzeZiel, stand, teileAuf, tempo, topf, verteileUm, voraussicht, weggelegt, zahleEin, type Buchung, type Spar, type Ziel } from './sparen.ts';

const geld = (c: number) => euro(c / 100), TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const PAYPALTIPP = 'Du hast schon PayPal? Mach ein zweites Konto auf, mit anderer Mailadresse. Nur fürs Ersparte.';
const TIPPS = [PAYPALTIPP, 'Leg’s sofort weg. Was im Geldbeutel bleibt, ist morgen Pizza.', 'Kleines Ziel zuerst. Dann schmeckt der Erfolg früher.', 'Gib dem Geld einen Namen. „Urlaub“ gibt keiner für Chips aus.', 'Auch fünf Euro zählen. Fünf Euro sind Thunfisch.', 'Häng ein Bild vom Ziel an den Kühlschrank. Da schaust du eh hin.', 'Erzähl jemandem von deinem Ziel. Dann wird Kneifen peinlich.', 'Mach es immer am selben Tag. Ich mag Gewohnheiten. Gute.', 'Nicht nachrechnen, wie viel früher in Rauch aufging. Oder doch. Einmal.'];
const MARKEN: Record<number, { pose: Pose; text: string }> = { 25: { pose: 'zufrieden', text: 'Ein Viertel. Ich tu mal so, als wär das normal.' }, 50: { pose: 'stolz', text: 'Halbzeit. Der Rest geht bergab. Im guten Sinn.' }, 75: { pose: 'gluecklich', text: 'Drei Viertel. Ich räum schon mal Platz frei.' }, 100: { pose: 'lachend', text: 'Voll. Und kein Cent davon ist verraucht.' } };
type Offen = { art: 'kasse' } | { art: 'ziel'; ziel?: Ziel } | { art: 'um' } | { art: 'anleitung'; weg: Sparweg } | null;

export function Sparen({ kasse }: { kasse: boolean }) {
  const d = useDaten(), jetzt = useJetzt(10000), s = d.spar, z = hauptziel(s), [auf, setze] = useState<Offen>(() => (kasse || s.wartet ? { art: 'kasse' } : null)), [tipp, setzeTipp] = useState(() => (d.sparweg && eingerichtet(d.sparweg, s) ? Math.floor(Date.now() / 864e5) : 0)), [sagt, sage] = useState('');
  const nochOffen = offen(d, jetzt), dran = faellig(d, jetzt), frei = stand(s, FREI), ziele = offeneZiele(s), gekauft = s.ziele.filter((x) => x.gekauft).sort((a, b) => b.gekauft! - a.gekauft!), voll = ziele.find((x) => !x.gefeiert && stand(s, x.id) >= x.cent), zu = () => setze(null);
  const spruch = sagt || (s.wartet ? 'Und? Hast du es gesendet?' : dran ? `Klingelbeutel auf! ${TAGE[s.tag]} ist Zahltag.` : TIPPS[tipp % TIPPS.length]);
  return <>
    <Spricht pose="sparen">{spruch}</Spricht>
    {!s.wartet && !dran && <div className="tipp">{spruch === PAYPALTIPP && <button className="textknopf" onClick={() => setze({ art: 'anleitung', weg: 'paypal' })}>So geht’s</button>}<button className="textknopf" onClick={() => { sage(''); setzeTipp(tipp + 1); }}>Noch ein Tipp</button></div>}
    {z ? <section className="hauptziel"><Zielweg ziel={z} anteil={anteil(s, z)} wartet={!!auf || !!voll} />
      <div className="zielkopf"><h2>{z.name}</h2><p>{prozent(anteil(s, z))}<small> %</small></p></div>
      <div className="balken" role="img" aria-label={`${prozent(anteil(s, z))} Prozent weggelegt`}><i style={{ width: `${anteil(s, z) * 100}%` }} /></div>
      <Zahlen z={z} jetzt={jetzt} />
      {stand(s, z.id) >= z.cent ? <div className="reihe"><button className="neben" onClick={() => setze({ art: 'ziel', ziel: z })}>Ziel ändern</button><button className="haupt" onClick={() => { if (spare((x) => kaufe(x, z.id, Date.now()))) sage('Viel Spaß damit. Ich will auch mal anfassen.'); }}>Gekauft</button></div> : <button className="neben" onClick={() => setze({ art: 'ziel', ziel: z })}>Ziel ändern</button>}</section>
      : <section className="ohneziel"><h2>Worauf sparst du?</h2><p>Mit einem Ziel vor Augen legt es sich leichter weg.</p><button className="haupt" onClick={() => setze({ art: 'ziel' })}>Erstes Ziel anlegen</button></section>}

    <section className="kasse"><h2>{dran ? 'Kassensturz' : 'Dein Zigarettengeld'}</h2>
      <p className="betrag">{geld(nochOffen)}</p><p>{nochOffen ? 'noch wegzulegen' : weggelegt(s) ? 'Nichts mehr offen. Alles weggelegt.' : 'noch nichts erspart'}</p>
      <dl><div><dt>erspart</dt><dd>{geld(erspart(d, jetzt))}</dd><dd className="klein">nicht verraucht</dd></div><div><dt>weggelegt</dt><dd>{geld(weggelegt(s))}</dd><dd className="klein">wirklich zur Seite</dd></div></dl>
      <button className="haupt" onClick={() => setze({ art: 'kasse' })}>{s.wartet ? 'Hast du es gesendet?' : nochOffen ? 'Jetzt weglegen' : 'Trotzdem etwas weglegen'}</button>
      {dran && !s.wartet && <button className="textknopf" onClick={() => { spare((x) => ({ ...x, spaeter: morgen(Date.now()) })); sage('Na gut. Morgen frag ich wieder.'); }}>Später erinnern</button>}</section>

    {z && <section><h2>{ziele.length > 1 ? 'Deine Ziele' : 'Weitere Ziele'}</h2>
      {ziele.length > 1 && <ul className="zielliste">{ziele.map((x) => <li key={x.id}><button onClick={() => setze({ art: 'ziel', ziel: x })}><Zielbild bild={x.bild} /><span><b>{x.name}</b>{x.id === z?.id && <em>Hauptziel</em>}<span className="balken" aria-hidden="true"><i style={{ width: `${anteil(s, x) * 100}%` }} /></span><small>{geld(stand(s, x.id))} von {geld(x.cent)}</small></span><Symbol name="weiter" /></button></li>)}</ul>}
      <div className="reihe"><button className="neben" onClick={() => setze({ art: 'ziel' })}><Symbol name="plus" />Ziel hinzufügen</button>{ziele.length > 1 && topf(s) > 0 && !frei && <button className="neben" onClick={() => setze({ art: 'um' })}>Umverteilen</button>}</div></section>}
    {frei > 0 && <section><h2>{geld(frei)} ohne Ziel</h2><p>Das Geld ist weggelegt, gehört aber noch zu keinem Ziel.</p>{ziele.length > 0 && <button className="neben" onClick={() => setze({ art: 'um' })}>Zuordnen</button>}</section>}

    <section><h2>Dein Sparweg</h2><Wahl name="Sparweg" wert={d.sparweg} setze={(sparweg) => aendere({ sparweg })} liste={WEGE} />
      {d.sparweg && <button className="neben" onClick={() => setze({ art: 'anleitung', weg: d.sparweg! })}>{eingerichtet(d.sparweg, s) ? <><Symbol name="haken" />Eingerichtet</> : 'So richtest du es ein'}</button>}</section>
    <Termin s={s} jetzt={jetzt} />
    {s.buchungen.length > 0 && <Buchungen s={s} />}
    {gekauft.length > 0 && <section><h2>Selbst verdient</h2><ul className="galerie">{gekauft.map((x) => <li key={x.id}><Zielbild bild={x.bild} /><b>{x.name}</b><small>{geld(x.cent)}, {datum(x.gekauft!, { month: 'short', year: 'numeric' })}</small></li>)}</ul></section>}
    <p className="leise">Die App bewegt nie selbst Geld und fragt nie nach Passwörtern oder Bankdaten.</p>

    {auf?.art === 'kasse' && <Kasse zu={zu} />}{auf?.art === 'ziel' && <ZielBlatt ziel={auf.ziel} zu={zu} />}{auf?.art === 'um' && <Umverteilen zu={zu} />}
    {auf?.art === 'anleitung' && <Anleitung weg={auf.weg} zu={zu} ziel={z?.name} proWoche={tarifAm(d, jetzt).proTag * stueckpreis(tarifAm(d, jetzt)) * 7} />}
    {!auf && voll && <Feier key={voll.id} ziel={voll} gekauft={() => { if (spare((x) => kaufe(x, voll.id, Date.now()))) sage('Viel Spaß damit. Ich will auch mal anfassen.'); }} weiter={() => { spare((x) => weiterSparen(x, voll.id)); sage('Auch gut. Das Glas ist geduldig.'); }} />}
  </>;
}
/** Ziel bleibt stehen, das nächste offene Ziel wird Hauptziel */
const weiterSparen = (s: Spar, id: string): Spar => { const naechstes = offeneZiele(s).find((x) => x.id !== id && stand(s, x.id) < x.cent); return { ...s, ziele: s.ziele.map((x) => (x.id === id ? { ...x, gefeiert: Date.now() } : x)), haupt: s.haupt === id && naechstes ? naechstes.id : s.haupt }; };

function Zahlen({ z, jetzt }: { z: Ziel; jetzt: number }) {
  const d = useDaten(), da = stand(d.spar, z.id), rest = z.cent - da, am = voraussicht(d, z, jetzt), woche = jeWoche(d.spar, z, jetzt), n = alsZigaretten(d, rest, jetzt);
  return <dl className="posten"><div><dt>Geschafft</dt><dd>{geld(da)} von {geld(z.cent)}</dd></div>
    {rest > 0 && <><div><dt>Fehlt noch</dt><dd>{geld(rest)}</dd></div><div><dt>Umgerechnet</dt><dd>noch etwa {n.toLocaleString('de-DE')} nicht gerauchte {n === 1 ? 'Zigarette' : 'Zigaretten'}</dd></div>
      <div><dt>Voraussichtlich erreicht</dt><dd>{am ? `am ${datum(am)}` : tempo(d, jetzt) ? 'in über zehn Jahren' : weggelegt(d.spar) ? 'offen, seit vier Wochen kam nichts dazu' : 'zeige ich nach der ersten Einzahlung'}</dd></div></>}
    {z.bis && rest > 0 && <div><dt>Wunschdatum</dt><dd>{datum(z.bis)}{woche !== null ? `, dafür ${geld(woche)} pro Woche` : ' ist vorbei'}</dd></div>}</dl>;
}

// Zuletzt gezeigter Stand je Ziel, damit Smokey von dort weiterläuft
const gezeigt = new Map<string, number>();
/** Smokey hoppelt auf der Mauer zum Ziel und reagiert an den Marken */
function Zielweg({ ziel, anteil: a, wartet }: { ziel: Ziel; anteil: number; wartet: boolean }) {
  const lauf = useRef<HTMLDivElement>(null), huepf = useRef<HTMLDivElement>(null), [reaktion, setze] = useState<{ pose: Pose; text: string } | null>(null), [ort, setzeOrt] = useState(gezeigt.get(ziel.id) ?? a);
  useEffect(() => {
    if (!gezeigt.has(ziel.id)) gezeigt.set(ziel.id, a); if (wartet) return; const vor = gezeigt.get(ziel.id)!; gezeigt.set(ziel.id, a); setzeOrt(a); setze(null); if (vor === a) return;
    const m = marke(vor, a), still = ruhig(), l = lauf.current!, weg = l.parentElement!.clientWidth - 172, strecke = (a - vor) * weg, n = Math.max(1, Math.min(7, Math.round(Math.abs(strecke) / 30))), dauer = still ? 0 : n * 300;
    if (!still) {
      l.animate([{ transform: `translateX(${vor * weg}px)` }, { transform: `translateX(${a * weg}px)` }], { duration: dauer, easing: 'linear' });
      huepf.current!.animate([{ transform: 'scale(1.06, .92)', easing: 'cubic-bezier(.2, .7, .4, 1)' }, { transform: 'translateY(-15px) scale(.97, 1.04)', offset: .45, easing: 'cubic-bezier(.6, 0, .8, .4)' }, { transform: 'scale(1.06, .92)' }], { duration: 300, iterations: n });
    }
    let ende = 0; const t = window.setTimeout(() => { if (!m) return; setze(MARKEN[m]); if (!still) huepf.current?.animate([{ transform: 'none' }, { transform: 'translateY(-24px) rotate(-5deg)', offset: .3 }, { transform: 'scale(1.09, .88)', offset: .55 }, { transform: 'translateY(-10px) rotate(4deg)', offset: .75 }, { transform: 'none' }], { duration: 760, easing: 'ease-out' }); ende = window.setTimeout(() => setze(null), 6000); }, dauer + 80);
    return () => { clearTimeout(t); clearTimeout(ende); };
  }, [a, ziel.id, wartet]);
  return <div className="zielweg">
    {[.25, .5, .75].map((m) => <i key={m} className={ort >= m ? 'da' : ''} style={{ '--a': m } as CSSProperties} />)}<Zielbild bild={ziel.bild} />
    <div ref={lauf} className="laeufer" style={{ '--a': ort } as CSSProperties}><div ref={huepf}><img src={`./posen/${reaktion?.pose ?? (ort >= 1 ? 'lachend' : 'rechts')}.webp`} alt="" draggable={false} /></div></div>
    <p className="blase" role="status" hidden={!reaktion}>{reaktion?.text}</p></div>;
}

const KNOPF: Record<Sparweg, string> = { spardose: 'In die Spardose gelegt', sparkonto: 'Aufs Sparkonto überwiesen', paypal: 'PayPal öffnen' };
function Kasse({ zu }: { zu: () => void }) {
  const d = useDaten(), s = d.spar, z = hauptziel(s), [start] = useState(() => offen(d, Date.now())), [betrag, setzeBetrag] = useState(start ? inFeld(start / 100) : ''), [verteilen, setzeVerteilen] = useState(false), [andere, setzeAndere] = useState<Record<string, string>>({}), [weg, setzeWeg] = useState(d.sparweg);
  const [fertig, setzeFertig] = useState<{ id: string; n: number; vor: number; nach: number } | null>(null), [nein, setzeNein] = useState(false), rest = offeneZiele(s).filter((x) => x.id !== z?.id);
  const n = cent(leseZahl(betrag)), ok = n > 0 && n <= 1e8, teil = Object.fromEntries(rest.map((x) => [x.id, verteilen && andere[x.id]?.trim() ? cent(leseZahl(andere[x.id])) : 0])), falsch = Object.values(teil).some(Number.isNaN), teile = ok && !falsch ? teileAuf(s, n, teil) : null;
  const fuellung = (x: Spar) => { const h = x.ziele.find((y) => y.id === z?.id); return h ? anteil(x, h) : topf(x) / (topf(x) + 10000); };
  const buche = (t: Record<string, number>) => { const vor = fuellung(s), neu = zahleEin(s, t, Date.now()); spare(() => neu); if (d.vibration) navigator.vibrate?.([12, 50, 12, 50, 12]); setzeFertig({ id: neu.buchungen.at(-1)!.id, n: Object.values(t).reduce((a, b) => a + b, 0), vor, nach: fuellung(neu) }); };
  if (fertig) return <Blatt titel="Klimper, klimper" zu={zu}><div className="eingelegt"><Muenzglas anteil={fertig.nach} vorher={fertig.vor} /><p className="gross">{geld(fertig.n)} weggelegt</p>
    {z && <><div className="balken" aria-hidden="true"><i className="steigt" style={{ width: `${fertig.nach * 100}%`, '--von': `${fertig.vor * 100}%` } as CSSProperties} /></div><p>{fertig.nach >= 1 ? `${z.name}: voll!` : `${prozent(fertig.nach)} % für ${z.name}, es fehlen noch ${geld(z.cent - stand(s, z.id))}.`}</p></>}
    <button className="haupt" onClick={zu}>{fertig.nach >= 1 && z ? 'Nachsehen' : 'Fertig'}</button><button className="textknopf" onClick={() => { spare((x) => nimmZurueck(x, fertig.id)); setzeFertig(null); }}>Rückgängig</button></div></Blatt>;
  if (s.wartet) { const w = s.wartet, summe = Object.values(w).reduce((a, b) => a + b, 0); return <Blatt titel="Hast du es gesendet?" zu={zu}><Spricht pose="vorne">{geld(summe)}. Ich buche nur, was wirklich angekommen ist.</Spricht>
    <div className="stapelknoepfe"><button className="haupt" onClick={() => buche(w)}>Ja, gesendet</button><button className="neben" onClick={() => { spare((x) => ({ ...x, wartet: null })); setzeNein(true); }}>Nein, noch nicht</button></div></Blatt>; }
  return <Blatt titel="Kassensturz" zu={zu}><Spricht pose="vorne">{nein ? 'Kein Drama. Es ist nichts gebucht.' : start ? `${geld(start)} hast du nicht verraucht. Her damit.` : 'Extra was weglegen? Ich stell mich nicht quer.'}</Spricht>
    <div className="kassenform"><Feld name="Wie viel legst du weg?" wert={betrag} setze={setzeBetrag} nach="€" inputMode="decimal" fehler={betrag.trim() && !ok ? 'Bitte einen Betrag eingeben, zum Beispiel 20 oder 12,50.' : ''} />
      {start > 200 && <Chips name="Teilbetrag" liste={['Alles', 'Die Hälfte']} an={n === start ? ['Alles'] : n === Math.round(start / 2) ? ['Die Hälfte'] : []} tippe={(t) => setzeBetrag(inFeld((t === 'Alles' ? start : Math.round(start / 2)) / 100))} />}
      {z && !rest.length && <p className="leise">Geht an: {z.name}</p>}
      {z && rest.length > 0 && <Schalter name="Auf mehrere Ziele aufteilen" text={verteilen ? undefined : `Sonst geht alles an: ${z.name}`} an={verteilen} setze={setzeVerteilen} />}
      {z && verteilen && <>{rest.map((x) => <Feld key={x.id} name={x.name} wert={andere[x.id] ?? ''} setze={(t) => setzeAndere({ ...andere, [x.id]: t })} nach="€" inputMode="decimal" placeholder="0" />)}<p className={teile || !ok ? 'ergebnis' : 'fehler'} role="status">{teile ? <>Für {z.name} bleiben <b>{geld(teile[z.id] ?? 0)}</b>.</> : ok ? (falsch ? 'Bitte prüfe die Beträge.' : 'Das ist mehr, als du weglegst.') : 'Gib oben zuerst einen Betrag ein.'}</p></>}
      {!d.sparweg && <><h3>Wohin damit?</h3><Wahl name="Sparweg" wert={weg} setze={(w) => { setzeWeg(w); aendere({ sparweg: w }); }} liste={WEGE} /></>}
      {weg === 'paypal' && teile ? <a className="haupt" href="https://www.paypal.com/de/" target="_blank" rel="noreferrer" onClick={() => { setzeNein(false); spare((x) => ({ ...x, wartet: teile })); }}>{KNOPF.paypal}</a> : <button className="haupt" disabled={!teile || !weg} onClick={() => buche(teile!)}>{weg ? KNOPF[weg] : 'Weggelegt'}</button>}
      <p className="leise">{weg === 'paypal' ? `${s.zweitkonto ? 'Sende es dort von deinem normalen Konto an die E-Mail-Adresse von deinem Spar-Konto.' : 'Du zahlst es dort selbst ein.'} Danach fragt Smokey, ob es geklappt hat.` : 'Tippe erst, wenn das Geld wirklich dort liegt.'}</p>
      {start > 0 && <button className="textknopf" onClick={() => { spare((x) => ({ ...x, spaeter: morgen(Date.now()) })); zu(); }}>Später erinnern</button>}</div></Blatt>;
}

/** Schneidet ein Foto quadratisch zu und verkleinert es, damit es auf dem Gerät kaum Platz braucht */
async function alsBild(f: File) {
  const b = await createImageBitmap(f), n = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 240;
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 240, 240); x.drawImage(b, (b.width - n) / 2, (b.height - n) / 2, n, n, 0, 0, 240, 240); b.close(); return c.toDataURL('image/jpeg', .82);
}
const alsDatum = (t: number) => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
function ZielBlatt({ ziel, zu }: { ziel?: Ziel; zu: () => void }) {
  const s = useDaten().spar, istHaupt = !!ziel && hauptziel(s)?.id === ziel.id, erstes = !offeneZiele(s).length, [name, setzeName] = useState(ziel?.name ?? ''), [betrag, setzeBetrag] = useState(ziel ? inFeld(ziel.cent / 100) : ''), [bild, setzeBild] = useState(ziel?.bild ?? ''), [bis, setzeBis] = useState(ziel?.bis ? alsDatum(ziel.bis) : '');
  const [haupt, setzeHaupt] = useState(istHaupt), [geprueft, setzeGeprueft] = useState(false), [weg, setzeWeg] = useState(false), [fotoFehler, setzeFotoFehler] = useState(false), datei = useRef<HTMLInputElement>(null);
  const n = cent(leseZahl(betrag)), gut = n > 0 && n <= 1e8, zeigt = bild || rateBild(name), foto = zeigt.startsWith('data:'), wann = bis ? new Date(bis + 'T12:00').getTime() : NaN, da = ziel ? stand(s, ziel.id) : 0;
  const speichern = () => { spare((x) => setzeZiel(x, { ...(ziel ?? { id: kennung() }), name: name.trim(), cent: n, bild: zeigt, bis: Number.isFinite(wann) ? wann : undefined }, haupt, Date.now())); zu(); };
  return <Blatt titel={ziel ? 'Ziel ändern' : 'Neues Ziel'} zu={zu}><form noValidate onSubmit={(e) => { e.preventDefault(); if (name.trim() && gut) speichern(); else setzeGeprueft(true); }}>
    <Feld name="Wofür?" wert={name} setze={setzeName} maxLength={60} placeholder="Neue Kopfhörer" fehler={geprueft && !name.trim() ? 'Wofür soll das Geld sein?' : ''} />
    <Feld name="Wie viel?" wert={betrag} setze={setzeBetrag} nach="€" inputMode="decimal" fehler={(geprueft || betrag.trim()) && !gut ? 'Bitte einen Betrag eingeben, zum Beispiel 150.' : ''} />
    <div className="bildwahl" role="group" aria-label="Bild">{MOTIVE.map((m) => <button type="button" key={m} aria-label={MOTIVNAME[m]} aria-pressed={zeigt === m} onClick={() => setzeBild(m)}><Zielbild bild={m} /></button>)}
      <button type="button" className="foto" aria-pressed={foto} onClick={() => datei.current!.click()}>{foto ? <Zielbild bild={zeigt} /> : <span>Eigenes Foto</span>}</button></div>
    <input ref={datei} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) alsBild(f).then((b) => { setzeBild(b); setzeFotoFehler(false); }, () => setzeFotoFehler(true)); }} />{fotoFehler && <p className="fehler" role="alert">Das Bild ließ sich nicht öffnen. Versuch es mit einem anderen.</p>}
    <Feld name="Wunschdatum (freiwillig)" type="date" min={alsDatum(plusTage(Date.now(), 1))} wert={bis} setze={setzeBis} />
    {!istHaupt && !erstes && <Schalter name="Zum Hauptziel machen" text="Neue Einzahlungen gehen dann hierhin." an={haupt} setze={setzeHaupt} />}
    <button className="haupt">{ziel ? 'Speichern' : 'Ziel anlegen'}</button></form>
    {ziel && (weg ? <div className="nachfrage"><p>„{ziel.name}“ löschen?{da > 0 && ` Die ${geld(da)} bleiben weggelegt und warten auf ein neues Ziel.`}</p><button className="neben" onClick={() => setzeWeg(false)}>Behalten</button><button className="neben rot" onClick={() => { spare((x) => loescheZiel(x, ziel.id)); zu(); }}>Löschen</button></div>
      : <div className="stapelknoepfe">{da >= ziel.cent && !istHaupt && <button className="neben" onClick={() => { spare((x) => kaufe(x, ziel.id, Date.now())); zu(); }}>Gekauft</button>}<button className="textknopf" onClick={() => setzeWeg(true)}>Ziel löschen</button></div>)}</Blatt>;
}

function Umverteilen({ zu }: { zu: () => void }) {
  const s = useDaten().spar, ziele = offeneZiele(s), alle = [...(stand(s, FREI) > 0 ? [{ id: FREI, name: 'Ohne Ziel' }] : []), ...ziele], quellen = alle.filter((x) => stand(s, x.id) > 0), [von, setzeVon] = useState(quellen[0]?.id ?? FREI), senken = ziele.filter((x) => x.id !== von);
  const [nachWahl, setzeNach] = useState(''), nach = senken.find((x) => x.id === nachWahl)?.id ?? senken.find((x) => x.id === s.haupt)?.id ?? senken[0]?.id, da = stand(s, von), [betrag, setzeBetrag] = useState(inFeld(da / 100)), n = cent(leseZahl(betrag)), ok = n > 0 && n <= da;
  return <Blatt titel={von === FREI ? 'Geld zuordnen' : 'Geld umverteilen'} zu={zu}><form noValidate onSubmit={(e) => { e.preventDefault(); if (ok && nach && spare((x) => verteileUm(x, von, nach, n, Date.now()))) zu(); }}>
    <h3>Von</h3><Wahl name="Von" wert={von} setze={(v) => { setzeVon(v); setzeBetrag(inFeld(stand(s, v) / 100)); }} liste={quellen.map((x) => ({ wert: x.id, titel: x.name, text: geld(stand(s, x.id)) }))} />
    <h3>Nach</h3><Wahl name="Nach" wert={nach ?? ''} setze={setzeNach} liste={senken.map((x) => ({ wert: x.id, titel: x.name, text: `${geld(stand(s, x.id))} von ${geld(x.cent)}` }))} />
    <Feld name="Wie viel?" wert={betrag} setze={setzeBetrag} nach="€" inputMode="decimal" fehler={ok ? '' : `Möglich sind bis zu ${geld(da)}.`} /><button className="haupt" disabled={!ok || !nach}>Verschieben</button></form></Blatt>;
}

function Termin({ s, jetzt }: { s: Spar; jetzt: number }) {
  const [text, setze] = useState(''), zeit = `${String(Math.floor(s.minute / 60)).padStart(2, '0')}:${String(s.minute % 60).padStart(2, '0')}`, folge = [1, 2, 3, 4, 5, 6, 0], n = naechsterTermin(s, jetzt);
  const eintragen = async () => { try { await gibWeiter(new File([kalender(s, Date.now())], 'kassensturz.ics', { type: 'text/calendar' })); setze('Öffne die Datei, dann fragt dein Kalender nach dem Rest.'); } catch (e) { setze((e as Error).name === 'AbortError' ? '' : 'Das hat nicht geklappt. Versuch es bitte noch einmal.'); } };
  return <section><h2>Dein Zahltag</h2><p>Der nächste Kassensturz ist am {datum(n, { weekday: 'long', day: 'numeric', month: 'long' })} um {uhrzeit(n)} Uhr.</p>
    <div className="wochentage" role="group" aria-label="Tag">{folge.map((t) => <button key={t} aria-label={TAGE[t]} aria-pressed={s.tag === t} onClick={() => spare((x) => ({ ...x, tag: t }))}>{TAGE[t].slice(0, 2)}</button>)}</div>
    <Feld name="Uhrzeit" type="time" wert={zeit} setze={(w) => { const [h, m] = w.split(':').map(Number); if (w && h >= 0 && m >= 0) spare((x) => ({ ...x, minute: h * 60 + m })); }} />
    <button className="neben" onClick={eintragen}>In den Kalender eintragen</button><p className="leise" role="status">{text || 'Die App kann sich nicht von selbst melden. Mit dem Kalendereintrag erinnert dich dein Handy jede Woche.'}</p></section>;
}

function Buchungen({ s }: { s: Spar }) {
  const [alle, setzeAlle] = useState(false), [wahl, setze] = useState(''), [fehler, setzeFehler] = useState(false), l = [...s.buchungen].reverse(), name = (id: string) => (id === FREI ? 'ohne Ziel' : s.ziele.find((z) => z.id === id)?.name ?? 'ohne Ziel');
  const titel = (b: Buchung) => (b.art === 'ein' ? 'Weggelegt' : b.art === 'kauf' ? 'Gekauft' : 'Umverteilt'), wohin = (b: Buchung) => { const k = Object.keys(b.teile), p = k.filter((x) => b.teile[x] > 0), m = k.filter((x) => b.teile[x] < 0); return b.art === 'ein' ? p.map(name).join(', ') : b.art === 'kauf' ? m.map(name).join(', ') : `${m.map(name).join(', ')} → ${p.map(name).join(', ')}`; };
  const summe = (b: Buchung) => (b.art === 'um' ? Object.values(b.teile).reduce((a, n) => a + Math.max(0, n), 0) : Object.values(b.teile).reduce((a, n) => a + n, 0));
  return <section><h2>Buchungen</h2><ul className="buchungen">{l.slice(0, alle ? undefined : 4).map((b) => <li key={b.id}><button aria-expanded={wahl === b.id} onClick={() => { setze(wahl === b.id ? '' : b.id); setzeFehler(false); }}><span><b>{titel(b)}</b><small>{datum(b.zeit, { day: 'numeric', month: 'short' })}, {wohin(b)}</small></span><b className={b.art}>{b.art === 'ein' ? '+' : ''}{geld(summe(b)).replace('-', '−')}</b></button>
    {wahl === b.id && (fehler ? <p className="fehler" role="alert">Geht nicht mehr: Das Geld steckt inzwischen woanders. Nimm zuerst die spätere Buchung zurück.</p> : <button className="neben" onClick={() => { if (spare((x) => nimmZurueck(x, b.id))) setze(''); else setzeFehler(true); }}>Rückgängig machen</button>)}</li>)}</ul>
    {l.length > 4 && <button className="textknopf" onClick={() => setzeAlle(!alle)}>{alle ? 'Weniger zeigen' : `Alle ${l.length} zeigen`}</button>}</section>;
}

function Feier({ ziel, gekauft, weiter }: { ziel: Ziel; gekauft: () => void; weiter: () => void }) {
  const a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), c = useRef<HTMLCanvasElement>(null), an = useRef(useDaten().vibration), [fehler, setzeFehler] = useState(false);
  useEffect(() => { const j = new Jubel(a.current!, b.current!, c.current!, { stadium: aktuellesStadium(), brumm: (m: number) => { if (an.current) navigator.vibrate?.(m); } }); j.bereit.catch(() => setzeFehler(true)); return () => j.ende(); }, []);
  return <Blatt titel="Ziel erreicht!" zu={weiter} hoch><div className="feier"><div className="jubelbuehne">{fehler && <img className="ersatz" src="./posen/lachend.webp" alt="" />}<canvas ref={a} role="img" aria-label="Smokey feiert" hidden={fehler} /><canvas ref={b} className="vorn" aria-hidden="true" /><Zielbild bild={ziel.bild} klasse="gewinn" /></div>
    <p className="gross">{ziel.name}</p><p>{geld(ziel.cent)} weggelegt statt verraucht. Hol’s dir. Oder lass es noch liegen.</p>
    <div className="stapelknoepfe"><button className="haupt" onClick={gekauft}>Gekauft</button><button className="neben" onClick={weiter}>Weitersparen</button></div><canvas ref={c} className="konfetti" aria-hidden="true" /></div></Blatt>;
}
