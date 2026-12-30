import { useState } from 'react';
import { sucheFassung, useNeueFassung } from './geraet.ts';

const TEXT = { ruht: '', sucht: 'Ich suche und lade. Lass die App kurz offen.', aktuell: 'Du hast schon die neueste Fassung.', fehler: 'Das hat nicht geklappt. Prüfe dein Internet und versuche es noch einmal.' };
/** Abschnitt in den Einstellungen: welche Fassung läuft und von Hand nach einer neuen suchen */
export function Fassung() {
  const [lage, setze] = useState<keyof typeof TEXT>('ruht');
  return <section><h2>Kippenkater aktualisieren</h2><p>Deine Fassung ist vom {__STAND__} Uhr.</p>
    <button className="neben" disabled={lage === 'sucht'} onClick={() => { setze('sucht'); sucheFassung().then(setze); }}>{lage === 'sucht' ? 'Sucht …' : 'Nach neuer Fassung suchen'}</button>
    <p className="leise" role="status">{TEXT[lage] || 'Deine Einträge bleiben dabei erhalten.'}</p></section>;
}
/** Hinweis über der Leiste, wenn eine neue Fassung bereitliegt */
export function FassungDa() { return useNeueFassung() ? <button className="fassungda" onClick={() => location.reload()}><b>Neue Fassung ist da</b><span>Jetzt laden</span></button> : null; }
