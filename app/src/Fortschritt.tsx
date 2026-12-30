import { useState } from 'react';
import { STADIEN, amTag, bilanz, geraucht, guteTage, laengsteStrecke, naechsterSchritt, pausiert, planEnde, rauchfreiSeit, stadium, tageZwischen, tagesziel, woche, type Plan } from './logik.ts';
import { aendere, aktuellesStadium, useDaten, useJetzt } from './speicher.ts';
import { LEBENSZEIT, QUELLEN } from './gesundheit.ts';
import { Gesundheit } from './Gesundheit.tsx';
import { Heute, Wochen } from './Wochen.tsx';
import { anteil, hauptziel, stand } from './sparen.ts';
import { Saeulen, Spricht, datum, dauer, euro } from './teile.tsx';

export function Fortschritt() {
  const d = useDaten(), jetzt = useJetzt(), b = bilanz(d, jetzt), frei = rauchfreiSeit(d, jetzt), tage = guteTage(d, jetzt), [tag, setzeTag] = useState(6);
  const plan = d.modus === 'langsam' ? d.plan : null, heute = amTag(d, jetzt, 'geraucht'), ziel = plan ? tagesziel(plan, jetzt) : 0, ausrutscher = geraucht(d).some((e) => e.zeit > d.start), liste = woche(d, jetzt);
  const spruch = plan
    ? heute > ziel ? 'Drüber. Passiert. Morgen ist ein neuer Tag.' : ziel === 0 ? 'Null. Einfach null. Ich bin gerührt. Kurz.' : heute === ziel ? 'Das war die letzte für heute. Ich zähle mit.' : `Heute sind noch ${ziel - heute} drin. Müssen aber nicht.`
    : ausrutscher && frei < 864e5 ? 'Ein Ausrutscher. Kein Neustart. Weiter.' : frei < 864e5 ? 'Der erste Tag ist der blödeste. Bleib dran.' : frei < 12096e5 ? 'Läuft. Ich huste schon seltener.' : 'Schau dir das an. Nicht schlecht, Mensch.';
  const sparziel = hauptziel(d.spar), st = stadium(d, jetzt), danach = STADIEN[st], fehlen = danach ? danach.ab - tage : 0, felder = Math.max(ziel, heute), leben = b.stueck * LEBENSZEIT;
  // Große Zahl: volle Tage, am ersten Tag Stunden oder Minuten
  const [gross, einheit, ...rest] = dauer(frei).replace(',', '').split(' ');
  return <>
    <section className="held" style={{ '--klar': (aktuellesStadium() - 1) / 4 } as React.CSSProperties}><Spricht pose="fortschritt">{spruch}</Spricht>
      {plan ? <><p className="riese">{heute}<span>von {ziel}</span></p><p className="heldzeile">{ziel ? 'heute geraucht' : 'heute geraucht, Ziel ist null'}</p>{felder > 0 && felder <= 40 && <div className="striche" aria-hidden="true">{Array.from({ length: felder }, (_, i) => <i key={i} className={i < heute ? (i < ziel ? 'an' : 'drueber') : ''} />)}</div>}<p className="heldzeile">Letzte Zigarette vor {dauer(frei).replace(/Tage\b/, 'Tagen')}. {tage} {tage === 1 ? 'Tag' : 'Tage'} im Ziel.</p></>
        : ausrutscher && frei < 864e5 && tage ? <><p className="riese">{tage}<span>{tage === 1 ? 'guter Tag' : 'gute Tage'}</span></p><p className="heldzeile">Die bleiben dir. Seit {dauer(frei)} wieder rauchfrei.</p><p className="heldzeile">Längste Strecke: {dauer(laengsteStrecke(d, jetzt), true)}</p></>
        : <><p className="riese">{gross}<span>{einheit}</span></p><p className="heldzeile">{rest.length ? `${rest.join(' ')} rauchfrei` : 'rauchfrei'}</p>{ausrutscher && <p className="heldzeile">{tage} gute {tage === 1 ? 'Tag' : 'Tage'} insgesamt, längste Strecke {dauer(laengsteStrecke(d, jetzt), true)}</p>}</>}
    </section>
    <dl className="punkte">
      <div className="geld"><dt>nicht verraucht</dt><dd>{b.geld < 1e4 ? euro(b.geld) : `${Math.floor(b.geld).toLocaleString('de-DE')} €`}</dd>{sparziel && <dd className="ziel"><div className="balken" aria-hidden="true"><i style={{ width: `${anteil(d.spar, sparziel) * 100}%` }} /></div>{euro(stand(d.spar, sparziel.id) / 100)} von {euro(sparziel.cent / 100)} weggelegt für {sparziel.name}</dd>}</div>
      <div className="kippen"><dt>{b.stueck === 1 ? 'Zigarette' : 'Zigaretten'} nicht geraucht</dt><dd>{b.stueck.toLocaleString('de-DE')}</dd></div>
      <div className="leben"><dt>mehr Lebenszeit, statistisch</dt><dd>{leben < 1728e5 ? <>{Math.floor(leben / 36e5)}<small> Std</small></> : <>{Math.floor(leben / 864e5)}<small> Tage</small></>}</dd></div>
    </dl>
    <Heute jetzt={jetzt} />
    <Wochen jetzt={jetzt} />
    {plan && <Tagesplan plan={plan} jetzt={jetzt} />}
    <Gesundheit frei={frei} stueck={b.stueck} langsam={!!plan && ziel > 0} jetzt={jetzt} />
    <section><h2>Letzte 7 Tage</h2><Saeulen wahl={tag} setze={setzeTag} hatZiel={liste.some((x) => x.ziel !== null)} liste={liste.map((x, i) => ({ name: i === 6 ? 'Heute' : datum(x.tag, { weekday: 'short' }).replace('.', ''), lang: i === 6 ? 'Heute' : datum(x.tag, { weekday: 'long' }), geraucht: x.geraucht, widerstanden: x.widerstanden, ziel: x.ziel, blass: x.vorher }))} /></section>
    <section><h2>Smokey ist {STADIEN[st - 1].name}</h2>
      <div className="stufen" role="img" aria-label={`Stadium ${st} von ${STADIEN.length}`}>{STADIEN.map((x, i) => <i key={x.name} style={{ '--voll': i + 1 < st || !danach ? 1 : i + 1 === st ? (tage - x.ab) / (danach.ab - x.ab) : 0 } as React.CSSProperties} />)}</div>
      <p>{danach ? `Noch ${fehlen} ${plan ? (fehlen === 1 ? 'Tag im Ziel' : 'Tage im Ziel') : fehlen === 1 ? 'rauchfreier Tag' : 'rauchfreie Tage'} bis zum ${danach.name}.` : 'Weiter geht es nicht. Er lässt trotzdem gern die Muskeln zucken.'}</p>
      {ausrutscher && !plan && <p className="leise">Nach einem Ausrutscher ist er zwei Tage etwas rußiger. Sein Stadium behält er.</p>}</section>
    <details><summary>So wird gerechnet</summary><p>Deine gewohnte Menge seit {datum(d.start)}, minus die Zigaretten, die du eingetragen hast. Der Rest mal Stückpreis ist deine Ersparnis. Wegschnipsen zählt als widerstanden, bringt aber kein zusätzliches Geld.</p><p>Lebenszeit: 20 Minuten je nicht gerauchter Zigarette. Das ist ein statistischer Durchschnitt (Männer 17, Frauen 22 Minuten) und keine Vorhersage für dich. Quelle: <a href={QUELLEN.ucl.url} target="_blank" rel="noreferrer">{QUELLEN.ucl.name}</a>.</p></details>
  </>;
}
function Tagesplan({ plan, jetzt }: { plan: Plan; jetzt: number }) {
  const ziel = tagesziel(plan, jetzt), n = naechsterSchritt(plan, jetzt), ruht = pausiert(plan, jetzt), ab = tageZwischen(plan.start, jetzt);
  const halte = () => aendere({ plan: { ...plan, pausen: [...plan.pausen, { ab, tage: 7 }] } }), weiter = () => { const x = plan.pausen.at(-1)!, tage = ab - x.ab; aendere({ plan: { ...plan, pausen: [...plan.pausen.slice(0, -1), ...(tage ? [{ ab: x.ab, tage }] : [])] } }); };
  return <section><h2>Dein Plan</h2>
    {n ? <p>Ab {n.in === 1 ? 'morgen' : datum(n.tag, { weekday: 'long', day: 'numeric', month: 'long' })} {n.ziel === 0 ? 'keine mehr.' : `höchstens ${n.ziel}.`} Null erreichst du am {datum(planEnde(plan))}.</p> : <p>Dein Ziel steht jetzt auf null.</p>}
    {ziel > 0 && (ruht ? <button className="neben" onClick={weiter}>Weiter reduzieren</button> : <><button className="neben" onClick={halte}>Ziel 7 Tage halten</button><p className="leise">Zu schnell? Dann bleibt das Ziel eine Woche gleich.</p></>)}
  </section>;
}
