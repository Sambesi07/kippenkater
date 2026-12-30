// Der große Auftritt beim Aufstieg: Nacht, Lichtstrahlen, Blitz, Landung, Feuerwerk und Konfetti.
// Licht und Funken zeichnet die Grafikkarte hinter und vor Smokey, Konfetti und Steinchen liegen auf der vorderen Ebene.
// Zeiten in Sekunden, abgestimmt auf den Ablauf „verwandeln“. Orte in Bildpunkten des Originalbilds.
import { spur } from './smokey.js';

const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), zufall = (a, b) => a + Math.random() * (b - a);
const MX = 470, MY = 850, KNALL = 3.5, AUFSCHLAG = 4.85, TITEL = 5.15, SPRUCH = 6.1;
const ZOOM = [[0, 1], [3.3, 1.17], [KNALL, 1.23, 'i'], [3.8, 1.02, 'o'], [4.8, 1], [4.88, 1.07, 'o'], [5.4, 1, 'o'], [10, 1.03]];
const BEBEN = [[.7, 0], [3.3, 8, 'i'], [3.49, 12], [KNALL, 30], [4.2, 0, 'o'], [4.84, 0], [4.87, 28], [5.5, 0, 'o']];
const DUNKEL = [[0, 0], [1.1, .66], [3.4, .78], [3.65, .4, 'o'], [4.6, .58], [7, .56]];
const STRAHL = [[.7, 0], [3.3, .55, 'i'], [3.55, 1.3, 'o'], [4.8, .8], [4.9, 1.15], [6.6, .62]];
const SCHEIN = [[.3, 0], [3.3, .85, 'i'], [3.55, 1.25], [4.6, .72], [6, .66]];
const WEISS = [[2.55, 0], [3.15, 1], [3.7, 1], [4.05, 0]];
export const HUB = 58; // so weit rückt das Bild für den Titel nach oben
const HEBEN = [[4.9, 0], [5.9, -HUB]];
const BLITZ = [[3.36, 0], [KNALL, 1, 'i'], [3.6, 1], [4.3, 0, 'o']];
// Lichtfarbe und Konfetti je Stadium
const TON = { 2: [1, .66, .3], 3: [.5, .8, 1], 4: [.45, .95, .62], 5: [1, .8, .32] };
const BUNT = [[1, .8, .3], [1, .42, .36], [.45, .78, 1], [.5, .95, .62], [.8, .58, 1]];
const css = ([r, g, b]) => `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`;
// Pfotenabdruck als Punktwolke, füllt sich beim Aufblühen des Feuerwerks
const PFOTE = [[0, .34, .44, .34, 26], [-.62, -.12, .17, .23, 10], [-.24, -.52, .18, .25, 10], [.24, -.52, .18, .25, 10], [.62, -.12, .17, .23, 10]].flatMap(([x, y, a, b, n]) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * a, y + Math.sin(i / n * 6.283) * b]));

const LICHT_V = `#version 300 es
uniform vec4 sicht; out vec2 ort;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; ort=(p-sicht.zw)/sicht.xy; gl_Position=vec4(p,0.,1.); }`;
const LICHT_F = `#version 300 es
precision highp float; in vec2 ort; uniform vec2 mitte; uniform float zeit, dunkel, strahl, schein; uniform vec4 ring; uniform vec3 ton; out vec4 f;
void main(){ vec2 v=ort-mitte; float r=length(v), a=atan(v.y,v.x);
  float s=pow(.5+.5*sin(a*11.+zeit*.55),3.)*.75+pow(.5+.5*sin(a*7.-zeit*.38+1.),4.)*.65;
  float mauer=1.-.82*smoothstep(1130.,1240.,ort.y);
  float l=strahl*s*exp(-r/820.)*smoothstep(40.,280.,r)*mauer+schein*exp(-r*r/150000.)*(.3+.7*mauer);
  float w=exp(-pow((r-ring.x)/48.,2.))*ring.y, b=length((ort-vec2(mitte.x,1256.))*vec2(1.,4.4));
  w+=exp(-pow((b-ring.z)/52.,2.))*ring.w;
  f=vec4(vec3(.03,.045,.13)*dunkel+ton*l+mix(ton,vec3(1.),.55)*w, dunkel); }`;
const FUNKE_V = `#version 300 es
in vec2 p; in float g; in vec4 k; uniform vec4 sicht; uniform float s; out vec4 farbe;
void main(){ farbe=k; gl_Position=vec4(p.x*sicht.x+sicht.z, p.y*sicht.y+sicht.w, 0., 1.); gl_PointSize=max(1.5,g*s); }`;
const FUNKE_F = `#version 300 es
precision mediump float; in vec4 farbe; out vec4 f;
void main(){ float d=length(gl_PointCoord-.5)*2., a=max(0.,1.-d); a=a*a*farbe.a; f=vec4(mix(farbe.rgb,vec3(1.),a*a*.8)*a*1.6, 0.); }`;
const MAX = 2600;

export class Schau {
  constructor(smokey, { sage, brumm, melde, spruch, hopse }) { Object.assign(this, { f: smokey, sage, brumm, melde, spruch, hopse, an: false, t: 0, raus: 1, funken: [], konfetti: [], steine: [], daten: new Float32Array(MAX * 7) }); }

  beginne(n) {
    const ruhig = this.f.ruhig; Object.assign(this, { an: true, n, t: 0, raus: 1, geht: false, zeit: 0, saug: 0, rakete: 5.1, funken: [], konfetti: [], ruhig, erledigt: 0, titel: false });
    this.steine = ruhig ? [] : Array.from({ length: 16 }, () => ({ x: zufall(90, 860), y: zufall(1246, 1286), y0: 0, r: zufall(5, 14), w: zufall(0, 6), dw: zufall(-2, 2), vx: 0, vy: 0, ab: zufall(1, 2.5), e: Array.from({ length: 6 }, () => zufall(.7, 1.1)) }));
    this.f.auftritt = this; this.melde({ n, titel: false });
    // [Zeit, Handlung, auch beim Überspringen]
    this.plan = ruhig ? [[1.3, () => this.zeigeTitel(), 1], [1.9, () => this.sage(this.spruch(), true), 1]] : [
      ...[1, 1.6, 2.1, 2.5, 2.8, 3, 3.2].map((t, i) => [t, () => this.brumm(12 + i * 5)]),
      [KNALL, () => this.knall()], [AUFSCHLAG, () => this.aufschlag(), 1], [TITEL, () => this.zeigeTitel(), 1],
      [5.75, () => { this.f.blitz = 420; }], [SPRUCH, () => this.sage(this.spruch(), true), 1],
    ];
  }
  zeigeTitel() { this.titel = true; this.melde({ n: this.n, titel: true }); }
  ueberspringe() {
    if (!this.an || this.titel) return; const f = this.f; f.vollziehe();
    if (f.tun && !this.ruhig) { f.tun.t = AUFSCHLAG - .05; f.tun.i = f.tun.ereignisse.filter(([t]) => t < AUFSCHLAG).length; }
    this.t = this.ruhig ? 1.3 : AUFSCHLAG - .02; this.plan = this.plan.filter(([t, , immer]) => immer || t > this.t); this.steine = [];
  }
  /** Knopf „Weiter“: Nacht und Licht verziehen sich */
  weiter() { if (!this.an || this.geht) return; this.geht = true; this.sage(''); this.melde(null); }
  /** Sofort weg, ohne Ausklang */
  weg() { if (!this.an) return; this.an = false; this.f.auftritt = null; this.melde(null); }

  // ---------- Höhepunkte ----------
  knall() {
    this.brumm(90);
    for (let i = 0; i < 170; i++) { const w = zufall(0, 6.283), v = zufall(500, 2300); this.funke({ x: MX + Math.cos(w) * 120, y: MY - 180 + Math.sin(w) * 150, vx: Math.cos(w) * v, vy: Math.sin(w) * v, k: 2.6, g: 260, d: zufall(.7, 1.7), gr: zufall(16, 44), c: i % 3 ? TON[this.n] : BUNT[i % 5], vorn: i % 2 === 0 }); }
    for (const s of this.steine) { const w = Math.atan2(s.y - MY, s.x - MX); s.frei = true; s.vx = Math.cos(w) * zufall(700, 1300); s.vy = Math.sin(w) * 600 - 500; }
  }
  aufschlag() {
    this.brumm(70); this.hopse(); if (this.ruhig) return;
    for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; this.funke({ x: MX + s * zufall(120, 240), y: 1246, vx: s * zufall(250, 1300), vy: -zufall(40, 420), k: 2.4, g: 700, d: zufall(.4, 1), gr: zufall(12, 28), c: TON[this.n], vorn: true }); }
    const { ox, s, szene } = this.f, l = -ox / s, r = (szene.width - ox) / s;
    for (let i = 0; i < 130; i++) { const s = i % 2 ? 1 : -1; this.konfetti.push({ x: s > 0 ? l - 10 : r + 10, y: zufall(1120, 1300), vx: s * zufall(250, 1150), vy: -zufall(900, 2300), w: zufall(0, 6), dw: zufall(-7, 7), k: zufall(0, 6), dk: zufall(5, 12), b: zufall(12, 22), h: zufall(8, 13), form: i % 9 === 0 ? 'graete' : i % 4 === 0 ? 'rund' : 'band', c: css(BUNT[i % 5]), t: 0, d: zufall(3.4, 5.6) }); }
  }
  schiesse() {
    const { oy, ox, s, szene } = this.f, oben = -oy / s, l = -ox / s, r = (szene.width - ox) / s, links = this.seite = !this.seite;
    // Links und rechts vom Kopf, damit Smokey nichts verdeckt
    const x = links ? zufall(l + 90, 250) : zufall(720, r - 90), y = zufall(oben + 110, Math.max(oben + 200, 560)), c = BUNT[Math.floor(zufall(0, 5))], T = .62;
    this.funke({ x: x + (links ? -40 : 40), y: 1180, vx: (links ? 40 : -40) / T, vy: (y - 1180) / T, k: 0, g: 0, d: T, gr: 26, c: [1, .86, .6], schweif: 6, dann: () => this.bluete(x, y, c) });
  }
  bluete(x, y, c) {
    this.bluehte = (this.bluehte || 0) + 1; this.brumm(6);
    if (this.bluehte % 3 === 1) { const v = zufall(330, 400); for (const [a, b] of PFOTE) this.funke({ x, y, vx: a * v, vy: b * v, k: 2.5, g: 34, d: zufall(1.5, 1.9), gr: 24, c }); return; }
    const n = 54, v = zufall(380, 520), zwei = BUNT[Math.floor(zufall(0, 5))];
    for (let i = 0; i < n; i++) { const w = i / n * 6.283 * 2, q = i % 2 ? 1 : .55; this.funke({ x, y, vx: Math.cos(w) * v * q * zufall(.9, 1.05), vy: Math.sin(w) * v * q * zufall(.9, 1.05), k: 2.3, g: 120, d: zufall(1, 1.7), gr: zufall(18, 28), c: i % 2 ? c : zwei, schweif: 3 }); }
  }
  funke(p) { if (this.funken.length < 900) this.funken.push({ t: 0, ...p }); }

  // ---------- Zeit ----------
  schritt(dt) {
    if (!this.an) return; this.t += dt; this.zeit += dt; const t = this.t;
    while (this.plan.length && t >= this.plan[0][0]) this.plan.shift()[1]();
    if (this.geht) { this.raus -= dt / .8; if (this.raus <= 0 && !this.funken.length && !this.konfetti.length) { this.an = false; this.f.auftritt = null; return; } }
    if (!this.ruhig) {
      // Funken strömen in Smokey hinein, immer dichter
      if (t > .6 && t < 3.3) { this.saug += dt * (20 + 130 * ((t - .6) / 2.7) ** 1.5); for (; this.saug > 1; this.saug--) this.funke({ saug: true, w: zufall(0, 6.283), r: zufall(480, 820), d: zufall(.55, 1), gr: zufall(14, 34), c: Math.random() < .7 ? TON[this.n] : BUNT[Math.floor(zufall(0, 5))], vorn: Math.random() < .35, x: 0, y: -999 }); }
      if (!this.geht && t > this.rakete && t < 24) { this.schiesse(); if (this.n === 5 && t < 12) this.schiesse(); this.rakete = t + (t < 10 ? zufall(.34, .62) : zufall(1, 1.9)); }
    }
    const neu = [];
    for (const p of this.funken) {
      p.t += dt; const u = p.t / p.d;
      if (p.saug) { const r = p.r * (1 - u * u), w = p.w + u * u * 1.1; p.x = MX + Math.cos(w) * r; p.y = MY - this.f.P.sprung + Math.sin(w) * r * .95; }
      else { const b = Math.exp(-dt * p.k); p.vx *= b; p.vy = p.vy * b + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      if (p.t < p.d) neu.push(p); else if (p.dann && !this.geht) p.dann();
    }
    // „dann“ hat neue Funken an die alte Liste gehängt
    this.funken = neu.concat(this.funken.filter((p) => p.t === 0));
    for (const p of this.konfetti) { p.t += dt; const b = Math.exp(-dt * 1.7); p.vx *= b; p.vy = p.vy * b + 900 * dt * (p.vy < 0 ? 1.25 : .42); p.x += (p.vx + Math.sin(p.k * .5) * 46) * dt; p.y += p.vy * dt; p.w += p.dw * dt; p.k += p.dk * dt; }
    this.konfetti = this.konfetti.filter((p) => p.t < p.d);
    for (const s of this.steine) { s.w += s.dw * dt * (s.frei ? 6 : 1); if (s.frei) { s.vy += 2200 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } else if (t > s.ab) s.y0 = -((t - s.ab) ** 1.6) * 95 + Math.sin(t * 3 + s.w) * 5; }
    if (t > 6) this.steine = [];
  }
  wert(s) { return spur(s, this.t); }
  kamera() {
    if (this.ruhig) return null; const a = this.wert(BEBEN) * klemm(this.raus), z = 1 + (this.wert(ZOOM) - 1) * klemm(this.raus), t = this.zeit;
    return { z: z + a * .0012, x: (Math.sin(t * 71) + Math.sin(t * 113) * .6) * a * .6, y: (Math.cos(t * 83) + Math.sin(t * 97) * .6) * a * .6 + this.wert(HEBEN) * klemm(this.raus), mx: MX, my: MY };
  }
  get weiss() { return this.ruhig ? 0 : this.wert(WEISS); }
  get dunkel() { return klemm(this.raus) * (this.ruhig ? .45 * klemm(this.t / 1.2) : this.wert(DUNKEL)); }

  // ---------- Zeichnen ----------
  baue(gl) {
    const mach = (v, f, u, a = []) => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, q); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } a.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, u: Object.fromEntries(u.map((n) => [n, gl.getUniformLocation(p, n)])) }; };
    this.licht = mach(LICHT_V, LICHT_F, ['sicht', 'mitte', 'zeit', 'dunkel', 'strahl', 'schein', 'ring', 'ton']); this.leer = gl.createVertexArray();
    this.punkt = mach(FUNKE_V, FUNKE_F, ['sicht', 's'], ['p', 'g', 'k']); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.puffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.puffer); gl.bufferData(gl.ARRAY_BUFFER, this.daten.byteLength, gl.DYNAMIC_DRAW);
    [[2, 0], [1, 8], [4, 12]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); });
  }
  /** Nacht, Strahlen und Feuerwerk hinter Smokey */
  hinten(gl, sicht) {
    if (this.fuer !== this.f.grafik) { this.baue(gl); this.fuer = this.f.grafik; }
    const { p, u } = this.licht, a = klemm(this.raus), t = this.t, r = this.ruhig, k = t - KNALL, b = t - AUFSCHLAG;
    gl.useProgram(p); gl.bindVertexArray(this.leer); gl.uniform4f(u.sicht, ...sicht); gl.uniform2f(u.mitte, MX, MY - (this.f.P.sprung || 0) * .8); gl.uniform1f(u.zeit, r ? 0 : this.zeit);
    gl.uniform1f(u.dunkel, this.dunkel); gl.uniform1f(u.strahl, a * (r ? .5 * klemm(t / 1.6) : this.wert(STRAHL))); gl.uniform1f(u.schein, a * (r ? .6 * klemm(t / 1.6) : this.wert(SCHEIN))); gl.uniform3f(u.ton, ...TON[this.n]);
    gl.uniform4f(u.ring, Math.max(0, k) * 1500, !r && k > 0 ? Math.exp(-k * 2.4) * 1.2 : 0, 150 + Math.max(0, b) * 1400, !r && b > 0 ? Math.exp(-b * 3) * 1.1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); this.punkte(gl, sicht, false);
  }
  punkte(gl, sicht, vorn) {
    const d = this.daten; let i = 0; const setze = (x, y, g, c, a) => { if (i > MAX - 1) return; d.set([x, y, g, c[0], c[1], c[2], a], i++ * 7); };
    for (const p of this.funken) { if (!!p.vorn !== vorn) continue; const u = p.t / p.d, a = p.saug ? Math.min(1, u * 4) : p.dann ? 1 : Math.min(1, (1 - u) * 1.7) * (.75 + .25 * Math.sin(p.t * 40 + p.gr)); setze(p.x, p.y, p.gr * (p.saug ? 1.1 - u * .5 : 1), p.c, a); for (let n = 1; n < (p.schweif || 0); n++) setze(p.x - p.vx * .016 * n, p.y - p.vy * .016 * n, p.gr * (1 - n * .13), p.c, a * (.5 - n * .07)); }
    if (!i) return; gl.useProgram(this.punkt.p); gl.uniform4f(this.punkt.u.sicht, ...sicht); gl.uniform1f(this.punkt.u.s, this.f.s);
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.puffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, i * 7); gl.drawArrays(gl.POINTS, 0, i);
  }
  /** Schachtel und Feuerzeug versinken mit in der Nacht */
  verdunkle(c) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(8,12,34,${this.dunkel * .85})`; c.fillRect(-4000, -4000, 12000, 12000); c.restore(); }
  vorn(c) {
    c.lineJoin = 'round';
    for (const s of this.steine) { c.save(); c.translate(s.x, s.y + s.y0); c.rotate(s.w); c.beginPath(); s.e.forEach((e, i) => { const w = i / 6 * 6.283; c.lineTo(Math.cos(w) * s.r * e, Math.sin(w) * s.r * e); }); c.closePath(); c.fillStyle = '#8a7363'; c.strokeStyle = '#120d0b'; c.lineWidth = 4; c.stroke(); c.fill(); c.restore(); }
    for (const p of this.konfetti) {
      c.save(); c.globalAlpha = klemm((p.d - p.t) * 2) * klemm(this.raus * 2); c.translate(p.x, p.y); c.rotate(p.w); c.scale(1, Math.cos(p.k) * .85 + .15); c.fillStyle = c.strokeStyle = p.c;
      if (p.form === 'rund') { c.beginPath(); c.arc(0, 0, p.h * .8, 0, 7); c.fill(); } else if (p.form === 'band') c.fillRect(-p.b / 2, -p.h / 2, p.b, p.h);
      else { c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(16, 0); for (const x of [-4, 3, 10]) { c.moveTo(x, -7); c.lineTo(x, 7); } c.moveTo(24, -7); c.lineTo(16, 0); c.lineTo(24, 7); c.stroke(); c.beginPath(); c.arc(-18, 0, 7, 0, 7); c.fill(); }
      c.restore();
    }
    const b = this.ruhig ? 0 : this.wert(BLITZ); if (b > .004) { c.fillStyle = `rgba(255,250,236,${b})`; c.fillRect(-4000, -4000, 12000, 12000); }
  }
}
