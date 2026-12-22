/* G77 Scan 3D - motore di ricostruzione, by Simone Gamba
   1) Volume: fonde le letture di profondità in un'unica superficie (TSDF a blocchi)
   2) superficie(): estrae la mesh (surface nets), pulisci() la leviga e toglie i pezzetti volanti
   3) calibra()/raffina(): allinea da solo la fotocamera confrontando le foto fra loro
   4) vesti(): sceglie per ogni triangolo la foto migliore e prepara il ritaglio per la texture
   Nessuna dipendenza: gira nel worker del visore e anche in Node per le prove. */

const B = 8, B3 = 512, OFF = 512;
const bkey = (x, y, z) => ((x + OFF) * 1024 + (y + OFF)) * 1024 + (z + OFF);

/* ---------------- matrici 4x4 (colonne, come WebXR) ---------------- */
export function mul(a, b) { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
export function inv(m) { // rigida
  const o = new Float64Array(16);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[c * 4 + r] = m[r * 4 + c];
  for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]);
  o[15] = 1; return o;
}
export function rigida(rx, ry, rz, tx, ty, tz) { // R = Ry*Rx*Rz
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  const o = new Float64Array(16);
  o[0] = cy * cz + sy * sx * sz; o[4] = -cy * sz + sy * sx * cz; o[8] = sy * cx;
  o[1] = cx * sz; o[5] = cx * cz; o[9] = -sx;
  o[2] = -sy * cz + cy * sx * sz; o[6] = sy * sz + cy * sx * cz; o[10] = cy * cx;
  o[12] = tx; o[13] = ty; o[14] = tz; o[15] = 1; return o;
}

/* =================== 1. VOLUME =================== */
export class Volume {
  constructor(vs, maxD = 3.5) { this.vs = vs; this.bs = vs * B; this.tr = Math.max(vs * 3.2, 0.05); this.maxD = maxD; this.minD = 0.25; this.bl = new Map(); this.maxBl = 26000; this.n = 0; }
  /* depth: metri lungo l'asse della vista, riga 0 in basso; K: {a,b,c,f} della proiezione; M: vista->mondo */
  prepara(depth, W, H, K) {
    if (!this.Q || this.Q.length !== W * H) this.Q = new Float32Array(W * H);
    const Q = this.Q; Q.fill(0); let ok = 0;
    const X = (i, D) => D * ((i + .5) / W * 2 - 1 + K.c) / K.a, Y = (j, D) => D * ((j + .5) / H * 2 - 1 + K.f) / K.b;
    for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) {
      const p = j * W + i, D = depth[p]; if (!(D > this.minD && D < this.maxD)) continue;
      const l = depth[p - 2], r = depth[p + 2], u = depth[p + 2 * W], d = depth[p - 2 * W];
      if (!(l > 0 && r > 0 && u > 0 && d > 0)) continue;
      // ai bordi degli oggetti il sensore "tira" punti nel vuoto: si scartano
      const s = .035 * D + .015; if (Math.abs(l + r - 2 * D) > s || Math.abs(u + d - 2 * D) > s || Math.abs(l - r) > .28 * D || Math.abs(u - d) > .28 * D) continue;
      const ax = X(i + 2, r) - X(i - 2, l), ay = Y(j, r) - Y(j, l), az = l - r, bx = X(i, u) - X(i, d), by = Y(j + 2, u) - Y(j - 2, d), bz = d - u;
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = Math.hypot(nx, ny, nz); if (!nl) continue;
      const px = X(i, D), py = Y(j, D), pl = Math.hypot(px, py, D), cos = Math.abs(nx * px + ny * py - nz * D) / (nl * pl);
      if (cos < .16) continue; // superficie vista troppo di taglio
      Q[p] = cos; ok++;
    }
    return ok;
  }
  integra(depth, W, H, K, M) {
    const ok = this.prepara(depth, W, H, K); if (ok < W * H * .02) return { ok, toccati: [] };
    const { Q, vs, bs, tr, bl } = this, e = M, vis = new Set();
    // blocchi vicini alle superfici viste
    const passi = Math.ceil(2 * tr / (bs * .5));
    for (let j = 1; j < H; j += 2) for (let i = 1; i < W; i += 2) {
      const p = j * W + i; if (!Q[p]) continue; const D = depth[p], kx = ((i + .5) / W * 2 - 1 + K.c) / K.a, ky = ((j + .5) / H * 2 - 1 + K.f) / K.b;
      for (let s = 0; s <= passi; s++) {
        const d = D - tr + 2 * tr * s / passi, x = d * kx, y = d * ky, z = -d;
        const bx = Math.floor((e[0] * x + e[4] * y + e[8] * z + e[12]) / bs), by = Math.floor((e[1] * x + e[5] * y + e[9] * z + e[13]) / bs), bz = Math.floor((e[2] * x + e[6] * y + e[10] * z + e[14]) / bs);
        if (Math.abs(bx) > 500 || Math.abs(by) > 500 || Math.abs(bz) > 500) continue;
        const k = bkey(bx, by, bz); if (vis.has(k)) continue;
        if (!bl.has(k)) { if (bl.size >= this.maxBl) { this.pieno = true; continue; } bl.set(k, { k, x: bx, y: by, z: bz, d: new Float32Array(B3), w: new Float32Array(B3), foto: 0 }); }
        vis.add(k);
      }
    }
    // tutti i blocchi già noti dentro la vista: serve a cancellare i fantasmi
    const V = inv(M), R = bs * .87, tocc = [];
    for (const b of bl.values()) {
      const cx = (b.x + .5) * bs, cy = (b.y + .5) * bs, cz = (b.z + .5) * bs;
      const D = -(V[2] * cx + V[6] * cy + V[10] * cz + V[14]); if (D < this.minD - R || D > this.maxD + R) continue;
      const x = V[0] * cx + V[4] * cy + V[8] * cz + V[12], y = V[1] * cx + V[5] * cy + V[9] * cz + V[13], Dm = Math.max(D, .1);
      const mx = K.a * R / Dm * 1.3, my = K.b * R / Dm * 1.3, nx = K.a * x / Dm - K.c, ny = K.b * y / Dm - K.f;
      if (Math.abs(nx) > 1 + mx || Math.abs(ny) > 1 + my) continue;
      if (this.blocco(b, depth, W, H, K, V)) tocc.push(b);
    }
    this.n++; return { ok, toccati: tocc };
  }
  blocco(b, depth, W, H, K, V) {
    const { vs, tr, Q, maxD } = this, ox = (b.x * B + .5) * vs, oy = (b.y * B + .5) * vs, oz = (b.z * B + .5) * vs; let n = 0;
    for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) {
      const wy = oy + j * vs, wz = oz + k * vs;
      let x = V[0] * ox + V[4] * wy + V[8] * wz + V[12], y = V[1] * ox + V[5] * wy + V[9] * wz + V[13], z = V[2] * ox + V[6] * wy + V[10] * wz + V[14];
      const dx = V[0] * vs, dy = V[1] * vs, dz = V[2] * vs; let q = (k * B + j) * B;
      for (let i = 0; i < B; i++, q++, x += dx, y += dy, z += dz) {
        const D = -z; if (D < .15) continue;
        const u = (K.a * x / D - K.c + 1) * .5 * W - .5, v = (K.b * y / D - K.f + 1) * .5 * H - .5;
        const u0 = Math.floor(u), v0 = Math.floor(v); if (u0 < 0 || v0 < 0 || u0 >= W - 1 || v0 >= H - 1) continue;
        const p = v0 * W + u0, fu = u - u0, fv = v - v0; let pn = p; if (fu > .5) pn++; if (fv > .5) pn += W;
        const dn = depth[pn]; if (!(dn > 0)) continue; const cos = Q[pn];
        let dm = dn;
        if (cos) { const a = depth[p], c = depth[p + 1], d = depth[p + W], f = depth[p + W + 1], t = .05 * dn; if (Math.abs(a - dn) < t && Math.abs(c - dn) < t && Math.abs(d - dn) < t && Math.abs(f - dn) < t) dm = (a * (1 - fu) + c * fu) * (1 - fv) + (d * (1 - fu) + f * fu) * fv; }
        let s = dm - D;
        if (s > tr * 1.6) { // spazio libero: svuota piano ciò che c'era per errore
          if (b.w[q] > 0 && Math.min(dn, maxD) > D + tr * 1.6) { const w = b.w[q], a = .35; b.d[q] = (b.d[q] * w + tr * a) / (w + a); b.w[q] = Math.min(60, w + a * .2); n++; }
          continue;
        }
        if (!cos || dn > maxD) continue;
        s *= Math.max(.35, cos); if (s < -tr) continue; if (s > tr) s = tr;
        const a = cos * cos / (.3 + dm * dm * .5) * (s < 0 ? 1 + .6 * s / tr : 1), w = b.w[q];
        b.d[q] = (b.d[q] * w + s * a) / (w + a); b.w[q] = Math.min(60, w + a); n++;
      }
    }
    return n;
  }
}

/* =================== 2. SUPERFICIE =================== */
const P = B + 2, P2 = P * P, P3 = P2 * P;
const loc = new Float32Array(P3);
/* mesh dei blocchi indicati. minW: quanto deve essere sicura una zona per comparire */
export function superficie(vol, blocchi, minW = .8) {
  const { bl, vs } = vol, pos = [], idx = [], ids = new Map(), info = [];
  const CK = (x, y, z) => ((x + 4096) * 8192 + (y + 4096)) * 8192 + (z + 4096), cell = new Int32Array(P3);
  for (const b of blocchi) {
    loc.fill(NaN);
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const n = dx || dy || dz ? bl.get(bkey(b.x + dx, b.y + dy, b.z + dz)) : b; if (!n) continue;
      const r = d => d < 0 ? [7, 8, -1] : d > 0 ? [0, 1, 9] : [0, 8, 1]; const [x0, x1, ax] = r(dx), [y0, y1, ay] = r(dy), [z0, z1, az] = r(dz);
      for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const q = (z * B + y) * B + x; if (n.w[q] >= minW) loc[((dz ? (dz < 0 ? 0 : 9) : z + 1) * P + (dy ? (dy < 0 ? 0 : 9) : y + 1)) * P + (dx ? (dx < 0 ? 0 : 9) : x + 1)] = n.d[q]; }
    }
    cell.fill(-1);
    const gx = b.x * B - 1, gy = b.y * B - 1, gz = b.z * B - 1;
    const vert = c => {
      if (cell[c] >= 0) return cell[c]; if (cell[c] === -2) return -1;
      const z = (c / P2) | 0, y = ((c - z * P2) / P) | 0, x = c - z * P2 - y * P;
      const K = CK(gx + x, gy + y, gz + z); const g = ids.get(K); if (g !== undefined) return cell[c] = g;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let k = 0; k < 8; k++) if (loc[c + (k & 1) + (k >> 1 & 1) * P + (k >> 2) * P2] !== loc[c + (k & 1) + (k >> 1 & 1) * P + (k >> 2) * P2]) { cell[c] = -2; return -1; }
      const E = (a, d, st) => { const o = c + (a & 1) + (a >> 1 & 1) * P + (a >> 2) * P2, f = loc[o], g = loc[o + st]; if ((f < 0) === (g < 0)) return; const t = f / (f - g); sx += (a & 1) + (d === 0 ? t : 0); sy += (a >> 1 & 1) + (d === 1 ? t : 0); sz += (a >> 2) + (d === 2 ? t : 0); n++; };
      E(0, 0, 1); E(2, 0, 1); E(4, 0, 1); E(6, 0, 1); E(0, 1, P); E(1, 1, P); E(4, 1, P); E(5, 1, P); E(0, 2, P2); E(1, 2, P2); E(2, 2, P2); E(3, 2, P2);
      if (!n) { cell[c] = -2; return -1; }
      const id = pos.length / 3; pos.push((gx + x + sx / n + .5) * vs, (gy + y + sy / n + .5) * vs, (gz + z + sz / n + .5) * vs); info.push(b.k); ids.set(K, id); return cell[c] = id;
    };
    for (let z = 1; z <= 8; z++) for (let y = 1; y <= 8; y++) for (let x = 1; x <= 8; x++) {
      const c = (z * P + y) * P + x, f = loc[c]; if (f !== f) continue;
      for (let a = 0; a < 3; a++) {
        const st = a === 0 ? 1 : a === 1 ? P : P2, g = loc[c + st]; if (g !== g || (f < 0) === (g < 0)) continue;
        // salti fra "davanti" e "dietro" un oggetto non sono superfici vere
        if (Math.abs(f - g) > vs * 2.6) continue;
        const u = a === 0 ? P : a === 1 ? P2 : 1, v = a === 0 ? P2 : a === 1 ? 1 : P;
        const A = vert(c), Bq = vert(c - u), C = vert(c - u - v), D = vert(c - v); if (A < 0 || Bq < 0 || C < 0 || D < 0) continue;
        if (f < 0) idx.push(A, Bq, C, A, C, D); else idx.push(A, C, Bq, A, D, C);
      }
    }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx), info };
}

export function vicini(nv, idx) { // elenco dei vicini di ogni vertice
  const c = new Uint32Array(nv + 1); for (let i = 0; i < idx.length; i++) c[idx[i] + 1] += 2; for (let i = 0; i < nv; i++) c[i + 1] += c[i];
  const o = c.slice(), l = new Uint32Array(idx.length * 2);
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = idx[t + k]; l[o[a]++] = idx[t + (k + 1) % 3]; l[o[a]++] = idx[t + (k + 2) % 3]; }
  return { c, l };
}
export function normali(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}
/* chiude i buchi piccoli: giro del bordo con un punto al centro */
function tappa(pos, idx, max) {
  const nv = pos.length / 3, E = new Set(); for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) E.add(idx[t + k] * nv + idx[t + (k + 1) % 3]);
  const nx = new Map(), doppi = new Set(); for (const e of E) { const a = Math.floor(e / nv), b = e - a * nv; if (!E.has(b * nv + a)) { if (nx.has(b)) doppi.add(b); nx.set(b, a); } }
  const visti = new Set(); let n = 0;
  for (const s of nx.keys()) { if (visti.has(s)) continue; const g = []; let v = s, ok = true; while (!visti.has(v)) { visti.add(v); g.push(v); if (doppi.has(v)) ok = false; v = nx.get(v); if (v === undefined) { ok = false; break; } }
    if (!ok || v !== s || g.length < 3 || g.length > max) continue;
    if (g.length === 3) { idx.push(g[0], g[1], g[2]); n++; continue; }
    let x = 0, y = 0, z = 0; for (const q of g) { x += pos[q * 3]; y += pos[q * 3 + 1]; z += pos[q * 3 + 2]; } const c = pos.length / 3; pos.push(x / g.length, y / g.length, z / g.length); for (let i = 0; i < g.length; i++) idx.push(c, g[i], g[(i + 1) % g.length]); n++; }
  return n;
}
/* via i pezzetti staccati, poi levigatura che non restringe (Taubin) */
export function pulisci(m, vs, giri = 8) {
  const nv = m.pos.length / 3, p = new Uint32Array(nv); for (let i = 0; i < nv; i++) p[i] = i;
  const find = a => { while (p[a] !== a) a = p[a] = p[p[a]]; return a; };
  for (let t = 0; t < m.idx.length; t += 3) { const a = find(m.idx[t]); p[find(m.idx[t + 1])] = a; p[find(m.idx[t + 2])] = a; }
  const cnt = new Uint32Array(nv); for (let t = 0; t < m.idx.length; t += 3) cnt[find(m.idx[t])]++;
  let max = 0; for (const c of cnt) if (c > max) max = c; const soglia = Math.min(max * .2, Math.max(40, .035 / (vs * vs)));
  const map = new Int32Array(nv).fill(-1), pos = [], idx = [];
  for (let t = 0; t < m.idx.length; t += 3) { if (cnt[find(m.idx[t])] < soglia) continue; for (let k = 0; k < 3; k++) { const v = m.idx[t + k]; if (map[v] < 0) { map[v] = pos.length / 3; pos.push(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]); } idx.push(map[v]); } }
  tappa(pos, idx, Math.max(12, Math.round(.55 / vs)));
  let A = new Float32Array(pos); const I = new Uint32Array(idx), { c, l } = vicini(A.length / 3, I);
  for (let g = 0; g < giri * 2; g++) {
    const la = g & 1 ? -.53 : .5, N = new Float32Array(A.length);
    for (let v = 0; v < A.length / 3; v++) { let x = 0, y = 0, z = 0; const n = c[v + 1] - c[v]; for (let q = c[v]; q < c[v + 1]; q++) { const w = l[q] * 3; x += A[w]; y += A[w + 1]; z += A[w + 2]; } const o = v * 3; N[o] = A[o] + la * (x / n - A[o]); N[o + 1] = A[o + 1] + la * (y / n - A[o + 1]); N[o + 2] = A[o + 2] + la * (z / n - A[o + 2]); }
    A = N;
  }
  return { pos: A, idx: I, nor: normali(A, I) };
}

/* =================== 3. FOTOCAMERA =================== */
/* Il browser del Quest dà le immagini ma non la posizione né l'ottica della fotocamera.
   Partenza: valori di fabbrica di un Quest 3S (letti da David J. Barnes, wanly-console, licenza MIT);
   ogni visore è un po' diverso, quindi l'app li rifinisce da sola confrontando le foto.
   par = [rx, ry, rz, tx, ty, tz, f]  testa<-fotocamera, f = focale / larghezza immagine */
export const PAR_SX = [-.1116, -.0023, .004, -.0328, -.0135, -.0754, .6722];
export const PAR_DX = [-.1091, .0042, .005, .031, -.0135, -.0752, .6693];
export const PAR0 = PAR_DX;
export const camera = p => rigida(p[0], p[1], p[2], p[3], p[4], p[5]);

/* foto = {W,H,rgb:Uint8(ClampedArray) RGBA riga 0 in alto, T: testa->mondo}; prepara le versioni sfocate del dettaglio */
function sfoca(a, W, H, r) { const t = new Float32Array(a.length), o = new Float32Array(a.length), k = 2 * r + 1;
  for (let j = 0; j < H; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[j * W + Math.min(W - 1, Math.max(0, i))]; for (let i = 0; i < W; i++) { t[j * W + i] = s / k; s += a[j * W + Math.min(W - 1, i + r + 1)] - a[j * W + Math.max(0, i - r)]; } }
  for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j <= r; j++) s += t[Math.min(H - 1, Math.max(0, j)) * W + i]; for (let j = 0; j < H; j++) { o[j * W + i] = s / k; s += t[Math.min(H - 1, j + r + 1) * W + i] - t[Math.max(0, j - r) * W + i]; } } return o; }
export function preparaFoto(f) {
  const n = f.W * f.H, Y = new Float32Array(n); for (let i = 0; i < n; i++) Y[i] = Math.log(8 + .3 * f.rgb[i * 4] + .59 * f.rgb[i * 4 + 1] + .11 * f.rgb[i * 4 + 2]);
  // nitidezza: serve a preferire le foto non mosse
  let g = 0; for (let j = 1; j < f.H - 1; j += 2) for (let i = 1; i < f.W - 1; i += 2) { const p = j * f.W + i, l = 4 * Y[p] - Y[p - 1] - Y[p + 1] - Y[p - f.W] - Y[p + f.W]; g += l * l; } f.nit = Math.sqrt(g / (n / 4));
  f.liv = [[8, 32], [3, 20], [1, 12]].map(([a, b]) => { const s = Math.max(1, Math.round(a * f.W / 320)), S = Math.round(b * f.W / 320), x = sfoca(sfoca(Y, f.W, f.H, s), f.W, f.H, s), y = sfoca(sfoca(Y, f.W, f.H, S), f.W, f.H, S); for (let i = 0; i < n; i++) x[i] -= y[i]; return x; });
  return f;
}
/* mappa di profondità della mesh vista dalla foto (per sapere cosa è coperto) */
export function zbuf(m, V, f, W, H) {
  const z = new Float32Array(W * H).fill(1e9), n = m.pos.length / 3, S = new Float32Array(n * 3), F = f * W;
  for (let i = 0; i < n; i++) { const o = i * 3, x = m.pos[o], y = m.pos[o + 1], w = m.pos[o + 2], D = -(V[2] * x + V[6] * y + V[10] * w + V[14]); S[o + 2] = D; if (D > .05) { S[o] = W / 2 + F * (V[0] * x + V[4] * y + V[8] * w + V[12]) / D; S[o + 1] = H / 2 - F * (V[1] * x + V[5] * y + V[9] * w + V[13]) / D; } }
  for (let t = 0; t < m.idx.length; t += 3) {
    const a = m.idx[t] * 3, b = m.idx[t + 1] * 3, c = m.idx[t + 2] * 3; if (S[a + 2] < .05 || S[b + 2] < .05 || S[c + 2] < .05) continue;
    const ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], cx = S[c], cy = S[c + 1];
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - .5)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx) - .5)), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - .5)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy) - .5)); if (x1 < x0 || y1 < y0) continue;
    const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(ar) < 1e-6) continue; const ia = 1 / S[a + 2], ib = 1 / S[b + 2], ic = 1 / S[c + 2], e = -.02;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5, py = y + .5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / ar, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / ar, w = 1 - u - v; if (u < e || v < e || w < e) continue; const d = 1 / (u * ia + v * ib + w * ic), q = y * W + x; if (d < z[q]) z[q] = d; }
  }
  return z;
}
const vista = (f, C) => inv(mul(f.M || mul(f.T, C), I4)); const I4 = rigida(0, 0, 0, 0, 0, 0);

/* campioni: vertici sparsi, visibilità per ogni foto */
function campioni(m, foto, C, f, N) {
  const nv = m.pos.length / 3, st = Math.max(1, nv / N), S = []; for (let i = 0; i < nv; i += st) S.push(Math.floor(i)); const zw = 160;
  const vis = foto.map(F => { const V = vista(F, C), zh = Math.round(zw * F.H / F.W), z = zbuf(m, V, f, zw, zh), o = new Uint8Array(S.length);
    S.forEach((v, k) => { const q = v * 3, x = m.pos[q], y = m.pos[q + 1], w = m.pos[q + 2], D = -(V[2] * x + V[6] * y + V[10] * w + V[14]); if (D < .2) return; const u = zw / 2 + f * zw * (V[0] * x + V[4] * y + V[8] * w + V[12]) / D, r = zh / 2 - f * zw * (V[1] * x + V[5] * y + V[9] * w + V[13]) / D; if (u < 1 || r < 1 || u > zw - 1 || r > zh - 1) return; if (D > z[(r | 0) * zw + (u | 0)] + .05 + .02 * D) return;
      const n = m.nor, cx = V[0] * n[q] + V[4] * n[q + 1] + V[8] * n[q + 2], cy = V[1] * n[q] + V[5] * n[q + 1] + V[9] * n[q + 2], cz = V[2] * n[q] + V[6] * n[q + 1] + V[10] * n[q + 2], px = (u - zw / 2) / (f * zw), py = -(r - zh / 2) / (f * zw), c = (-cx * px - cy * py + cz) / Math.hypot(px, py, 1); if (c > .3) o[k] = 1; }); return o; });
  return { S, vis };
}
/* disaccordo fra le foto (0 = identiche, 1 = nessuna relazione) */
function costo(m, foto, cam, p, L) {
  const C = camera(p), n = cam.S.length, s = new Float32Array(n), s2 = new Float32Array(n), c = new Uint16Array(n), fo = p[6];
  foto.forEach((F, k) => { const V = vista(F, C), I = F.liv[L], W = F.W, H = F.H, vi = cam.vis[k], fw = fo * W;
    for (let i = 0; i < n; i++) { if (!vi[i]) continue; const q = cam.S[i] * 3, x = m.pos[q], y = m.pos[q + 1], w = m.pos[q + 2], D = -(V[2] * x + V[6] * y + V[10] * w + V[14]); if (D < .1) continue; const u = W / 2 + fw * (V[0] * x + V[4] * y + V[8] * w + V[12]) / D - .5, r = H / 2 - fw * (V[1] * x + V[5] * y + V[9] * w + V[13]) / D - .5; if (u < 0 || r < 0 || u >= W - 1 || r >= H - 1) continue; const u0 = u | 0, r0 = r | 0, a = u - u0, b = r - r0, o = r0 * W + u0, t = (I[o] * (1 - a) + I[o + 1] * a) * (1 - b) + (I[o + W] * (1 - a) + I[o + W + 1] * a) * b; s[i] += t; s2[i] += t * t; c[i]++; } });
  let din = 0, tot = 0, N = 0, M = 0; for (let i = 0; i < n; i++) if (c[i] > 1) { din += s2[i] - s[i] * s[i] / c[i]; tot += s2[i]; M += s[i]; N += c[i]; }
  if (N < 200) return 1; return din / (tot - M * M / N + 1e-9);
}
const SIG = [.03, .025, .02, .006, .006, .006, .012]; // quanto ci si può allontanare dai valori di partenza
export function calibra(m, foto, p0 = PAR0, larga = false, dice = () => { }) {
  // bastano una trentina di foto ben distribuite
  const st = Math.max(1, foto.length / 32), F = []; for (let i = 0; i < foto.length; i += st) F.push(foto[Math.floor(i)]);
  let p = p0.slice(), c0 = 1; if (F.length < 3) return { p, costo: 1, prima: 1 };
  const reg = q => { let s = 0; for (let i = 0; i < 7; i++) { const d = (q[i] - p0[i]) / SIG[i]; s += d * d; } return s * (larga ? .0003 : .0012); };
  let cam = campioni(m, F, camera(p), p[6], 5000); const prima = costo(m, F, cam, p, 1);
  if (larga) { let best = [9]; for (let rx = -.42; rx <= .1; rx += .04) for (const ry of [-.05, 0, .05]) { const q = p.slice(); q[0] = rx; q[1] += ry; const c = costo(m, F, cam, q, 0); if (c < best[0]) best = [c, q]; } p = best[1]; dice(.25); }
  for (let L = larga ? 0 : 1; L < 3; L++) {
    cam = campioni(m, F, camera(p), p[6], L < 2 ? 5000 : 8000); const E = q => costo(m, F, cam, q, L) + reg(q); let e = E(p);
    const pas = [.02, .02, .015, .01, .01, .01, .02].map(x => x / [1, 2.2, 5][L]);
    // ricerca lungo le direzioni, con slancio
    for (let g = 0; g < 14; g++) { let m0 = 0; const pr = p.slice(), e0 = e; for (let i = 0; i < 7; i++) { let done = false; for (const s of [1, -1]) { const q = p.slice(); q[i] += s * pas[i]; let c = E(q); if (c < e) { while (c < e) { e = c; p = q.slice(); q[i] += s * pas[i]; c = E(q); } done = true; m0 = 1; break; } } if (!done) pas[i] *= .5; }
      const q = p.map((x, i) => 2 * x - pr[i]), c = E(q); if (c < e) { e = c; p = q; } if (!m0 && pas[0] < 4e-4 || (e0 - e < 1e-6 && pas[0] < 1e-3)) break; }
    c0 = costo(m, F, cam, p, L); dice(.25 + .25 * (L + 1));
  }
  cam = campioni(m, F, camera(p), p[6], 5000); return { p, costo: costo(m, F, cam, p, 1), prima };
}
/* rifinisce la posizione di ogni singola foto sulla media delle altre (Gauss-Newton) */
export function raffina(m, foto, p, dice = () => { }) {
  const C = camera(p), f = p[6]; for (const F of foto) F.M = mul(F.T, C);
  for (const [L, giri] of [[1, 3], [2, 4]]) { const cam = campioni(m, foto, C, f, 14000), n = cam.S.length;
    for (let g = 0; g < giri; g++) {
      const s = new Float32Array(n), c = new Uint16Array(n), val = foto.map((F, k) => { const V = inv(F.M), I = F.liv[L], W = F.W, H = F.H, o = new Float32Array(n * 6).fill(NaN);
        for (let i = 0; i < n; i++) { if (!cam.vis[k][i]) continue; const q = cam.S[i] * 3, x = m.pos[q], y = m.pos[q + 1], w = m.pos[q + 2], X = V[0] * x + V[4] * y + V[8] * w + V[12], Y = V[1] * x + V[5] * y + V[9] * w + V[13], D = -(V[2] * x + V[6] * y + V[10] * w + V[14]); if (D < .1) continue; const u = W / 2 + f * W * X / D - .5, r = H / 2 - f * W * Y / D - .5; if (u < 1 || r < 1 || u >= W - 2 || r >= H - 2) continue; const u0 = u | 0, r0 = r | 0, a = u - u0, b = r - r0, z = r0 * W + u0, S = z => (I[z] * (1 - a) + I[z + 1] * a) * (1 - b) + (I[z + W] * (1 - a) + I[z + W + 1] * a) * b, t = S(z), h = i * 6; o[h] = t; o[h + 1] = (S(z + 1) - S(z - 1)) / 2; o[h + 2] = (S(z + W) - S(z - W)) / 2; o[h + 3] = X; o[h + 4] = Y; o[h + 5] = D; s[i] += t; c[i]++; } return o; });
      foto.forEach((F, k) => { const A = new Float64Array(36), bb = new Float64Array(6), J = new Float64Array(6), o = val[k], fw = f * F.W; let N = 0;
        for (let i = 0; i < n; i++) { const h = i * 6, t = o[h]; if (t !== t || c[i] < 2) continue; const e = t - (s[i] - t) / (c[i] - 1), X = o[h + 3], Y = o[h + 4], D = o[h + 5], gx = o[h + 1] * fw / D, gy = -o[h + 2] * fw / D, gz = (gx * X + gy * Y) / D; // dI/dX, dI/dY, dI/dZ (Z=-D)
          const hu = Math.abs(e) < .12 ? 1 : .12 / Math.abs(e); J[0] = gx; J[1] = gy; J[2] = gz; J[3] = -gy * -D + gz * Y; J[4] = gx * -D - gz * X; J[5] = -gx * Y + gy * X; N++;
          for (let a = 0; a < 6; a++) { bb[a] -= hu * J[a] * e; for (let b = 0; b <= a; b++) A[a * 6 + b] += hu * J[a] * J[b]; } }
        if (N < 150) return; const sp = [.01, .01, .01, .008, .008, .008]; for (let a = 0; a < 6; a++) { A[a * 7] += N * .0006 / (sp[a] * sp[a]) * .01; for (let b = 0; b < a; b++) A[b * 6 + a] = A[a * 6 + b]; }
        const d = risolvi(A, bb); if (!d) return; const lim = Math.hypot(d[3], d[4], d[5]), lt = Math.hypot(d[0], d[1], d[2]), kk = Math.min(1, .012 / (lim + 1e-9), .015 / (lt + 1e-9)); for (let a = 0; a < 6; a++) d[a] *= kk;
        // il punto, visto dalla foto, si sposta di d: la foto si sposta al contrario
        const N1 = mul(F.M, inv(rigida(d[3], d[4], d[5], d[0], d[1], d[2]))), base = mul(F.T, C), dt = Math.hypot(N1[12] - base[12], N1[13] - base[13], N1[14] - base[14]), tr = N1[0] * base[0] + N1[1] * base[1] + N1[2] * base[2] + N1[4] * base[4] + N1[5] * base[5] + N1[6] * base[6] + N1[8] * base[8] + N1[9] * base[9] + N1[10] * base[10];
        if (dt < .05 && Math.acos(Math.min(1, (tr - 1) / 2)) < .06) F.M = N1; });
      dice();
    } }
  const cam = campioni(m, foto, C, f, 5000); return costo(m, foto, cam, p, 1);
}
function risolvi(A, b) { const n = 6, a = Float64Array.from(A), x = Float64Array.from(b); for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(a[r * n + i]) > Math.abs(a[p * n + i])) p = r; if (Math.abs(a[p * n + i]) < 1e-12) return null; if (p !== i) { for (let c = 0; c < n; c++) [a[i * n + c], a[p * n + c]] = [a[p * n + c], a[i * n + c]];[x[i], x[p]] = [x[p], x[i]]; } for (let r = i + 1; r < n; r++) { const k = a[r * n + i] / a[i * n + i]; for (let c = i; c < n; c++) a[r * n + c] -= k * a[i * n + c]; x[r] -= k * x[i]; } } for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) x[i] -= a[i * n + c] * x[c]; x[i] /= a[i * n + i]; } return x; }

/* =================== 4. FOTO SULLA MESH =================== */
export function vesti(m, foto, f, dice = () => { }) {
  const nt = m.idx.length / 3, nv = m.pos.length / 3, nf = foto.length, best = new Int16Array(nt).fill(-1), zw = 320, K = 6;
  const cl = new Int16Array(nt * K).fill(-1), cs = new Float32Array(nt * K); // le K foto migliori per ogni triangolo
  const nmed = foto.map(F => F.nit).sort((a, b) => a - b)[nf >> 1] || 1, colS = new Float32Array(nv * 3), colW = new Float32Array(nv), oss = [];
  foto.forEach((F, k) => { const V = inv(F.M), zh = Math.round(zw * F.H / F.W), z = zbuf(m, V, f, zw, zh), n = m.nor, vis = new Float32Array(nv), nit = Math.min(1.3, F.nit / nmed), W = F.W, H = F.H, sc = W / zw, ob = [];
    for (let v = 0; v < nv; v++) { const q = v * 3, x = m.pos[q], y = m.pos[q + 1], w = m.pos[q + 2], D = -(V[2] * x + V[6] * y + V[10] * w + V[14]); if (D < .2) continue; const px = (V[0] * x + V[4] * y + V[8] * w + V[12]) / D, py = (V[1] * x + V[5] * y + V[9] * w + V[13]) / D, u = zw / 2 + f * zw * px, r = zh / 2 - f * zw * py; if (u < 3 || r < 3 || u > zw - 3 || r > zh - 3) continue; const ui = u | 0, ri = r | 0, o = ri * zw + ui, tol = .03 + .02 * D; if (D > Math.min(z[o], z[o + 1] + tol, z[o - 1] + tol, z[o + zw] + tol, z[o - zw] + tol) + tol) continue;
      const cx = V[0] * n[q] + V[4] * n[q + 1] + V[8] * n[q + 2], cy = V[1] * n[q] + V[5] * n[q + 1] + V[9] * n[q + 2], cz = V[2] * n[q] + V[6] * n[q + 1] + V[10] * n[q + 2], c = (-cx * px - cy * py + cz) / Math.hypot(px, py, 1); if (c < .15) continue;
      const bx = Math.min(u, zw - u) / zw, by = Math.min(r, zh - r) / zh, bor = Math.min(1, bx * 7) * Math.min(1, by * 7); vis[v] = c * bor / (.35 + D * D) * nit * nit;
      const h = (Math.min(H - 1, r * sc | 0) * W + Math.min(W - 1, u * sc | 0)) * 4; ob.push(v, F.rgb[h], F.rgb[h + 1], F.rgb[h + 2], vis[v]); }
    oss.push(new Float32Array(ob));
    for (let t = 0; t < nt; t++) { const a = vis[m.idx[t * 3]], b = vis[m.idx[t * 3 + 1]], c = vis[m.idx[t * 3 + 2]]; if (!a || !b || !c) continue; const s = Math.min(a, b, c); let j = K - 1, o = t * K; if (s <= cs[o + j]) continue; while (j > 0 && cs[o + j - 1] < s) { cs[o + j] = cs[o + j - 1]; cl[o + j] = cl[o + j - 1]; j--; } cs[o + j] = s; cl[o + j] = k; } dice(.5 * (k + 1) / nf); });
  // luminosità: ogni foto viene riportata alla stessa esposizione
  const gain = foto.map(() => [1, 1, 1]);
  for (let g = 0; g < 8; g++) { colS.fill(0); colW.fill(0); oss.forEach((o, k) => { const G = gain[k]; for (let i = 0; i < o.length; i += 5) { const v = o[i] * 3, w = o[i + 4]; colS[v] += w * o[i + 1] * G[0]; colS[v + 1] += w * o[i + 2] * G[1]; colS[v + 2] += w * o[i + 3] * G[2]; colW[o[i]] += w; } });
    oss.forEach((o, k) => { const a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0; i < o.length; i += 5) { const v = o[i], w = colW[v]; for (let c = 0; c < 3; c++) { const x = o[i + 1 + c]; if (x > 6 && x < 248) { a[c] += colS[v * 3 + c] / w; b[c] += x; } } } for (let c = 0; c < 3; c++) if (b[c] > 500) gain[k][c] = a[c] / b[c]; });
    for (let c = 0; c < 3; c++) { let s = 0; gain.forEach(G => s += Math.log(G[c])); s = Math.exp(s / nf); gain.forEach(G => G[c] = Math.min(2.2, Math.max(.45, G[c] / s))); } }
  // scelta della foto: la migliore, ma con zone ampie e continue
  const ve = new Map(), adi = new Int32Array(nt * 3).fill(-1); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = m.idx[t * 3 + k], b = m.idx[t * 3 + (k + 1) % 3], q = a < b ? a * nv + b : b * nv + a, o = ve.get(q); if (o === undefined) ve.set(q, t * 3 + k); else { adi[t * 3 + k] = (o / 3) | 0; adi[o] = t; } }
  for (let t = 0; t < nt; t++) best[t] = cl[t * K];
  for (let g = 0; g < 30; g++) { let camb = 0; for (let q = 0; q < nt; q++) { const t = g & 1 ? nt - 1 - q : q, o = t * K; if (cl[o] < 0) continue; let bs = -1, bl = -1; for (let j = 0; j < K && cl[o + j] >= 0; j++) { let s = cs[o + j] / cs[o]; for (let e = 0; e < 3; e++) { const w = adi[t * 3 + e]; if (w >= 0 && best[w] === cl[o + j]) s += .42; } if (s > bs) { bs = s; bl = cl[o + j]; } } if (bl !== best[t]) { best[t] = bl; camb++; } } if (camb < nt * .0005) break; }
  // colore medio dei vertici; dove non c'è foto si diffonde da quelli vicini
  const col = new Float32Array(nv * 3), { c, l } = vicini(nv, m.idx), noto = new Uint8Array(nv); for (let v = 0; v < nv; v++) if (colW[v] > 0) { noto[v] = 1; for (let k = 0; k < 3; k++) col[v * 3 + k] = Math.min(255, colS[v * 3 + k] / colW[v]); }
  let fr = []; for (let v = 0; v < nv; v++) if (!noto[v]) fr.push(v); for (let g = 0; g < 400 && fr.length; g++) { const nx = [], ag = []; for (const v of fr) { let a = 0, b = 0, d = 0, n = 0; for (let q = c[v]; q < c[v + 1]; q++) { const w = l[q]; if (noto[w]) { a += col[w * 3]; b += col[w * 3 + 1]; d += col[w * 3 + 2]; n++; } } if (n) ag.push(v, a / n, b / n, d / n); else nx.push(v); } if (!ag.length) break; for (let i = 0; i < ag.length; i += 4) { const v = ag[i]; col[v * 3] = ag[i + 1]; col[v * 3 + 1] = ag[i + 2]; col[v * 3 + 2] = ag[i + 3]; noto[v] = 1; } fr = nx; }
  for (const v of fr) col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = 150;
  // ritagli: zone unite prese dalla stessa foto
  const car = new Int32Array(nt).fill(-1), carte = [], F0 = foto[0], W = F0 ? F0.W : 1, H = F0 ? F0.H : 1, VV = foto.map(F => inv(F.M)); let cop = 0;
  const uv = (k, v) => { const V = VV[k], q = v * 3, x = m.pos[q], y = m.pos[q + 1], w = m.pos[q + 2], D = -(V[2] * x + V[6] * y + V[10] * w + V[14]); return [.5 + f * (V[0] * x + V[4] * y + V[8] * w + V[12]) / D, .5 - f * (V[1] * x + V[5] * y + V[9] * w + V[13]) / D * W / H]; };
  for (let s = 0; s < nt; s++) { if (best[s] < 0) continue; cop++; if (car[s] >= 0) continue; const k = best[s], C = { k, t: [], x0: 1, y0: 1, x1: 0, y1: 0 }, id = carte.length, pila = [s]; car[s] = id; while (pila.length) { const t = pila.pop(); C.t.push(t); for (let e = 0; e < 3; e++) { const [u, v] = uv(k, m.idx[t * 3 + e]); if (u < C.x0) C.x0 = u; if (u > C.x1) C.x1 = u; if (v < C.y0) C.y0 = v; if (v > C.y1) C.y1 = v; const w = adi[t * 3 + e]; if (w >= 0 && car[w] < 0 && best[w] === k) { car[w] = id; pila.push(w); } } } carte.push(C); }
  dice(1); return { best, gain, col, carte, uv, coperta: cop / Math.max(1, nt) };
}
/* dispone i ritagli in pagine quadrate. FW,FH: misura delle foto intere */
export function impagina(carte, FW, FH, lato = 2048, maxPag = 4) {
  const M = 3; for (let sc = 1; sc > .1; sc *= .9) { const R = carte.map(c => { const x = Math.max(0, Math.floor(c.x0 * FW) - M), y = Math.max(0, Math.floor(c.y0 * FH) - M), x1 = Math.min(FW, Math.ceil(c.x1 * FW) + M), y1 = Math.min(FH, Math.ceil(c.y1 * FH) + M); return { c, x, y, w: x1 - x, h: y1 - y, W: Math.max(2, Math.ceil((x1 - x) * sc)), H: Math.max(2, Math.ceil((y1 - y) * sc)) }; }).sort((a, b) => b.H - a.H);
    if (R.some(r => r.W > lato || r.H > lato)) continue; const pag = []; // ripiani
    let ok = true; for (const r of R) { let mes = false; for (let p = 0; p < pag.length && !mes; p++) for (const s of pag[p].rip) if (s.h >= r.H && s.x + r.W <= lato) { r.p = p; r.X = s.x; r.Y = s.y; s.x += r.W; mes = true; break; } if (mes) continue; let p = pag.findIndex(q => q.y + r.H <= lato); if (p < 0) { if (pag.length >= maxPag) { ok = false; break; } pag.push({ y: 0, rip: [] }); p = pag.length - 1; } pag[p].rip.push({ y: pag[p].y, h: r.H, x: r.W }); r.p = p; r.X = 0; r.Y = pag[p].y; pag[p].y += r.H; }
    if (ok) return { R, n: pag.length, lato, sc }; }
  return null;
}
/* mesh finale divisa per pagina: posizioni, uv, indici (glTF: v=0 in alto) */
export function componi(m, ve, im, FW, FH) {
  const out = Array.from({ length: im ? im.n : 0 }, () => ({ pos: [], uv: [], idx: [] }));
  if (im) for (const r of im.R) { const o = out[r.p], ids = new Map(); for (const t of r.c.t) for (let e = 0; e < 3; e++) { const v = m.idx[t * 3 + e]; let i = ids.get(v); if (i === undefined) { i = o.pos.length / 3; ids.set(v, i); o.pos.push(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]); const [a, b] = ve.uv(r.c.k, v); o.uv.push((r.X + (a * FW - r.x) * r.W / r.w) / im.lato, (r.Y + (b * FH - r.y) * r.H / r.h) / im.lato); } o.idx.push(i); } }
  const nu = { pos: [], col: [], idx: [] }, ids = new Map(); for (let t = 0; t < m.idx.length / 3; t++) { if (ve.best[t] >= 0) continue; for (let e = 0; e < 3; e++) { const v = m.idx[t * 3 + e]; let i = ids.get(v); if (i === undefined) { i = nu.pos.length / 3; ids.set(v, i); nu.pos.push(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]); nu.col.push(ve.col[v * 3], ve.col[v * 3 + 1], ve.col[v * 3 + 2]); } nu.idx.push(i); } }
  return { pagine: out.map(o => ({ pos: new Float32Array(o.pos), uv: new Float32Array(o.uv), idx: new Uint32Array(o.idx) })), nude: { pos: new Float32Array(nu.pos), col: new Uint8Array(nu.col), idx: new Uint32Array(nu.idx) } };
}
