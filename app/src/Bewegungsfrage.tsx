import { useEffect, useState } from 'react';
import { useHandyRuhig } from './bewegung.ts';
import { aendere, useDaten } from './speicher.ts';
import { Blatt, Spricht } from './teile.tsx';

/** Fragt einmal nach, wenn das Handy Bewegungen reduziert. Sonst wundert man sich, warum Smokey stillsitzt. */
export function Bewegungsfrage() {
  const d = useDaten(), ruhig = useHandyRuhig(), [bereit, setze] = useState(false), offen = bereit && ruhig && d.bewegung === null;
  useEffect(() => { const t = setTimeout(() => setze(true), 1700); return () => clearTimeout(t); }, []);
  return offen ? <Blatt titel="Soll Smokey sich bewegen?" zu={() => aendere({ bewegung: 'handy' })}>
    <Spricht pose="vorne">Dein Handy sagt, ich soll stillhalten. Hörst du auf dein Handy?</Spricht>
    <p>Auf deinem Handy ist „Bewegung reduzieren“ an. Deshalb zeigt die App viele Animationen nur als Bild.</p>
    <div className="stapelknoepfe"><button className="haupt" onClick={() => aendere({ bewegung: 'voll' })}>Alle Animationen zeigen</button><button className="neben" onClick={() => aendere({ bewegung: 'handy' })}>Ruhig lassen</button></div>
    <p className="leise">Du kannst das jederzeit in den Einstellungen ändern.</p>
  </Blatt> : null;
}
