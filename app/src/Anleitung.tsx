// Bebilderte Anleitung zum Abhaken, je Sparweg vier Schritte
import type { Sparweg } from './logik.ts';
import type { Spar } from './sparen.ts';
import { aendere, spare, useDaten } from './speicher.ts';
import { Blatt, Chips, Spricht, Symbol, euro } from './teile.tsx';
import { Schrittbild } from './Zielbild.tsx';

const SCHRITTE: Record<Sparweg | 'zweitpaypal', { bild: string; titel: string; text: string }[]> = {
  sparkonto: [
    { bild: 'bank', titel: 'Konto anlegen', text: 'Ein Tagesgeldkonto oder ein Unterkonto bei deiner Bank. Achte darauf, dass es nichts kostet.' },
    { bild: 'schild', titel: 'Namen geben', text: 'Am besten den von deinem Ziel. Dann vergreifst du dich nicht so leicht daran.' },
    { bild: 'senden', titel: '1 € zur Probe überweisen', text: 'Kommt er an, kommt auch der Rest an.' },
    { bild: 'kalender', titel: 'Festen Tag aussuchen', text: 'Unter „Dein Zahltag“ stellst du Tag und Uhrzeit ein.' },
  ],
  spardose: [
    { bild: 'dose', titel: 'Dose suchen', text: 'Am besten eine, die du nicht mal eben aufbekommst.' },
    { bild: 'platz', titel: 'Guten Platz finden', text: 'Zum Beispiel da, wo früher die Schachtel lag.' },
    { bild: 'einwurf', titel: 'Erste Münze einwerfen', text: '1 € reicht. Hauptsache, es klappert.' },
    { bild: 'schein', titel: 'Bargeld einplanen', text: 'Heb den Betrag einmal pro Woche ab, passend zum Kassensturz.' },
  ],
  // Schon bei PayPal: zweites Konto nur fürs Gesparte, gefüllt vom normalen Konto
  zweitpaypal: [
    { bild: 'mail', titel: 'Zweite E-Mail-Adresse anlegen', text: 'Eine andere als bei deinem jetzigen PayPal-Konto. Nur fürs Sparen.' },
    { bild: 'konto', titel: 'Zweites PayPal-Konto eröffnen', text: 'Auf paypal.com oder in der PayPal-App, mit der neuen Adresse. Deine Daten gibst du nur dort ein, nie hier.' },
    { bild: 'senden', titel: '1 € zur Probe senden', text: 'Von deinem normalen Konto an die neue E-Mail-Adresse, als Zahlung an Freunde und Familie.' },
    { bild: 'kalender', titel: 'Jede Woche auffüllen', text: 'Beim Kassensturz sendest du das Ersparte von deinem normalen Konto an dein Spar-Konto.' },
  ],
  paypal: [
    { bild: 'mail', titel: 'E-Mail-Adresse aussuchen', text: 'Am besten eine, die du nur fürs Sparen benutzt.' },
    { bild: 'konto', titel: 'PayPal-Konto eröffnen', text: 'Auf paypal.com oder in der PayPal-App. Deine Daten gibst du nur dort ein, nie hier.' },
    { bild: 'senden', titel: '1 € zur Probe einzahlen', text: 'Von deinem Bankkonto. Kommt er an, passt alles.' },
    { bild: 'kalender', titel: 'Jede Woche auffüllen', text: 'Beim Kassensturz zahlst du das Ersparte dort ein.' },
  ],
};
/** Welche Anleitung zum Sparweg passt und ob alles abgehakt ist */
const welche = (weg: Sparweg, s: Spar) => (weg === 'paypal' && s.zweitkonto ? 'zweitpaypal' : weg);
export const eingerichtet = (weg: Sparweg, s: Spar) => { const w = welche(weg, s); return SCHRITTE[w].every((_, i) => s.schritte.includes(`${w}-${i}`)); };
const SPRUCH: Record<Sparweg, string> = { sparkonto: 'Vier Schritte. Danach läuft es fast von allein.', spardose: 'Das kriegst sogar du hin. Und ich höre alles.', paypal: 'Nur fürs Gesparte. Nicht für Turnschuhe um Mitternacht.' };

export function Anleitung({ weg, zu, ziel, proWoche }: { weg: Sparweg; zu: () => void; ziel?: string; proWoche: number }) {
  const d = useDaten(), { schritte, zweitkonto } = d.spar, w = welche(weg, d.spar), l = SCHRITTE[w], fertig = eingerichtet(weg, d.spar), JA = 'Ich habe schon PayPal', NEIN = 'Noch nicht';
  const kipp = (k: string) => spare((s) => ({ ...s, schritte: s.schritte.includes(k) ? s.schritte.filter((x) => x !== k) : [...s.schritte, k] }));
  return <Blatt titel="So richtest du es ein" zu={zu}><Spricht pose={fertig ? 'zufrieden' : 'links'}>{fertig ? 'Fertig eingerichtet. Jetzt nur noch füttern.' : w === 'zweitpaypal' ? 'Ein Konto zum Ausgeben, eins zum Behalten. So einfach.' : SPRUCH[weg]}</Spricht>
    {weg === 'paypal' && <Chips name="PayPal vorhanden" liste={[JA, NEIN]} an={[zweitkonto ? JA : NEIN]} tippe={(t) => spare((s) => ({ ...s, zweitkonto: t === JA }))} />}
    <ol className="anleitung">{l.map((x, i) => { const k = `${w}-${i}`; return <li key={k}><label><Schrittbild name={x.bild} /><span><b>{x.titel}</b><small>{weg === 'sparkonto' && i === 1 && ziel ? `Zum Beispiel „${ziel}“. Dann vergreifst du dich nicht so leicht daran.` : x.text}</small></span><input type="checkbox" checked={schritte.includes(k)} onChange={() => kipp(k)} /><i className="haken"><Symbol name="haken" /></i></label></li>; })}</ol>
    <p className="ergebnis">Früher gingen pro Woche rund <b>{euro(Math.round(proWoche))}</b> für Zigaretten drauf.</p>
    {weg === 'paypal' && <p className="leise">{zweitkonto ? 'PayPal lässt höchstens zwei Konten pro Person zu, jedes mit eigener E-Mail-Adresse. Ob zwei private gehen, entscheidet PayPal. ' : ''}Verbindlich ist, was auf paypal.com steht.</p>}
    {d.sparweg === weg ? <button className="haupt" onClick={zu}>{fertig ? 'Fertig' : 'Später weitermachen'}</button> : <button className="haupt" onClick={() => aendere({ sparweg: weg })}>Diesen Weg nehmen</button>}</Blatt>;
}
