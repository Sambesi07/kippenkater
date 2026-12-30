// Smokey auf der kleinen Bühne im Schmacht-Alarm: bürsten oder gemeinsam atmen.
import { Smokey } from './smokey.js';

const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = (t) => t * t * (3 - 2 * t);
const HEIM = { x: 800, y: 1190 }, EIN = 4, AUS = 6;
const LOB = ['Links. Tiefer. Genau da.', 'Das bin ich nicht. Das ist der Kühlschrank.', 'Du machst das nicht zum ersten Mal.', 'Weiter. Hab ich was von Pause gesagt?'], GLANZ = ['Schau. Ich glänze.', 'Fertig. Aber da ist noch was am Ohr.', 'So sauber war ich noch nie.'];

export class Pflege {
  /** was: 'buersten' oder 'atmen'. melde bekommt { anteil, text } oder { ein, rest, anteil } */
  constructor(szene, vorn, { was, stadium, melde, brumm }) {
    Object.assign(this, { was, melde, brumm, zeit: 0, weg: 0, runde: 0, b: { ...HEIM, w: .5 }, zug: null, lob: 0, letzt: '' });
    const f = this.f = new Smokey(szene, vorn); f.rand = { oben: 4, unten: 0 };
    this.bereit = f.laden('./bilder/').then(() => {
      if (this.vorbei) { f.ende(); return; }
      f.kleide(stadium, true); if (was === 'buersten') f.zusatz = f.russJetzt = this.dreck(0); f.zeige(was === 'atmen' ? 'zufrieden' : 'muffelig', 'sitzt', true); f.groesse();
      f.nachSchritt = (dt) => this.schritt(dt); if (was === 'buersten') f.vornMalen = (c) => this.maleBuerste(c);
      this.beob = new ResizeObserver(() => { f.groesse(); f.zeichne(); }); this.beob.observe(szene); f.start();
    });
    if (was === 'buersten') {
      const ort = (e) => f.inBild(e.clientX, e.clientY), los = (e) => { if (this.zug?.id === e.pointerId) this.zug = null; };
      szene.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; const [x, y] = ort(e); this.zug = { id: e.pointerId, x, y }; try { szene.setPointerCapture(e.pointerId); } catch { /* Finger schon weg */ } });
      szene.addEventListener('pointermove', (e) => { const g = this.zug; if (g?.id !== e.pointerId) return; const [x, y] = ort(e); this.streiche(x, y, Math.hypot(x - g.x, y - g.y)); g.x = x; g.y = y; });
      szene.addEventListener('pointerup', los); szene.addEventListener('pointercancel', los);
    }
  }
  amFell(x, y) { return ((x - 530) / 285) ** 2 + ((y - 660) / 200) ** 2 < 1 || (x > 270 && x < 740 && y > 790 && y < 1255) || (x > 40 && x < 270 && y > 860 && y < 1230); }
  streiche(x, y, d) {
    if (!d || !this.amFell(x, y)) return; const f = this.f; this.reibt = this.zeit; f.streichX = klemm((x - 530) / 240, -1, 1);
    if (this.pause) return;
    const anteil0 = this.weg / 9000; this.weg += d; this.haar = (this.haar || 0) + d; if (this.haar > 90) { this.haar = 0; f.staub(x, y, 120, Math.sign(Math.random() - .5), anteil0 < .8); if (Math.random() < .3) this.brumm(10); }
    const anteil = klemm(this.weg / 9000); f.zusatz = this.dreck(anteil);
    if (anteil > .35 && f.mimik === 'muffelig') f.zeige('zufrieden');
    if (this.weg > this.lob + 3200 && anteil < 1) { this.lob = this.weg; this.sage(LOB); }
    if (anteil >= 1) { this.weg = this.lob = 0; this.runde++; f.funkeln(); this.brumm(30); f.zeige('gluecklich'); this.sage(GLANZ); this.pause = true; setTimeout(() => { this.pause = false; if (!this.vorbei) { f.zeige('zufrieden'); f.zusatz = this.dreck(.5); this.weg = this.lob = 4500; this.melde({ anteil: .5 }); } }, 6000); }
    this.melde({ anteil });
  }
  /** Ruß während des Bürstens: am Anfang in jedem Stadium schmutzig, am Ende ganz sauber */
  dreck(anteil) { return .9 * (1 - anteil) - this.f.A.russ; }
  sage(l) { let t = l[Math.floor(Math.random() * l.length)]; if (t === this.letzt) t = l[(l.indexOf(t) + 1) % l.length]; this.letzt = t; this.melde({ text: t }); }
  schritt(dt) {
    this.zeit += dt; const f = this.f, b = this.b; f.russJetzt += (f.zusatz - f.russJetzt) * (1 - Math.exp(-dt * 4));
    if (this.was === 'atmen') {
      const t = this.zeit % (EIN + AUS), ein = t < EIN, u = ein ? t / EIN : (t - EIN) / AUS; f.atemFest = (ein ? weich(u) : 1 - weich(u)) * 5.5; f.finger = null;
      const rest = Math.ceil(ein ? EIN - t : EIN + AUS - t); if (rest !== this.rest || ein !== this.ein) { this.rest = rest; this.ein = ein; this.melde({ ein, rest }); if (!ein) this.brumm([18, 60, 18, 60, 18, 60, 18]); }
      return;
    }
    const reibt = this.zug && this.zeit - (this.reibt ?? -9) < .45; f.streichel = reibt ? 1 : 0;
    // Bürste klebt am Finger, sonst federt sie an ihren Platz zurück
    if (this.zug) { b.x = this.zug.x; b.y = this.zug.y; b.w += (-.35 - b.w) * Math.min(1, dt * 14); } else { const k = 1 - Math.exp(-dt * 9); b.x += (HEIM.x - b.x) * k; b.y += (HEIM.y - b.y) * k; b.w += (.5 - b.w) * k; }
  }
  maleBuerste(c) {
    const b = this.b; c.save(); c.translate(b.x, b.y); c.rotate(b.w); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#0f0c0b';
    c.lineWidth = 6; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 15, 8); c.lineTo(i * 16, 34); c.stroke(); }
    const teil = (farbe, f) => { c.beginPath(); f(); c.closePath(); c.fillStyle = farbe; c.fill(); c.lineWidth = 7; c.stroke(); };
    teil('#c78a5a', () => c.roundRect(52, -20, 118, 28, 14)); teil('#d99a64', () => c.roundRect(-66, -30, 132, 44, 20)); c.strokeStyle = '#f0c08e'; c.lineWidth = 6; c.beginPath(); c.moveTo(-42, -16); c.lineTo(24, -16); c.stroke(); c.restore();
  }
  ende() { this.vorbei = true; this.beob?.disconnect(); if (this.f.gl) this.f.ende(); }
}
