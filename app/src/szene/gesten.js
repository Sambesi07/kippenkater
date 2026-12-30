// Zeigt beim ersten Mal mit einem gezeichneten Finger, was in der Szene geht: wegschnipsen, neue Kippe nehmen, anzünden.
// Der Finger bedient die echte Szene über dieselben Wege wie ein echter. Eingetragen wird dabei nichts.
const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const weich = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const ID = -7;

export class Gesten {
  constructor(start, melde) { this.s = start; this.melde = melde; this.an = false; this.f = null; }
  beginne() { this.an = true; this.uhr = 0; this.s.beruehrt = false; this.stelle(0); }
  /** Schritt n vorbereiten: 0 wegschnipsen, 1 neue Kippe, 2 anzünden, 3 fertig */
  stelle(n) {
    const s = this.s, q = s.kippe; this.n = n; this.t = 0; this.druck = false; this.fertig = 0; this.f = null; this.neu = false; this.war = false; s.loslassen(); if (n === 0) { s.f.tun = null; s.f.zeige(s.laune()[0], 'sitzt'); s.rauch = []; }
    if (n === 0 || n === 2) { if (q.art !== 'maul') Object.assign(q, { art: 'maul', t: 0, laenge: 1, glut: 0, an: false, gr: 1, w: .3, dw: 0, steckt: false }); s.f.halt = 1; }
    if (n === 1) { q.art = 'weg'; q.t = 1; s.nach = 1; }
    if (n === 3) this.raeumeAuf();
    this.melde(n);
  }
  /** Zurück zum normalen Anfang, ohne Sprung */
  raeumeAuf() {
    const s = this.s, [laune, raucht] = s.laune(); clearTimeout(s.uhr); this.an = false; this.f = null; s.f.tun = null; s.f.zeige(laune, 'sitzt'); s.f.halt = 0; s.sperre = s.zeit - 9; s.danach = false; s.beruehrt = false;
    if (raucht) s.zieheHeraus('springt'); else s.kippe.art = 'weg';
  }
  weg() { if (this.an) { this.s.loslassen(); this.raeumeAuf(); } this.melde(null); }
  unterbrich() { if (this.an) this.neu = true; }
  ereignis([x, y]) { const f = this.s.f, r = f.szene.getBoundingClientRect(), d = f.szene.width / r.width; return { isPrimary: true, pointerId: ID, pointerType: 'touch', gezeigt: true, timeStamp: this.uhr * 1000 + 1, clientX: r.left + (x * f.s + f.ox) / d, clientY: r.top + (y * f.s + f.oy) / d }; }
  runter(p) { this.druck = true; this.s.runter(this.ereignis(p)); }
  hoch(p) { this.druck = false; this.s.hoch(this.ereignis(p), false); }

  schritt(dt) {
    if (!this.an) return; if (this.neu) this.stelle(this.n); this.uhr += dt; this.t += dt;
    const s = this.s, t = this.t, q = s.kippe, n = this.n;
    // Weg des Fingers: heran, greifen, ziehen, loslassen
    if (n === 0) {
      if (t < .7 || !this.ab) { const [x, y] = s.spitze(); this.ab = [q.x + (x - q.x) * .5, q.y + (y - q.y) * .5]; }
      const ziel = [this.ab[0] + 200, this.ab[1] - 170], u = klemm((t - 1.3) / .24);
      this.zeig(t < 1.3 ? mix([this.ab[0] + 120, this.ab[1] + 170], this.ab, weich(klemm((t - .35) / .6))) : mix(this.ab, ziel, u * u), klemm((t - .3) / .25) * klemm((1.95 - t) / .3), t, 1.05, 1.54);
      if (t > 3.5) { this.ab = null; this.stelle(1); }
    }
    if (n === 1) {
      const a = [234, 1249], [mx, my] = s.f.maul(), b = [mx - 14, my + 6], u = weich(klemm((t - 1.3) / .95)), p = mix(a, b, u); p[1] -= Math.sin(u * Math.PI) * 40; p[0] += Math.sin(u * Math.PI) * 60;
      this.zeig(t < 1.3 ? mix([330, 1400], a, weich(klemm((t - .35) / .6))) : p, klemm((t - .3) / .25) * klemm((2.75 - t) / .25), t, 1.05, 2.4);
      if (t > 3.5) this.stelle(2);
    }
    if (n === 2) {
      const a = [838, 1190], [tx, ty] = s.spitze(); if (!this.fertig) this.ende = [tx + 4, ty + 150 - 74]; const u = weich(klemm((t - 1.3) / .8));
      if (q.an && !this.fertig) this.fertig = t;
      const los = this.fertig ? this.fertig + .45 : 99, zurueck = this.fertig ? weich(klemm((t - los) / .5)) : 0;
      this.zeig(t < 1.3 ? mix([900, 1370], a, weich(klemm((t - .35) / .6))) : mix(mix(a, this.ende, u), [this.ende[0] + 60, this.ende[1] + 150], zurueck), klemm((t - .3) / .25) * (this.fertig ? klemm((los + .4 - t) / .3) : 1), t, 1.05, los);
      if (this.fertig && t > this.fertig + 1.5 && !this.hustet) { this.hustet = true; s.f.spiele('hustenGrimm'); }
      if (this.fertig && t > this.fertig + 4.1 || t > 9) { this.hustet = false; this.stelle(3); }
    }
  }
  zeig(p, deck, t, greift, laesst) {
    this.f = { p, deck };
    if (t >= greift && t < laesst && !this.druck && !this.war) { this.war = true; this.runter(p); }
    else if (this.druck && t < laesst) this.s.bewegt(this.ereignis(p));
    if (t >= laesst && this.druck) { this.s.bewegt(this.ereignis(p)); this.hoch(p); }
    if (t < greift) this.war = false;
    if (this.druck) this.seit = (this.seit ?? 0) + 1 / 60; else this.seit = 0;
  }

  /** Hand mit ausgestrecktem Zeigefinger, Fingerspitze genau am Punkt */
  zeichne(c) {
    if (!this.an || !this.f || this.f.deck <= 0) return; const { p, deck } = this.f, g = this.druck ? .93 : 1;
    c.save(); c.globalAlpha = deck; c.translate(p[0], p[1]);
    if (this.druck) { const r = 34 + 26 * klemm(this.seit / .3); c.strokeStyle = `rgba(255,255,255,${.95 - .35 * klemm(this.seit / .3)})`; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
    c.rotate(-.42); c.scale(1.3 * g, 1.3 * g); c.lineJoin = c.lineCap = 'round';
    const hand = () => { c.beginPath(); c.moveTo(-17, 10); c.arcTo(-17, -12, 0, -12, 17); c.arcTo(17, -12, 17, 10, 17); c.lineTo(17, 66); c.bezierCurveTo(22, 56, 44, 56, 47, 72); c.bezierCurveTo(54, 62, 74, 66, 76, 82); c.bezierCurveTo(84, 74, 100, 82, 100, 96); c.lineTo(98, 134); c.bezierCurveTo(96, 166, 78, 184, 44, 184); c.bezierCurveTo(12, 184, -2, 172, -16, 150); c.lineTo(-46, 108); c.bezierCurveTo(-58, 90, -38, 76, -26, 88); c.lineTo(-17, 98); c.closePath(); };
    c.save(); c.translate(6, 9); hand(); c.fillStyle = 'rgba(16,22,30,.28)'; c.fill(); c.restore();
    hand(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#16202b'; c.lineWidth = 7; c.stroke();
    c.lineWidth = 5; c.beginPath(); for (const [x, y] of [[17, 70], [47, 78], [76, 88]]) { c.moveTo(x, y); c.lineTo(x, y + 26); } c.stroke(); c.restore();
  }
}
