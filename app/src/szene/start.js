// Startszene: Zigarette, Schachtel, Feuerzeug und Rauch als eigene Ebenen über Smokey, bedient mit dem Finger.
// Orte in Bildpunkten des Originalbilds, Geschwindigkeiten der Gesten in Bildschirmpunkten pro Sekunde.

import { Schau } from './schau.js';
import { Gesten } from './gesten.js';

const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const weich = (t) => t * t * (3 - 2 * t);
const LANG = 178, DICK = 25, TINTE = '#0b0909';
const HEIM = { x: 838, y: 1264 };          // Platz des Feuerzeugs auf der Mauer
const FLAMME = 150;                        // Höhe der Flammenmitte über dem Boden des Feuerzeugs
const FACH = { x: 246, y: 1249 };          // Filterende der Zigarette, die am weitesten aus der Schachtel schaut
const RAND = 182;                          // rechte Kante der Schachtel

// Laune beim Öffnen der App, je Stadium. In den ersten beiden steckt schon eine Zigarette im Maul.
export const LAUNEN = [['grimmig', true], ['muffelig', true], ['skeptisch', false], ['zufrieden', false], ['gluecklich', false]];
// Antworten auf das Wegschnipsen und Rauchen: [Ablauf, Spruch, Sekunde des Spruchs]
const WEGGESCHNIPST = [['lachen', 'lachen', 2.5], ['stolzieren', 'stolz', 1.05], ['schlummern', 'schlummern', .55]];
const MUSKELN = ['muskelpose', 'muskeln', 1.3];

const SPRUECHE = {
  lachen: ['Ha! Äh. Du hast nichts gesehen.', 'Hast du gesehen, wie die geflogen ist?', 'Hihi. Ähem. Weitermachen.', 'Guter Wurf. Sag’s keinem.'],
  stolz: ['Na also. Ging doch.', 'Nicht schlecht. Für einen Menschen.', 'Das hast du von mir.', 'Ich bin nicht stolz. Ich hab was im Auge.'],
  schlummern: ['Feierabend.', 'Endlich Ruhe.', 'Gut. Nickerchen.'],
  starrt: ['Nein. Nein. Und nein.', 'Ich sag nichts. Ich schaue nur.', 'Bäh. Einfach bäh.', 'Hust. Sag jetzt nichts.'],
  weinend: ['Das war mein bestes Fell.', 'Schau nicht hin. Ich räum das nachher weg.', 'Bleibst du kurz da?'],
  streicheln: ['Ich schnurre nicht. Das ist der Kühlschrank.', 'Linkes Ohr. Falls du eh gerade da bist.', 'Das bleibt unter uns.', 'Hab ich gesagt, du sollst aufhören?'],
  trost: ['Schon gut. Morgen wird besser.', 'Noch ein bisschen. Dann geht’s.'],
  schlaf: ['Fünf Minuten noch.', 'Zzz. Nicht aufhören.'],
  wieder: ['Echt jetzt?', 'Muss das sein?', 'Hm. Noch kannst du sie wegschnipsen.'],
  eine: ['Eine reicht. Mehr als.', 'Ich hab nur ein Maul.'],
  muskeln: ['Links. Rechts. Links.', 'Alles echt. Fast nur Fell.', 'Ich hab gar nicht angespannt.'],
  stadium2: ['Drei Tage geschafft! Der Dreck fällt von allein ab.'],
  stadium3: ['Zwei Wochen geschafft! Schau, das glänzt.'],
  stadium4: ['Ein Monat geschafft! Ich nehme jetzt die Treppe.'],
  stadium5: ['Drei Monate geschafft! Und ja, das sind Muskeln.'],
  knaeuel: ['Und Tor.', 'Mach’s gut, Fell.'],
};

export class Start {
  constructor(smokey, { melde, sage, brumm, stadium, vorher, verwandelt, russ, knaeuelDran, beiMaul, beiSchau, beiGesten }) {
    // Während der Fingerführung wird nichts eingetragen, gesagt oder vibriert
    this.gesten = new Gesten(this, beiGesten); [melde, sage, brumm] = [melde, sage, brumm].map((f) => (...a) => (this.gesten.an ? undefined : f(...a)));
    Object.assign(this, { f: smokey, melde, sage, brumm, stadium, vorher, verwandelt, russ, knaeuelDran, beiMaul });
    this.kippe = { art: 'weg', t: 0, x: 0, y: 0, w: .3, dw: 0, vx: 0, vy: 0, vw: 0, laenge: 1, glut: 0, an: false, gr: 1, ox: 0, oy: 0, steckt: false };
    this.zuender = { art: 'ruht', ...HEIM, vx: 0, vy: 0, w: 0, flamme: 0, t: 0, halt: 0 };
    this.zug = null; this.rauch = []; this.rauchT = 0; this.sperre = -9; this.zeit = 0; this.nach = 1; this.ruck = 9;
    this.beruehrt = false; this.gestreichelt = 0; this.zuletzt = {}; this.wolke = this.maleWolke();
    this.schau = new Schau(smokey, { sage, brumm, melde: beiSchau, spruch: () => this.spruch('stadium' + this.neues), hopse: () => { this.ruck = 0; Object.assign(this.zuender, { art: 'zurueck', vx: 40, vy: -1500 }); } });
    smokey.nachSchritt = (dt) => this.schritt(dt);
    smokey.vornMalen = (c) => this.zeichne(c);
    smokey.beiEreignis = (a) => this.ereignis(a);
    smokey.beiEnde = (n) => this.ende(n);
    smokey.beiWechsel = (n) => { this.brumm(30); this.verwandelt(n); };
    smokey.beiHaltung = () => this.sage('');
    const s = smokey.szene;
    s.addEventListener('pointerdown', (e) => this.runter(e));
    s.addEventListener('pointermove', (e) => this.bewegt(e));
    s.addEventListener('pointerup', (e) => this.hoch(e, false));
    s.addEventListener('pointercancel', (e) => this.hoch(e, true));
    s.addEventListener('contextmenu', (e) => e.preventDefault());
    this.sichtWechsel = () => { if (document.hidden) { this.still(); this.seit = Date.now(); } else if (this.seit && Date.now() - this.seit > 12e5) this.beginne(); };
    document.addEventListener('visibilitychange', this.sichtWechsel);
    this.beginne();
  }
  /** Anfangsbild nach Stadium: beim Öffnen und nach einer längeren Pause */
  beginne() {
    // Ist seit dem letzten Mal ein Stadium dazugekommen, zeigt sich Smokey erst im alten Aussehen
    if (this.gesten.an) this.gesten.weg(); this.schau.weg(); const neu = this.stadium(), alt = Math.min(neu, this.vorher()); this.wandel = alt < neu ? { zu: neu, ab: this.zeit + 1.1 } : null;
    const laune = LAUNEN[alt - 1][0], raucht = LAUNEN[neu - 1][1] && !this.wandel; this.f.zusatz = this.russ(); this.f.kleide(alt, true); this.f.ball = null; this.f.zeige(laune, 'sitzt', true); this.sperre = this.zeit - 9; this.danach = false;
    this.loslassen(); clearTimeout(this.uhr); Object.assign(this.zuender, { art: 'ruht', ...HEIM, vx: 0, vy: 0, w: 0, flamme: 0, t: 0, halt: 0, verbraucht: false }); this.rauch = []; this.linien = null;
    Object.assign(this.kippe, { art: raucht ? 'maul' : 'weg', t: 0, laenge: 1, glut: 0, an: false, gr: 1, w: .3, dw: 0, steckt: false }); this.f.halt = raucht ? 1 : 0; this.nach = 1;
  }

  /** Den Aufstieg noch einmal zeigen */
  nochmal() { const n = this.neues; this.schau.weg(); this.sage(''); this.f.kleide(n - 1, true); this.f.zeige(LAUNEN[n - 2][0], 'sitzt', true); this.schau.beginne(n); this.f.verwandle(n); }

  /** Alles loslassen (App im Hintergrund, anderer Reiter) */
  still() { this.loslassen(); clearTimeout(this.uhr); this.gesten.unterbrich(); }
  laune() { return LAUNEN[this.stadium() - 1]; }
  weg() { this.still(); document.removeEventListener('visibilitychange', this.sichtWechsel); }
  /** Bildpunkte je Bildschirmpunkt */
  get k() { const r = this.f.szene.getBoundingClientRect(); return this.f.szene.width / r.width / this.f.s; }
  /** Zufällig, aber nie dasselbe zweimal nacheinander */
  waehle(name, liste) { let i = Math.floor(Math.random() * liste.length); if (i === this.zuletzt[name]) i = (i + 1 + Math.floor(Math.random() * (liste.length - 1))) % liste.length; this.zuletzt[name] = i; return liste[i]; }
  spruch(art) { return this.waehle(art, SPRUECHE[art]); }
  spaeter(sek, text) { clearTimeout(this.uhr); this.uhr = setTimeout(() => this.sage(text), sek * 1000); }
  /** Smokey ist gerade am Rauchen, Husten oder Würgen */
  get leidet() { return ['ziehen', 'hustenGrimm', 'hustenKopfschuetteln', 'hustenKnaeuel', 'wuergen'].includes(this.f.tun?.name); }
  get frei() { return this.kippe.art === 'weg' || this.kippe.art === 'flug'; }

  // ---------- Finger ----------
  aufKippe(x, y, nah) {
    const k = this.kippe; if (k.an || !['maul', 'zurueck'].includes(k.art) || this.zuender.art === 'auto') return false;
    const c = Math.cos(k.w), s = Math.sin(k.w), l = klemm((x - k.x) * c + (y - k.y) * s, 0, LANG * k.laenge);
    return Math.hypot(x - k.x - c * l, y - k.y - s * l) < nah;
  }
  aufZuender(x, y, rand) { const z = this.zuender; return z.art !== 'auto' && Math.abs(x - z.x) < 28 + rand && y > z.y - 150 - rand * .5 && y < z.y + rand; }
  aufSchachtel(x, y, rand) { return x > 34 - rand && x < FACH.x + rand && y > 1206 - rand && y < 1290 + rand; }
  aufBall(x, y, rand) { const b = this.f.ball; return !!b && !b.frei && Math.hypot(x - b.x, y - b.y) < b.r + rand; }
  aufSmokey(x, y) { const { x: kx, y: ky } = this.f.K, sitzt = this.f.haltung === 'sitzt'; return ((x - 530 - kx) / 270) ** 2 + ((y - 660 - ky) / 190) ** 2 < 1 || (x > (sitzt ? 300 : 190) && x < 730 && y > (sitzt ? 800 : 960) && y < 1245); }

  runter(e) {
    if (!e.isPrimary || this.zug || this.schau.an || (this.gesten.an && !e.gezeigt)) return;
    this.beruehrt = true;
    const [x, y] = this.f.inBild(e.clientX, e.clientY), k = this.k;
    const zug = this.zug = { id: e.pointerId, x, y, sx: x, sy: y, spur: [[e.timeStamp, x, y]], was: 'nichts', weg: 0 };
    if (this.aufKippe(x, y, 26 * k)) {
      const q = this.kippe, c = Math.cos(q.w), s = Math.sin(q.w), dx = x - q.x, dy = y - q.y;
      zug.was = 'kippe'; zug.gx = dx * c + dy * s; zug.gy = -dx * s + dy * c; Object.assign(q, { art: 'hand', dw: 0, ox: 0, oy: 0 }); this.brumm(8);
    } else if (this.aufZuender(x, y, 14 * k)) {
      const z = this.zuender; zug.was = 'zuender'; zug.gx = x - z.x; zug.gy = y - z.y; z.art = 'hand'; z.t = 0; z.halt = 0; this.brumm(8);
    } else if (this.aufBall(x, y, 12 * k)) zug.was = 'ball';
    else if (this.aufSchachtel(x, y, 14 * k)) this.greifeSchachtel(zug, x, y);
    else if (this.aufSmokey(x, y)) zug.was = 'fell';
    try { this.f.szene.setPointerCapture(e.pointerId); } catch { /* Finger schon weg */ }
    this.f.schaue(e.clientX, e.clientY);
  }
  greifeSchachtel(zug) {
    this.ruck = 0; this.brumm(8);
    if (!this.frei || this.leidet) { if (!this.leidet && !this.kippe.an) this.sage(this.spruch('eine')); return; }
    zug.was = 'schachtel'; zug.gx = 12; zug.gy = 0; this.zieheHeraus('hand');
    if (this.f.mimik === 'schlaf' && !this.f.tun) this.f.spiele('blinzler');
  }
  /** Zigarette in der Schachtel in Bewegung setzen */
  zieheHeraus(art) { Object.assign(this.kippe, { art, t: 0, x: FACH.x, y: FACH.y, w: -Math.PI, dw: 0, vx: 0, vy: 0, laenge: 1, glut: 0, an: false, gr: 1, ox: 0, oy: 0, steckt: true, spuck: false }); this.nach = 0; this.zuender.verbraucht = false; }

  bewegt(e) {
    const g = this.zug;
    if (!g || g.id !== e.pointerId) { if (!g && e.pointerType === 'mouse' && !this.gesten.an) this.f.schaue(e.clientX, e.clientY); return; }
    const [x, y] = this.f.inBild(e.clientX, e.clientY); g.weg += Math.hypot(x - g.x, y - g.y);
    if (g.was === 'fell') { const d = Math.hypot(x - g.x, y - g.y); if (d > 0 && this.aufSmokey(x, y)) { g.reibt = this.zeit; this.f.streichX = klemm((x - 530 - this.f.K.x) / 240, -1, 1); } }
    g.x = x; g.y = y; g.spur.push([e.timeStamp, x, y]); if (g.spur.length > 12) g.spur.shift();
    this.f.schaue(e.clientX, e.clientY); this.folgen();
  }

  /** Ding klebt genau am Finger: ohne Feder, ohne Verzögerung */
  folgen() {
    const g = this.zug; if (!g) return; const q = this.kippe;
    if (q.art === 'hand' && q.steckt) {
      // Erst ein Stück aus der Schachtel ziehen, dann löst sich die Zigarette und folgt dem Finger
      q.x = FACH.x + klemm(g.x - g.sx, 0, 46); q.y = FACH.y;
      if (Math.hypot(g.x - g.sx, g.y - g.sy) > 34) { q.steckt = false; const [zx, zy] = this.amFinger(); q.ox = q.x - zx; q.oy = q.y - zy; this.brumm(10); }
    } else if (q.art === 'hand') { const [zx, zy] = this.amFinger(); q.x = zx + q.ox; q.y = zy + q.oy; }
    if (g.was === 'zuender') { this.zuender.x = g.x - g.gx; this.zuender.y = g.y - g.gy; }
  }
  amFinger() { const g = this.zug, q = this.kippe, c = Math.cos(q.w), s = Math.sin(q.w); return [g.x - g.gx * c + g.gy * s, g.y - g.gx * s - g.gy * c]; }
  /** Tempo der letzten 45 Millisekunden, null wenn der Finger vorher ruhte */
  tempo(jetzt) {
    const s = this.zug.spur, l = s.at(-1); if (jetzt - l[0] > 50 || s.length < 2) return [0, 0];
    let a = s.at(-2); for (const p of s) if (l[0] - p[0] <= 45 && p !== l) { a = p; break; }
    const dt = Math.max(l[0] - a[0], 8) / 1000; return [(l[1] - a[1]) / dt, (l[2] - a[2]) / dt];
  }

  hoch(e, abbruch) {
    const g = this.zug; if (!g || g.id !== e.pointerId) return;
    const [vx, vy] = abbruch ? [0, 0] : this.tempo(e.timeStamp), k = this.k, v = Math.hypot(vx, vy) / k, q = this.kippe, f = this.f;
    if (g.was === 'kippe') {
      const dx = g.x - g.sx, dy = g.y - g.sy, weg = Math.hypot(dx, dy) / k, heim = vx * dx + vy * dy < 0 && v > 200;
      if (!abbruch && !heim && (v > 420 || weg > 105)) this.schnipsen(vx, vy, g.gx - LANG / 2);
      else { q.art = 'zurueck'; q.vx = vx; q.vy = vy; }
    }
    if (g.was === 'schachtel') {
      // Zählt, wo die Zigarette landen würde: Maul oder zurück in die Schachtel
      const [mx, my] = f.maul(), lx = q.x + vx * .12, ly = q.y + vy * .12, trifft = !abbruch && !q.steckt && (((lx - mx) / 210) ** 2 + ((ly - my) / 175) ** 2 < 1 || ((q.x - mx) / 210) ** 2 + ((q.y - my) / 175) ** 2 < 1);
      q.vx = vx; q.vy = vy; if (trifft) this.insMaul('zurueck'); else q.art = 'heim';
    }
    if (g.was === 'zuender') { const z = this.zuender; z.art = 'zurueck'; z.vx = vx; z.vy = vy; }
    if (g.was === 'ball' && !abbruch) { const tipp = v < 200, a = klemm(v, 700, 2200) / Math.max(v, 1); f.kicke(tipp ? 760 * k : vx * a, tipp ? -520 * k : Math.min(vy * a, -260 * k)); this.brumm(14); this.sage(this.spruch('knaeuel')); }
    if (g.was === 'fell' && !f.tun && !abbruch) {
      if (this.gestreichelt > 1.1) this.sage(this.spruch({ schlaf: 'schlaf', weinend: 'trost', boese: 'trost', starrt: 'trost' }[f.mimik] ?? 'streicheln'));
      else if (g.weg < 14 * k && !f.klein) { f.spiele(f.mimik === 'schlaf' ? 'blinzler' : 'stups'); this.brumm(8); }
    }
    this.gestreichelt = 0; this.zug = null;
  }
  loslassen() { if (this.zug) this.hoch({ pointerId: this.zug.id, timeStamp: 0 }, true); }

  // ---------- Handlungen ----------
  /** Zigarette kommt ins Maul: Smokey setzt sich auf und schaut wenig begeistert */
  insMaul(art) {
    const q = this.kippe, [laune, raucht] = LAUNEN[this.stadium() - 1]; q.art = art; q.t = 0; clearTimeout(this.uhr);
    this.f.zeige(raucht ? laune : 'skeptisch', 'sitzt'); if (!this.danach) this.spaeter(.5, this.spruch('wieder'));
  }
  schnipsen(vx, vy, hebel = 40) {
    const q = this.kippe, k = this.k, v = Math.hypot(vx, vy), schnell = v / k > 420;
    if (schnell) { const m = Math.max(v, 1000 * k) / v; vx *= m; vy *= m; }
    Object.assign(q, { art: 'flug', t: 0, vx, vy, zieht: schnell ? 750 : 2600, vw: klemm((vx * -.4 + hebel * vy * .02) / 90, -16, 16) || 7, spuck: false, steckt: false });
    if (Math.abs(q.vw) < 5) q.vw = 6 * (Math.sign(vx) || 1);
    this.linien = { t: 0, x: q.x + Math.cos(q.w) * LANG / 2, y: q.y + Math.sin(q.w) * LANG / 2, w: Math.atan2(vy, vx), an: schnell };
    this.brumm(18); this.sperre = this.zeit; this.melde('widerstanden');
    const [ablauf, spruch, wann] = this.gesten.an ? WEGGESCHNIPST[0] : this.waehle('weg', this.stadium() === 5 ? [...WEGGESCHNIPST, MUSKELN] : WEGGESCHNIPST); if (this.f.ball) this.f.kicke(900, -500); this.sage(''); this.f.spiele(ablauf); this.spaeter(wann, this.spruch(spruch));
  }
  anzuenden() {
    const q = this.kippe, z = this.zuender; q.an = true; q.glut = 1; z.halt = 0; this.sperre = this.zeit; this.brumm(22);
    if (z.art === 'auto') { z.art = 'zurueck'; z.vx = z.vy = 0; } z.verbraucht = true;
    this.melde('geraucht'); clearTimeout(this.uhr); this.sage(''); if (this.f.ball) this.f.kicke(900, -500); this.f.spiele('ziehen');
  }

  /** Knöpfe: dieselben Handlungen ohne Geste */
  knopf(art) {
    this.beruehrt = true;
    if (this.schau.an || this.gesten.an || this.zeit - this.sperre < 1 || this.zuender.art === 'auto' || this.danach) return false; // Schutz vor Doppeltippen
    this.loslassen(); clearTimeout(this.uhr); const q = this.kippe, k = this.k, bereit = !q.an && ['maul', 'zurueck'].includes(q.art);
    if (art === 'widerstanden') { if (!bereit) { this.zieheHeraus('hand'); q.x += 60; q.steckt = false; this.ruck = 0; } this.schnipsen(bereit ? 1150 * k : 620 * k, bereit ? -620 * k : -1150 * k); }
    else if (bereit) this.zuenderKommt();
    else { this.danach = true; this.ruck = 0; this.zieheHeraus('springt'); this.sage(''); this.insMaul('springt'); }
    return true;
  }
  zuenderKommt() { Object.assign(this.zuender, { art: 'auto', t: 0, vonX: this.zuender.x, vonY: this.zuender.y, verbraucht: false }); this.danach = false; this.f.tun = null; }

  ereignis(art) {
    const n = this.f.tun?.name;
    if (n?.startsWith('husten') && art === 'staub') {
      this.brumm(26);
      const q = this.kippe; if (q.an && q.art === 'maul') Object.assign(q, { art: 'flug', t: 0, vx: 520, vy: -420, vw: 11, zieht: 2300, spuck: true });
    }
    if (art === 'knaeuel') this.brumm(40);
  }
  ende(n) {
    if (n.startsWith('verwandeln')) { const a = { 2: 'lachen', 5: 'muskelpose' }[this.neues]; if (a) this.f.spiele(a); }
    if (n === 'ziehen') { this.f.spiele(!this.gesten.an && this.knaeuelDran() ? 'hustenKnaeuel' : 'hustenKopfschuetteln'); }
    if (n === 'hustenKopfschuetteln') this.sage(this.spruch('starrt'));
    if (n === 'hustenKnaeuel') this.f.spiele('wuergen');
    if (n === 'wuergen') this.sage(this.spruch('weinend'));
  }

  // ---------- Zeit ----------
  spitze() { const q = this.kippe, l = LANG * q.laenge; return [q.x + Math.cos(q.w) * l, q.y + Math.sin(q.w) * l]; }
  maulLage() { const f = this.f, [x, y] = f.lippe(.5, DICK / 2 + 1); return [x, y, .3 + f.P.kopfDreh * 1.1]; }
  imMaul(dt) {
    const q = this.kippe, [x, y, w] = this.maulLage(); q.x = x; q.y = y;
    // wippt träge nach, wenn sich der Kopf bewegt
    q.dw += (-(q.w - w) * 240 - q.dw * 14 - (this.f.folge.traegV || 0) * .012) * dt; q.w = klemm(q.w + q.dw * dt, w - .5, w + .5);
  }

  schritt(dt) {
    this.zeit += dt; if (this.wandel && this.zeit > this.wandel.ab && !this.f.tun && !this.zug && this.zuender.art === 'ruht' && this.frei) { const n = this.wandel.zu; this.wandel = null; clearTimeout(this.uhr); this.sage(''); this.neues = n; this.schau.beginne(n); this.f.verwandle(n); }
    this.schau.schritt(dt); this.gesten.schritt(dt);
    const f = this.f, q = this.kippe, z = this.zuender, g = this.zug, P = f.P; q.t += dt; z.t += dt;
    const sicht = [-f.ox / f.s, -f.oy / f.s, (f.szene.width - f.ox) / f.s, (f.szene.height - f.oy) / f.s];

    // Mund: hält die Kippe leicht geöffnet, bleibt beim Herausziehen kurz offen und schnappt beim Schnipsen zu
    const nah = q.art === 'hand' && g?.was === 'schachtel' && !q.steckt ? klemm(1 - (Math.hypot(q.x - f.maul()[0], q.y - f.maul()[1]) - 90) / 220) : 0;
    const auf = g?.was === 'schachtel' ? nah * 1.1 : { maul: 1, zurueck: 1.1, hand: .8, springt: klemm(q.t * 3) * 1.1 }[q.art] ?? 0;
    this.mv = (this.mv || 0) + ((auf - f.halt) * 900 - (this.mv || 0) * (auf ? 46 : 34)) * dt; f.halt = klemm(f.halt + this.mv * dt, -.06, 1.15);

    // Streicheln
    const reibt = g?.was === 'fell' && this.zeit - (g.reibt ?? -9) < .55 && g.weg > 40; f.streichel = reibt ? 1 : 0;
    if (reibt && !f.tun) this.gestreichelt += dt;
    if (reibt && this.zeit - (this.vib || 0) > .5) { this.vib = this.zeit; this.brumm(12); }

    // Kippe
    if (q.art === 'maul') this.imMaul(dt);
    if (q.art === 'hand' && g && q.steckt) this.folgen();
    else if (q.art === 'hand' && g) {
      q.ox *= Math.exp(-dt * 16); q.oy *= Math.exp(-dt * 16);
      const vx = klemm((g.x - (g.lx ?? g.x)) / Math.max(dt, .004), -3000, 3000); g.lx = g.x; // Pendeln um den Finger
      const ziel = .3 + klemm(vx * .00022, -.45, .45); q.dw += ((ziel - q.w) * 190 - q.dw * 20) * dt; q.w += q.dw * dt; this.folgen();
    }
    if (q.art === 'zurueck') {
      const [mx, my, mw] = this.maulLage(), n = 4; // Feder, übernimmt das Tempo des Fingers
      for (let i = 0; i < n; i++) { const h = dt / n; q.vx += ((mx - q.x) * 420 - q.vx * 32) * h; q.vy += ((my - q.y) * 420 - q.vy * 32) * h; q.x += q.vx * h; q.y += q.vy * h; q.w += (mw - q.w) * Math.min(1, 14 * h); }
      if (Math.hypot(mx - q.x, my - q.y) < 2.5 && Math.hypot(q.vx, q.vy) < 60) { q.art = 'maul'; q.dw = 1.2; }
    }
    if (q.art === 'springt') { // von selbst aus der Schachtel ins Maul
      const u = weich(klemm(q.t / .62)), [mx, my, mw] = this.maulLage(); q.x = mix(FACH.x, mx, u); q.y = mix(FACH.y, my, u) - Math.sin(u * Math.PI) * 130; q.w = mix(-Math.PI, mw, u); if (q.t > .1) q.steckt = false;
      if (q.t > .62) { q.art = 'maul'; q.dw = 1.2; if (this.danach) this.zuenderKommt(); }
    }
    if (q.art === 'heim') { // zurück in die Schachtel
      for (let i = 0; i < 4; i++) { const h = dt / 4; q.vx += ((FACH.x + 30 - q.x) * 300 - q.vx * 30) * h; q.vy += ((FACH.y - q.y) * 300 - q.vy * 30) * h; q.x += q.vx * h; q.y += q.vy * h; q.w += (-Math.PI - q.w) * Math.min(1, 13 * h); }
      if (q.steckt || (Math.hypot(FACH.x + 30 - q.x, FACH.y - q.y) < 14 && q.w < -2.9)) { q.art = 'weg'; this.nach = 1; this.ruck = 0; }
    }
    if (q.art === 'flug') {
      q.vy += q.zieht * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.w += q.vw * dt * (f.ruhig ? .3 : 1); if (!q.spuck) q.gr = Math.max(.5, 1 - q.t * .55);
      if (!q.spuck) f.blicke(q.x, q.y, .25);
      const r = 230; if (q.x < sicht[0] - r || q.x > sicht[2] + r || q.y < sicht[1] - r || q.y > sicht[3] + r || q.t > 3) { q.art = 'weg'; q.t = 0; }
    }
    if (['maul', 'zurueck', 'flug'].includes(q.art) || (q.art === 'weg' && q.t > .3)) this.nach = Math.min(1, this.nach + dt * 2.6); this.ruck += dt; // nächste rutscht in der Schachtel nach

    const drin = q.art === 'maul' || (q.art === 'hand' && g?.was === 'kippe') || q.art === 'zurueck'; if (drin !== this.warDrin) this.beiMaul(this.warDrin = drin);

    // Feuerzeug
    const [tx, ty] = this.spitze(), bereit = !q.an && q.art === 'maul';
    if (z.art === 'auto') {
      const t = weich(klemm(z.t / .55)); z.x = mix(z.vonX, tx + 4, t); z.y = mix(z.vonY, ty + FLAMME, t) - Math.sin(t * Math.PI) * 60;
    }
    if (z.art === 'zurueck') {
      for (let i = 0; i < 4; i++) { const h = dt / 4; z.vx += ((HEIM.x - z.x) * 230 - z.vx * 27) * h; z.vy += ((HEIM.y - z.y) * 230 - z.vy * 27) * h; z.x += z.vx * h; z.y = Math.min(HEIM.y + 40, z.y + z.vy * h); }
      if (Math.hypot(HEIM.x - z.x, HEIM.y - z.y) < 1.5 && Math.hypot(z.vx, z.vy) < 40) { Object.assign(z, HEIM, { art: 'ruht' }); }
    }
    const brennt = (z.art === 'hand' || z.art === 'auto') && z.t > .13 && !z.verbraucht;
    const zvx = (z.x - (z.ax ?? z.x)) / Math.max(dt, .004); z.ax = z.x; z.schraeg = mix(z.schraeg || 0, klemm(-zvx * .0007, -.8, .8), Math.min(1, dt * 14));
    z.flamme = mix(z.flamme, brennt ? 1 : 0, Math.min(1, dt * (brennt ? 16 : 22)));
    const abstand = Math.hypot(z.x - tx, z.y - FLAMME - ty);
    if (brennt && bereit) {
      const nah = klemm(1 - (abstand - 60) / 260); // Smokey ahnt, was kommt
      P.ohrL += nah * .22; P.ohrR += nah * .22; P.lid = Math.max(P.lid, nah * .22);
      z.halt = abstand < 62 ? z.halt + dt : Math.max(0, z.halt - dt * 2); q.glut = klemm(z.halt / .34);
      if (z.halt >= .34) this.anzuenden();
    } else if (!q.an) q.glut = Math.max(0, q.glut - dt * 4);
    if (z.art === 'ruht' || z.art === 'zurueck') z.verbraucht = q.an;

    // Ziehen und Ausatmen
    const t = f.tun?.name === 'ziehen' ? f.tun.t : -1;
    if (t >= 0) {
      // Die ganze Zigarette in einem Zug: Glut frisst sich bis zum Filter
      if (t > .2) q.laenge = mix(1, .37, weich(klemm((t - .2) / 2.15)));
      q.glut = Math.min(2.2, 1 + .9 * klemm((t - .1) / .4) * klemm((2.45 - t) / .3) + Math.sin(this.zeit * 37) * .1);
      if (t < 2.3 && t > .3 && Math.random() < dt * 16) f.staub(...this.spitze(), 40);
      const pust = t > 2.52 ? Math.exp((2.52 - t) / .6) : 0; // dicke Wolke beim Auspusten
      if (pust > .16 && t < 3.6) { const [mx, my] = f.maul(), m = pust * (f.ruhig ? 1 : 2.8), n = Math.random() < m % 1 ? 1 : 0; for (let i = Math.floor(m) + n; i > 0; i--) this.qualm(mx - 22, my + 8, -(200 + 460 * pust) * (.7 + Math.random() * .6), 10 + Math.random() * 90, 17, 2.1, .52); }
    }
    if (q.an && q.art !== 'weg' && (this.rauchT += dt) > (f.ruhig ? .3 : .085)) { this.rauchT = 0; this.qualm(tx, ty - 6, Math.random() * 16 - 8, -95, 7, 2.1, .42); }
    for (const p of this.rauch) { p.t += dt; const b = Math.exp(-dt * 1.7); p.vx = p.vx * b + Math.sin(this.zeit * 2 + p.s) * 22 * dt; p.vy = mix(-78, p.vy, b); p.x += (p.vx + Math.sin(p.t * 3 + p.s) * 11) * dt; p.y += p.vy * dt; }
    this.rauch = this.rauch.filter((p) => p.t < p.d);
    if (this.linien) { this.linien.t += dt; if (this.linien.t > .22) this.linien = null; }

    // Kleiner Wink, solange noch nichts angefasst wurde
    this.wink = 0;
    if (!this.beruehrt && !this.schau.an && !this.gesten.an && !f.ruhig && (q.art === 'maul' || q.art === 'weg')) { const w = (this.zeit - 2.5) % 5; if (this.zeit > 2.5 && w < .7) this.wink = Math.sin(w / .7 * Math.PI) * Math.sin(w * 26); }
  }
  qualm(x, y, vx, vy, r, d, deck) { if (this.rauch.length < 120) this.rauch.push({ x, y, vx, vy, r: r * (.8 + Math.random() * .5), d: d * (.8 + Math.random() * .4), t: 0, s: Math.random() * 6, deck }); }

  // ---------- Zeichnen ----------
  maleWolke() {
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(240,236,232,.9)'); g.addColorStop(.5, 'rgba(236,232,228,.42)'); g.addColorStop(1, 'rgba(236,232,228,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  }
  zeichne(c) {
    c.lineJoin = c.lineCap = 'round';
    this.maleSchachtel(c); this.maleZuender(c); this.maleKippe(c); if (this.schau.an) this.schau.verdunkle(c);
    for (const p of this.rauch) { const t = p.t / p.d, r = p.r * (1 + t * 4.2) * 1.5; c.globalAlpha = p.deck * Math.min(1, t * 9) * (1 - t) ** 1.3; c.drawImage(this.wolke, p.x - r, p.y - r, r * 2, r * 2); }
    c.globalAlpha = 1;
    this.gesten.zeichne(c); const l = this.linien;
    if (l?.an) { const t = l.t / .22; c.save(); c.translate(l.x, l.y); c.rotate(l.w + Math.PI); c.strokeStyle = `rgba(251,243,230,${1 - t})`; c.lineWidth = 7 * (1 - t) + 1; for (const a of [-.5, 0, .5]) { c.beginPath(); c.moveTo(Math.cos(a) * (40 + 50 * t), Math.sin(a) * (40 + 50 * t)); c.lineTo(Math.cos(a) * (70 + 90 * t), Math.sin(a) * (70 + 90 * t)); c.stroke(); } c.restore(); }
  }

  maleKippe(c) {
    const q = this.kippe; if (q.art === 'weg') return;
    const L = LANG * q.laenge, h = DICK / 2, F = 54;
    const drin = q.art === 'maul'; c.save(); if (q.steckt) { c.beginPath(); c.rect(RAND, 900, 900, 600); c.clip(); }
    // Oberlippe liegt vor dem Filter: alles darüber wird ausgespart
    let kante = null;
    if (drin) {
      kante = []; for (let i = 0; i <= 10; i++) kante.push(this.f.lippe(i / 10));
      const aus = new Path2D(); aus.rect(-3000, -3000, 9000, 9000); kante.forEach(([x, y], i) => (i ? aus.lineTo(x, y) : aus.moveTo(x, y)));
      const [ex, ey] = kante[10], [ax, ay] = kante[0]; aus.lineTo(ex, ey - 60); aus.lineTo(ax - 40, ay - 60); aus.lineTo(ax - 40, ay); aus.closePath(); c.clip(aus, 'evenodd');
    }
    c.translate(q.x, q.y); c.rotate(q.w + (q.art === 'maul' ? this.wink * .12 : 0)); c.scale(q.gr, q.gr);
    const form = () => { c.beginPath(); c.roundRect(-14, -h, L + 14, DICK, [7, 4, 4, 7]); };
    form(); c.strokeStyle = TINTE; c.lineWidth = 9; c.stroke(); c.save(); form(); c.clip();
    c.fillStyle = '#efe7da'; c.fillRect(-14, -h, L + 14, DICK);
    c.fillStyle = '#c98a4b'; c.fillRect(-14, -h, F + 14, DICK); c.fillStyle = '#a56a34'; for (const [x, y] of [[8, -5], [20, 3], [31, -6], [42, 1], [14, 7]]) c.fillRect(x, y, 4, 3);
    c.fillStyle = '#8d5a2c'; c.fillRect(F - 3, -h, 4, DICK);
    c.fillStyle = 'rgba(60,40,30,.22)'; c.fillRect(-4, h - 8, L + 4, 8); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-4, -h + 3, L + 4, 4);
    if (q.an) { c.fillStyle = '#6d645d'; c.fillRect(L - 17, -h, 17, DICK); c.fillStyle = '#3a302b'; c.fillRect(L - 20, -h, 4, DICK); } else { c.fillStyle = '#7a5230'; c.fillRect(L - 6, -h, 6, DICK); }
    if (drin) { const g = c.createLinearGradient(-14, 0, 16, 0); g.addColorStop(0, 'rgba(20,6,7,.95)'); g.addColorStop(1, 'rgba(20,6,7,0)'); c.fillStyle = g; c.fillRect(-14, -h, 32, DICK); }
    if (q.glut > 0) { c.globalAlpha = klemm(q.glut); c.fillStyle = q.glut > 1.4 ? '#ffb24a' : '#f0702c'; c.fillRect(L - 11, -h, 11, DICK); c.globalAlpha = 1; }
    c.restore();
    if (q.glut > 0) { const r = 34 + 24 * q.glut, g = c.createRadialGradient(L - 4, 0, 2, L - 4, 0, r); g.addColorStop(0, `rgba(255,150,60,${.55 * klemm(q.glut)})`); g.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g; c.fillRect(L - 4 - r, -r, r * 2, r * 2); }
    c.restore();
    if (kante) { c.strokeStyle = TINTE; c.lineWidth = 6; c.beginPath(); kante.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
  }

  /** Liegende Schachtel: Deckel offen, drei Zigaretten schauen heraus */
  maleSchachtel(c) {
    const q = this.kippe, weg = q.art === 'weg', r = this.ruck < .4 ? Math.sin(this.ruck * 34) * (1 - this.ruck / .4) * 4 : 0, wink = weg ? this.wink * 5 : 0;
    c.fillStyle = 'rgba(20,15,12,.5)'; c.beginPath(); c.ellipse(118, 1287, 92, 8, 0, 0, 7); c.fill();
    c.save(); c.translate(r + wink, 0); c.lineWidth = 8; c.strokeStyle = TINTE;
    const viereck = (farbe, ...p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); c.fillStyle = farbe; c.fill(); };
    viereck('#8f2d20', [176, 1216], [196, 1186], [214, 1192], [194, 1222]);                       // aufgeklappter Deckel
    viereck('#1d1210', [168, 1242], [190, 1212], [190, 1254], [168, 1286]);                       // Öffnung
    const n = weich(klemm(this.nach));
    for (const [y, l] of [[1230, 58], [FACH.y, (FACH.x - 178) * n], [1267, 47]]) {
      if (l < 6) continue; const e = 178 + l, h = y === FACH.y ? 12.5 : 11.5, f = Math.max(178, e - 50);
      c.beginPath(); c.roundRect(178, y - h, l, h * 2, [0, 6, 6, 0]); c.stroke(); c.save(); c.clip(); c.fillStyle = '#efe7da'; c.fillRect(178, y - h, l, h * 2); c.fillStyle = '#c98a4b'; c.fillRect(f, y - h, 90, h * 2);
      if (f > 179) { c.fillStyle = '#8d5a2c'; c.fillRect(f - 2, y - h, 4, h * 2); } c.fillStyle = '#a56a34'; for (const [a, b] of [[-12, -5], [-24, 3], [-35, -3]]) c.fillRect(e + a, y + b, 4, 3);
      c.fillStyle = 'rgba(60,40,30,.24)'; c.fillRect(178, y + h - 8, l, 8); const g = c.createLinearGradient(178, 0, 204, 0); g.addColorStop(0, 'rgba(20,8,6,.8)'); g.addColorStop(1, 'rgba(20,8,6,0)'); c.fillStyle = g; c.fillRect(178, y - h, 26, h * 2); c.restore();
    }
    viereck('#d9523d', [42, 1244], [66, 1212], [188, 1212], [168, 1244]);                          // Oberseite
    viereck('#c4412f', [42, 1244], [168, 1244], [168, 1286], [42, 1286]);                          // Vorderseite
    c.fillStyle = '#f3e6d3'; c.fillRect(46, 1256, 118, 20); c.fillStyle = 'rgba(60,8,4,.28)'; c.fillRect(46, 1277, 118, 6); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(46, 1247, 118, 4);
    c.strokeStyle = '#2a1c17'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(74, 1266); c.lineTo(126, 1266); for (const x of [86, 98, 110]) { c.moveTo(x, 1260); c.lineTo(x, 1272); } c.moveTo(134, 1260); c.lineTo(126, 1266); c.lineTo(134, 1272); c.stroke(); c.beginPath(); c.arc(71, 1266, 5.5, 0, 7); c.fillStyle = '#2a1c17'; c.fill(); // Gräte wie auf dem Feuerzeug
    c.restore();
  }

  maleZuender(c) {
    const z = this.zuender, hub = klemm((HEIM.y - z.y) / 260); c.fillStyle = `rgba(20,15,12,${.5 * (1 - hub)})`;
    if (Math.abs(z.x - HEIM.x) < 300) { c.beginPath(); c.ellipse(z.x, HEIM.y, 40 * (1 - hub * .4), 8, 0, 0, 7); c.fill(); }
    c.save(); c.translate(z.x, z.y - (z.art === 'ruht' ? Math.abs(this.wink) * 9 : 0));
    // Gehäuse, Rad und Kappe
    c.strokeStyle = TINTE; c.lineWidth = 9;
    c.beginPath(); c.roundRect(-27, -96, 54, 96, [6, 6, 11, 11]); c.stroke(); c.fillStyle = '#c4412f'; c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.26)'; c.fillRect(-20, -96, 8, 96); c.fillStyle = 'rgba(60,8,4,.3)'; c.fillRect(13, -96, 14, 96); c.restore();
    c.strokeStyle = '#f8ead8'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(0, -72); c.lineTo(0, -28); for (const [y, b] of [[-60, 11], [-49, 9], [-38, 6]]) { c.moveTo(-b, y); c.lineTo(b, y); } c.moveTo(-10, -17); c.lineTo(0, -28); c.lineTo(10, -17); c.stroke();
    c.beginPath(); c.arc(0, -76, 7, 0, 7); c.fillStyle = '#f8ead8'; c.fill();
    c.strokeStyle = TINTE; c.lineWidth = 9; c.beginPath(); c.roundRect(-23, -122, 34, 26, [5, 3, 0, 0]); c.stroke(); c.fillStyle = '#b9b4ad'; c.fill(); c.fillStyle = '#e4e0da'; c.fillRect(-18, -119, 7, 21);
    c.beginPath(); c.arc(17, -108, 11, 0, 7); c.lineWidth = 7; c.stroke(); c.fillStyle = '#77716b'; c.fill();
    if (z.flamme > .03) {
      const fl = z.flamme, a = this.zeit, zack = 1 + Math.sin(a * 31) * .05 + Math.sin(a * 47) * .04, hoehe = 66 * fl * zack; c.translate(-6, -124); c.rotate(z.schraeg + Math.sin(a * 13) * .03);
      const g = c.createRadialGradient(0, -26, 4, 0, -26, 100); g.addColorStop(0, `rgba(255,190,90,${.42 * fl})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(-100, -126, 200, 200);
      const zunge = (b, h, farbe) => { c.fillStyle = farbe; c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(-b * 1.5, -h * .12, -b, -h * .55, 0, -h); c.bezierCurveTo(b, -h * .55, b * 1.5, -h * .12, 0, 2); c.fill(); };
      zunge(16, hoehe, '#f0862c'); zunge(11, hoehe * .74, '#ffd15c'); zunge(6, hoehe * .4, '#fff6d8');
    }
    c.restore();
  }
}
