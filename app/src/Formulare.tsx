// Eingaben, die Einrichtung und Einstellungen gemeinsam nutzen
import { useState } from 'react';
import type { Sparweg } from './logik.ts';
import { Chips, Feld, Wahl } from './teile.tsx';

export const WEGE: { wert: Sparweg; titel: string; text: string; marke?: string }[] = [
  { wert: 'sparkonto', titel: 'Eigenes Sparkonto', text: 'Bei deiner Bank, getrennt vom Alltagsgeld.', marke: 'Smokeys Empfehlung' },
  { wert: 'spardose', titel: 'Spardose', text: 'Bargeld, das man klappern hört.' },
  { wert: 'paypal', titel: 'Zweites PayPal-Konto', text: 'Mit anderer E-Mail-Adresse. Du sendest vom normalen Konto dorthin.' },
];
export const GRUENDE = ['Gesundheit', 'Familie', 'Geld', 'Mehr Puste', 'Kein Rauchgeruch', 'Frei sein'];
export function Gruende({ liste, setze }: { liste: string[]; setze: (l: string[]) => void }) {
  const [text, setzeText] = useState(''), kipp = (g: string) => setze(liste.includes(g) ? liste.filter((x) => x !== g) : [...liste, g].slice(0, 20));
  const dazu = () => { const g = text.trim(); if (g && !liste.includes(g)) setze([...liste, g].slice(0, 20)); setzeText(''); };
  return <><Chips name="Gründe" liste={[...GRUENDE, ...liste.filter((g) => !GRUENDE.includes(g))]} an={liste} tippe={kipp} />
    <div className="mit-knopf"><Feld name="Eigener Grund" wert={text} setze={setzeText} maxLength={120} enterKeyHint="done" onBlur={dazu} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); dazu(); } }} /><button type="button" className="neben" disabled={!text.trim()} onClick={dazu}>Hinzufügen</button></div></>;
}
export const DAUER = [{ wert: 4, titel: '4 Wochen', text: 'Zügig.' }, { wert: 8, titel: '8 Wochen', text: 'Ruhiges Tempo.' }, { wert: 12, titel: '12 Wochen', text: 'Viele kleine Schritte.' }];
export const Wochen = ({ wert, setze }: { wert: number; setze: (n: number) => void }) => <Wahl name="Dauer bis null" wert={wert} setze={setze} liste={DAUER} />;
export const inFeld = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2, useGrouping: false });
