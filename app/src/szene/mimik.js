// Gesichtsausdrücke nach den Posen im Figurenblatt.
// Augen: u läuft vom inneren (0) zum äußeren Augenwinkel (1), v in Bildpunkten, negativ ist oben.
// oben/unten: Lidlinien als Kurven [Anfang, Griff, Griff, Ende]. Alle Zahlen gleiten von Ausdruck zu Ausdruck.

const auge = (innen, o1, o2, aussen, u1, u2, iris) => ({ iu: innen[0], iv: innen[1], o1u: o1[0], o1v: o1[1], o2u: o2[0], o2v: o2[1], au: aussen[0], av: aussen[1], u1u: u1[0], u1v: u1[1], u2u: u2[0], u2v: u2[1], pu: iris[0], pv: iris[1], pr: iris[2] });
const braue = (b, a, m, e, dicke = 7) => ({ braue: b, b1u: a[0], b1v: a[1], b2u: m[0], b2v: m[1], b3u: e[0], b3v: e[1], bd: dicke });
const NIX = braue(0, [.95, -40], [.6, -70], [.15, -60]);

// Grundstellung für alles, was ein Ausdruck nicht selbst festlegt
const BASIS = {
  ...NIX, falte: 0, strich: 8, schweif: 12, // Lidstrich und sein Ausläufer nach außen
  laecheln: -1, breit: 1, zacke: 1, auf: 0, tief: 0, // Maul: -1 grimmig bis 1 lächelnd; zacke 0 = einfacher Bogen
  frei: 1, // wie stark der Blick dem Finger folgt
  kopfX: 0, kopfY: 0, kopfDreh: 0, wendX: 0, wendY: 0, ohren: 0, schwanz: 0, backen: 0, stauch: 0, traenen: 0, zzz: 0, lid: 0,
};
const GRIMM = auge([0, 11], [.33, -5], [.67, -24], [1, -36], [.13, 47], [1.02, 63], [.37, -3, 26.5]);

export const MIMIK = {
  grimmig: { ...GRIMM, falte: 1, ohren: .02 },
  muffelig: { ...auge([0, 3], [.33, -13], [.67, -25], [1, -31], [.13, 47], [1.02, 63], [.37, 0, 26]), falte: .5, laecheln: -.72, breit: .88 },
  skeptisch: { ...auge([0, -8], [.33, -15], [.67, -18], [1, -14], [.13, 47], [1, 62], [.36, 4, 26]), laecheln: -.25, breit: .72, wendY: -.15, kopfDreh: -.02 },
  boese: { ...auge([0, 17], [.33, 5], [.67, -11], [1, -25], [.13, 45], [1, 58], [.36, 5, 20]), falte: 1, strich: 10, laecheln: -1, breit: 1.12, kopfY: 13, wendY: .5, ohren: .34, frei: .55, schwanz: -.05 },
  starrt: { ...auge([0, 21], [.33, 10], [.67, -5], [1, -20], [.13, 41], [1, 53], [.33, 9, 17]), falte: 1, strich: 12, laecheln: -1, breit: 1.02, kopfY: 17, wendY: .35, ohren: .42, frei: .12, schwanz: -.06 },
  stolz: { ...auge([.02, 5], [.33, 1], [.67, 4], [1, 13], [.1, 51], [.9, 62], [.33, 7, 25]), ...braue(.55, [1.02, -4], [.6, -22], [.08, -14], 5), strich: 9, laecheln: .72, breit: .78, zacke: 1, wendX: 1.5, wendY: -1.45, kopfDreh: -.075, kopfY: -16, frei: .15, stauch: .03, schwanz: .05 },
  zufrieden: { ...auge([0, -5], [.28, -2], [.56, 9], [.9, 22], [.1, 43], [.72, 60], [.36, -6, 25]), ...braue(1, [.92, -43], [.66, -94], [.2, -97]), strich: 9, laecheln: .85, breit: 1.02, zacke: 0, wendY: -.5, frei: .5 },
  gluecklich: { ...auge([.03, 6], [0, -80], [.9, -92], [.98, -8], [.12, 51], [1.02, 68], [.28, -16, 28]), strich: 6, schweif: 0, laecheln: 1, breit: 1.02, zacke: 0, wendY: -.3, ohren: -.1, frei: .5, schwanz: .05 },
  lachend: { ...auge([.02, 24], [.25, -32], [.75, -32], [1, 24], [.25, -32], [.75, -32], [.4, 0, 20]), strich: 10, schweif: 0, laecheln: 1, breit: 1.12, zacke: 1, auf: .92, wendX: .5, wendY: -.9, kopfDreh: -.06, ohren: -.12, frei: 0 },
  weinend: { ...auge([.03, -38], [.3, -44], [.62, -16], [.94, -6], [.02, 43], [.84, 59], [.2, -12, 25]), ...braue(1, [1.04, -20], [.28, -30], [.1, -92], 8), strich: 9, laecheln: -.95, breit: .92, kopfY: 12, kopfDreh: .03, wendY: .35, ohren: .26, traenen: 1, frei: .45, schwanz: -.08 },
  schlaf: { ...auge([.06, 14], [.28, 46], [.72, 46], [.95, 14], [.28, 46], [.72, 46], [.4, 20, 20]), strich: 8, schweif: 0, laecheln: .75, breit: .8, zacke: 1, frei: 0, zzz: 1, wendY: .2 },
  muede: { ...auge([0, 9], [.3, 10], [.66, 16], [.96, 18], [.12, 44], [.9, 58], [.38, 10, 25]), strich: 9, laecheln: .4, breit: .85, frei: .2, wendY: .25, ohren: .08 },
  gaehnen: { ...auge([.03, 20], [.3, 2], [.7, 2], [.98, 22], [.3, 6], [.7, 6], [.4, 0, 20]), falte: .5, strich: 9, schweif: 0, laecheln: -.35, breit: .8, auf: 1, tief: 8, wendY: -.9, kopfY: -10, ohren: .25, frei: 0 },
  zieht: { ...auge([0, 13], [.33, 2], [.67, -13], [1, -25], [.13, 46], [1.02, 62], [.32, 12, 25]), falte: .8, laecheln: -1, frei: 0, wendY: -.2 },
  schreck: { ...auge([.02, 2], [.1, -58], [.86, -78], [1, -14], [.12, 50], [1.02, 68], [.38, -8, 16]), strich: 6, laecheln: -.6, breit: .7, ohren: .3, backen: .7, frei: 0 },
  wuergt: { ...auge([0, 15], [.33, 5], [.67, -6], [1, -13], [.13, 38], [.95, 48], [.34, 6, 21]), falte: 1, strich: 10, laecheln: -1, breit: .95, auf: .32, wendX: 2.5, wendY: .1, ohren: .22, frei: 0 },
  ekel: { ...auge([0, 10], [.33, 2], [.67, 0], [1, 4], [.13, 42], [.98, 55], [.44, 18, 22]), falte: .4, strich: 9, laecheln: -.8, breit: .8, wendX: 1.6, wendY: 1, ohren: .2, frei: 0 },
};
for (const n in MIMIK) MIMIK[n] = { ...BASIS, ...MIMIK[n] };
export const FELDER = Object.keys(MIMIK.grimmig);
