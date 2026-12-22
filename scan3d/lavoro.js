/* G77 Scan 3D - lavoro in secondo piano: così nel visore l'immagine resta fluida. by Simone Gamba */
import * as M from './motore.js';
let vol = null, foto = [], sporchi = new Map(), ultimi = [], camera = null, G = 4, occupato = false;
const manda = (m, tr) => postMessage(m, tr || []);
const gk = b => [b.x, b.y, b.z].map(v => Math.floor(v / G)).join();

function pezzi(max) {
  const l = [], tr = []; let n = 0;
  for (const [k, v] of [...sporchi].sort((a, b) => a[1] - b[1])) {
    if (n++ >= max) break; sporchi.delete(k);
    const [x, y, z] = k.split(',').map(Number), bl = []; for (let c = 0; c < G; c++) for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) { const q = vol.bl.get((((x * G + a) + 512) * 1024 + ((y * G + b) + 512)) * 1024 + ((z * G + c) + 512)); if (q) bl.push(q); }
    const m = M.superficie(vol, bl, .6), col = new Uint8Array(m.pos.length);
    m.info.forEach((bk, i) => { const f = vol.bl.get(bk).foto; col[i * 3] = f ? 48 : 255; col[i * 3 + 1] = f ? 209 : 159; col[i * 3 + 2] = f ? 88 : 10; });
    l.push({ k, pos: m.pos, idx: m.idx, col }); tr.push(m.pos.buffer, m.idx.buffer, col.buffer);
  }
  if (l.length) manda({ t: 'pezzi', l }, tr);
}
const segna = b => { const k = gk(b); if (!sporchi.has(k)) sporchi.set(k, vol.n); };

async function scatto(m) {
  const { bmp, T } = m, FW = bmp.width, FH = bmp.height, W = 320, H = Math.round(320 * FH / FW);
  const g = new OffscreenCanvas(FW, FH), c = g.getContext('2d'); c.drawImage(bmp, 0, 0);
  const p = new OffscreenCanvas(W, H), d = p.getContext('2d', { willReadFrequently: true }); d.imageSmoothingQuality = 'high'; d.drawImage(bmp, 0, 0, W, H); bmp.close();
  const rgb = d.getImageData(0, 0, W, H).data; let s = 0; for (let i = 0; i < rgb.length; i += 40) s += rgb[i + 1]; s /= rgb.length / 40;
  if (s < 6) { manda({ t: 'foto', n: foto.length, buia: true }); return; }
  const F = M.preparaFoto({ W, H, rgb, T: Float64Array.from(T), FW, FH }); F.blob = await g.convertToBlob({ type: 'image/jpeg', quality: .92 }); foto.push(F);
  // zone coperte da questa foto: diventano verdi
  if (vol) { const V = M.inv(M.mul(F.T, M.camera(camera))), f = camera[6]; for (const b of ultimi) { if (b.foto) continue; const x = (b.x + .5) * vol.bs, y = (b.y + .5) * vol.bs, z = (b.z + .5) * vol.bs, D = -(V[2] * x + V[6] * y + V[10] * z + V[14]); if (D < .3 || D > 3.2) continue; if (Math.abs(f * (V[0] * x + V[4] * y + V[8] * z + V[12]) / D) > .45 || Math.abs(f * (V[1] * x + V[5] * y + V[9] * z + V[13]) / D) > .45 * FH / FW) continue; b.foto = 1; segna(b); } }
  let tot = 0, ok = 0; if (vol) for (const b of vol.bl.values()) { let pieno = false; for (let i = 0; i < 512; i += 7) if (b.w[i] > .6 && Math.abs(b.d[i]) < vol.vs) { pieno = true; break; } if (pieno) { tot++; if (b.foto) ok++; } }
  manda({ t: 'foto', n: foto.length, cop: tot ? ok / tot : 0 });
}

async function fine(m) {
  const av = (v, x) => manda({ t: 'avanza', v, x });
  av(.03, 'Costruisco la superficie…');
  if (!vol || !vol.bl.size) { manda({ t: 'esito', vuoto: true }); return; }
  let s = M.superficie(vol, vol.bl.values(), .45); if (!s.idx.length) { manda({ t: 'esito', vuoto: true }); return; }
  const vs = vol.vs; vol.bl.clear(); av(.12, 'Levigo la superficie…'); s = M.pulisci(s, vs); if (!s.idx.length) { manda({ t: 'esito', vuoto: true }); return; }
  let p = camera.slice(), info = null; const usa = foto;
  if (usa.length >= 3) {
    av(.2, 'Allineo le foto alla stanza…'); let c = M.calibra(s, usa, p, false, v => av(.2 + .2 * v, 'Allineo le foto alla stanza…'));
    if (c.costo > .55) { const l = M.calibra(s, usa, p, true, v => av(.4 + .1 * v, 'Allineo meglio le foto…')); if (l.costo < c.costo * .8) c = l; }
    p = c.p; let k = 0; const r = M.raffina(s, usa, p, () => av(.5 + .02 * ++k, 'Rifinisco ogni foto…')); info = { prima: c.prima, dopo: c.costo, rifinita: r, par: p };
  } else for (const F of usa) F.M = M.mul(F.T, M.camera(p));
  av(.66, 'Scelgo le foto migliori…'); const ve = M.vesti(s, usa, p[6], v => av(.66 + .16 * v, 'Scelgo le foto migliori…'));
  let pag = [], im = null, FW = 0, FH = 0;
  if (ve.carte.length) {
    FW = usa[0].FW; FH = usa[0].FH; im = M.impagina(ve.carte, FW, FH);
    if (im) { const cv = Array.from({ length: im.n }, () => { const c = new OffscreenCanvas(im.lato, im.lato), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return { c, x }; }), per = new Map(); for (const r of im.R) { if (!per.has(r.c.k)) per.set(r.c.k, []); per.get(r.c.k).push(r); }
      let n = 0; for (const [k, rr] of per) { const b = await createImageBitmap(usa[k].blob), G = ve.gain[k]; for (const r of rr) { const x = cv[r.p].x; x.drawImage(b, r.x, r.y, r.w, r.h, r.X, r.Y, r.W, r.H); const d = x.getImageData(r.X, r.Y, r.W, r.H), q = d.data; for (let i = 0; i < q.length; i += 4) { q[i] *= G[0]; q[i + 1] *= G[1]; q[i + 2] *= G[2]; } x.putImageData(d, r.X, r.Y); } b.close(); av(.82 + .12 * ++n / per.size, 'Incollo le foto sul modello…'); }
      pag = await Promise.all(cv.map(c => c.c.convertToBlob({ type: 'image/jpeg', quality: .9 }))); }
  }
  if (!im) ve.best.fill(-1);
  const co = M.componi(s, ve, im, FW, FH); co.pagine.forEach((q, i) => q.img = pag[i]); av(1, 'Fatto');
  manda({ t: 'esito', pagine: co.pagine, nude: co.nude, pos: s.pos, idx: s.idx, col: new Uint8Array(ve.col), coperta: im ? ve.coperta : 0, foto: usa.length, info });
}

onmessage = async e => {
  const m = e.data;
  try {
    if (m.t === 'init') { vol = new M.Volume(m.vs, m.maxD); foto = []; sporchi.clear(); ultimi = []; camera = m.par || M.PAR0; G = Math.max(2, Math.round(.9 / vol.bs)); }
    else if (m.t === 'prof') { if (!vol) return; const r = vol.integra(new Float32Array(m.d), m.W, m.H, m.K, m.M); if (r.toccati.length) { ultimi = r.toccati; ultimi.forEach(segna); } pezzi(2); manda({ t: 'pronto', ok: r.ok, bl: vol.bl.size, pieno: !!vol.pieno }); }
    else if (m.t === 'foto') await scatto(m);
    else if (m.t === 'fine') { vol && await fine(m); foto = []; vol = null; }
  } catch (x) { console.error(x); manda({ t: 'errore', x: String(x && x.message || x), fase: m.t }); }
};
