// Ziel erreicht: Smokey feiert auf der kleinen Bühne, darüber Lichtstrahlen, Konfetti und Fischgräten.
import { Smokey } from './smokey.js';

const zufall = (a, b) => a + Math.random() * (b - a), BUNT = ['#ffc93c', '#f4606a', '#4d93f0', '#3fbf8a', '#a677f0'];

export class Jubel {
  constructor(szene, vorn, himmel, { stadium, brumm }) {
    Object.assign(this, { himmel, brumm, teile: [], salve: .5, zahl: 0, t: 0 });
    const f = this.f = new Smokey(szene, vorn); f.rand = { oben: 6, unten: 0 }; this.ruhig = f.ruhig;
    this.bereit = f.laden('./bilder/').then(() => {
      if (this.vorbei) { f.ende(); return; }
      f.kleide(stadium, true); f.zusatz = f.russJetzt = 0; f.zeige(this.ruhig ? 'stolz' : 'gluecklich', 'sitzt', true); f.groesse();
      const folge = ['lachen', stadium === 5 ? 'muskelpose' : 'stolzieren']; let i = 0;
      if (!this.ruhig) { f.nachSchritt = (dt) => this.schritt(dt); f.beiEnde = () => { if (++i < folge.length) f.spiele(folge[i]); else f.zeige('stolz'); }; this.uhr = setTimeout(() => f.spiele(folge[0]), 500); }
      this.beob = new ResizeObserver(() => { f.groesse(); f.zeichne(); this.groesse(); }); this.beob.observe(szene); f.start();
    });
  }
  groesse() { const h = this.himmel, r = h.getBoundingClientRect(), p = Math.min(2, devicePixelRatio || 1); h.width = r.width * p; h.height = r.height * p; this.p = p; this.b = r.width; this.h = r.height; }
  schritt(dt) {
    if (!this.b) return; this.t += dt; this.salve -= dt;
    if (this.salve <= 0 && this.zahl < 4) { this.salve = .85; this.zahl++; this.brumm(20); const s = this.zahl % 2 ? 1 : -1; for (let i = 0; i < 46; i++) this.teile.push({ x: s > 0 ? -8 : this.b + 8, y: this.h * zufall(.5, .72), vx: s * zufall(60, 430), vy: -zufall(260, 760), w: zufall(0, 6), dw: zufall(-7, 7), k: zufall(0, 6), dk: zufall(5, 12), b: zufall(6, 11), h: zufall(4, 7), c: BUNT[i % 5], form: i % 8 === 0 ? 'graete' : i % 4 === 0 ? 'rund' : 'band' }); }
    const c = this.himmel.getContext('2d'); c.setTransform(this.p, 0, 0, this.p, 0, 0); c.clearRect(0, 0, this.b, this.h);
    for (const p of this.teile) {
      const br = Math.exp(-dt * 1.6); p.vx *= br; p.vy = p.vy * br + 520 * dt * (p.vy < 0 ? 1.2 : .4); p.x += (p.vx + Math.sin(p.k * .5) * 22) * dt; p.y += p.vy * dt; p.w += p.dw * dt; p.k += p.dk * dt;
      c.save(); c.translate(p.x, p.y); c.rotate(p.w); c.fillStyle = c.strokeStyle = p.c;
      if (p.form === 'graete') { c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(9, 0); for (const x of [-3, 1, 5]) { c.moveTo(x, -5); c.lineTo(x, 5); } c.moveTo(-10, 0); c.lineTo(-14, -4); c.moveTo(-10, 0); c.lineTo(-14, 4); c.stroke(); c.beginPath(); c.arc(11, 0, 3.6, 0, 7); c.fill(); }
      else { c.scale(1, Math.cos(p.k)); if (p.form === 'rund') { c.beginPath(); c.arc(0, 0, p.h * .8, 0, 7); c.fill(); } else c.fillRect(-p.b / 2, -p.h / 2, p.b, p.h); }
      c.restore();
    }
    this.teile = this.teile.filter((p) => p.y < this.h + 20);
  }
  ende() { this.vorbei = true; clearTimeout(this.uhr); this.beob?.disconnect(); if (this.f.gl) this.f.ende(); }
}
