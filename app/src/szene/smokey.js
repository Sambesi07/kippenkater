// Smokey: bewegt die Ebenen des gemalten Bildes per Code. Keine Videos, keine fremden Bibliotheken.
// Alle Koordinaten sind Bildpunkte im Originalbild (941 x 1672).
// Mimik und Haltung bleiben stehen, bis ein neuer Ablauf sie ändert.
import { FELDER, MIMIK } from './mimik.js';
import { ABLAUF } from './ablauf.js';
import { ruhig } from '../bewegung.ts';
import { maleKnaeuel } from './knaeuel.js';

const B = 941, H = 1672, BODEN = 1252, MITTE = 505;
const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const weich = (t) => t * t * (3 - 2 * t);
const stufe = (a, b, v) => weich(klemm((v - a) / (b - a)));
const KURVE = { io: weich, o: (t) => 1 - (1 - t) ** 3, i: (t) => t ** 3, l: (t) => t };

/** Wert einer Spur zum Zeitpunkt t. Schlüssel: [Zeit, Wert, Kurve zum Schlüssel hin] */
export function spur(s, t) {
  if (t <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) if (t <= s[i][0]) { const a = s[i - 1], b = s[i]; return mix(a[1], b[1], KURVE[b[2] || 'io'](klemm((t - a[0]) / Math.max(b[0] - a[0], 1e-6)))); }
  return s[s.length - 1][1];
}
/** Auswuchtung einer Kurve (vier Punkte) */
const kurve = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

const RUHE = { sprung: 0, stauch: 0, kopfX: 0, kopfY: 0, kopfDreh: 0, kopfGross: 0, blickX: 0, blickY: 0, wendX: 0, wendY: 0, lid: 0, maulAuf: 0, laecheln: 0, backen: 0, ohrL: 0, ohrR: 0, schwanz: 0, schwanzSpitze: 0, brust: 0, zuckL: 0, zuckR: 0 };

// Aussehen je Stadium. fell: 0 zottig, 1 glatt und kräftig; klar: Himmel; breit und hoch formen den Rumpf
const AUSSEHEN = [
  { fell: 0, russ: 1, klar: 0, dunst: .34, glanz: 0, breit: 0, hoch: 0 },
  { fell: 0, russ: .4, klar: .3, dunst: .26, glanz: .15, breit: -.01, hoch: .005 },
  { fell: 0, russ: 0, klar: .62, dunst: .17, glanz: 1, breit: -.03, hoch: .015 },
  { fell: 1, russ: 0, klar: .86, dunst: .1, glanz: .3, breit: -.09, hoch: .045 },
  { fell: 1, russ: 0, klar: 1, dunst: .05, glanz: .45, breit: .13, hoch: .02 },
];

// Haltungen: wohin der Kopf wandert und wie der Schwanz liegt, jeweils gegenüber dem Sitzen
const HALTUNG = {
  sitzt: { x: 0, y: 0, dreh: 0, gross: 0, sx: 0, sy: 0, sg: 1, sd: 0, sk: 0 },
  kauert: { x: 116, y: 226, dreh: .03, gross: -.05, sx: -88, sy: -38, sg: .78, sd: .42, sk: -.02 },
  liegt: { x: 62, y: 414, dreh: .055, gross: -.02, sx: -92, sy: -8, sg: .74, sd: .1, sk: .13 },
};
// Schwanz als Gelenkkette, von der Wurzel zur Spitze
const KETTE = [[290, 1216], [222, 1196], [160, 1152], [126, 1090], [118, 1020], [136, 952], [172, 902], [212, 878]];
const KAUER = [156, 828, 686, 1268]; // Platz des Seitenkörpers im Bild

const VS = `#version 300 es
in vec2 p; in vec2 q; uniform vec4 sicht; out vec2 uv; out vec2 ort;
void main(){ uv=q; ort=p; gl_Position=vec4(p.x*sicht.x+sicht.z, p.y*sicht.y+sicht.w, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; in vec2 ort; uniform sampler2D bild; uniform float deck; uniform float dunst; uniform float zeit; uniform float glanz; uniform float blitz; uniform float weiss; out vec4 f;
float h(vec2 v){ return fract(sin(dot(v,vec2(41.3,289.1)))*4375.85); }
float n(vec2 v){ vec2 i=floor(v), r=fract(v); r=r*r*(3.-2.*r); return mix(mix(h(i),h(i+vec2(1,0)),r.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),r.x),r.y); }
void main(){ vec4 c=texture(bild,uv);
  if(dunst>0.){ vec2 v=vec2(ort.x*.0042-zeit*.035, ort.y*.011+zeit*.008);
    float d=n(v)*.65+n(v*2.3+vec2(zeit*.03,7.))*.35;
    float b=smoothstep(380.,760.,ort.y)*(1.-smoothstep(1180.,1234.,ort.y));
    c.rgb=mix(c.rgb, vec3(.80,.74,.68), smoothstep(.42,.85,d)*b*dunst); }
  // Glanz liegt als weiche Strähnen auf dem Fell, der Lichtstreif läuft bei der Verwandlung einmal darüber
  if(glanz>0.){ float s=exp(-pow((uv.y-.36+(uv.x-.45)*(uv.x-.45)*.5)/.13,2.)); c.rgb+=c.a*glanz*vec3(.115,.12,.14)*s*(.72+.36*n(vec2(uv.x*46.+uv.y*6.,uv.y*7.))); }
  if(blitz>0.) c.rgb+=c.a*vec3(.5,.43,.32)*exp(-pow((ort.y+ort.x*.35-blitz)/75.,2.));
  if(weiss>0.) c.rgb=mix(c.rgb, c.a*mix(vec3(1.,.62,.16),vec3(1.,.98,.9),weiss), weiss);
  f=c*deck; }`;

const laden = (u) => new Promise((ja, nein) => {
  const i = new Image(); i.onload = () => ja(i); i.onerror = () => nein(new Error('Bild fehlt: ' + u)); i.src = u;
});
const leinwand = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class Smokey {
  constructor(szene, vorn) {
    this.szene = szene; this.vorn = vorn; this.vx = vorn.getContext('2d');
    this.zeit = 0; this.P = { ...RUHE }; this.tun = null; this.klein = null; this.tempo = 1;
    this.ruhig = ruhig();
    this.mimik = 'grimmig'; this.M = { ...MIMIK.grimmig }; this.mTempo = 9;
    this.haltung = 'sitzt'; this.K = { ...HALTUNG.sitzt }; this.kauer = { w: 0, v: 0 }; this.liegen = { w: 0, v: 0 };
    this.blinzel = { ab: 1.6, t: 9, doppelt: false }; this.ohr = { ab: 2.4, t: 9, seite: 'L' };
    this.schau = { ab: 3.2, x: 0, y: 0, bis: 0 }; this.wippe = { ab: 4.5, t: 9 }; this.schnief = 4;
    this.folge = { wendX: 0, wendY: 0, traeg: 0, traegV: 0, letztY: 0 };
    this.finger = null; this.teile = []; this.zs = []; this.ball = null; this.gesichtKey = '';
    this.streichel = 0; this.streichX = 0; this.halt = 0; this.auge1 = 0;
    this.A = { ...AUSSEHEN[0] }; this.Z = AUSSEHEN[0]; this.zusatz = 0; this.wechsel = null; this.blitz = 0;
  }

  async laden(pfad) {
    this.m = (await (await fetch(pfad + 'ebenen.json')).json()).ebenen;
    const namen = ['hintergrund', 'schwanz', 'koerper', 'kopfleer', 'kauer', 'pfoten', 'hintergrund5', 'schwanz5', 'koerper5', 'kopfleer5', 'schwanz-russ', 'koerper-russ', 'kopfleer-russ', 'kauer-russ'];
    this.b = Object.fromEntries(await Promise.all(namen.map(async (n) => [n, await laden(pfad + n + '.webp')])));
    // Ruß für das glatte Fell: derselbe, auf dessen Umriss beschnitten
    for (const n of ['schwanz', 'koerper', 'kopfleer']) { const a = this.b[n + '-russ'], k = leinwand(a.width, a.height), x = k.getContext('2d'); x.drawImage(a, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(this.b[n + '5'], 0, 0); this.b[n + '5-russ'] = k; }
    const gl = this.gl = this.szene.getContext('webgl2', { alpha: false, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('Dieses Gerät unterstützt die Grafik nicht (WebGL 2 fehlt).');
    this.szene.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.aus = true; });
    this.szene.addEventListener('webglcontextrestored', () => { this.glStart(); this.groesse(); this.aus = false; });
    const [x0, y0, x1, y1] = this.m.kopf;
    this.gesicht = leinwand(x1 - x0, y1 - y0); this.gx = this.gesicht.getContext('2d');
    this.ballBild = maleKnaeuel();
    this.glStart(); this.groesse();
  }

  glStart() {
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'q'); gl.linkProgram(p); gl.useProgram(p); this.prog = p; this.grafik = (this.grafik || 0) + 1;
    this.u = Object.fromEntries(['sicht', 'deck', 'dunst', 'zeit', 'glanz', 'blitz', 'weiss'].map((n) => [n, gl.getUniformLocation(p, n)]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.netz = {
      schwanz: this.gitter(this.b.schwanz, this.m.schwanz, 18, 24),
      koerper: this.gitter(this.b.koerper, this.m.koerper, 20, 20),
      kauer: this.gitter(this.b.kauer, KAUER, 20, 18),
      pfoten: this.gitter(this.b.pfoten, [380, 1190, 636, 1270], 4, 2),
      kopf: this.gitter(this.gesicht, this.m.kopf, 34, 24),
      hintergrund: this.gitter(this.b.hintergrund, [0, 0, B, H], 1, 1, true),
      schatten: this.gitter(this.maleSchatten(), [60, 1205, 800, 1295], 1, 1),
    };
    this.tex = Object.fromEntries(['hintergrund5', 'schwanz5', 'koerper5', 'schwanz-russ', 'koerper-russ', 'schwanz5-russ', 'koerper5-russ', 'kauer-russ'].map((n) => [n, this.textur(this.b[n], n === 'hintergrund5')]));
    this.gesichtKey = '';
  }

  gitter(bild, box, nx, ny, spiegel) {
    const gl = this.gl, [x0, y0, x1, y1] = box, ruh = [], uv = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { ruh.push(mix(x0, x1, i / nx), mix(y0, y1, j / ny)); uv.push(i / nx, j / ny); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, p); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ruh), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    return { vao, p, q, tex: this.textur(bild, spiegel), n: ix.length, ruh: new Float32Array(ruh), neu: new Float32Array(ruh) };
  }

  textur(bild, spiegel) {
    const gl = this.gl;
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
    const w = spiegel ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  groesse() {
    const r = this.szene.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5);
    if (!r.width) return;
    for (const c of [this.szene, this.vorn]) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    // Smokey immer ganz sichtbar, zwischen Kopfzeile und Knöpfen (rand in Bildschirmpunkten).
    // Fehlt oben Platz im Bild, wird der Himmel gespiegelt verlängert, unten die Mauer.
    const { oben, unten } = this.rand || { oben: 56, unten: 124 }, W = this.szene.width, Hh = this.szene.height;
    this.s = Math.min(W / 880, (Hh - (oben + unten) * d) / 890);
    this.ox = W / 2 - 470 * this.s; this.oy = Hh - unten * d - 1300 * this.s;
    if (this.gl) {
      const gl = this.gl, l = -this.ox / this.s - 60, o = -this.oy / this.s - 60, re = l + this.szene.width / this.s + 120, u = Math.max(H, (Hh - this.oy) / this.s) + 90, g = this.netz.hintergrund;
      gl.bindBuffer(gl.ARRAY_BUFFER, g.p); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([l, o, re, o, l, u, re, u]), gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([l / B, o / H, re / B, o / H, l / B, u / H, re / B, u / H]), gl.DYNAMIC_DRAW);
    }
  }

  inBild(x, y) { const r = this.szene.getBoundingClientRect(), d = this.szene.width / r.width; return [((x - r.left) * d - this.ox) / this.s, ((y - r.top) * d - this.oy) / this.s]; }
  schaue(x, y) { const [a, b] = this.inBild(x, y); this.blicke(a, b, 1.6); }
  /** Blick auf einen Ort im Bild richten */
  blicke(a, b, dauer) { const k = HALTUNG[this.haltung]; this.finger = { x: klemm((a - 520 - k.x) / 260, -1, 1), y: klemm((b - 670 - k.y) / 330, -1, 1), bis: this.zeit + dauer }; }
  /** Oberkante des Kopfes in der Haltung, die gerade eingenommen wird (für die Sprechblase) */
  kopfOben() { const k = HALTUNG[this.haltung]; return [520 + k.x, 428 + k.y - (this.haltung === 'sitzt' ? 410 * this.Z.hoch : 0)]; }

  /** Aussehen eines Stadiums (1 bis 5) annehmen */
  kleide(stadium, sofort) { this.wechsel = null; this.Z = AUSSEHEN[stadium - 1]; if (sofort) { this.A = { ...this.Z }; this.russJetzt = this.zusatz; } }
  /** Verwandlung: das neue Aussehen kommt mitten im Ablauf, spätestens wenn ein anderer ihn ablöst */
  verwandle(stadium) { this.spiele(this.ruhig ? 'verwandelnRuhig' : 'verwandeln'); this.wechsel = stadium; }
  vollziehe() { const n = this.wechsel; if (!n) return; this.kleide(n); this.blitz = this.ruhig ? 0 : 420; if (!this.ruhig) this.funkeln(); this.beiWechsel?.(n); }

  /** Ablauf spielen. Seine letzte Mimik und Haltung bleiben danach stehen. */
  spiele(name) {
    this.vollziehe(); const a = ABLAUF[name], neu = { name, t: 0, i: 0, m: 0, h: 0, spuren: {}, ...a };
    if (a.klein) { this.klein = neu; return; }
    this.rest = { von: { ...(this.nackt ?? RUHE) }, t: 0 }; this.klein = null; this.tun = neu;
  }
  /** Mimik und Haltung direkt setzen; sofort: ohne Übergang */
  zeige(mimik, haltung = 'sitzt', sofort = false, tempo = 8) {
    this.vollziehe(); const anders = haltung !== this.haltung; this.tun = this.klein = null; this.mimik = mimik; this.haltung = haltung; if (anders) this.beiHaltung?.(haltung); this.mTempo = tempo; this.rest = sofort ? null : { von: { ...(this.nackt ?? RUHE) }, t: 0 };
    if (sofort) { this.M = { ...MIMIK[mimik] }; this.K = { ...HALTUNG[haltung] }; this.kauer = { w: +(haltung === 'kauert'), v: 0 }; this.liegen = { w: +(haltung === 'liegt'), v: 0 }; }
  }

  // ---------- Zeit ----------
  schritt(dt) {
    dt = Math.min(dt, .05) * this.tempo; this.zeit += dt;
    const z = this.zeit, P = { ...RUHE }, r = Math.random, ru = this.ruhig ? .35 : 1, f = this.folge, schlaeft = this.mimik === 'schlaf';

    // Ablauf: schaltet Mimik und Haltung weiter
    for (const t of [this.tun, this.klein]) if (t) {
      t.t += dt;
      while (t.m < (t.mimik?.length ?? 0) && t.t >= t.mimik[t.m][0]) { const [, n, v] = t.mimik[t.m++]; this.mimik = n; this.mTempo = v; }
      while (t.h < (t.haltung?.length ?? 0) && t.t >= t.haltung[t.h][0]) { const h = t.haltung[t.h++][1]; if (h !== this.haltung) { this.haltung = h; this.beiHaltung?.(h); } }
      while (t.i < t.ereignisse.length && t.t >= t.ereignisse[t.i][0]) this.ereignis(...t.ereignisse[t.i++].slice(1));
    }
    // Aussehen: Fell wechselt schnell, Himmel und Ruß lassen sich Zeit
    const A = this.A; for (const n in A) { const v = this.Z[n] - A[n]; A[n] = Math.abs(v) < .003 ? this.Z[n] : A[n] + v * (1 - Math.exp(-dt * (n === 'klar' || n === 'dunst' ? 1.8 : this.ruhig ? 5 : 13))); }
    this.russJetzt = mix(this.russJetzt ?? this.zusatz, this.zusatz, 1 - Math.exp(-dt * 1.2));
    if (this.blitz) { this.blitz += dt * 1500; if (this.blitz > 1700) this.blitz = 0; }
    const M = this.M, Z = MIMIK[this.mimik], km = 1 - Math.exp(-dt * this.mTempo); for (const n of FELDER) M[n] += (Z[n] - M[n]) * km;
    // Haltung federt leicht nach, damit Hinlegen und Aufstehen Gewicht haben
    const D = HALTUNG[this.haltung], feder = (o, ziel) => { for (let i = 0; i < 3; i++) { const h = dt / 3; o.v += ((ziel - o.w) * 130 - o.v * 19) * h; o.w += o.v * h; } };
    feder(this.kauer, +(this.haltung === 'kauert')); feder(this.liegen, +(this.haltung === 'liegt'));
    const a = this.kauer.w, b = this.liegen.w, S = HALTUNG.sitzt; for (const n in D) this.K[n] = S[n] + (HALTUNG.kauert[n] - S[n]) * a + (HALTUNG.liegt[n] - S[n]) * b;
    // Übergang im Bogen: erst seitlich ausweichen, dann ankommen
    const bogen = Math.sin(klemm(Math.max(a, b)) * Math.PI); this.K.x += bogen * 14;

    // Grundbewegung: Blinzeln, Ohren, Blick, Atem, Schwanz
    const bl = this.blinzel; bl.t += dt;
    if (z > bl.ab) { bl.t = 0; bl.ab = z + (bl.doppelt ? 2.4 + r() * 3.6 : r() < .25 ? .34 : 2.4 + r() * 3.6); bl.doppelt = bl.ab - z < .5; }
    const langsam = this.mimik === 'zufrieden' ? 2.4 : this.mimik === 'muede' ? 3 : 1; P.lid = spur([[0, 0], [.09, 1], [.13, 1], [.3, 0]], bl.t / langsam);
    if (this.mimik === 'schlaf' || this.mimik === 'lachend') P.lid = 0;
    const oh = this.ohr; oh.t += dt; if (z > oh.ab) { oh.t = 0; oh.ab = z + 3 + r() * 5; oh.seite = r() < .5 ? 'L' : 'R'; }
    P['ohr' + oh.seite] = spur([[0, 0], [.06, .3], [.14, -.06], [.21, .2], [.36, 0]], oh.t) * ru;
    const sc = this.schau; if (z > sc.ab) { sc.x = (r() < .5 ? -1 : 1) * (.45 + r() * .55); sc.y = r() * .9 - .35; sc.bis = z + .9 + r() * 1.3; sc.ab = sc.bis + 2 + r() * 4; }
    let bx = 0, by = 0; if (z < sc.bis && !this.tun) { bx = sc.x; by = sc.y; }
    if (this.finger && z < this.finger.bis) { bx = this.finger.x; by = this.finger.y; }
    const frei = M.frei * (this.tun && this.tun.blickFrei === undefined ? 0 : 1), k = 1 - Math.exp(-dt * 22), kk = 1 - Math.exp(-dt * 5);
    f.bx = mix(f.bx || 0, bx * frei, k); f.by = mix(f.by || 0, by * frei, k); f.wendX = mix(f.wendX, bx * .5 * frei, kk); f.wendY = mix(f.wendY, by * .4 * frei, kk);
    P.blickX = f.bx; P.blickY = f.by; P.wendX = f.wendX; P.wendY = f.wendY;
    const takt = schlaeft ? 4.8 : ['boese', 'starrt'].includes(this.mimik) ? 2.6 : 3.7; this.takt = (this.takt || 0) + dt / takt; const at = this.takt % 1;
    this.atem = (at < .42 ? weich(at / .42) : 1 - weich((at - .42) / .58)) * ru * (1 + 1.6 * klemm(b)); if (this.atemFest != null) this.atem = this.atemFest; P.kopfY = -3.2 * this.atem; P.kopfDreh = Math.sin(z * .55) * .005 * ru;
    const wi = this.wippe; wi.t += dt; if (z > wi.ab) { wi.t = 0; wi.ab = z + { boese: 1.6, starrt: 1.6, gluecklich: 1.1, schlaf: 9 }[this.mimik] || z + 5 + r() * 5; }
    P.schwanzSpitze = spur([[0, 0], [.16, .55], [.38, -.35], [.62, .25], [1, 0]], wi.t * (this.mimik === 'gluecklich' ? .75 : 1)) * ru * (schlaeft ? .4 : 1);
    if (this.mimik === 'gluecklich' && !this.tun) { P.kopfDreh += Math.sin(z * 2.1) * .022 * ru; P.stauch += Math.sin(z * 4.2) * .005 * ru; }
    if (this.mimik === 'weinend' && !this.tun && !this.klein && z > this.schnief) { this.schnief = z + 3.4 + r() * 3; this.spiele('schniefen'); }
    if (this.mimik === 'weinend' && this.tun) this.schnief = z + 2.5;

    // Ablaufspuren liegen über der Grundbewegung
    this.auge1 = 0;
    for (const t of [this.tun, this.klein]) if (t) {
      if (!t.klein) { const ein = stufe(0, .15, t.t) * (1 - stufe(t.dauer - .25, t.dauer, t.t)); for (const n of ['schwanzSpitze', 'ohrL', 'ohrR', 'lid', 'kopfY']) P[n] *= 1 - ein * (n === 'kopfY' ? .5 : 1); }
      for (const n in t.spuren) P[n] += spur(t.spuren[n], t.t) * (this.ruhig && n === 'sprung' ? .25 : 1);
      if (t.einauge) this.auge1 = spur(t.einauge, t.t);
      if (t.t >= t.dauer) { if (t.klein) this.klein = null; else { this.tun = null; this.beiEnde?.(t.name); } }
    }
    // Übergang aus der Lage, in der ein Ablauf unterbrochen wurde
    if (this.rest) { const e = this.rest; e.t += dt; const w = stufe(0, .2, e.t); for (const n in P) P[n] = mix(e.von[n], P[n], w); if (w >= 1) this.rest = null; }
    const nackt = { ...P }; // ohne Mimik, damit der nächste Übergang sie nicht doppelt zählt

    // Streicheln: Augen fallen zu, Kopf schmiegt sich an
    f.st = mix(f.st || 0, this.tun ? 0 : this.streichel, 1 - Math.exp(-dt * 6)); f.sx = mix(f.sx || 0, this.streichX, 1 - Math.exp(-dt * 7));
    if (f.st > .002) {
      if (!schlaeft) P.lid = Math.max(P.lid, .84 * f.st); P.kopfDreh += f.sx * .075 * f.st; P.kopfX += f.sx * 9 * f.st;
      P.kopfY += (Math.sin(z * 2.4) * 2.5 + Math.sin(z * 62) * .45) * f.st; P.schwanzSpitze += Math.sin(z * 2.1) * .3 * f.st; P.blickX *= 1 - f.st; P.wendX *= 1 - f.st * .6;
    }
    // Mimik bringt eigene Kopfhaltung mit
    for (const n of ['kopfX', 'kopfY', 'kopfDreh', 'wendX', 'wendY', 'backen', 'stauch', 'schwanz', 'lid']) P[n] += M[n];
    P.ohrL += M.ohren; P.ohrR += M.ohren; P.lid = klemm(P.lid); P.laecheln = mix(M.laecheln, Math.max(M.laecheln, .35), f.st); P.maulAuf = klemm(M.auf + P.maulAuf, 0, 1.05);

    // Nachschwingen von Schnurrhaaren, Fell und Schwanz
    const hoehe = P.sprung - P.kopfY - this.K.y, v = klemm((hoehe - f.letztY) / Math.max(dt, .004), -900, 900); f.letztY = hoehe;
    f.traegV += (-f.traeg * 260 - f.traegV * 13 - v * 9) * dt; f.traeg = klemm(f.traeg + f.traegV * dt, -26, 26);
    this.P = P; this.nackt = nackt; this.traenenlauf = (this.traenenlauf || 0) + dt * (1 - .8 * f.st); this.teilchen(dt); this.nachSchritt?.(dt);
  }

  ereignis(art, n) {
    this.beiEreignis?.(art);
    const [kx, ky] = [this.K.x, this.K.y];
    if (art === 'staub') for (let i = 0; i < n; i++) this.staub(MITTE + kx + (Math.random() - .5) * 400, 600 + ky * .7 + Math.random() * 420, 60);
    if (art === 'wechsel') this.vollziehe();
    if (art === 'russ') for (let i = 0; i < n; i++) { const w = Math.random() * 6.3; this.staub(MITTE + Math.cos(w) * 210, 820 + Math.sin(w) * 330, 190, Math.sign(Math.cos(w)), true); }
    if (art === 'landung') for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; this.staub(MITTE + s * (150 + Math.random() * 90), BODEN - 4, 90, s); }
    if (art === 'knaeuel') { const [x, y] = this.maul(); if (this.ball) this.wolke(this.ball.x, this.ball.y, 6); this.ball = { x, y: y + 24, vx: 190, vy: 90, dreh: 0, alter: 0, r: 39 }; }
  }
  /** Fellknäuel wegstupsen */
  kicke(vx, vy) { const b = this.ball; if (!b) return; b.vx = vx; b.vy = vy; b.frei = true; this.wolke(b.x, b.y + 20, 3); }
  funkeln() { for (let i = 0; i < 9; i++) { const w = i / 9 * 6.3 + .3; this.teile.push({ x: MITTE + 20 + Math.cos(w) * (300 + 60 * Math.random()), y: 800 + Math.sin(w) * (370 + 50 * Math.random()), vx: Math.cos(w) * 60, vy: Math.sin(w) * 60, r: 15 + Math.random() * 15, t: -.05 * i, d: .75, stern: true }); } }
  staub(x, y, v, s = 0, russ = false) { if (this.teile.length < 70) this.teile.push({ x, y, vx: s * v * (.5 + Math.random()) + (Math.random() - .5) * 50, vy: -v * (.2 + Math.random() * .5), r: 3 + Math.random() * 7, t: 0, d: .7 + Math.random() * .8, russ }); }
  wolke(x, y, n) { for (let i = 0; i < n; i++) this.staub(x + (Math.random() - .5) * 30, y, 70, Math.random() < .5 ? -1 : 1); }

  teilchen(dt) {
    for (const p of this.teile) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.2 * dt; p.vy += (30 - p.vy * 1.6) * dt; }
    this.teile = this.teile.filter((p) => p.t < p.d);
    // Schlafwölkchen
    if (this.mimik === 'schlaf' && this.M.zzz > .9 && this.zeit > (this.zNaechst ?? 0)) { this.zNaechst = this.zeit + 1.5; const [x, y] = this.kopfPunkt(700, 545); this.zs.push({ x, y, t: 0, d: 3.2 }); }
    for (const p of this.zs) p.t += dt; this.zs = this.zs.filter((p) => p.t < p.d);
    const b = this.ball; if (!b) return;
    b.alter += dt; b.vy += 2300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.dreh += b.vx * dt / b.r;
    const boden = 1266 - b.r;
    if (b.y > boden && !(b.frei && (b.x < 20 || b.x > 920))) { b.y = boden; if (b.vy > 130) { this.wolke(b.x, 1262, 2); b.druck = klemm(b.vy / 1100, 0, .32); b.vy *= -.36; b.vx *= b.frei ? .95 : .72; } else b.vy = 0; if (!b.frei) b.vx *= 1 - 2.6 * dt; }
    b.druck = (b.druck || 0) * Math.exp(-dt * 11);
    if (!b.frei && b.x > 754) { b.x = 754; b.vx *= -.2; }
    if (b.y > 1900 || b.x < -200 || b.x > 1200) this.ball = null;
  }

  // ---------- Verformung ----------
  rumpf(x, y) {
    const P = this.P, h = klemm((BODEN - y) / 420, 0, 1.4), at = this.atem || 0, bauch = Math.exp(-(((y - 1010) / 120) ** 2)), l = klemm(this.liegen.w), k = klemm(this.kauer.w);
    const A = this.A, brust = Math.exp(-(((y - 930) / 115) ** 2)), sz = 1 - Math.max(l, k);
    // Muskeln zucken lassen: Schultern wölben sich einzeln nach außen
    if (P.zuckL || P.zuckR) for (const [ox, w, r] of [[395, P.zuckL, -1], [640, P.zuckR, 1]]) { const q = Math.exp(-((x - ox) ** 2 + (y - 940) ** 2) / 6400) * w; x += r * 40 * q; y -= 30 * q; }
    const breit = 1 + sz * (A.breit * (.4 + .6 * brust) + P.brust * .2 * brust) - P.stauch * .75 * (.35 + .65 * bauch) + .011 * at * bauch + .1 * l + .05 * k;
    // Beim Hinlegen und Aufstehen sinkt der Oberkörper in Richtung der neuen Haltung
    return [MITTE + (x - MITTE) * breit + (62 * l + 80 * k) * h, BODEN - (BODEN - y) * (1 + P.stauch + A.hoch * sz) * (1 - .55 * l - .3 * k) - 3.4 * at * stufe(0, 1, h) - P.sprung];
  }
  /** Seitenkörper: gekrümmt stehend, beim Liegen flach und breit */
  seite(x, y) {
    const P = this.P, l = klemm(this.liegen.w, 0, 1.1), k = 1 - l, at = this.atem || 0, h = klemm((1256 - y) / 400), hoch = (1 - .4 * l) * (1 + P.stauch * 1.1) + (this.liegen.w < .5 ? .35 * (1 - klemm(this.kauer.w)) * k : 0);
    const buckel = Math.exp(-(((x - 300) / 130) ** 2)); // Rücken hebt sich beim Würgen und beim Atmen
    return [420 + (x - 420) * (1 + .1 * l - P.stauch * .35 + .006 * at * h) + P.kopfX * .35 * h * klemm((x - 250) / 300) - 16 * l, 1256 - (1256 - y) * hoch - (3.4 * at + Math.max(0, P.stauch) * 70 * k) * h * (.4 + buckel) - P.sprung];
  }
  kopfPunkt(x, y) {
    const P = this.P, K = this.K, nx = 540, ny = 812, f = this.folge;
    // Gesicht verschiebt sich gegen den Kopf: wirkt wie eine leichte Drehung
    const g = Math.max(0, 1 - ((x - 535) / 265) ** 2 - ((y - 690) / 170) ** 2);
    let px = x + P.wendX * (24 * g ** .8 - 5), py = y + P.wendY * (15 * g ** .8 - 2);
    // Ohren
    for (const [tx, ty, fx, fy, w, s] of [[252, 482, 335, 556, P.ohrL, -1], [763, 484, 688, 556, P.ohrR, 1]]) {
      const d = Math.hypot(x - tx, y - ty); if (d > 135 || !w) continue;
      const q = weich(1 - d / 135), an = s * w * q * 1.25, dx = x - fx, dy = y - fy;
      px += dx * Math.cos(an) - dy * Math.sin(an) - dx; py += dx * Math.sin(an) + dy * Math.cos(an) - dy;
    }
    // Backen, offenes Maul zieht das Kinn nach unten
    const b = Math.exp(-(((y - 770) / 46) ** 2)); px += Math.sign(x - 538) * P.backen * 15 * b * stufe(20, 150, Math.abs(x - 538));
    py += P.maulAuf * 15 * stufe(730, 815, y) * Math.exp(-(((x - 538) / 130) ** 2));
    // Schnurrhaare schwingen nach
    const aus = Math.max(0, Math.abs(x - 525) - 225); if (aus && y > 690) py += f.traeg * (aus / 100) ** 1.3 * .8;
    if (y < 470) px += f.traeg * .012 * (470 - y) * Math.sign(x - 520);
    const w = P.kopfDreh + K.dreh, c = Math.cos(w), s = Math.sin(w), gr = 1 + P.kopfGross + K.gross, dx = (px - nx) * gr * (1 - P.stauch * .28), dy = (py - ny) * gr * (1 + P.stauch * .28);
    // Hals: im Sitzen auf dem Rumpf, sonst frei nach der Haltung
    const at = this.atem || 0, hx = MITTE + (nx - MITTE) * (1 - P.stauch * .3), hy = BODEN - (BODEN - 842) * (1 + this.A.hoch * (1 - klemm(Math.max(this.kauer.w, this.liegen.w))) + P.stauch * (1 - .6 * klemm(Math.max(this.kauer.w, this.liegen.w)))) - 3.4 * at * (1 - klemm(this.liegen.w) * .6) - P.sprung;
    return [hx + dx * c - dy * s + P.kopfX + K.x, hy - 30 + dx * s + dy * c + P.kopfY + K.y];
  }
  maul() { return this.kopfPunkt(538, 770); }
  /** Mundform. halt (0 bis 1): Mund hält eine Zigarette, steht leicht offen, rechter Mundwinkel hochgezogen. */
  maulForm() {
    const P = this.P, M = this.M, h = Math.max(0, this.halt), u = klemm((P.laecheln + 1) / 2), o = klemm(Math.max(P.maulAuf, .13 * h), 0, 1.05), eng = klemm(P.maulAuf) * (1 - u), g = h * (1 - u), br = M.breit;
    const my = mix(723, mix(758, 743, M.zacke), u), sx = mix(33, 42, u) * br, sy = mix(728, mix(761, 773, M.zacke), u), ex = (mix(50, 80, u) - 3 * eng) * br, ey = mix(774, 727, u) - 20 * eng;
    return { u, o, my, sx, sy, ex, ey, sxr: sx + 4 * g, syr: sy - 1 * g, exr: ex + 9 * g, eyr: ey - 21 * g };
  }
  /** Punkt auf der rechten Oberlippe im Gesicht (t: 0 Mitte, 1 Mundwinkel) */
  lippe(t, tiefer = 0) { const m = this.maulForm(), a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return this.kopfPunkt(538 + b * m.sxr + c * m.exr, a * m.my + b * m.syr + c * m.eyr + tiefer); }

  schwanzStart() {
    const P = this.P, K = this.K, z = this.zeit, ru = this.ruhig ? .35 : 1, f = this.folge;
    let x = MITTE + (KETTE[0][0] - MITTE) * (1 - P.stauch * .3) + K.sx, y = KETTE[0][1] - P.sprung + K.sy, an = K.sd; const T = [];
    for (let i = 0; i < KETTE.length; i++) {
      if (i) { const dx = (KETTE[i][0] - KETTE[i - 1][0]) * K.sg, dy = (KETTE[i][1] - KETTE[i - 1][1]) * K.sg, c = Math.cos(an), s = Math.sin(an); x += dx * c - dy * s; y += dx * s + dy * c; }
      const u = i / (KETTE.length - 1);
      an += K.sk + P.schwanz * (i < 3 ? .36 : .12) + P.schwanzSpitze * u * u * .42 + Math.sin(z * 1.25 - i * .62) * .034 * u * ru + f.traeg * .0016 * u;
      T.push([x, y, an]);
    }
    return T;
  }
  schwanzPunkt(x, y, T) {
    // nächstes Glied suchen und weich zwischen zwei Gelenken überblenden
    let best = 1e9, bi = 0, bt = 0;
    for (let i = 0; i < KETTE.length - 1; i++) {
      const [ax, ay] = KETTE[i], [cx, cy] = KETTE[i + 1], vx = cx - ax, vy = cy - ay, t = klemm(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy));
      const d = (x - ax - vx * t) ** 2 + (y - ay - vy * t) ** 2; if (d < best) { best = d; bi = i; bt = t; }
    }
    const g = (i) => { const [tx, ty, an] = T[i], dx = (x - KETTE[i][0]) * this.K.sg, dy = (y - KETTE[i][1]) * this.K.sg, c = Math.cos(an), s = Math.sin(an); return [tx + dx * c - dy * s, ty + dx * s + dy * c]; };
    const p = g(bi), q = g(bi + 1), t = weich(bt); return [mix(p[0], q[0], t), mix(p[1], q[1], t)];
  }

  /** Ruß im Fell: Grundmaß des Stadiums, dazu frischer nach einem Ausrutscher */
  get russ() { return klemm(this.A.russ + (this.russJetzt || 0)); }

  // ---------- Gesicht ----------
  maleGesicht() {
    const P = this.P, M = this.M, nass = M.traenen > .02, st = this.folge.st || 0;
    const A = this.A, russ = this.russ; let key = `${Math.round(A.fell * 60)},${Math.round(russ * 60)},${Math.round(A.glanz * 20)},${Math.round(P.lid * 90)},${Math.round(P.blickX * 60)},${Math.round(P.blickY * 60)},${Math.round(P.maulAuf * 90)},${Math.round(P.laecheln * 90)},${Math.round(this.halt * 60)},${Math.round(this.auge1 * 60)},${nass ? Math.round(this.traenenlauf * 30) : 0}|`; for (const n of FELDER) key += Math.round(M[n] * 40) + ',';
    if (key === this.gesichtKey) return false; this.gesichtKey = key;
    const c = this.gx, [kx, ky] = this.m.kopf;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.gesicht.width, this.gesicht.height); {
      const alt = 1 - stufe(.5, 1, A.fell), neu = stufe(0, .5, A.fell), mal = (n, a) => { if (a > .004) { c.globalAlpha = a; c.drawImage(this.b[n], 0, 0); } };
      mal('kopfleer', alt); mal('kopfleer5', neu); mal('kopfleer-russ', russ * alt * (1 - neu)); mal('kopfleer5-russ', russ * neu); c.globalAlpha = 1;
    }
    c.translate(-kx, -ky); c.lineCap = c.lineJoin = 'round';
    // Stirnfalten zwischen den Brauen
    if (M.falte > .02) { c.globalAlpha = M.falte * .8; c.strokeStyle = '#0b0a0a'; for (const [w, x0, y0, x1, y1, x2, y2] of [[4, 520, 682, 526, 664, 519, 645], [4, 553, 682, 549, 666, 558, 647], [3, 533, 676, 537, 660, 534, 640]]) { c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); } c.globalAlpha = 1; }
    this.maleAuge(c, M, -1, P.lid, nass); this.maleAuge(c, this.auge1 > .01 ? Object.fromEntries(FELDER.map((n) => [n, mix(M[n], MIMIK.skeptisch[n], this.auge1 * .8)])) : M, 1, P.lid, nass);
    this.maleMaul(c); return true;
  }
  maleAuge(c, M, seite, lid, nass) {
    const P = this.P, X = (u) => (seite < 0 ? 501 - u * 139 : 556 + u * 113), Y = (v) => (seite < 0 ? 672 + v : 674 + v * .97), sp = seite < 0 ? 1 : .93;
    // geschlossenes Lid: Oberlid wandert auf die Linie des Unterlids
    const zu = klemm(lid), o = { u: [M.iu, mix(M.o1u, M.u1u, zu), mix(M.o2u, M.u2u, zu), M.au], v: [mix(M.iv, M.iv + 5, zu), mix(M.o1v, M.u1v * .8, zu), mix(M.o2v, M.u2v * .8, zu), mix(M.av, M.av + 8, zu)] };
    const oben = new Path2D(); oben.moveTo(X(o.u[0]), Y(o.v[0])); oben.bezierCurveTo(X(o.u[1]), Y(o.v[1]), X(o.u[2]), Y(o.v[2]), X(o.u[3]), Y(o.v[3]));
    const form = new Path2D(oben); form.bezierCurveTo(X(M.u2u), Y(Math.max(M.u2v, o.v[2])), X(M.u1u), Y(Math.max(M.u1v, o.v[1])), X(o.u[0]), Y(o.v[0])); form.closePath();
    const spalt = kurve(0, M.u1v - o.v[1], M.u2v - o.v[2], 0, .5);
    if (M.braue > .02) { c.globalAlpha = M.braue; c.strokeStyle = '#0a0909'; c.lineWidth = M.bd * sp; c.beginPath(); c.moveTo(X(M.b1u), Y(M.b1v)); c.quadraticCurveTo(X(M.b2u), Y(M.b2v), X(M.b3u), Y(M.b3v)); c.stroke(); c.globalAlpha = 1; }
    if (spalt > 1.5) {
      c.save(); c.clip(form);
      const g = c.createLinearGradient(0, Y(-40), 0, Y(48)); g.addColorStop(0, '#dcc9b0'); g.addColorStop(.55, '#f1e2cb'); g.addColorStop(1, '#ecdabf'); c.fillStyle = g; c.fillRect(330, 560, 380, 200);
      const px = X(M.pu) + P.blickX * 19, py = Y(M.pv) + P.blickY * 13 + zu * 17, R = M.pr * sp; c.fillStyle = '#0a0909'; c.beginPath(); c.ellipse(px, py, R, R * .97, 0, 0, 7); c.fill();
      c.fillStyle = '#f9f4ea'; c.beginPath(); c.ellipse(px + (seite < 0 ? 7 : -5) * sp, py - R * .36, R * .23, R * .21, -.4, 0, 7); c.fill();
      if (nass) { c.fillStyle = `rgba(214,232,238,${.75 * M.traenen})`; c.beginPath(); c.ellipse(px - 9, py + R * .45, R * .2, R * .12, 0, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(70,50,38,.34)'; c.lineWidth = 17; c.stroke(oben); // Schatten des Lids
      c.restore(); c.strokeStyle = '#0a0909'; c.lineWidth = 5; c.stroke(form);
    }
    c.strokeStyle = '#0a0909'; c.lineWidth = M.strich * sp; c.stroke(oben);
    if (M.schweif > .5) { const l = Math.hypot(X(o.u[3]) - X(o.u[2]), Y(o.v[3]) - Y(o.v[2])) || 1, ex = (X(o.u[3]) - X(o.u[2])) / l, ey = (Y(o.v[3]) - Y(o.v[2])) / l; c.lineWidth = M.strich * .6; c.beginPath(); c.moveTo(X(o.u[3]), Y(o.v[3])); c.lineTo(X(o.u[3]) + ex * M.schweif, Y(o.v[3]) + ey * M.schweif); c.stroke(); }
    if (nass) this.maleTraene(c, X(seite < 0 ? .72 : .74), Y(43), seite, M.traenen);
  }
  /** Tränenbahn wie in der Vorlage: Pfütze am Lid, schmale Spur, dicker Tropfen, der langsam läuft */
  maleTraene(c, x, y, seite, st) {
    const t = (this.traenenlauf * .36 + (seite < 0 ? 0 : .47)) % 1, lang = 62 * st, tr = y + 12 + (lang - 6) * weich(klemm(t * 1.25)), dick = 7 * st * (t < .8 ? 1 : 1 - (t - .8) * 3), s = seite;
    c.save(); c.globalAlpha = klemm(st * 1.4); c.fillStyle = '#b4ced8'; c.strokeStyle = '#46606c'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(x - 17 * st, y - 3); c.quadraticCurveTo(x, y + 5, x + 17 * st, y - 3); c.quadraticCurveTo(x + 13 * st, y + 7, x + 4 * st, y + 11); c.quadraticCurveTo(x + 2 + s, y + 26, x + 3 + 2 * s, y + lang); c.lineTo(x - 3 + 2 * s, y + lang); c.quadraticCurveTo(x - 5, y + 26, x - 5 * st, y + 11); c.quadraticCurveTo(x - 13 * st, y + 7, x - 17 * st, y - 3); c.closePath(); c.stroke(); c.fill();
    if (dick > 1) { const tx = x + 2 * s * ((tr - y) / 60); c.beginPath(); c.moveTo(tx, tr - dick * 2); c.bezierCurveTo(tx + dick * .8, tr - dick * .6, tx + dick * 1.15, tr + dick, tx, tr + dick * 1.1); c.bezierCurveTo(tx - dick * 1.15, tr + dick, tx - dick * .8, tr - dick * .6, tx, tr - dick * 2); c.stroke(); c.fill(); c.fillStyle = '#eef6f8'; c.beginPath(); c.ellipse(tx - dick * .3, tr, dick * .24, dick * .42, 0, 0, 7); c.fill(); }
    c.restore();
  }
  maleMaul(c) {
    const M = this.M, { u, o, my, sx, sy, ex, ey, sxr, syr, exr, eyr } = this.maulForm();
    const lippe = (c) => { c.moveTo(538 - ex, ey); c.quadraticCurveTo(538 - sx, sy, 538, my); c.quadraticCurveTo(538 + sxr, syr, 538 + exr, eyr); };
    if (o > .008) {
      // Unterlippe löst sich stufenlos von der Oberlippe
      const auf = stufe(0, .3, o), voll = Math.max(ey, eyr) + 15 + o * mix(52, 74, u) + M.tief, tief = mix(my, voll, auf), rand = new Path2D(); lippe(rand);
      const q = (a, b) => mix(a, b, auf), sr = exr * mix(1.02, .9, u), sl = ex * mix(1.02, .9, u);
      rand.bezierCurveTo(538 + q(exr + (sxr - exr) * .667, sr), q(eyr + (syr - eyr) * .667, mix(eyr, voll, .85)), 538 + q(sxr * .667, sr * .6), q(my + (syr - my) * .667, voll), 538, tief);
      rand.bezierCurveTo(538 - q(sx * .667, sl * .6), q(my + (sy - my) * .667, voll), 538 - q(ex + (sx - ex) * .667, sl), q(ey + (sy - ey) * .667, mix(ey, voll, .85)), 538 - ex, ey); rand.closePath();
      c.save(); c.clip(rand);
      const v = c.createLinearGradient(0, my, 0, tief); v.addColorStop(0, '#2a0b0d'); v.addColorStop(1, '#4c181c'); c.fillStyle = v; c.fillRect(400, 680, 280, 190);
      c.globalAlpha = stufe(.12, .3, o); c.fillStyle = '#c5747d'; c.beginPath(); c.ellipse(538, tief + 4, ex * .7, 16 + mix(30, 36, u) * o, 0, 0, 7); c.fill();
      c.strokeStyle = '#8f4650'; c.lineWidth = 3; c.beginPath(); c.moveTo(538, tief - 2); c.lineTo(538, tief - 16 * o - 8); c.stroke();
      c.globalAlpha *= 1 - stufe(.4, .8, u); c.fillStyle = '#efe6d6'; for (const s of [-1, 1]) { const zx = 538 + s * (.5 * sx + .25 * ex), zy = .25 * my + .5 * sy + .25 * ey; c.beginPath(); c.moveTo(zx - 7, zy - 6); c.lineTo(zx + 7, zy - 6); c.lineTo(zx + s, zy + 12 + 7 * o); c.closePath(); c.fill(); }
      c.restore(); c.lineWidth = mix(4.5, 6, auf); c.strokeStyle = '#080707'; c.stroke(rand);
    }
    c.strokeStyle = '#080707'; c.lineWidth = 5.4; c.beginPath(); lippe(c); c.stroke();
    // Steg zur Nase; beim einfachen Lächeln endet er kurz unter ihr
    c.beginPath(); c.moveTo(538, 714); c.lineTo(538, mix(my, 733, u * (1 - M.zacke))); c.stroke();
    if (u > .55) { c.globalAlpha = klemm((u - .55) * 3); c.lineWidth = 4.5; for (const s of [-1, 1]) { const x = 538 + s * (s < 0 ? ex : exr), y = s < 0 ? ey : eyr; c.beginPath(); c.moveTo(x - s * 5, y - 5); c.quadraticCurveTo(x + s * 4, y - 4, x + s * 5, y + 4); c.stroke(); } c.globalAlpha = 1; }
  }

  maleSchatten() {
    const c = leinwand(740, 90), x = c.getContext('2d'); x.scale(1, 90 / 740); const g = x.createRadialGradient(370, 370, 40, 370, 370, 370);
    g.addColorStop(0, 'rgba(22,17,14,.82)'); g.addColorStop(.62, 'rgba(22,17,14,.5)'); g.addColorStop(1, 'rgba(22,17,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 740, 740); return c;
  }
  // ---------- Zeichnen ----------
  zeichne() {
    if (this.aus || !this.gl || !this.s) return;
    const gl = this.gl, P = this.P, W = this.szene.width, Hh = this.szene.height, N = this.netz, schau = this.auftritt, lage = [this.s, this.ox, this.oy], kam = schau?.kamera();
    if (kam) { this.s *= kam.z; this.ox += kam.mx * lage[0] * (1 - kam.z) + kam.x * lage[0]; this.oy += kam.my * lage[0] * (1 - kam.z) + kam.y * lage[0]; }
    const sicht = [2 * this.s / W, -2 * this.s / Hh, 2 * this.ox / W - 1, 1 - 2 * this.oy / Hh];
    if (this.maleGesicht()) { gl.bindTexture(gl.TEXTURE_2D, N.kopf.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.gesicht); }
    // Sitzender und seitlicher Körper lösen sich während der Bewegung ab
    const um = klemm(Math.max(this.kauer.w, this.liegen.w)), sitz = 1 - stufe(.44, .52, um), seite = stufe(.2, .44, um), pf = stufe(.8, 1, this.liegen.w);
    const T = this.schwanzStart(); this.biege(N.schwanz, (x, y) => this.schwanzPunkt(x, y, T)); this.biege(N.kopf, (x, y) => this.kopfPunkt(x, y));
    if (sitz) this.biege(N.koerper, (x, y) => this.rumpf(x, y)); if (seite) this.biege(N.kauer, (x, y) => this.seite(x, y));
    if (pf) this.biege(N.pfoten, (x, y) => [x + 58 + (x - 508) * .12, y + 6 - (1 - pf) * 14]);
    const hoch = klemm(P.sprung / 130), sb = 1 - hoch * .35 - P.stauch * .5; this.biege(N.schatten, (x, y) => [430 + (x - 430) * sb * (1 + .08 * um) + 40 * um, 1250 + (y - 1250) * (1 - hoch * .3)]);
    gl.viewport(0, 0, W, Hh); gl.useProgram(this.prog); gl.uniform4f(this.u.sicht, ...sicht); gl.uniform1f(this.u.zeit, this.zeit);
    // Zottiges und glattes Fell teilen sich ein Netz. Beim Wechsel deckt erst das neue, dann verschwindet das alte.
    const A = this.A, X = this.tex, russ = this.russ, dunst = A.dunst * (this.ruhig ? .6 : 1), alt = 1 - stufe(.5, 1, A.fell), neu = stufe(0, .5, A.fell);
    const fell = (netz, n, deck, g) => { if (alt) { this.lege(netz, deck * alt, 0, netz.tex, g); if (russ && !neu) this.lege(netz, deck * russ, 0, X[n + '-russ']); } if (neu) { this.lege(netz, deck * neu, 0, X[n + '5'], g); if (russ) this.lege(netz, deck * neu * russ, 0, X[n + '5-russ']); } };
    gl.uniform1f(this.u.blitz, 0); gl.uniform1f(this.u.weiss, 0); this.lege(N.hintergrund, 1, A.klar < 1 ? dunst : 0); if (A.klar) this.lege(N.hintergrund, A.klar, dunst, X.hintergrund5); if (schau) { schau.hinten(gl, sicht); gl.useProgram(this.prog); } this.lege(N.schatten, 1 - hoch * .6);
    gl.uniform1f(this.u.blitz, this.blitz); if (schau) gl.uniform1f(this.u.weiss, schau.weiss); fell(N.schwanz, 'schwanz', 1, A.glanz * .5);
    if (seite) { this.lege(N.kauer, seite, 0, N.kauer.tex, A.glanz * .6); if (russ) this.lege(N.kauer, seite * russ, 0, X['kauer-russ']); }
    if (sitz) fell(N.koerper, 'koerper', sitz, A.glanz); this.lege(N.kopf, 1, 0, N.kopf.tex, A.glanz * .6); if (pf) this.lege(N.pfoten, pf);
    schau?.punkte(gl, sicht, true); this.zeichneVorn(); [this.s, this.ox, this.oy] = lage;
  }
  biege(n, f) { const r = n.ruh, z = n.neu; for (let i = 0; i < r.length; i += 2) { const p = f(r[i], r[i + 1]); z[i] = p[0]; z[i + 1] = p[1]; } const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, n.p); gl.bufferSubData(gl.ARRAY_BUFFER, 0, z); }
  lege(n, deck, dunst = 0, tex = n.tex, glanz = 0) { const gl = this.gl; gl.uniform1f(this.u.deck, deck); gl.uniform1f(this.u.dunst, dunst); gl.uniform1f(this.u.glanz, glanz); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindVertexArray(n.vao); gl.drawElements(gl.TRIANGLES, n.n, gl.UNSIGNED_SHORT, 0); }
  zeichneVorn() {
    const c = this.vx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.vorn.width, this.vorn.height);
    c.setTransform(this.s, 0, 0, this.s, this.ox, this.oy); this.vornMalen?.(c);
    const b = this.ball;
    if (b) {
      const h = klemm((1266 - b.r - b.y) / 420), d = b.druck || 0;
      c.fillStyle = `rgba(20,15,12,${.5 * (1 - h)})`; c.beginPath(); c.ellipse(b.x, 1265, b.r * (1.05 - h * .4), 7, 0, 0, 7); if (b.y < 1300) c.fill();
      const auf = klemm(b.alter / .12), g = b.r / 55 * mix(.45, 1, auf); c.save(); c.translate(b.x, b.y + b.r * d); c.scale(g * (1 + d), g * (1 - d)); c.rotate(b.dreh); c.drawImage(this.ballBild, -80, -80); c.restore();
    }
    for (const p of this.teile) {
      const t = p.t / p.d; if (t < 0) continue;
      if (p.stern) { const g = p.r * Math.sin(Math.PI * t); c.fillStyle = '#fff3d6'; c.beginPath(); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, l = i % 2 ? g * .24 : g; c.lineTo(p.x + Math.cos(w) * l, p.y + Math.sin(w) * l); } c.closePath(); c.fill(); continue; }
      c.fillStyle = `rgba(${p.russ ? '64,55,50' : '150,134,118'},${.55 * (1 - t) * Math.min(1, t * 8)})`; c.beginPath(); c.arc(p.x, p.y, p.r * (1 + t * 1.8), 0, 7); c.fill(); }
    c.lineCap = c.lineJoin = 'round';
    for (const p of this.zs) { const t = p.t / p.d, g = 11 + 17 * t, x = p.x + 46 * t + Math.sin(p.t * 1.9) * 9, y = p.y - 150 * t; c.globalAlpha = Math.min(1, t * 6) * (1 - t) ** .7; c.beginPath(); c.moveTo(x - g * .5, y - g * .6); c.lineTo(x + g * .5, y - g * .6); c.lineTo(x - g * .5, y + g * .6); c.lineTo(x + g * .5, y + g * .6); c.strokeStyle = '#1b1513'; c.lineWidth = 12; c.stroke(); c.strokeStyle = '#f8ecdb'; c.lineWidth = 5.5; c.stroke(); }
    c.globalAlpha = 1; this.auftritt?.vorn(c);
  }

  start() {
    this.stopp(); let alt = performance.now();
    const lauf = (n) => { this.lauf = requestAnimationFrame(lauf); const dt = (n - alt) / 1000; alt = n; this.schritt(dt); this.zeichne(); this.bei?.(dt); };
    this.lauf = requestAnimationFrame(lauf);
  }
  stopp() { cancelAnimationFrame(this.lauf); }
  /** Grafikspeicher freigeben, wenn die Bühne verschwindet */
  ende() { this.stopp(); this.aus = true; this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
}
