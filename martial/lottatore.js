'use strict';
/* G77 Martial Art - lottatori: stili di guardia, pugni, gomiti, calci, ginocchiate, cadute, vestiti */
const STILI = {
  boxe: { L: [.10, 1.49, .34], R: [-.10, 1.45, .25], pf: [[.15, .17], [-.16, -.21]], yaw: -.5, giu: .035, molla: .017, ritmo: 6.2, dita: 1, lean: .10, palmo: 'dentro' },
  kick: { L: [.13, 1.54, .37], R: [-.12, 1.53, .27], pf: [[.13, .15], [-.17, -.17]], yaw: -.4, giu: .02, molla: .014, ritmo: 5.4, dita: 1, lean: .02, palmo: 'dentro' },
  mma: { L: [.16, 1.42, .41], R: [-.15, 1.41, .29], pf: [[.19, .20], [-.21, -.22]], yaw: -.38, giu: .085, molla: .010, ritmo: 5, dita: .72, lean: .17, palmo: 'dentro' },
  karate: { L: [.05, 1.27, .50], R: [-.10, 1.14, .22], pf: [[.12, .34], [-.17, -.35]], yaw: -.62, giu: .115, molla: .013, ritmo: 7, dita: 1, lean: .0, palmo: 'dentro' },
  judo: { L: [.17, 1.27, .43], R: [-.17, 1.20, .37], pf: [[.22, .07], [-.22, -.05]], yaw: -.12, giu: .055, molla: .004, ritmo: 3, dita: .34, lean: .07, palmo: 'giu' },
  aikido: { L: [.02, 1.22, .52], R: [-.03, 1.03, .31], pf: [[.05, .24], [-.10, -.24]], yaw: -.5, giu: .05, molla: .002, ritmo: 2.2, dita: .10, lean: .0, palmo: 'taglio' },
  krav: { L: [.17, 1.47, .43], R: [-.16, 1.45, .35], pf: [[.18, .16], [-.19, -.20]], yaw: -.26, giu: .06, molla: .006, ritmo: 4, dita: .12, lean: .10, palmo: 'avanti' },
  jkd: { L: [.08, 1.26, .47], R: [-.05, 1.42, .25], pf: [[.12, .22], [-.13, -.22]], yaw: -.75, giu: .055, molla: .018, ritmo: 7.4, dita: .8, lean: .03, palmo: 'dentro', destro: true }
};
const CALCI = { // tipo: durata relativa, zona, angolo busto indietro, rotazione bacino
  frontale: { nome: 'Calcio frontale', ind: .22, yaw: .25, cam: [.09, .62, .16], polo: [.12, .75, 1], ft: -.25 },
  circolare: { nome: 'Calcio circolare', ind: .34, yaw: 1.2, cam: [.34, .60, -.10], polo: [.95, .35, .75], ft: .85, arco: .62 },
  laterale: { nome: 'Calcio laterale', ind: .52, yaw: 1.35, cam: [.12, .68, .18], polo: [.7, .5, .7], ft: -.1 },
  basso: { nome: 'Calcio basso', ind: .12, yaw: 1.0, cam: [.30, .42, -.12], polo: [.9, .1, .8], ft: .6, arco: .55 },
  ginocchio: { nome: 'Ginocchiata', ind: .20, yaw: .45, cam: [.09, .55, -.02], polo: [.05, .8, 1], ft: .5, gin: true }
};
const vmix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/* ---------- stoffe disegnate sul cartamodello (sinistra = davanti, destra = dietro) ---------- */
const PAN = { w: 2048, h: 1024, x: (m, dietro) => dietro ? 1536 - m * 682.67 : 512 + m * 682.67, y: z => 1024 - z * 640 };
const TESS = {};
function tessuto(chiave, f) { if (!TESS[chiave]) { const c = cnv(PAN.w, PAN.h), x = c.getContext('2d'); f(x); TESS[chiave] = mkTex(c); } return TESS[chiave]; }
function trama(x, col, k = .05, passo = 3) { x.fillStyle = col; x.fillRect(0, 0, PAN.w, PAN.h); for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * k})`; x.fillRect(Math.random() * PAN.w, Math.random() * PAN.h, passo, 1.5); } const g = x.createLinearGradient(0, 0, 512, 0); }
function lato(x, f) { for (const d of [false, true]) f((m) => PAN.x(m, d), d); }
function texGi(col, bordo, nome) {
  return tessuto('gi' + col + bordo + nome, x => {
    trama(x, col, .07);
    // cuciture
    x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 3; const Y = PAN.y;
    lato(x, (X, d) => { for (const s of [1, -1]) { x.beginPath(); x.moveTo(X(.2 * s), Y(1.5)); x.lineTo(X(.17 * s), Y(1.2)); x.stroke(); x.beginPath(); x.moveTo(X(.44 * s), Y(1.05)); x.lineTo(X(.54 * s), Y(1.18)); x.stroke(); } });
    x.beginPath(); x.moveTo(PAN.x(0, true), Y(1.5)); x.lineTo(PAN.x(0, true), Y(.75)); x.stroke();
    // apertura a V e bavero incrociato
    const X = m => PAN.x(m, false); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); x.moveTo(X(-.115), Y(1.6)); x.lineTo(X(-.082), Y(1.46)); x.lineTo(X(.004), Y(1.19)); x.lineTo(X(.082), Y(1.46)); x.lineTo(X(.115), Y(1.6)); x.fill(); x.globalCompositeOperation = 'source-over';
    const bav = (a, b, c) => { x.lineJoin = 'round'; for (const [w, k] of [[46, 'rgba(0,0,0,.28)'], [40, bordo], [30, 'rgba(255,255,255,.10)']]) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.moveTo(X(a), Y(1.62)); x.lineTo(X(a * .74), Y(1.46)); x.lineTo(X(b), Y(1.17)); x.lineTo(X(c), Y(.96)); x.lineTo(X(c * 1.12), Y(.74)); x.stroke(); } x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1.5; for (const o of [-9, 0, 9]) { x.beginPath(); x.moveTo(X(a) + o, Y(1.62)); x.lineTo(X(a * .74) + o, Y(1.46)); x.lineTo(X(b) + o, Y(1.17)); x.lineTo(X(c) + o, Y(.96)); x.lineTo(X(c * 1.12) + o, Y(.74)); x.stroke(); } };
    bav(-.135, .012, .075); bav(.135, -.012, -.085);
    // collo dietro
    x.fillStyle = bordo; x.fillRect(PAN.x(.1, true), Y(1.6), PAN.x(-.1, true) - PAN.x(.1, true), Y(1.475) - Y(1.6));
    drawG77(x, X(.085), Y(1.355), 46); x.textAlign = 'center'; x.fillStyle = 'rgba(20,20,24,.85)'; if (/^#[0-5]/.test(col)) x.fillStyle = 'rgba(255,255,255,.9)'; x.font = `900 58px ${FONT}`; x.fillText('G77', PAN.x(0, true), Y(1.30)); if (nome) { x.font = `800 30px ${FONT}`; x.fillText(nome, PAN.x(0, true), Y(1.23)); }
  });
}
function texCorti(col, bordo, nome, scr) {
  return tessuto('co' + col + bordo + nome, x => {
    trama(x, col, .05); const Y = PAN.y; lato(x, (X, d) => { for (const s of [1, -1]) { const a = X(.2 * s), b = X(.135 * s); x.fillStyle = bordo; x.fillRect(Math.min(a, b) - 14, Y(1.0), Math.abs(a - b) * .55 + 14, Y(.55) - Y(1.0)); } x.fillStyle = bordo; x.fillRect(X(d ? .4 : -.4), Y(.632), 546, 22); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(X(0), Y(1)); x.lineTo(X(0), Y(.8)); x.stroke(); });
    x.save(); x.fillStyle = scr || bordo; x.textAlign = 'center'; x.font = `900 32px ${FONT}`; x.fillText('G77', PAN.x(.075, false), Y(.70)); if (nome) { x.font = `900 ${nome.length > 7 ? 30 : 38}px ${FONT}`; x.fillText(nome, PAN.x(0, true), Y(.90)); } x.restore();
    const g = x.createLinearGradient(0, Y(1), 0, Y(.6)); g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(.2, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, PAN.w, PAN.h);
  });
}
function texFascia(col, nome, scr) { return tessuto('fa' + col + nome, x => { x.fillStyle = col; x.fillRect(0, 0, PAN.w, PAN.h); x.fillStyle = scr || '#111'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 24px ${FONT}`; for (const d of [false, true]) x.fillText(nome || 'G77', PAN.x(0, d), PAN.y(1.012)); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(0, PAN.y(1.05) + i * 1.6); x.lineTo(PAN.w, PAN.y(1.05) + i * 1.6); x.stroke(); } }); }
function texMaglia(col, bordo, scritta) {
  return tessuto('ma' + col + bordo + scritta, x => {
    trama(x, col, .05); const Y = PAN.y; lato(x, X => { for (const s of [1, -1]) { x.fillStyle = bordo; const a = X(.145 * s), b = X(.215 * s); x.fillRect(Math.min(a, b), Y(1.36), Math.abs(a - b), Y(.9) - Y(1.36)); } });
    drawG77(x, PAN.x(.035, false), Y(1.375), 54); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `900 46px ${FONT}`; x.fillText(scritta || 'G77', PAN.x(0, true), Y(1.32));
  });
}
function texCalzoni(col, bordo, tasche) {
  return tessuto('ca' + col + bordo + !!tasche, x => {
    trama(x, col, .07); const Y = PAN.y; lato(x, (X, d) => { for (const s of [1, -1]) { if (bordo) { x.strokeStyle = bordo; x.lineWidth = 13; x.beginPath(); x.moveTo(X(.188 * s), Y(1.0)); x.lineTo(X(.2 * s), Y(.1)); x.stroke(); } x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 3; x.beginPath(); x.moveTo(X(.11 * s), Y(.88)); x.lineTo(X(.12 * s), Y(.12)); x.stroke();
      if (tasche) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X(.165 * s) - 34, Y(.66), 68, 92); x.strokeRect(X(.165 * s) - 34, Y(.66), 68, 92); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(X(.165 * s) - 36, Y(.66), 72, 20); x.fillRect(X(.12 * s) - 40, Y(.53), 80, 74); } } if (!d) { x.beginPath(); x.moveTo(X(0), Y(1)); x.lineTo(X(0), Y(.85)); x.stroke(); } });
  });
}
let TELA_N = null;
function normaliStoffa() { // pieghe e trama come mappa di rilievo, ripetibile
  if (TELA_N) return TELA_N; const n = 256, H = new Float32Array(n * n), on = []; for (let k = 0; k < 26; k++) on.push([Math.round(rnd(-3, 3)), Math.round(rnd(1, 7)), rnd(0, 6.3), rnd(.2, 1)]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = 0; for (const [a, b, f, m] of on) h += Math.pow(.5 + .5 * Math.sin((a * x + b * y) / n * TAU + f), 3) * m / (1 + Math.hypot(a, b) * .3); h = h * .55 + ((x % 4 < 2) ^ (y % 4 < 2) ? .10 : 0); H[y * n + x] = h; }
  const c = cnv(n, n), q = c.getContext('2d'), im = q.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x], v = vnorm([-dx * 2, dy * 2, 1]), o = (y * n + x) * 4; im.data[o] = v[0] * 127 + 128; im.data[o + 1] = v[1] * 127 + 128; im.data[o + 2] = v[2] * 127 + 128; im.data[o + 3] = 255; } q.putImageData(im, 0, 0);
  return TELA_N = mkTex(c, { repeat: true });
}
const CINTURE = [['Bianca', '#f0f0ea'], ['Gialla', '#f2c81e'], ['Arancione', '#e8761a'], ['Verde', '#1f8a3c'], ['Blu', '#1d4fb8'], ['Marrone', '#5b3416'], ['Nera', '#111113']];
/* crea le parti del corpo vestito secondo la disciplina */
function vesti(corpo, cfg) {
  const T = CO.tinte[cfg.testa] || [1, 1, 1], tel = normaliStoffa(), pl = { pelle: 1, rough: .52, spec: .26, wrap: .28, rim: .12, rimCol: [.5, .42, .38], nor: texFile('corpo_n.webp', { nor: 1 }) };
  const pelle = mat({ ...pl, tex: texFile('corpo.webp'), color: T }), collo = mat({ ...pl, nor: null, color: T.map(v => v) }), testa = mat({ ...pl, nor: texFile('n_' + cfg.testa + '.webp', { nor: 1 }), tex: texFile('t_' + cfg.testa + '.webp') });
  const sto = (o) => mat({ nor: tel, norS: [9, 6], rough: .82, spec: .10, wrap: .12, rim: .10, rimCol: [.5, .5, .55], doubleSide: true, ...o }), P = (n, m) => corpo.parte(n, m), A = cfg.abito || 'boxe', seta = { rough: .38, spec: .5 };
  P('t_' + cfg.testa, testa); if (CO.parti['c_' + cfg.testa]) P('c_' + cfg.testa, mat({ tex: texFile('c_' + cfg.testa + '.webp', { vuoto: [0, 0, 0, 0] }), transparent: true, depthWrite: false, doubleSide: true, rough: .8, spec: .05, wrap: .3, color: [.75, .75, .75] }));
  const nudo = (...z) => z.forEach(k => P('p_' + k, pelle));
  if (A === 'gi' || A === 'hakama') {
    const col = cfg.gi || '#ecebe4', bor = cfg.bordo || col; nudo('busto', 'petto', 'avambracci', 'mani', 'piedi', 'polpacci'); P('collo', collo);
    P('giacca', sto({ tex: texGi(col, bor, cfg.nome || ''), taglio: .5 })); P('pantaloni', sto({ tex: texCalzoni(A === 'hakama' ? '#15161c' : col, null) })); corpo.cintura = P('cintura', sto({ color: C(CINTURE[cfg.cintura === undefined ? 6 : cfg.cintura][1], 1.1), rough: .7, norS: [30, 4] }));
  } else if (A === 'boxe' || A === 'kick' || A === 'mma') {
    P('collo', collo); nudo('busto', 'petto', 'braccia', 'avambracci', 'cosce', 'polpacci');
    if (A !== 'boxe' || cfg.guantiNudi) nudo('mani');
    if (A !== 'boxe') nudo('piedi');
    P('pantaloncini', sto({ ...(A === 'mma' ? {} : seta), tex: texCorti(cfg.corti || '#b3121a', cfg.bordo || '#ffd60a', cfg.nome || 'G77', cfg.scritta) })); P('fascia', sto({ tex: texFascia(cfg.bordo || '#ffd60a', cfg.nome || 'G77', cfg.scritta), norS: [2, 40] }));
    if (A === 'boxe') P('stivaletti', mat({ nor: tel, norS: [6, 6], color: C(cfg.scarpe || '#141416'), rough: .4, spec: .4, rim: .1 }));
    if (A === 'mma') { P('guantini', mat({ nor: tel, norS: [12, 8], color: C(cfg.guantini || '#141416'), rough: .45, spec: .45, rim: .12 })); }
    if (cfg.maglia) P('canotta', sto({ tex: texMaglia(cfg.maglia, cfg.bordo || '#fff', cfg.nome) }));
  } else { // allenatore, krav maga, jeet kune do
    P('collo', collo); nudo('petto', 'braccia', 'avambracci', 'mani'); P(cfg.canotta ? 'canotta' : 'maglia', sto({ tex: texMaglia(cfg.maglia || '#1c1c20', cfg.bordo || '#b3121a', cfg.nome || 'G77') }));
    P('pantaloni', sto({ tex: texCalzoni(cfg.pantaloni || '#202126', cfg.riga, A === 'tattico') })); P('scarpe', mat({ nor: tel, norS: [6, 6], color: C(cfg.scarpe || '#1a1a1c'), rough: .5, spec: .35, rim: .1 }));
    if (cfg.fasce) P('fasce', sto({ color: C(cfg.fasce), norS: [4, 50] }));
  }
  if (cfg.casco) P('casco', mat({ nor: tel, norS: [5, 5], color: C(cfg.casco), rough: .35, spec: .6, rim: .15 }));
  if (cfg.parastinchi) P('parastinchi', mat({ nor: tel, norS: [5, 5], color: C(cfg.parastinchi), rough: .4, spec: .5, rim: .12 }));
}

/* guantone (forma unica: verso le nocche = -Z). Il sinistro e' lo specchio del destro */
function fareGuantone(i, col, m) {
  const n = new Node(); col = { red: '#c4121a', blue: '#1746d0', black: '#17171a', gold: '#d8a10a', white: '#e8e8ea', green: '#127a3a', purple: '#5b22b8' }[col] || col; Object.assign(m, { color: C(col), rough: .34, spec: .6, rim: .16, nor: null });
  const pm = mat({ color: C(/e8e8ea|fff/.test(col) ? '#c4121a' : '#efefef'), rough: .5, spec: .3 }); if (!CO.parti.guantone_s) for (const k of ['guantone', 'polsino']) CO.parti[k + '_s'] = specchiaMesh(CO.geo[k]);
  const a = new Node(CO.parti['guantone' + (i ? '' : '_s')], m), b = new Node(CO.parti['polsino' + (i ? '' : '_s')], pm); const l = cnv(256, 128), x = l.getContext('2d'); x.fillStyle = '#111'; rr(x, 4, 4, 248, 120, 20); x.fill(); x.fillStyle = '#fff'; x.font = `900 78px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('G77', 128, 68);
  const et = new Node(MESH.plane, TEX.etG || (TEX.etG = mat({ tex: mkTex(l), rough: .5, spec: .3 }))); et.pos = [0, .0475, .092]; et.q = qmul(qaxis([1, 0, 0], -PI / 2 + .08), [0, 0, 0, 1]); et.s = [.055, .027, 1]; n.add(a, b, et); n.guanto = true; return n;
}
function specchiaMesh(g) { const o = G(); o.p = g.p.map((v, k) => k % 3 ? v : -v); o.n = g.n.map((v, k) => k % 3 ? v : -v); o.u = g.u.slice(); o.c = g.c.slice(); for (let k = 0; k < g.i.length; k += 3) o.i.push(g.i[k], g.i[k + 2], g.i[k + 1]); return mkMesh(o); }

class Fighter {
  constructor(cfg) {
    this.cfg = cfg; this.s = 1; this.pos = [0, 0, -1]; this.yaw = 0; this.fall = 0; this.crouch = 0; this.lean = 0; this.twist = 0; this.roll = 0; this.bob = Math.random() * 6; this.headKick = [0, 0]; this.headVel = [0, 0];
    this.corpo = new Corpo(); vesti(this.corpo, cfg); this.stile = STILI[cfg.stile || 'boxe']; this.nodes = [];
    this.root = new Node(); this.pelvis = new Node(); this.chest = new Node(); this.head = new Node(); this.nodes.push(this.root, ...this.corpo.nodi);
    this.gloveMat = [0, 1].map(() => mat({ rough: .34, spec: .6, rim: .16 }));
    this.guanti = cfg.abito === 'boxe' || cfg.abito === 'kick' || !cfg.abito;
    if (cfg.coach) {
      this.padMat = [0, 1].map(() => mat({ rough: .4, spec: .5 })); this.glove = [new Node(MESH.pad, this.padMat[0]), new Node(MESH.pad, this.padMat[1])]; this.padRingMat = [];
      const fm = mat({ tex: TEX.padFace, rough: .35, spec: .5 });
      for (let i = 0; i < 2; i++) { const m = mat({ unlit: true, color: [.4, .4, .4] }); this.padRingMat.push(m); const r = new Node(MESH.padRing, m); r.pos = [0, 0, .0445]; this.glove[i].add(r); const fa = new Node(MESH.disc, fm); fa.pos = [0, 0, .045]; fa.s = [.098, .098, 1]; this.glove[i].add(fa); }
    } else if (this.guanti) this.glove = [0, 1].map(i => fareGuantone(i, cfg.glove || '#161616', this.gloveMat[i]));
    else this.glove = [new Node(), new Node()];
    this.shadow = new Node(MESH.plane, mat({ tex: TEX.shadow, transparent: true, unlit: true, depthWrite: false })); this.shadow.q = qaxis([1, 0, 0], -PI / 2); this.shadow.s = [1.15, 1.15, 1];
    this.nodes.push(...this.glove, this.shadow);
    this.lead = this.stile.destro ? 1 : 0; this.guardLow = 0; this.highGuard = 0; this.limp = 0;
    this.arms = [0, 1].map(i => ({ i, ph: 'guard', t: 0, cur: this.guardPos(i), v: [0, 0, 0], goal: null, hold: null, holdN: [0, 0, 1], glow: 0 }));
    this.K = { ph: 'no', t: 0, c: 0, x: 0, i: 1 }; this.sp = { a: [0, 0, 0], v: [0, 0, 0] }; this.pas = [0, 0, 0]; this.occhi = 0; this.batti = 2; this.rag = null; this.ragK = 0;
    this.O = { pelP: [0, 1, 0], pelQ: [0, 0, 0, 1], chQ: [0, 0, 0, 1], hdQ: [0, 0, 0, 1], ha: [[0, 1, 0], [0, 1, 0]], poloB: [[0, -1, 0], [0, -1, 0]], palmo: [[1, 0, 0], [1, 0, 0]], dirM: [null, null], curl: [1, 1], an: [[0, 0, 0], [0, 0, 0]], poloG: [[0, 0, 1], [0, 0, 1]], ftQ: [[0, 0, 0, 1], [0, 0, 0, 1]], ftRel: [null, null], ftK: [0, 0] };
    this.teleport = true; this.guida = null; this.sguardo = null; this.vis = true; this.yawS = 0; this.fiato = 0;
  }
  stileSet(n) { this.stile = STILI[n]; this.lead = this.stile.destro ? 1 : 0; }
  addTo(p) { for (const n of this.nodes) p.add(n); }
  removeFrom(p) { for (const n of this.nodes) p.remove(n); }
  setVisible(v) { this.vis = v; for (const n of this.nodes) n.visible = v; }
  specchio(i) { return this.stile.destro ? 1 - i : i; }
  guardPos(i) {
    const S = this.stile || STILI.boxe, m = S.destro ? -1 : 1, b = (S.destro ? 1 - i : i) === 0 ? S.L : S.R, sx = i ? -1 : 1, low = this.guardLow || 0, hi = this.highGuard || 0;
    let p = [b[0] * m, b[1], b[2]]; p = vlerp(p, [.2 * sx, 1.15, .24], low * .85); p = vlerp(p, [.07 * sx, 1.57, .19], hi); if (this.limp) p = vlerp(p, [.26 * sx, .95, .08], this.limp); return p;
  }
  toLocal(w) { return m4pt(m4inv(this.root.world, new Float32Array(16)), w); }
  headWorld() { return this.pTesta || m4pt(this.head.world, [0, .1, .02]); }
  chestWorld() { return m4pt(this.chest.world, [0, .22, .04]); }
  bellyWorld() { return m4pt(this.chest.world, [0, -.06, .05]); }
  gambaWorld() { const o = this.O; return vlerp(o.an[this.lead], o.pelP, .42); }
  gloveWorld(i) { return this.pMano ? this.pMano[i] : this.glove[i].wpos(); }
  polso(i) { return this.corpo.P[RIP.arto[i].iH]; }
  throwPunch(i, kind, aimFn, tm, onImpact) {
    const a = this.arms[i]; if (a.ph !== 'guard' && a.ph !== 'hold') return false; a.ph = 'wind'; a.t = 0; a.kind = kind; a.aimFn = aimFn; a.tm = tm; a.onImpact = onImpact; a.start = a.cur.slice(); a.aim0 = aimFn();
    const sx = i ? -1 : 1, g = this.guardPos(i);
    a.wind = kind === 'straight' ? vadd(g, [0, -.02, -.08]) : kind === 'hook' ? vadd(g, [.15 * sx, -.03, -.05]) : kind === 'elbow' ? [.16 * sx, 1.44, .16] : kind === 'presa' ? vadd(g, [.03 * sx, 0, -.03]) : kind === 'fendente' ? [.1 * sx, 1.95, .02] : kind === 'taglio' ? [.42 * sx, 1.5, .1] : vadd(g, [-.02 * sx, -.24, -.05]); return true;
  }
  throwKick(i, kind, aimFn, tm, onImpact) {
    if (this.K.ph !== 'no') return false; this.K = { ph: 'wind', t: 0, i, kind, D: CALCI[kind], aimFn, tm, onImpact, c: 0, x: 0, aim: this.toLocal(aimFn()), glow: 0 }; return true;
  }
  busy() { return this.K.ph !== 'no' || this.arms.some(a => a.ph === 'wind' || a.ph === 'strike' || a.ph === 'rec'); }
  spinta(dirW, p) { const d = qrot(qinv(this.root.q), dirW); this.sp.v[0] += d[2] * p; this.sp.v[1] += -d[0] * p * .7; this.sp.v[2] += -d[0] * p * .5; this.occhi = .25; }
  /* caduta: da qui in poi comanda la fisica */
  cade(vel, giro = 0) { if (this.rag) return this.rag; const v0 = vel || [0, 0, 0], c = vlerp(this.corpo.P[RIP.arto[0].iT], this.corpo.P[RIP.arto[1].iT], .5); this.rag = new Caduta(this.corpo, (p) => { const h = clamp((p[1] - .1) / 1.4, 0, 1.2); let v = vmul(v0, .25 + .9 * h); if (giro) { const r = vsub(p, c); v = vadd(v, vmul(vcross(giro, r), 1)); } return v; }); this.ragK = 1; this.alzo = 0; for (const a of this.arms) { a.ph = 'guard'; a.glow = 0; } this.K = { ph: 'no', c: 0, x: 0, i: 1 }; return this.rag; }
  alzati() { if (!this.rag || this.alzo) return; const p = this.rag.p, c = vlerp(p[0], p[1], .5); this.pos = [c[0], 0, c[2]]; this.alzo = .001; this.teleport = true; }
  get aTerra() { return !!this.rag; }
  updateArm(a, dt) {
    const sx = a.i ? -1 : 1, S = this.stile;
    if (a.ph === 'wind') {
      a.t += dt / a.tm.wind; a.cur = vlerp(a.start, a.wind, smooth(a.t)); a.glow = a.tm.glow * Math.min(1, a.t); this.twT = -(a.i ? 1 : -.7) * .16;
      if (a.t >= 1) {
        a.ph = 'strike'; a.t = 0; const aimW = vlerp(a.aim0, a.aimFn(), a.tm.track || 0); a.aimW = aimW; let aim = this.toLocal(aimW); const sh = [.2 * sx, 1.42, .06], fr = vsub(aim, sh), reach = a.kind === 'elbow' ? .36 : .69; if (vlen(fr) > reach) aim = vadd(sh, vmul(vnorm(fr), reach));
        a.aim = vadd(aim, vmul(vnorm(vsub(aim, a.wind)), .03)); a.ctrl = a.kind === 'straight' || a.kind === 'presa' ? vlerp(a.wind, a.aim, .5) : a.kind === 'hook' || a.kind === 'taglio' ? [.44 * sx, a.aim[1] + .03, lerp(a.wind[2], a.aim[2], .6)] : a.kind === 'fendente' ? [a.aim[0], 1.98, a.aim[2] * .8] : a.kind === 'elbow' ? [.3 * sx, a.aim[1], .3] : [a.wind[0] * .5, a.aim[1] - .34, lerp(a.wind[2], a.aim[2], .65)];
        if (this.onWhoosh) this.onWhoosh(a);
      }
    } else if (a.ph === 'strike') {
      a.t += dt / a.tm.strike; const tt = Math.min(1, a.t); a.cur = bez(a.wind, a.ctrl, a.aim, tt * tt * (2 - tt)); a.glow *= .85; this.twT = (a.kind === 'straight' ? .42 : a.kind === 'presa' ? .1 : .62) * (a.i ? 1 : -.7); this.passoT = a.kind === 'presa' ? .05 : .075;
      if (a.t >= 1) { a.ph = 'rec'; a.t = 0; a.recFrom = a.cur.slice(); if (a.onImpact) a.onImpact(a); }
    } else if (a.ph === 'rec') { a.t += dt / a.tm.rec; a.cur = vlerp(a.recFrom, this.guardPos(a.i), smooth(a.t)); a.glow = 0; if (a.t >= 1) a.ph = 'guard'; }
    else if (a.ph === 'hold' && a.hold) a.cur = vlerp(a.cur, this.toLocal(a.hold), Math.min(1, dt * (a.holdSpeed || 9)));
    else { // guardia: molla, cosi' le mani hanno peso
      let g = this.guardPos(a.i); const n = this.bob * .37 + a.i * 2; g = vadd(g, [Math.sin(n * 1.7) * .012, Math.sin(n * 2.3 + 1) * .012 + Math.sin(this.bob) * S.molla * .8, Math.sin(n * 1.3) * .016]);
      if (this.K.c > .05) { const same = this.K.i === a.i; g = vlerp(g, same ? [.34 * sx, 1.12, -.12] : [.12 * sx, 1.5, .24], this.K.c * .8); }
      for (let k = 0; k < 3; k++) { a.v[k] += ((g[k] - a.cur[k]) * 190 - a.v[k] * 21) * dt; a.cur[k] += a.v[k] * dt; } return;
    }
    a.v = [0, 0, 0];
  }
  updateKick(dt) {
    const K = this.K; if (K.ph === 'no') return;
    if (K.ph === 'wind') { K.t += dt / K.tm.wind; K.c = smooth(Math.min(1, K.t)); K.glow = K.tm.glow * Math.min(1, K.t); if (K.t >= 1) { K.ph = 'strike'; K.t = 0; K.aimW = vlerp(K.aimW0 || K.aimFn(), K.aimFn(), 1); K.aim = this.toLocal(K.aimW); if (this.onWhoosh) this.onWhoosh(K); } else K.aim = this.toLocal(K.aimFn()); }
    else if (K.ph === 'strike') { K.t += dt / K.tm.strike; const t = Math.min(1, K.t); K.x = t * t * (3 - 2 * t); K.glow *= .8; if (K.t >= 1) { K.ph = 'tieni'; K.t = 0; if (K.onImpact) K.onImpact(K); } }
    else if (K.ph === 'tieni') { K.t += dt / .05; if (K.t >= 1) { K.ph = 'rec'; K.t = 0; } }
    else { K.t += dt / K.tm.rec; K.x = 1 - smooth(Math.min(1, K.t * 1.7)); K.c = 1 - smooth(clamp(K.t * 1.5 - .5, 0, 1)); if (K.t >= 1) { this.K = { ph: 'no', c: 0, x: 0, i: K.i }; this.footS && (this.footS[K.i] = null); } }
  }
  update(dt, t) {
    const s = this.s, S = this.stile, O = this.O, co = this.corpo, mir = S.destro ? -1 : 1; co.s = s; if (dt <= 0) dt = 1e-4;
    for (let k = 0; k < 2; k++) { this.headVel[k] += (-this.headKick[k] * 90 - this.headVel[k] * 11) * dt; this.headKick[k] += this.headVel[k] * dt; }
    for (let k = 0; k < 3; k++) { this.sp.v[k] += (-this.sp.a[k] * 120 - this.sp.v[k] * 13) * dt; this.sp.a[k] = clamp(this.sp.a[k] + this.sp.v[k] * dt, -.6, .6); }
    this.root.pos = [this.pos[0], this.pos[1] || 0, this.pos[2]]; this.root.q = qaxis([0, 1, 0], this.yaw); this.root.s = [s, s, s]; this.root.update(null);
    this.twT = 0; this.passoT = 0; this.updateKick(dt); for (const a of this.arms) this.updateArm(a, dt); const K = this.K, D = K.D, kc = K.c, kx = K.x;
    this.twist = lerp(this.twist, this.twT, Math.min(1, dt * (Math.abs(this.twT) > .3 ? 17 : 6))); this.pas[2] = lerp(this.pas[2], this.passoT, Math.min(1, dt * 12));
    this.fiato += dt * (1.7 + (this.affanno || 0) * 2.5); const resp = Math.sin(this.fiato);
    // piedi a passi: restano piantati e si spostano uno alla volta
    const rw = p => m4pt(this.root.world, p), pf = [0, 1].map(i => { const f = S.pf[this.specchio(i)]; return [f[0] * mir, .1, f[1]]; }); if (this.piediAp) for (let i = 0; i < 2; i++) pf[i][0] *= 1 + this.piediAp;
    if (!this.footW || this.teleport) { this.footW = pf.map(rw); this.footS = [null, null]; this.teleport = false; }
    const alz = [0, 0];
    for (let i = 0; i < 2; i++) {
      if (kc > 0 && K.i === i) { this.footS[i] = null; continue; } const tg = rw(pf[i]), st = this.footS[i];
      if (st) { st.t += dt / .19; const k = smooth(Math.min(1, st.t)), p = vlerp(st.from, tg, k); alz[i] = Math.sin(PI * Math.min(1, st.t)); p[1] += alz[i] * .05 * s; this.footW[i] = p; if (st.t >= 1) { this.footS[i] = null; this.footW[i] = tg; } }
      else { const d = Math.hypot(this.footW[i][0] - tg[0], this.footW[i][2] - tg[2]); if (d > .085 * s && !this.footS[1 - i] && (kc === 0 || d > .4)) this.footS[i] = { from: this.footW[i].slice(), t: 0 }; }
    }
    // bacino
    const rq = this.root.q, molla = Math.sin(this.bob * S.ritmo / 6.2) * S.molla, ky = kc ? -(K.i ? -1 : 1) * D.yaw * Math.max(kc * .45, kx) : 0; let pb = this.toLocal(vlerp(this.footW[0], this.footW[1], .5));
    pb = [lerp(0, pb[0], .55), 0, lerp(0, pb[2], .55)]; if (kc) { const su = this.toLocal(this.footW[1 - K.i]); pb = vlerp(pb, [su[0], 0, su[2] + .03 + (D.gin ? .22 * kx : .05 * kx)], kc * .75); }
    const giu = S.giu + this.crouch - molla - kc * .035 + this.sp.a[0] * .03, py = .915 - giu * 1.0; const byaw = S.yaw * mir * .55;
    const tilt = this.lean * .35, kind = kc ? D.ind * (1 + clamp(K.aim[1] - 1.05, 0, .6) * 1.7) * Math.max(kc * .35, kx) : 0;
    O.pelP = rw(vadd(pb, [Math.sin(this.bob * S.ritmo / 12.4) * .012, py, this.pas[2]])); O.pelQ = qmul(rq, qmul(qeuler(0, tilt - kind * .75 + this.crouch * .5, this.roll * .3), qeuler(byaw + this.twist * .75 + ky, 0, 0)));
    const chYaw = S.yaw * mir * .85 + this.twist * 1.35 + ky * .72 + this.sp.a[1] * .6;
    O.chQ = qmul(rq, qmul(qeuler(0, S.lean + this.lean * .8 + this.crouch * .75 - kind * .85 - this.headKick[0] * .3 - this.sp.a[0] * .5, this.roll - this.headKick[1] * .3 + this.sp.a[2] * .5), qeuler(chYaw, resp * .012, 0)));
    // testa: guarda l'avversario
    let ty = 0, tp = 0; const tgt = this.sguardo || P.head; { const h = co.P[CO.N.Head], l = qrot(qinv(rq), vsub(tgt, h)); ty = clamp(Math.atan2(l[0], l[2]), -1.1, 1.1); tp = clamp(-Math.atan2(l[1] - .1, Math.hypot(l[0], l[2])), -.5, .6); }
    this.gy = lerp(this.gy || 0, ty, Math.min(1, dt * 7)); this.gp = lerp(this.gp || 0, tp, Math.min(1, dt * 7));
    O.hdQ = qmul(rq, qeuler(this.gy + this.headKick[1] * .8, this.gp + .06 - this.headKick[0] * 1.0, this.roll * .5 + this.headKick[1] * .5 + Math.sin(this.fiato * .4) * .02));
    // gambe
    for (let i = 0; i < 2; i++) {
      const sx = i ? -1 : 1, q = this.specchio(i), fy = byaw * .9 + sx * .16 - (q === 1 ? .28 * mir : 0) + (kc && K.i !== i ? ky * .75 : 0) + this.twist * (q === 1 ? .5 : 0); O.ftRel[i] = null; O.ftK[i] = 0; O.punta = O.punta || [0, 0];
      let an = this.footW[i].slice(), pol = qrot(rq, qrot(qaxis([0, 1, 0], fy), [.1 * sx, .05, 1])); const tac = q === 1 ? .028 + Math.max(0, this.twist * (i ? 1 : -1)) * .10 : 0; an[1] += tac * s;
      O.ftQ[i] = qmul(rq, qeuler(fy, tac * 5 + alz[i] * .35, 0)); O.punta[i] = tac * 5;
      if (kc && K.i === i) {
        const R0 = this.toLocal(this.footW[i]), cam = [D.cam[0] * sx, D.cam[1], D.cam[2]]; let A = K.aim, hp = [.09 * sx, .95, pb[2]]; if (D.gin) A = [.04 * sx, .76, .20]; else { const v = vsub(A, hp), l = vlen(v); if (l > .79) A = vadd(hp, vmul(v, .79 / l)); }
        let p = vlerp(R0, cam, kc); if (D.arco) p = bez(p, [D.arco * sx, lerp(A[1], cam[1], .3), lerp(cam[2], A[2], .7)], A, kx); else p = vlerp(p, A, kx);
        an = rw(p); const pl = qrot(rq, vnorm([D.polo[0] * sx, D.polo[1], D.polo[2]])); pol = vnorm(vlerp(pol, pl, kc)); O.ftRel[i] = D.ft; O.ftK[i] = kc; this.pPiede = an; if (kx <= 0 && K.ph === 'rec' && kc < .02) this.footW[i] = rw(pf[i]);
      }
      O.an[i] = an; O.poloG[i] = vnorm(pol);
    }
    // braccia
    for (let i = 0; i < 2; i++) {
      const a = this.arms[i], sx = i ? -1 : 1, h = rw(a.cur), L = v => vnorm(qrot(rq, v)); O.ha[i] = h; O.dirM[i] = null;
      let pol = [.5 * sx, -1, -.45], pal = S.palmo === 'giu' ? [-.25 * sx, -1, .1] : S.palmo === 'avanti' ? [-.1 * sx, -.1, 1] : S.palmo === 'taglio' ? [-1 * sx, 0, 0] : [-1 * sx, .1, -.25], cu = S.dita;
      const att = a.ph === 'strike' ? Math.min(1, a.t * 1.4) : a.ph === 'rec' ? 1 - Math.min(1, a.t * 1.6) : 0;
      if (att) { if (a.kind === 'straight') { pal = vlerp(pal, S === STILI.jkd ? [-1 * sx, 0, 0] : [-.1 * sx, -1, .1], att); pol = vlerp(pol, [.55 * sx, -.9, 0], att); cu = 1; } else if (a.kind === 'hook') { pal = vlerp(pal, [-.2 * sx, -.5, -1], att); pol = vlerp(pol, [1 * sx, .1, -.3], att); cu = 1; } else if (a.kind === 'upper') { pal = vlerp(pal, [0, .2, -1], att); cu = 1; } else if (a.kind === 'elbow') { pol = vlerp(pol, [.5 * sx, .25, 1], att); pal = vlerp(pal, [0, -1, 0], att); cu = .7; } else if (a.kind === 'presa') { pal = vlerp(pal, [-.35 * sx, -.6, .4], att); cu = .15; } else if (a.kind === 'fendente' || a.kind === 'taglio') { pal = vlerp(pal, a.kind === 'taglio' ? [0, -1, 0] : [-1 * sx, 0, 0], att); cu = this.arma ? .95 : .05; } }
      if (this.arma && i === this.armaM) cu = .95; if (a.apri !== undefined) cu = a.apri;
      if (this.limp) { pol = [.3 * sx, -.4, -1]; pal = [-1 * sx, 0, 0]; }
      if (a.ph === 'hold') { pol = a.polo || [.8 * sx, -1, -.3]; pal = a.pal || [-.3 * sx, -.2, 1]; if (this.cfg.coach) cu = a.apri !== undefined ? a.apri : .8; }
      O.poloB[i] = L(pol); O.palmo[i] = L(pal); O.curl[i] = lerp(O.curl[i], cu, Math.min(1, dt * 16));
    }
    // battito di ciglia e bocca
    this.batti -= dt; if (this.batti < 0) this.batti = rnd(1.8, 5); this.occhi = Math.max(0, this.occhi - dt); O.occhi = this.batti < .12 || this.occhi > 0 || this.rag && !this.alzo ? 1 : .12; O.bocca = this.occhi > 0 ? .22 : .03 + Math.max(0, resp) * .05 * (1 + (this.affanno || 0));
    if (this.extra) this.extra(O, dt);
    if (this.rag) {
      if (!this.alzo) { this.rag.passo(dt); this.rag.posa(O, 1); if (this.rag.urto) { if (this.onUrto) this.onUrto(this.rag.urto); this.rag.urto = 0; } }
      else { this.alzo += dt / 1.15; const k = 1 - smooth(clamp(this.alzo, 0, 1)); this.crouch = .30 * Math.sin(PI * clamp(this.alzo * .9 + .1, 0, 1)); this.rag.posa(O, k); if (this.alzo >= 1) { this.rag = null; this.alzo = 0; this.crouch = 0; this.teleport = true; } }
    }
    co.posa(O);
    // riferimenti per colpi e attrezzi
    const N = CO.N; this.chest.world = m4compose(co.P[N.Spine1], O.chQ, [s, s, s], new Float32Array(16)); this.head.world = m4compose(co.P[N.Head], O.hdQ, [s, s, s], new Float32Array(16)); this.pTesta = m4pt(this.head.world, [0, .09, .02]);
    this.pMano = [0, 1].map(i => { const h = co.P[RIP.arto[i].iH]; return vadd(h, vmul(qrot(co.Q[RIP.arto[i].iH], RIP.arto[i].pugno), s * .8)); });
    for (let i = 0; i < 2; i++) {
      const g = this.glove[i], a = this.arms[i], w = co.P[RIP.arto[i].iH], el = this.corpo.gom[i], fd = vnorm(vsub(w, el)); g.s = [s, s, s];
      if (this.cfg.coach) { g.pos = O.ha[i]; g.q = a.ph === 'hold' ? qnlerp(g.q, qfromto([0, 0, 1], a.holdN), Math.min(1, dt * 12)) : qfromto([0, 0, -1], fd); }
      else if (g.guanto) { g.pos = vadd(w, vmul(fd, .066 * s)); g.s = [s * .92, s * .92, s * .92]; const y = vmul(co.Q[RIP.arto[i].iH] ? qrot(co.Q[RIP.arto[i].iH], RIP.arto[i].pn) : [0, -1, 0], -1), z = vmul(fd, -1), x = vnorm(vcross(y, z)); g.q = qmat(x, vcross(z, x), z); this.gloveMat[i].emis = [a.glow * 1.1, a.glow * .35, 0]; }
      else if (a.glow > .05) { }
      if (!this.guanti && !this.cfg.coach) g.pos = this.pMano[i]; g.update(null);
    }
    const pw = O.pelP; this.shadow.pos = [pw[0], .006 + (this.pos[1] || 0), pw[2]]; this.shadow.mat.alpha = clamp(1.4 - pw[1] * .5, .5, 1);
  }
}
