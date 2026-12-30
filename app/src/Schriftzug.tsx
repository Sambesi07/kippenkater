// Schriftzug: „Kippen“ in Glut-Orange, „kater“ in Weiß. Maße passen zur App-Schrift in 100 Punkten.
type Teil = { z: string; x: number };
const KIPPEN: Teil[] = [{ z: 'K', x: 0 }, { z: 'i', x: 73 }, { z: 'p', x: 105 }, { z: 'p', x: 172 }, { z: 'e', x: 240 }, { z: 'n', x: 302 }];
const KATER: Teil[] = [{ z: 'k', x: 370 }, { z: 'a', x: 433 }, { z: 't', x: 495 }, { z: 'e', x: 539 }, { z: 'r', x: 600 }];

function Buchstabe({ z, x, i, art }: Teil & { i: number; art: 'kippen' | 'kater' }) {
  const form = <text>{z}</text>;
  return <g transform={`translate(${x} 0)`}><g className={`bu ${art}`} style={{ '--i': i } as React.CSSProperties}>
    <g className="tief" transform="translate(0 6)">{form}</g><g className="rand">{form}</g><g className="voll">{form}</g></g></g>;
}
/** mitKippe: Das i startet als Zigarette, die im Intro weggeschnipst wird */
export function Schriftzug({ mitKippe }: { mitKippe?: boolean }) {
  return <svg className={`schriftzug ${mitKippe ? 'mitkippe' : ''}`} viewBox="-12 -88 672 118" role="img" aria-label="Kippenkater">
    {KATER.map((b, i) => <Buchstabe key={i} {...b} i={i} art="kater" />)}{KIPPEN.map((b, i) => <Buchstabe key={i} {...b} i={i} art="kippen" />)}
    {mitKippe && <g transform="translate(73 0)"><g className="ikippe"><path className="qualm" d="M14-66c-9-8 9-13 0-22s9-13 0-22" /><rect className="huelle" x="3" y="-59" width="22" height="60" rx="5" /><rect x="3" y="-59" width="22" height="60" rx="5" fill="#fff" /><path d="M3-19h22v15a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z" fill="#e9a35c" /><path className="glut" d="M3-47v-7a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v7Z" fill="#ff5a1f" /></g></g>}
  </svg>;
}
