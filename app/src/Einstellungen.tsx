import { useState } from 'react';
import { leseZahl, neuerPlan, planEnde, wechsle } from './logik.ts';
import { aendere, allesLoeschen, useDaten } from './speicher.ts';
import { Feld, Schalter, Spricht, Wahl, Zaehler, datum } from './teile.tsx';
import { Gruende, WEGE, Wochen, inFeld } from './Formulare.tsx';
import { Sichern, Wiederherstellen } from './Sicherung.tsx';
import { Hotline } from './Alarm.tsx';
import { useHandyRuhig } from './bewegung.ts';
import { Installieren } from './Installieren.tsx';
import { Brief } from './Brief.tsx';

export function Einstellungen({ zeigGesten }: { zeigGesten: () => void }) {
  const d = useDaten(), handy = useHandyRuhig(), [weg, setzeWeg] = useState(false);
  return <>
    <Spricht pose="einstellungen">Fass ruhig alles an. Ich mach ja auch, was ich will.</Spricht>
    <section><h2>Verbrauch und Preis</h2><Verbrauch /></section>
    <section><h2>Dein Weg</h2><Modus /></section>
    <section><h2>Deine Gründe</h2><Gruende liste={d.gruende} setze={(gruende) => aendere({ gruende })} /></section>
    <section><h2>Brief an mich</h2><p>Smokey liest ihn dir im Schmacht-Alarm vor.</p><Brief /></section>
    <section><h2>Sparen</h2><Wahl name="Sparweg" wert={d.sparweg} setze={(sparweg) => aendere({ sparweg })} liste={WEGE} /><p className="leise">Ziele, Kassensturz und Anleitungen findest du unter Sparen.</p></section>
    {'vibrate' in navigator && <section><h2>Vibration</h2><Schalter name="Bei Berührungen vibrieren" an={d.vibration} setze={(vibration) => aendere({ vibration })} /></section>}
    <section><h2>Bewegung</h2>{handy && <><Schalter name="Alle Animationen zeigen" an={d.bewegung === 'voll'} setze={(an) => aendere({ bewegung: an ? 'voll' : 'handy' })} /><p className="leise">Auf deinem Handy ist „Bewegung reduzieren“ an. Ohne diesen Schalter bleibt vieles ein stilles Bild.</p></>}<Schalter name="Smokey bewegt sich in den Reitern" an={d.regung} setze={(regung) => aendere({ regung })} /><p className="leise">Ausgeschaltet siehst du dort ein stilles Bild. Auf seiner eigenen Seite bewegt er sich weiter.</p></section>
    <section><h2>So bedienst du Smokey</h2><p>Zeigt noch einmal, wie du die Kippe wegschnipst, eine neue nimmst und sie anzündest. Eingetragen wird dabei nichts.</p><button className="neben" onClick={zeigGesten}>Gesten zeigen</button></section>
    <Installieren />
    <section><h2>Sicherung</h2><Sichern /><Wiederherstellen /></section>
    <section><h2>Hilfe</h2><p>Die App ersetzt keine ärztliche Beratung. Bei Beschwerden wende dich an deine Arztpraxis.</p><Hotline /></section>
    <section><h2>Daten löschen</h2><p>Alle Einträge liegen nur auf diesem Gerät. Gelöscht heißt endgültig weg.</p>
      {weg ? <div className="nachfrage"><p>Wirklich alle Einträge und Einstellungen löschen?</p><button className="neben" onClick={() => setzeWeg(false)}>Behalten</button><button className="neben rot" onClick={allesLoeschen}>Alles löschen</button></div> : <button className="neben rot" onClick={() => setzeWeg(true)}>Alle Daten löschen</button>}</section>
    <p className="leise fassung">Kippenkater, Fassung vom {__STAND__}</p>
  </>;
}
function Verbrauch() {
  const d = useDaten(), t = d.tarife.at(-1)!, [proTag, a] = useState(t.proTag), [preis, b] = useState(inFeld(t.preis)), [stueck, c] = useState(t.stueck), [ab, setzeAb] = useState<'jetzt' | 'immer'>('jetzt'), [text, setze] = useState('');
  const p = leseZahl(preis), fehler = p > 0 && p <= 1000 ? '' : 'Bitte einen Preis eingeben, zum Beispiel 8,50.', neu = proTag !== t.proTag || p !== t.preis || stueck !== t.stueck;
  const speichern = () => { const x = { proTag, preis: p, stueck }; aendere({ tarife: ab === 'immer' ? [{ ab: d.start, ...x }] : [...d.tarife, { ab: Date.now(), ...x }] }); setze('Gespeichert.'); };
  return <form onSubmit={(e) => { e.preventDefault(); if (neu && !fehler) speichern(); }}><Zaehler name="Zigaretten pro Tag, vor dem Aufhören" wert={proTag} setze={a} /><Feld name="Preis pro Packung" wert={preis} setze={b} nach="€" inputMode="decimal" fehler={fehler} /><Zaehler name="Zigaretten pro Packung" wert={stueck} setze={c} />
    {neu && !fehler && <><Wahl name="Gültig" wert={ab} setze={setzeAb} liste={[{ wert: 'jetzt', titel: 'Gilt ab jetzt', text: 'Bisher Erspartes bleibt, wie es ist.' }, { wert: 'immer', titel: 'Galt von Anfang an', text: 'Rechnet die Ersparnis neu, etwa nach einem Tippfehler.' }]} /><button className="haupt">Übernehmen</button></>}<p role="status" className="leise">{!neu && text}</p></form>;
}
function Modus() {
  const d = useDaten(), t = d.tarife.at(-1)!, [offen, setzeOffen] = useState<'stopp' | 'langsam' | null>(null), [von, setzeVon] = useState(t.proTag), [wochen, setzeWochen] = useState(8);
  const fertig = (plan: ReturnType<typeof neuerPlan> | null) => { aendere(wechsle(d, plan, Date.now())); setzeOffen(null); };
  return <><p>{d.modus === 'stopp' ? 'Du hast sofort aufgehört.' : `Du reduzierst langsam. Null erreichst du am ${datum(planEnde(d.plan!))}.`}</p>
    {offen === null && <div className="reihe">{d.modus === 'langsam' && <button className="neben" onClick={() => setzeOffen('stopp')}>Ab jetzt ganz aufhören</button>}<button className="neben" onClick={() => setzeOffen('langsam')}>{d.modus === 'langsam' ? 'Neuen Plan aufstellen' : 'Zu langsam reduzieren wechseln'}</button></div>}
    {offen === 'stopp' && <div className="nachfrage"><p>Dein Tagesziel ist dann ab heute null. Bisherige Tage bleiben gewertet.</p><button className="neben" onClick={() => setzeOffen(null)}>Abbrechen</button><button className="haupt" onClick={() => fertig(null)}>Ganz aufhören</button></div>}
    {offen === 'langsam' && <><Zaehler name="Anfangsziel pro Tag" wert={von} setze={setzeVon} /><Wochen wert={wochen} setze={setzeWochen} /><p>Ab {datum(planEnde(neuerPlan(von, wochen, Date.now())))} keine mehr. Bisherige Tage bleiben gewertet.</p><div className="reihe"><button className="neben" onClick={() => setzeOffen(null)}>Abbrechen</button><button className="haupt" onClick={() => fertig(neuerPlan(von, wochen, Date.now()))}>Plan starten</button></div></>}</>;
}
