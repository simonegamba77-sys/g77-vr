'use strict';
/* G77 Martial Art - by Simone Gamba
   Corpi veri (Microsoft Rocketbox, licenza MIT) mossi dalle ossa, con caduta fisica. */
const CO = { ok: false, R: [], N: {}, parti: {}, tex: {}, tinte: {} };
const BN = 55;
/* legge un file: da dentro la pagina (versione HTML unica, senza usare la rete) o dal sito, con piu' tentativi */
async function leggi(f) {
  const d = window.G77_FILE && window.G77_FILE[f];
  if (d) { const i = d.indexOf(','), t = atob(d.slice(i + 1)), u = new Uint8Array(t.length); for (let k = 0; k < t.length; k++) u[k] = t.charCodeAt(k); return new Blob([u], { type: d.slice(5, d.indexOf(';')) }); }
  let er; for (let k = 0; k < 6; k++) { try { const r = await fetch('corpi/' + f + (k ? '?r=' + Date.now() : ''), k ? { cache: 'reload' } : {}); if (!r.ok) throw new Error(f + ' risposta ' + r.status); return await r.blob(); } catch (e) { er = e; await new Promise(q => setTimeout(q, 400 * (k + 1))); } } throw er;
}
const qmat = (x, y, z) => { // base ortonormale -> quaternione
  const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], tr = m00 + m11 + m22; let s;
  if (tr > 0) { s = Math.sqrt(tr + 1) * 2; return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
  if (m00 > m11 && m00 > m22) { s = Math.sqrt(1 + m00 - m11 - m22) * 2; return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  if (m11 > m22) { s = Math.sqrt(1 + m11 - m00 - m22) * 2; return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
  s = Math.sqrt(1 + m22 - m00 - m11) * 2; return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
};
const qbase = (d, n) => { // d = asse y, n ~ asse x
  const y = vnorm(d); let x = vsub(n, vmul(y, vdot(n, y))); if (vlen(x) < 1e-5) x = vsub(Math.abs(y[0]) < .8 ? [1, 0, 0] : [0, 0, 1], [0, 0, 0]), x = vsub(x, vmul(y, vdot(x, y))); x = vnorm(x); return qmat(x, y, vcross(x, y));
};
const qtwist = (q, ax) => { const d = q[0] * ax[0] + q[1] * ax[1] + q[2] * ax[2]; let r = [ax[0] * d, ax[1] * d, ax[2] * d, q[3]]; const l = Math.hypot(...r); if (l < 1e-6) return [0, 0, 0, 1]; if (r[3] < 0) r = r.map(v => -v); return r.map(v => v / l); };
const qpart = (q, k) => qnlerp([0, 0, 0, 1], q, k);

async function caricaCorpi(base = 'corpi/') {
  const b = await new Response(await leggi('corpo.bin')).arrayBuffer(), dv = new DataView(b), hl = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), o0 = 4 + hl;
  CO.R = H.riposo; H.ossa.forEach((n, i) => CO.N[n] = i); CO.tinte = H.tinte; CO.base = base;
  for (const n in H.parti) {
    const [o, nv, ni] = H.parti[n], g = G(); g.c = []; g.j = []; g.w = [];
    for (let v = 0; v < nv; v++) {
      const p = o0 + o + v * 32; for (let k = 0; k < 3; k++) g.p.push(dv.getInt16(p + k * 2, true) / 14000); for (let k = 0; k < 3; k++) g.n.push(dv.getInt8(p + 8 + k) / 127);
      g.u.push(dv.getFloat32(p + 12, true), dv.getFloat32(p + 16, true)); for (let k = 0; k < 4; k++) { g.j.push(dv.getUint8(p + 20 + k)); g.w.push(dv.getUint8(p + 24 + k) / 255); } for (let k = 0; k < 3; k++) g.c.push(dv.getUint8(p + 28 + k) / 127.5);
    }
    g.i = Array.from(new Uint16Array(b.slice(o0 + o + nv * 32, o0 + o + nv * 32 + ni * 2))); if (n === 'guantone' || n === 'polsino') { g.j = g.w = null; (CO.geo = CO.geo || {})[n] = g; } CO.parti[n] = mkMesh(g);
  }
  preparaRiposo(); CO.ok = true;
}
/* texture da file (webp) */
function texFile(f, opt = {}) {
  const k = f; if (CO.tex[k]) return CO.tex[k];
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(opt.nor ? [128, 128, 255, 255] : opt.vuoto || [150, 115, 95, 255])); t.mip = true; CO.tex[k] = t;
  CO.attesa = (CO.attesa || 0) + 1;
  leggi(f).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(im => {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const w = opt.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    if (GLX.aniso) gl.texParameterf(gl.TEXTURE_2D, GLX.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); CO.attesa--;
  }).catch(e => { CO.attesa--; console.warn('texture', f, e); });
  return t;
}
const RIP = {};
function preparaRiposo() {
  const R = n => CO.R[CO.N[n]], L = {};
  L.uL = vdist(R('L UpperArm'), R('L Forearm')); L.fL = vdist(R('L Forearm'), R('L Hand')); L.tL = vdist(R('L Thigh'), R('L Calf')); L.cL = vdist(R('L Calf'), R('L Foot'));
  L.arto = [0, 1].map(i => {
    const S = i ? 'R ' : 'L ', a = R(S + 'UpperArm'), e = R(S + 'Forearm'), h = R(S + 'Hand'), d = vnorm(vsub(h, a)), t = vdot(vsub(e, a), d), pole = vnorm(vsub(e, vadd(a, vmul(d, t)))), n = vnorm(vcross(pole, d)), u = vnorm(vsub(e, a)), f = vnorm(vsub(h, e));
    const f1 = R(S + 'Finger1'), f4 = R(S + 'Finger4'), hd = vnorm(vsub(vlerp(f1, f4, .5), h)); let pn = vcross(hd, vsub(f1, f4)); if (i) pn = vmul(pn, -1); pn = vnorm(vsub(pn, vmul(hd, vdot(pn, hd))));
    const hp = R(S + 'Thigh'), kn = R(S + 'Calf'), an = R(S + 'Foot'), ld = vnorm(vsub(an, hp)), ln = vnorm(vcross([0, 0, 1], ld));
    const dita = []; for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { const q = R(S + 'Finger' + k + (j || '')), nx = j < 2 ? R(S + 'Finger' + k + (j + 1)) : null, pv = j ? R(S + 'Finger' + k + (j > 1 ? j - 1 : '')) : h; const dd = nx ? vnorm(vsub(nx, q)) : vnorm(vsub(q, pv)); dita.push({ i: CO.N[S + 'Finger' + k + (j || '')], p: j ? CO.N[S + 'Finger' + k + (j > 1 ? j - 1 : '')] : CO.N[S + 'Hand'], off: vsub(q, pv), ax: vnorm(vcross(dd, k ? pn : j ? vadd(vmul(vnorm(vsub(f4, f1)), .8), vmul(pn, .45)) : vadd(pn, vmul(vnorm(vsub(f4, f1)), .25)))), ang: k ? [1.3, 1.7, 1.05][j] : [.62, .75, .95][j] }); }
    return { iU: CO.N[S + 'UpperArm'], iF: CO.N[S + 'Forearm'], iH: CO.N[S + 'Hand'], iC: CO.N[S + 'Clavicle'], iT: CO.N[S + 'Thigh'], iK: CO.N[S + 'Calf'], iA: CO.N[S + 'Foot'], iO: CO.N[S + 'Toe0'], bU: qinv(qbase(u, n)), bF: qinv(qbase(f, n)), f, hd, pn, bH: qinv(qbase(hd, pn)), pugno: vsub(vlerp(f1, f4, .5), h), bT: qinv(qbase(vnorm(vsub(kn, hp)), ln)), bC: qinv(qbase(vnorm(vsub(an, kn)), ln)), dita };
  });
  Object.assign(RIP, L);
}
const UBO0 = { b: null };
class Corpo {
  constructor() { this.B = new Float32Array(BN * 12); this.P = CO.R.map(p => p.slice()); this.Q = CO.R.map(() => [0, 0, 0, 1]); this.ubo = gl.createBuffer(); this.sporco = true; gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, this.B.byteLength, gl.DYNAMIC_DRAW); this.nodi = []; this.s = 1; }
  parte(nome, m, vis = true) { const n = new Node(CO.parti[nome], m); n.corpo = this; n.visible = vis; n.nome = nome; this.nodi.push(n); return n; }
  osso(i, p, q, s = this.s) {
    const r = CO.R[i], [x, y, z, w] = q, b = this.B, o = i * 12, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    const a = [(1 - yy - zz) * s, (xy - wz) * s, (xz + wy) * s, (xy + wz) * s, (1 - xx - zz) * s, (yz - wx) * s, (xz - wy) * s, (yz + wx) * s, (1 - xx - yy) * s];
    for (let k = 0; k < 3; k++) { b[o + k * 4] = a[k * 3]; b[o + k * 4 + 1] = a[k * 3 + 1]; b[o + k * 4 + 2] = a[k * 3 + 2]; b[o + k * 4 + 3] = p[k] - a[k * 3] * r[0] - a[k * 3 + 1] * r[1] - a[k * 3 + 2] * r[2]; }
    this.P[i] = p; this.Q[i] = q;
  }
  figlio(i, padre, q) { const p = vadd(this.P[padre], vmul(qrot(this.Q[padre], vsub(CO.R[i], CO.R[padre])), this.s)); this.osso(i, p, q); return p; }
  invia() { gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.B); }
  mano(i, H, qH, curl) { // mano e dita (curl 0 = aperta, 1 = pugno)
    const A = RIP.arto[i]; this.osso(A.iH, H, qH);
    for (const d of A.dita) { const pq = this.Q[d.p], p = vadd(this.P[d.p], vmul(qrot(pq, d.off), this.s)); this.osso(d.i, p, qmul(pq, qaxis(d.ax, d.ang * curl))); }
  }
  /* posa completa. Tutto nel mondo; le rotazioni sono differenze dalla posa di riposo (persona rivolta a +Z) */
  posa(o) {
    const N = CO.N, s = this.s;
    this.osso(N.Pelvis, o.pelP, o.pelQ);
    this.figlio(N.Spine, N.Pelvis, qnlerp(o.pelQ, o.chQ, .3)); this.figlio(N.Spine1, N.Spine, qnlerp(o.pelQ, o.chQ, .68)); this.figlio(N.Spine2, N.Spine1, o.chQ);
    this.figlio(N.Neck, N.Spine2, qnlerp(o.chQ, o.hdQ, .45)); this.figlio(N.Head, N.Neck, o.hdQ);
    this.figlio(N.MJaw, N.Head, qmul(o.hdQ, qaxis([1, 0, 0], o.bocca || 0)));
    for (const e of ['LEyeBlinkTop', 'REyeBlinkTop']) { const p = this.figlio(N[e], N.Head, o.hdQ); if (o.occhi) this.osso(N[e], vadd(p, vmul(qrot(o.hdQ, [0, -.011, .003]), s * o.occhi)), o.hdQ); }
    for (let i = 0; i < 2; i++) {
      const A = RIP.arto[i], sx = i ? -1 : 1, sh0 = vadd(this.P[N.Spine2], vmul(qrot(o.chQ, vsub(CO.R[A.iU], CO.R[N.Spine2])), s)), v = qrot(qinv(o.chQ), vmul(vsub(o.ha[i], sh0), 1 / (s * .6)));
      const avanti = clamp(v[2], -.4, 1) * .4, su = clamp(v[1] + .15, 0, 1) * .4, qC = qmul(o.chQ, qmul(qaxis([0, 1, 0], -sx * avanti), qaxis([0, 0, 1], sx * su)));
      this.figlio(A.iC, N.Spine2, qC); const sh = vadd(this.P[A.iC], vmul(qrot(qC, vsub(CO.R[A.iU], CO.R[A.iC])), s));
      const pg = vlen(A.pugno) * (o.pugno ? o.pugno[i] : 1), [el, fi] = ik2(sh, o.ha[i], RIP.uL * s, (RIP.fL + pg) * s, o.poloB[i]);
      const d = vnorm(vsub(fi, sh)), n = vnorm(vcross(o.poloB[i], d)), u = vnorm(vsub(el, sh)), f = vnorm(vsub(fi, el)), wr = vadd(el, vmul(f, RIP.fL * s));
      this.osso(A.iU, sh, qmul(qbase(u, n), A.bU));
      const qF = qmul(qbase(f, n), A.bF), qH = o.haQ && o.haQ[i] ? o.haQ[i] : qmul(qbase(o.dirM && o.dirM[i] ? vnorm(vlerp(f, o.dirM[i], .8)) : f, o.palmo[i]), A.bH);
      this.osso(A.iF, el, qmul(qF, qpart(qtwist(qmul(qinv(qF), qH), A.f), .5))); this.mano(i, wr, qH, o.curl[i]);
      this.gom = this.gom || []; this.gom[i] = el;
      // gambe
      const hp = vadd(o.pelP, vmul(qrot(o.pelQ, vsub(CO.R[A.iT], CO.R[N.Pelvis])), s)), [kn, an] = ik2(hp, o.an[i], RIP.tL * s, RIP.cL * s, o.poloG[i]);
      const ld = vnorm(vsub(an, hp)), ln = vnorm(vcross(o.poloG[i], ld));
      this.osso(A.iT, hp, qmul(qbase(vnorm(vsub(kn, hp)), ln), A.bT)); this.osso(A.iK, kn, qmul(qbase(vnorm(vsub(an, kn)), ln), A.bC));
      this.osso(A.iA, an, o.ftQ[i]); this.figlio(A.iO, A.iA, qmul(o.ftQ[i], qaxis([1, 0, 0], -(o.punta ? o.punta[i] : 0))));
    }
    this.invia();
  }
}

/* ---------- caduta fisica: punti collegati (Verlet) ---------- */
const RG = { hL: 0, hR: 1, sL: 2, sR: 3, te: 4, eL: 5, eR: 6, mL: 7, mR: 8, kL: 9, kR: 10, aL: 11, aR: 12 }, RGR = [.1, .1, .1, .1, .1, .05, .05, .045, .045, .06, .06, .07, .07];
class Caduta {
  constructor(c, vel) {
    const A = RIP.arto, P = c.P, gm = i => A[i]; this.s = c.s;
    this.p = [P[A[0].iT], P[A[1].iT], P[A[0].iU], P[A[1].iU], vadd(P[CO.N.Head], qrot(c.Q[CO.N.Head], [0, .1 * c.s, .02])), P[A[0].iF], P[A[1].iF], P[A[0].iH], P[A[1].iH], P[A[0].iK], P[A[1].iK], P[A[0].iA], P[A[1].iA]].map(v => v.slice());
    this.o = this.p.map((v, i) => vsub(v, vmul(vel(v, i), 1 / 240))); this.pin = {}; this.t = 0; this.fermo = 0; this.urto = 0;
    const L = [], l = (a, b, k = 1, r) => L.push([a, b, r || vdist(this.p[a], this.p[b]), k]), R0 = n => CO.R[CO.N[n]], rd = (a, b) => vdist(R0(a), R0(b)) * c.s;
    l(0, 1); l(2, 3); const tr = rd('L Thigh', 'L UpperArm'), dg = rd('L Thigh', 'R UpperArm'); l(0, 2, .25, tr); l(1, 3, .25, tr); l(0, 3, .2, dg); l(1, 2, .2, dg);
    const ht = vdist(vadd(R0('Head'), [0, .1, .02]), R0('L UpperArm')) * c.s; l(4, 2, .8, ht); l(4, 3, .8, ht); this.collo = [vdist(vadd(R0('Head'), [0, .1, 0]), R0('Pelvis')) * c.s];
    for (let i = 0; i < 2; i++) { l(2 + i, 5 + i, 1, RIP.uL * c.s); l(5 + i, 7 + i, 1, RIP.fL * c.s); l(i, 9 + i, 1, RIP.tL * c.s); l(9 + i, 11 + i, 1, RIP.cL * c.s); }
    this.L = L; this.min = [[4, 0, .52], [4, 1, .52], [7, 2, .16], [8, 3, .16], [9, 10, .1], [11, 12, .1], [11, 0, .3], [12, 1, .3], [5, 6, .24], [9, 2, .26], [10, 3, .26]].map(([a, b, d]) => [a, b, d * c.s]);
  }
  passo(dt) {
    this.t += dt; const n = Math.max(1, Math.round(dt * 240)), h = 1 / 240, p = this.p, o = this.o; let mv = 0;
    for (let q = 0; q < n; q++) {
      for (let i = 0; i < 13; i++) {
        const a = p[i], b = o[i], fl = a[1] < RGR[i] * this.s + .012, f = fl ? .90 : .9985; const v = [(a[0] - b[0]) * f, (a[1] - b[1]) * .9985 - 9.8 * h * h, (a[2] - b[2]) * f]; o[i] = a; p[i] = vadd(a, v); mv = Math.max(mv, vlen(v) / h);
      }
      for (let it = 0; it < 5; it++) {
        for (const [a, b, r, k] of this.L) { const d = vsub(p[b], p[a]), l = vlen(d) || 1e-6, e = (l - r) / l * .5 * k; p[a] = vadd(p[a], vmul(d, e)); p[b] = vsub(p[b], vmul(d, e)); }
        for (const [a, b, r] of this.min) { const d = vsub(p[b], p[a]), l = vlen(d) || 1e-6; if (l < r) { const e = (l - r) / l * .5; p[a] = vadd(p[a], vmul(d, e)); p[b] = vsub(p[b], vmul(d, e)); } }
        // ginocchia e gomiti non si piegano al contrario
        const x = vnorm(vsub(p[0], p[1])), up = vnorm(vsub(vlerp(p[2], p[3], .5), vlerp(p[0], p[1], .5))), fr = vcross(x, up);
        for (let i = 0; i < 2; i++) { const m = vlerp(p[i], p[11 + i], .5), k = vdot(vsub(p[9 + i], m), fr); if (k < .02) p[9 + i] = vadd(p[9 + i], vmul(fr, (.02 - k) * .5)); const me = vlerp(p[2 + i], p[7 + i], .5), ke = vdot(vsub(p[5 + i], me), fr); if (ke > 0) p[5 + i] = vsub(p[5 + i], vmul(fr, ke * .3)); }
        for (const k in this.pin) { const t = this.pin[k](); p[k] = vlerp(p[k], t, .6); }
        for (let i = 0; i < 13; i++) { const r = RGR[i] * this.s; if (p[i][1] < r) { const vy = (o[i][1] - p[i][1]) / h; if (vy > 1.6 && i < 5) this.urto = Math.max(this.urto, vy); p[i][1] = r; } }
      }
    }
    this.vel = mv; this.fermo = mv < .5 ? this.fermo + dt : 0;
  }
  posa(o, k = 1) {
    const p = this.p, ph = vlerp(p[0], p[1], .5), ps = vlerp(p[2], p[3], .5), up = vnorm(vsub(ps, ph)), q = (a, b, u) => qbase(u, vsub(a, b)), pq = q(p[0], p[1], up), cq = q(p[2], p[3], up), hq = qnlerp(cq, q(p[2], p[3], vnorm(vsub(p[4], ps))), .8);
    o.pelP = vlerp(o.pelP, ph, k); o.pelQ = qnlerp(o.pelQ, pq, k); o.chQ = qnlerp(o.chQ, cq, k); o.hdQ = qnlerp(o.hdQ, hq, k); const fr = vcross(vnorm(vsub(p[0], p[1])), up);
    for (let i = 0; i < 2; i++) {
      const f = vnorm(vsub(p[7 + i], p[5 + i])); o.ha[i] = vlerp(o.ha[i], vadd(p[7 + i], vmul(f, .08 * this.s)), k); const m = vlerp(p[2 + i], p[7 + i], .5); o.poloB[i] = vnorm(vlerp(o.poloB[i], vnorm(vadd(vsub(p[5 + i], m), vmul(fr, -.03))), k));
      o.an[i] = vlerp(o.an[i], p[11 + i], k); const g = vlerp(p[i], p[11 + i], .5); o.poloG[i] = vnorm(vlerp(o.poloG[i], vnorm(vadd(vsub(p[9 + i], g), vmul(fr, .04))), k));
      const st = vnorm(vsub(p[9 + i], p[11 + i])); o.ftQ[i] = qnlerp(o.ftQ[i], qmul(qbase(st, vsub(p[0], p[1])), qaxis([1, 0, 0], .45)), k); o.curl[i] = lerp(o.curl[i], .3, k); if (o.dirM) o.dirM[i] = null;
    }
  }
}
