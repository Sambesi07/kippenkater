// Smokey oben in den Reitern: atmet, blinzelt und hat je Reiter eine kurze eigene Aktion.
// Die Teile stammen aus den Reiterbildern (werkzeuge/reiterteile.py), Arme, Lider und Gegenstände dazwischen sind gezeichnet.
const FELL = '#313030', TINTE = '#050505', TAU = Math.PI * 2;
const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = (u) => u * u * (3 - 2 * u), misch = (a, b, u) => a + (b - a) * u;
/** Wert zur Zeit t aus Paaren [Zeit, Wert], dazwischen weich */
const spur = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return misch(p[i - 1][1], p[i][1], weich((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]))); return p.at(-1)[1]; };
const bogen = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI));
const folge = (z) => { let s = z; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ---------- Zeichenhilfen ----------
function strich(c, p, breite, farbe) { c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 6) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.lineWidth = breite; c.strokeStyle = farbe; c.stroke(); }
/** Arm von der Schulter über den Ellbogen zur Pfote. offen: Schulter geht ohne Kontur in den Körper über */
function arm(c, sx, sy, ex, ey, px, py, breite, offen, r = 31) {
  c.lineCap = 'round'; strich(c, [sx, sy, ex, ey, px, py], breite + 13, TINTE); kreis(c, px, py, r + 6.5, TINTE);
  strich(c, [sx, sy, ex, ey, px, py], breite, FELL); kreis(c, px, py, r, FELL);
  if (offen) { const g = c.createRadialGradient(sx, sy, breite * .3, sx, sy, breite * .78); g.addColorStop(0, FELL); g.addColorStop(.75, FELL); g.addColorStop(1, 'rgba(49,48,48,0)'); kreis(c, sx, sy, breite * .78, g); }
  strich(c, [misch(sx, ex, .6) - 5, misch(sy, ey, .6) - 5, ex - 6, ey - 7, misch(ex, px, .7) - 5, misch(ey, py, .7) - 5], breite * .3, 'rgba(255,255,255,.035)');
}
function kreis(c, x, y, r, f) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); }
function oval(c, x, y, rx, ry, f, w = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), w, 0, TAU); c.fillStyle = f; c.fill(); }
function zehen(c, x, y, w) { c.save(); c.translate(x, y); c.rotate(w); c.lineCap = 'round'; strich(c, [-9, -30, -13, -21, -10, -13], 5, TINTE); strich(c, [9, -30, 7, -21, 10, -13], 5, TINTE); c.restore(); }
/** Lid über einem Auge des Bildes. k: 0 offen, 1 zu. froh: geschlossen als Bogen nach oben */
function lid(c, [x, y, rx, ry, w], k, froh) {
  if (k <= .01) return; c.save(); c.translate(x, y); c.rotate(w); c.save(); c.beginPath(); c.ellipse(0, 0, rx + 3, ry + 4, 0, 0, TAU); c.clip();
  const kante = misch(-ry - 4, ry + 5, k); c.fillStyle = FELL; c.fillRect(-rx - 6, -ry - 8, rx * 2 + 12, kante + ry + 8); c.lineCap = 'round'; if (k < .97) strich(c, [-rx - 4, kante, 0, kante + 5, rx + 4, kante], 7, TINTE); c.restore();
  if (k >= .97) { c.lineCap = 'round'; const h = froh ? -ry * .75 : ry * .7; strich(c, [-rx * .86, ry * .15, 0, ry * .15 + h * 1.5, rx * .86, ry * .15], 7, TINTE); } c.restore();
}
/** Ganz gezeichnetes Auge, wenn Blick und Größe frei beweglich sein müssen */
function auge(c, [x, y, rx, ry, w], offen, bx, by, pr) {
  c.save(); c.translate(x, y); c.rotate(w); const oben = -ry + 2 * ry * (1 - offen); c.save(); c.beginPath(); c.rect(-rx - 9, oben, rx * 2 + 18, ry * 2 + 20); c.clip();
  oval(c, 0, 0, rx + 5, ry + 5, TINTE); oval(c, 0, 0, rx, ry, '#ffefdc'); c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.clip(); c.fillStyle = 'rgba(120,80,50,.28)'; c.fillRect(-rx, oben, rx * 2, 11); kreis(c, bx, by, pr, TINTE); kreis(c, bx - pr * .34, by - pr * .36, pr * .26, '#fff'); c.restore(); c.restore();
  const h = Math.sqrt(Math.max(0, 1 - (oben / ry) ** 2)) * rx; c.lineCap = 'round'; if (offen < .95) strich(c, [-h - 7, oben + 3, 0, oben - 4, h + 7, oben + 3], 7.5, TINTE); c.restore();
}
function funke(c, x, y, r, a) { if (a <= 0) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.beginPath(); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, q = i % 2 ? r * .24 : r; c.lineTo(Math.cos(w) * q, Math.sin(w) * q); } c.closePath(); c.fillStyle = '#fff'; c.fill(); c.restore(); }
function weg(c, x, y, rx, ry) { const g = c.createRadialGradient(0, 0, .72, 0, 0, 1); g.addColorStop(0, FELL); g.addColorStop(1, 'rgba(49,48,48,0)'); c.save(); c.translate(x, y); c.scale(rx, ry); kreis(c, 0, 0, 1, g); c.restore(); }

// ---------- Die Szenen ----------
// boden: Standlinie, mitte: Körpermitte, hals: Drehpunkt Kopf, rute: Drehpunkt Schwanz, gesicht: Mitte des Gesichts
const SZENEN = {
  fortschritt: {
    teile: 'fortschritt', extra: ['brille'], breite: 455, boden: 437, mitte: 235, hals: [252, 232], rute: [132, 412], gesicht: [252, 140], augen: [[201, 142, 38, 23, .06], [307, 142, 37, 23, -.06]], dauer: 4,
    pose(t, P) { P.kw += spur(t, [.5, 0], [.9, -.03], [1.6, .05], [3, .05], [3.4, 0]); P.ky += spur(t, [.9, 0], [1.7, 7], [3, 7], [3.4, 0]); P.lid = Math.max(P.lid, spur(t, [.6, 0], [.85, .42], [3.1, .42], [3.35, 0])); P.reib = t > 1.85 && t < 2.95 ? Math.sin((t - 1.85) / 1.1 * TAU * 4) : 0; P.ky += P.reib * .8; },
    kopf(c, t, P, T) { const o = bogen(t, .95, 1.6); if (o > 0) { weg(c, 257, 184, 50, 15); oval(c, 257, 184, 7 + 5 * o, 5 + 9 * o, TINTE); } if (!(t > .55 && t < 3.4)) c.drawImage(T.brille, 0, 0); },
    vorn(c, t, P, T, s) {
      if (t < 0) return; const px = spur(t, [0, 298], [.5, 377], [.62, 377], [1, 372], [1.6, 372], [1.85, 352], [2.95, 352], [3.4, 377], [3.5, 377], [3.95, 298]) + P.reib * 26, py = spur(t, [0, 414], [.5, 152], [.62, 152], [1, 222], [1.6, 222], [1.85, 312], [2.95, 312], [3.4, 152], [3.5, 152], [3.95, 414]);
      const frei = t > .55 && t < 3.4, u = spur(t, [.55, 0], [1, 1], [2.95, 1], [3.4, 0]), nebel = spur(t, [1, 0], [1.5, .85], [1.95, .85], [2.8, 0]);
      if (frei) { c.save(); c.translate(px - misch(110, 92, u) + P.kx * (1 - u), py - 10 * (1 - u) + P.ky * (1 - u)); c.rotate(u * (.1 + P.reib * .07) + P.kw * (1 - u)); c.scale(misch(1, .84, u), misch(1, .84, u));
        for (const x of [-60, 61]) { oval(c, x, 0, 46, 33, `rgba(214,232,246,${.13 * u + nebel * .72})`); if (nebel < .1) { c.save(); c.globalAlpha = u * .5; strich(c, [x - 20, 12, x - 4, -14], 6, '#fff'); c.restore(); } }
        c.drawImage(T.brille, -255, -141); c.restore(); }
      arm(c, s.zug(306, 285), 285, misch(330, 418, klemm((414 - py) / 190)), misch(350, 268, klemm((414 - py) / 250)), px, py, 46, true); zehen(c, px, py, misch(Math.PI, -.5, klemm((414 - py) / 200)));
      for (let i = 0; i < 5; i++) { const a = klemm((t - 1 - i * .09) / .55); if (a > 0 && a < 1) kreis(c, misch(257, 285 + (i % 3 - 1) * 46, a), misch(184, 218 + i % 2 * 10, a), 5 + a * 17, `rgba(226,238,248,${.6 * (1 - a)})`); }
      funke(c, 186, 122, 30 * bogen(t, 3.4, 3.8), 1); funke(c, 336, 128, 22 * bogen(t, 3.5, 3.9), 1);
    },
  },
  tagebuch: {
    teile: 'tagebuch', extra: ['buch'], breite: 458, boden: 436, mitte: 232, hals: [264, 230], rute: [124, 412], gesicht: [265, 145], augen: [[222, 154, 38, 24, .03], [324, 144, 34, 30, -.12]], dauer: 5,
    // Schreiben, Stiftkopf kurz in den Mund, überlegen, weiterschreiben
    pose(t, P) { const u = P.mund = spur(t, [1.5, 0], [1.95, 1], [3.05, 1], [3.45, 0]); P.kw += spur(t, [0, 0], [.4, .02], [1.5, .02], [1.95, -.05], [3.05, -.05], [3.45, .02], [4.6, .02], [5, 0]); P.ky += spur(t, [0, 0], [.4, 4], [1.5, 4], [1.95, 1], [3.05, 1], [3.45, 4], [4.6, 4], [5, 0]) + (u === 1 ? Math.sin((t - 1.95) * TAU * 1.8) * 1.2 : 0); P.lid = t > 1.7 && t < 3.3 ? spur(t, [1.7, 0], [1.86, 1], [3.12, 1], [3.3, 0]) : P.lid; P.denkt = spur(t, [1.86, 0], [2.04, 1], [2.94, 1], [3.12, 0]); },
    kopf(c, t, P) {
      if (P.denkt) this.augen.forEach((a, i) => { weg(c, a[0], a[1], a[2] + 8, a[3] + 10); auge(c, a, P.denkt * .8, misch(2, 9, P.denkt) - i * 3, misch(6, -7, P.denkt), 14); });
      if (P.mund > .55) { const k = klemm((P.mund - .55) / .35); weg(c, 279, 196, 38, 17); const zu = spur(t, [1.9, 0], [2.06, 1], [2.94, 1], [3.08, 0]); oval(c, 276 - 6 * zu, 199 + 1 * zu, (6 + 9 * k) * (1 - .3 * zu), (3 + 9 * k) * (1 - .45 * zu), TINTE); if (zu) { c.lineCap = 'round'; strich(c, [270, 197, 288, 192, 299, 200], 6 * zu, TINTE); } }
    },
    vorn(c, t, P, T, s) {
      const zx = s.zug(209, 251) - 209, u = P.mund || 0, fest = t >= 0 ? (1 - u) * klemm(t / .3) * klemm((5 - t) / .3) : 0, still = klemm(Math.sin(P.z * 1.1) * 3) * (1 - u) * (1 - fest);
      // Im Takt kleiner Buchstaben über die Zeile, am Ende zurück an den Anfang
      const zeile = (t / 1.25 % 1 + 1) % 1, lauf = zeile < .86 ? misch(-5, 7, zeile / .86) : misch(7, -5, weich((zeile - .86) / .14)), dx = fest * (lauf + Math.sin(t * 27) * 1.8) + still * Math.sin(P.z * 9) * 1.6, dy = fest * (Math.sin(t * 27 + 1.3) * 2.4 - (zeile > .86 ? 3 : 0));
      c.save(); c.translate(209 + zx * (1 - u * .4) + u * 11 + dx, 251 + u * 10 + dy + (u === 1 ? P.ky - 1 : 0)); c.rotate(Math.PI / 4 + u * 1.55 + fest * Math.sin(t * 27) * .05 + still * Math.sin(P.z * 9) * .05); if (u > .8) { c.beginPath(); c.rect(-79 + 11 * klemm((u - .8) / .2), -40, 160, 80); c.clip(); } stift(c); c.restore();
      if (u > .8) { c.save(); c.translate(P.kx, P.ky); c.lineCap = 'round'; c.globalAlpha = klemm((u - .8) * 5); strich(c, [257, 200, 267, 187, 281, 194], 6, TINTE); c.restore(); }
      c.save(); c.translate(zx + dx * .8, dy * .8); c.beginPath(); c.moveTo(176, 262); c.lineTo(188, 246); c.lineTo(208, 244); c.lineTo(224, 262); c.lineTo(225, 280); c.lineTo(216, 298); c.lineTo(186, 296); c.closePath(); c.clip(); c.drawImage(s.roh['tagebuch-koerper'], 0, 0); c.restore();
      c.drawImage(T.buch, s.zug(345, 300) - 345, P.atem * -1.2);
    },
  },
  sparen: {
    teile: 'sparen', extra: ['geld'], breite: 443, boden: 451, mitte: 232, hals: [240, 232], rute: [136, 424], gesicht: [245, 135], augen: [[193, 138, 42, 22, .02], [299, 124, 34, 19, -.12]], dauer: 3.8,
    pose(t, P) { const a = spur(t, [0, 0], [.5, 1], [3.2, 1], [3.7, 0]); P.wedel = a * Math.sin((t - .1) * TAU * 2.6); P.kw += -a * .055 + P.wedel * .006; P.ky -= a * 3; P.lid = Math.max(P.lid, spur(t, [.3, 0], [.7, 1], [3.1, 1], [3.35, 0])); P.froh = 1; P.sw += a * .05; P.fern = a; },
    vorn(c, t, P, T, s) {
      const a = t < 0 ? 0 : P.fern, dx = s.zug(350, 325) - 350, w = a * -.1 + (t < 0 ? 0 : P.wedel * .2) + Math.sin(P.z * 1.3) * .012;
      c.save(); c.translate(350 + dx - a * 8, 330 - a * 14 - P.atem * 1.2); c.rotate(w); c.transform(1, 0, (t < 0 ? 0 : P.wedel * .1), 1, 0, 0); c.drawImage(T.geld, -350, -330); c.restore();
      if (a > .5) { c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3) % 1, x = misch(424, 372, u) - i * 7, y = misch(172, 40, u) + i * 14; c.globalAlpha = Math.sin(u * Math.PI) * .9; strich(c, [x + 26, y + 20, x + 24, y - 6, x - 2, y - 16], 6, i % 2 ? '#8fb4d8' : '#b9d3ea'); } c.globalAlpha = 1; }
    },
  },
  erfolge: {
    teile: 'erfolge', extra: ['pokal'], breite: 513, boden: 457, mitte: 228, hals: [240, 234], rute: [126, 428], gesicht: [240, 118], augen: [[204, 118, 41, 21, -.14], [302, 100, 30, 16, -.05]], dauer: 4.4,
    pose(t, P) { P.last = t < 0 ? 0 : spur(t, [0, 0], [.4, 1], [.95, 0], [1.3, 1], [1.85, 0], [2.2, 1], [2.55, .8], [2.9, .62], [3.25, 0]); const muh = Math.max(bogen(t, .4, 1), bogen(t, 1.3, 1.9), spur(t, [2.15, 0], [2.4, 1], [3.1, 1], [3.3, 0])); P.muh = muh; const zit = t > 2.3 && t < 3.15 ? Math.sin(t * 70) : 0; P.zit = zit; P.kw += P.last * .06 - (t > 3.25 ? bogen(t, 3.25, 4.4) * .04 : 0); P.ky += P.last * 5 + zit * .9; P.lid = Math.max(P.lid, muh > .35 ? klemm((muh - .35) * 4) : 0); P.stolz = bogen(t, 3.2, 4.4); },
    hinten(c, t, P, T, s) {
      const l = t < 0 ? 0 : P.last, a = misch(-.83, .7, l), ex = Math.min(354, s.zug(350, 278)), ey = 278, lang = misch(80, 60, l), px = ex + Math.cos(a) * lang + (t > 0 ? P.zit : 0), py = ey + Math.sin(a) * lang - P.atem, dick = 48 * s.kraft;
      arm(c, s.zug(312, 262), 262, ex + 8, ey + 14, px, py, dick, false, 32); const beule = (1 - l) * (t < 0 ? 0 : Math.max(P.muh, P.stolz)) * 15 * s.kraft;
      if (beule > 1) { const bx = misch(ex, px, .32) - 12, by = misch(ey, py, .32) - 12; kreis(c, bx, by, beule + 12, TINTE); kreis(c, bx + 4, by + 4, beule + 9, FELL); }
      c.save(); c.translate(px, py); c.rotate(l * .3 + (t > 0 ? P.zit * .02 : 0)); c.drawImage(T.pokal, -405, -213);
      const g = t < 0 ? (P.z % 7 < .9 ? Math.sin(P.z % 7 / .9 * Math.PI) * .8 : 0) : P.stolz; funke(c, 26, -98, 24 * g, 1); c.restore();
      const st = t < 0 ? 1 : P.stolz > .02 ? 1 : klemm(1 - t * 4) + klemm((t - 4.2) * 5); if (st > 0) { const r = t < 0 ? Math.sin(P.z * 2) * 1.5 : P.stolz * 9; c.save(); c.globalAlpha = klemm(st); for (const [x, y, x2, y2] of [[456, 68, 452, 44], [474, 74, 488, 54], [488, 88, 506, 82]]) { const ux = (x2 - 430) * .012 * r, uy = -r * .8; c.lineCap = 'round'; strich(c, [x + ux, y + uy, x2 + ux, y2 + uy], 11, '#b97a10'); strich(c, [x + ux, y + uy, x2 + ux, y2 + uy], 6, '#ffc02e'); } c.restore(); }
    },
    kopf(c, t, P) { if (t < 0) return; if (P.muh > .35) { weg(c, 264, 141, 58, 23); c.save(); c.translate(266, 140); c.rotate(-.1); c.beginPath(); c.roundRect(-25, -10, 50, 20, 9); c.fillStyle = '#fff6ea'; c.fill(); c.lineWidth = 6; c.strokeStyle = TINTE; c.stroke(); strich(c, [-22, 0, 22, 0], 3, TINTE); for (const x of [-11, 0, 11]) strich(c, [x, -8, x, 8], 3, TINTE); c.restore(); }
      for (const [von, x, d] of [[.7, 120, -1], [1.6, 330, 1], [2.45, 118, -1], [2.75, 332, 1]]) { const u = (t - von) / .6; if (u > 0 && u < 1) { c.save(); c.globalAlpha = klemm((1 - u) * 3); c.translate(x + d * u * 46, 62 - 46 * u + 90 * u * u); c.rotate(d * .6); c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(11, 4, 0, 8); c.quadraticCurveTo(-11, 4, 0, -14); c.fillStyle = '#7cc3f5'; c.strokeStyle = TINTE; c.lineWidth = 4; c.stroke(); c.fill(); c.restore(); } } },
  },
  einstellungen: {
    teile: 'sparen', extra: [], breite: 500, boden: 451, mitte: 232, hals: [240, 232], rute: [136, 424], gesicht: [245, 135], augen: [], dauer: 4.2,
    pose(t, P) { P.regler = t < 0 ? .42 + Math.sin(P.z * .5) * .05 : spur(t, [0, .42], [.35, .36], [1.25, 1], [1.9, 1], [2.35, 0], [3.1, 0], [3.8, .42]); const r = P.regler, zit = r > .97 ? Math.sin(t * 60) : 0; P.zit = zit; P.kw += (r - .42) * .07; P.ky += (.42 - r) * 13 + zit * .8; P.kx += zit * .8; P.ks = 1 + klemm(r - .5) * .07; },
    kopf(c, t, P) { const r = P.regler, o = klemm(.2 + r * .86 - P.lid, .04, 1), g = 1 + klemm(r - .5) * .3, bx = misch(4, 17, r); weg(c, 193, 134, 58, 36); weg(c, 298, 120, 50, 34); if (r > .9 || r < .12) weg(c, 254, 160, 60, 20); auge(c, [193, 136, 35, 27 * g, .02], o, bx, misch(9, 5, r), misch(14, 8, klemm(r * 2 - 1))); auge(c, [297, 124, 31, 26 * g, -.1], o, bx, misch(9, 6, r), misch(14, 8, klemm(r * 2 - 1)));
      if (r > .9) { oval(c, 256, 164, 9, 10, TINTE); } else if (r < .12) { c.lineCap = 'round'; strich(c, [232, 163, 254, 157, 276, 163], 6, TINTE); } },
    vorn(c, t, P, T, s) {
      const x = misch(344, 460, P.regler), y = 404; c.lineCap = 'round'; c.beginPath(); c.roundRect(304, 374, 192, 62, 22); c.fillStyle = '#fff'; c.lineWidth = 7; c.strokeStyle = TINTE; c.stroke(); c.fill();
      strich(c, [330, y, 472, y], 13, '#d3dfeb'); strich(c, [330, y, x, y], 13, P.regler > .97 ? '#e0502f' : '#1f6fd6'); kreis(c, x, y, 19, TINTE); kreis(c, x, y, 13, '#ffd27a');
      arm(c, s.zug(316, 285), 285, misch(352, 398, P.regler), misch(330, 300, P.regler), x - 3, 370, 44, true, 28); zehen(c, x - 3, 370, Math.PI);
      if (t > 0 && P.regler > .97) for (let i = 0; i < 4; i++) { const w = -2.35 + i * .5 + .6, q = 24 + 8 * Math.abs(P.zit); strich(c, [478 + Math.cos(w) * q * .5, 352 + Math.sin(w) * q * .5, 478 + Math.cos(w) * q, 352 + Math.sin(w) * q], 6, '#e0502f'); }
    },
  },
};
function stift(c) {
  const r = (x, b, h, f) => { c.beginPath(); c.rect(x, -h / 2, b, h); c.fillStyle = f; c.fill(); }; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-62, -9); c.lineTo(18, -9); c.lineTo(41, 0); c.lineTo(18, 9); c.lineTo(-62, 9); c.closePath(); c.lineWidth = 9; c.strokeStyle = TINTE; c.stroke();
  c.save(); c.translate(-62, 0); c.beginPath(); c.roundRect(-17, -9, 20, 18, 7); c.lineWidth = 9; c.stroke(); c.fillStyle = '#ee8f8c'; c.fill(); c.restore();
  r(-62, 80, 18, '#f5c542'); r(-62, 80, 5, '#ffdf7d'); r(-62, 12, 18, '#aab4be'); c.beginPath(); c.moveTo(18, -9); c.lineTo(41, 0); c.lineTo(18, 9); c.closePath(); c.fillStyle = '#efd3a8'; c.fill(); c.beginPath(); c.moveTo(33, -3.5); c.lineTo(41, 0); c.lineTo(33, 3.5); c.closePath(); c.fillStyle = TINTE; c.fill();
}

const lade = new Map();
const bild = (n) => { if (!lade.has(n)) { const p = new Promise((ja, nein) => { const i = new Image(); i.onload = () => ja(i); i.onerror = () => { lade.delete(n); nein(Error(n)); }; i.src = `./regung/${n}.webp`; }); lade.set(n, p); } return lade.get(n); };
const leinwand = (b, h) => { const l = document.createElement('canvas'); l.width = b; l.height = h; return l; };
const RAND = 28;

export class Regung {
  constructor(l, name, { stadium, ruhig = false }) {
    this.l = l; this.c = l.getContext('2d'); this.s = SZENEN[name]; this.ruhig = ruhig; this.t = -1; this.z = 1; this.zu = 2 + Math.random() * 3; this.lidT = -1; this.vor = 0; this.sicht = true; this.gruppe = stadium < 3 ? 'russ' : stadium < 5 ? 'rein' : 'muskel'; this.kraft = this.gruppe === 'muskel' ? 1.2 : 1;
    const n = this.s.teile, namen = ['kopf', 'koerper', 'schwanz'].map((t) => `${n}-${t}`).concat(this.s.extra);
    this.bereit = Promise.all(namen.map(bild)).then((b) => { if (this.aus) return; this.roh = Object.fromEntries(namen.map((x, i) => [x, b[i]])); this.kleide(); this.groesse(); if (ruhig) this.male(); else this.lauf(); });
    this.breite = this.s.breite; this.hoehe = this.s.boden + 10;
    this.waechter = new IntersectionObserver(([e]) => { this.sicht = e.isIntersecting; if (this.sicht) this.lauf(); }); this.waechter.observe(l); this.mass = new ResizeObserver(() => { this.groesse(); if (this.T && (this.ruhig || !this.bildNr)) this.male(); }); this.mass.observe(l);
  }
  ende() { this.aus = true; cancelAnimationFrame(this.bildNr); this.waechter.disconnect(); this.mass.disconnect(); }
  /** Aktion abspielen. Läuft sie schon, passiert nichts */
  spiele() { if (!this.ruhig && this.t < 0 && this.T) { this.t = 0; this.lauf(); } }
  groesse() { const r = this.l.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); if (!r.width) return; this.l.width = Math.round(this.l.clientWidth * d); this.l.height = Math.round(this.l.clientHeight * d); this.m = this.l.width / (this.breite + RAND * 2); }
  // ---------- Aussehen je Stufe: rußig, sauber, muskulös ----------
  breit(y) { return this.gruppe === 'muskel' ? 1 + .24 * weich(klemm((y - this.s.boden * .5) / 52)) * weich(klemm((this.s.boden * .9 - y) / 95)) : 1; }
  zug(x, y) { return this.s.mitte + (x - this.s.mitte) * this.breit(y); }
  kleide() {
    const n = this.s.teile, T = this.T = {}; for (const x in this.roh) T[x.startsWith(`${n}-`) ? x.slice(n.length + 1) : x] = this.roh[x];
    if (this.gruppe === 'russ') for (const x of ['kopf', 'koerper', 'schwanz']) T[x] = this.russ(T[x], x);
    if (this.gruppe === 'muskel') { const q = T.koerper, l = leinwand(q.width, q.height), c = l.getContext('2d'), m = this.s.mitte; for (let y = 0; y < q.height; y++) { const f = this.breit(y); c.drawImage(q, 0, y, q.width, 1, m - m * f, y, q.width * f, 1); }
      c.globalCompositeOperation = 'source-atop'; c.lineCap = 'round'; const y = this.s.boden * .655;
      for (const d of [-1, 1]) { for (let i = 1; i < 7; i++) strich(c, [m + d * 24, y - 16, m + d * 46, y - 27, m + d * 72, y - 22], i * 5, 'rgba(255,255,255,.04)'); strich(c, [m + d * 3, y + 2, m + d * 44, y + 26, m + d * 82, y - 10], 6, 'rgba(0,0,0,.9)'); for (let i = 0; i < 2; i++) strich(c, [m + d * 7, y + 32 + i * 21, m + d * 20, y + 36 + i * 21, m + d * 31, y + 30 + i * 21], 4, 'rgba(0,0,0,.75)'); }
      strich(c, [m, y - 26, m, y + 70], 4.5, 'rgba(0,0,0,.75)'); T.koerper = l;
      this.roh = { ...this.roh, [`${n}-koerper`]: this.roh[`${n}-koerper`] }; }
  }
  russ(q, teil) {
    const l = leinwand(q.width, q.height), c = l.getContext('2d'), r = folge(teil.length * 977 + 13), [gx, gy] = this.s.gesicht, m = this.s.mitte, b = this.s.boden; c.drawImage(q, 0, 0); c.globalCompositeOperation = 'source-atop';
    const flecken = { kopf: [[gx - 4, gy - 84, 62, 17], [gx - 118, gy + 38, 24, 26], [gx + 96, gy + 60, 34, 15], [gx - 62, gy + 82, 34, 11]], koerper: [[m - 62, b - 145, 34, 24], [m + 26, b - 168, 38, 20], [m + 88, b - 78, 22, 36], [m - 40, b - 56, 24, 22]], schwanz: [[78, b - 176, 26, 26], [34, b - 84, 20, 30]] }[teil];
    for (const [x, y, rx, ry] of flecken) for (let k = 0; k < 7; k++) {
      const px = x + (r() - .5) * rx * 1.5, py = y + (r() - .5) * ry * 1.5, g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(150,124,100,.2)'); g.addColorStop(.55, 'rgba(140,114,92,.12)'); g.addColorStop(1, 'rgba(130,104,84,0)');
      c.save(); c.translate(px, py); c.rotate(-.35 + r() * .7); c.scale(rx * (.5 + r() * .55), ry * (.35 + r() * .4)); kreis(c, 0, 0, 1, g); c.restore();
      for (let i = 0; i < 7; i++) { const w = r() * TAU, d = r() * 1.1, a = px + Math.cos(w) * rx * .6 * d, b2 = py + Math.sin(w) * ry * .6 * d, h = 3 + r() * 8; c.lineCap = 'round'; strich(c, [a, b2, a + h * .5, b2 + h], .8 + r() * 1.4, `rgba(176,148,120,${.12 + r() * .22})`); }
    } return l;
  }
  // ---------- Ablauf ----------
  lauf() { if (this.bildNr || this.aus || this.ruhig || !this.T || !this.sicht) return; this.vor = 0; const f = (n) => { this.bildNr = 0; if (this.aus || !this.sicht) return; const dt = this.vor ? Math.min(.05, (n - this.vor) / 1000) : 0; this.vor = n; this.schritt(dt); this.male(); this.bildNr = requestAnimationFrame(f); }; this.bildNr = requestAnimationFrame(f); }
  schritt(dt) { this.z += dt; if (this.t >= 0 && (this.t += dt) >= this.s.dauer) this.t = -1; if (this.lidT >= 0) { if ((this.lidT += dt) > .2) this.lidT = -1; } else if ((this.zu -= dt) < 0) { this.lidT = 0; this.zu = Math.random() < .2 ? .25 : 2.4 + Math.random() * 3.5; } }
  male() {
    const { c, s, T, t, z } = this; if (!T || !this.m) return; const ruhe = this.ruhig ? 0 : 1, atem = Math.sin(z * 1.9) * ruhe;
    const P = { z: this.ruhig ? 0 : z, atem, kx: 0, ky: -atem * 1.8, kw: Math.sin(z * .7) * .008 * ruhe, ks: 1, sw: Math.sin(z * 1.35) * .045 * ruhe, lid: this.lidT >= 0 ? klemm(Math.sin(this.lidT / .2 * Math.PI) * 1.4) : 0, kau: 0, reib: 0, wedel: 0, last: 0, muh: 0, stolz: 0, zit: 0, fern: 0 };
    if (t >= 0 || s.augen.length === 0) s.pose(t, P);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.l.width, this.l.height); c.setTransform(this.m, 0, 0, this.m, RAND * this.m, this.l.height - (s.boden + 12) * this.m); c.imageSmoothingQuality = 'high'; c.lineJoin = 'round';
    oval(c, s.mitte + 6, s.boden - 6, 172, 11, 'rgba(30,45,65,.2)');
    c.save(); c.translate(...s.rute); c.rotate(P.sw); c.translate(-s.rute[0], -s.rute[1]); c.drawImage(T.schwanz, 0, 0); c.restore();
    s.hinten?.(c, t, P, T, this);
    c.save(); c.translate(0, s.boden); c.scale(1, 1 + atem * .006); c.translate(0, -s.boden); c.drawImage(T.koerper, 0, 0); c.restore();
    c.save(); c.translate(s.hals[0] + P.kx, s.hals[1] + P.ky); c.rotate(P.kw); c.scale(P.ks, P.ks); c.translate(-s.hals[0], -s.hals[1]); c.drawImage(T.kopf, 0, 0); for (const a of s.augen) lid(c, a, P.lid, P.froh); s.kopf?.(c, t, P, T, this); c.restore();
    s.vorn?.(c, t, P, T, this);
  }
}
