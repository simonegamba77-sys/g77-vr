/* G77 Goal di Lusso - motore 3D WebGL (by Simone Gamba)
   Disegna il mondo in 3D vero: campo, vetri, porte, tribune con il pubblico, auto/camion/moto 3D,
   pallone, luci, nebbia, scenari. Il gioco (fisica, menu, HUD) resta nello script principale.
   Coordinate: mondo (x lungo il campo, y di traverso, z in alto) -> GL (x, z, y). */
(function () {
'use strict';
const G3D = window.G3D = { ok: false };
const cv3 = document.createElement('canvas');
cv3.id = 'g3d';
cv3.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;display:block;z-index:0;touch-action:none';
let gl = null;
try {
  if (!/[?&]gl=0/.test(location.search)) {
    const o = { antialias: true, alpha: false, depth: true, stencil: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
    gl = cv3.getContext('webgl', o) || cv3.getContext('experimental-webgl', o);
  }
} catch (_) { gl = null; }
if (!gl) return;
G3D.ok = true;
function attach() {
  if (cv3.parentNode) return;
  document.body.insertBefore(cv3, document.body.firstChild);
  const g = document.getElementById('game'); if (g) { g.style.position = 'fixed'; g.style.left = '0'; g.style.top = '0'; g.style.zIndex = '1'; g.style.background = 'transparent'; }
}
if (document.body) attach(); else document.addEventListener('DOMContentLoaded', attach);
const EXT_ANISO = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
cv3.addEventListener('webglcontextlost', e => { e.preventDefault(); G3D.lost = true; });
cv3.addEventListener('webglcontextrestored', () => { G3D.lost = false; initGL(); built = ''; });

// ---------------------------------------------------------------- matematica
function m4() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; }
function mul(o, a, b) {
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function persp(o, fovy, asp, n, f) {
  const t = 1 / Math.tan(fovy / 2); o.fill(0);
  o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o;
}
function lookAt(o, e, c, up) {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
  o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1;
  return o;
}
// modello: traslazione + rotazione Y (direzione) + rollio/beccheggio + scala
function model(o, x, y, z, yaw, pitch, roll, sx, sy, sz) {
  const cy = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  // R = Ry(yaw) * Rz(pitch) * Rx(roll)
  const a00 = cy * cp, a01 = cy * -sp * cr + sy_ * sr, a02 = cy * sp * sr + sy_ * cr;
  const a10 = sp, a11 = cp * cr, a12 = -cp * sr;
  const a20 = -sy_ * cp, a21 = sy_ * sp * cr + cy * sr, a22 = -sy_ * sp * sr + cy * cr;
  sx = sx || 1; sy = sy || sx; sz = sz || sx;
  o[0] = a00 * sx; o[1] = a10 * sx; o[2] = a20 * sx; o[3] = 0;
  o[4] = a01 * sy; o[5] = a11 * sy; o[6] = a21 * sy; o[7] = 0;
  o[8] = a02 * sz; o[9] = a12 * sz; o[10] = a22 * sz; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1; return o;
}
function hex(c) {
  if (Array.isArray(c)) return c;
  if (c[0] === '#') { const n = parseInt(c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; }
  const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(',').map(Number); return [p[0] / 255, p[1] / 255, p[2] / 255, p.length > 3 ? p[3] : 1]; }
  return [1, 1, 1, 1];
}
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
let rs = 1; function rnd() { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }

// ---------------------------------------------------------------- shader
const VS = `attribute vec3 aP; attribute vec3 aN; attribute vec3 aC; attribute vec2 aU;
uniform mat4 uVP, uM; uniform vec2 uUV; varying vec3 vN, vW, vC, vO; varying vec2 vU;
void main(){ vec4 w = uM * vec4(aP,1.0); vW = w.xyz; vN = mat3(uM) * aN; vC = aC; vU = aU + uUV; vO = aP; gl_Position = uVP * w; }`;
const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec3 vN, vW, vC, vO; varying vec2 vU;
uniform sampler2D uTex, uDet; uniform vec4 uTint; uniform vec3 uSun, uSunC, uSky, uGnd, uFog, uEye, uIco[12], uZen, uHor;
uniform float uFogD, uSpec, uEmit, uDetK, uDetS, uBall, uFogMax, uRefl, uGloss, uNight, uExpo, uHasEnv, uFlake; uniform vec2 uRes; uniform samplerCube uEnv;
// G77: ambiente riflesso (cielo + riflettori dello stadio) per vernice, vetri e cromature
vec3 env(vec3 r){
  if (uHasEnv > 0.5) { vec3 e = textureCube(uEnv, vec3(-r.x, r.y, r.z)).rgb; e = e * 0.55 + e * e * 1.4;
    if (uNight < 0.5) e += uSunC * pow(max(dot(r, uSun), 0.0), 220.0) * 6.0; return e; }
  float y = r.y;
  vec3 c = y > 0.0 ? mix(uHor, uZen, pow(y, 0.45)) : mix(uHor * 0.55, uGnd * 0.35, min(1.0, -y * 3.0));
  float band = smoothstep(0.10, 0.0, abs(y - 0.06)) * 0.55;            // fascia luminosa all'orizzonte
  c += uHor * band;
  if (uNight > 0.5) {                                                   // riflettori: 4 torri + anello di tribuna
    float az = atan(r.z, r.x);
    float tw = pow(max(0.0, cos(az * 2.0 + 0.785)), 40.0) * smoothstep(0.15, 0.35, y) * smoothstep(0.75, 0.45, y);
    float ring = smoothstep(0.05, 0.0, abs(y - 0.22)) * 0.35;
    c += vec3(1.0, 0.96, 0.88) * (tw * 3.2 + ring);
  } else {
    c += uSunC * pow(max(dot(r, uSun), 0.0), 220.0) * 6.0;             // sole
  }
  return c;
}
void main(){
  vec4 tx = texture2D(uTex, vU);
  vec3 base = vC * uTint.rgb * tx.rgb;
  if (uDetK > 0.0) { float d1 = texture2D(uDet, vU * uDetS).r, d2 = texture2D(uDet, vU * uDetS * 0.137 + 0.31).r;
    base *= mix(1.0, d1 * 2.0, uDetK) * mix(1.0, 0.75 + d2 * 0.5, uDetK); }
  if (uBall > 0.5) { vec3 d = normalize(vO); float m = 0.0; for (int i = 0; i < 12; i++) m = max(m, dot(d, uIco[i]));
    base = m > 0.955 ? base * 0.72 + 0.05 : (m > 0.94 ? mix(base, vec3(1.0), 0.75) : base); }
  vec3 n = normalize(vN); vec3 V = normalize(uEye - vW);
  if (dot(n, V) < 0.0) n = -n;
  float ndv = max(dot(n, V), 0.0);
  float dif = max(dot(n, uSun), 0.0);
  vec3 amb = mix(uGnd, uSky, n.y * 0.5 + 0.5);
  float ao = 0.55 + 0.45 * clamp(vW.y / 18.0 + 0.35, 0.0, 1.0);          // contatto col terreno piu' scuro
  float fil = max(dot(n, normalize(vec3(-uSun.x, 0.45, -uSun.z))), 0.0) * 0.38;
  vec3 col = base * (amb * ao + uSunC * (dif + fil));
  vec3 H = normalize(uSun + V);
  col += uSunC * pow(max(dot(n, H), 0.0), uGloss) * uSpec * (uGloss / 60.0);
  if (uFlake > 0.0) { // G77: pagliuzze della vernice metallizzata
    vec3 q = floor(vO * 9.0); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float sp = pow(max(dot(n, H), 0.0), 18.0); float fd = clamp(1.0 - length(uEye - vW) / 260.0, 0.0, 1.0); col += uSunC * step(0.95, h) * sp * uFlake * 0.9 * fd + base * (h - 0.5) * 0.06 * uFlake; }
  float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
  if (uRefl > 0.0) {
    vec3 R = reflect(-V, n);
    col = col * (1.0 - F * uRefl * 0.5) + env(R) * (F * 0.9 + 0.1) * uRefl;
  } else col += uSky * pow(1.0 - ndv, 4.0) * uSpec * 0.5;
  col = mix(col, base, uEmit);
  float f = clamp(1.0 - exp(-uFogD * length(uEye - vW)), 0.0, uFogMax);
  col = mix(col, uFog, f);
  col *= uExpo;                                                         // tone mapping filmico (ACES)
  vec3 hi = max(col - 0.78, 0.0); col = min(col, vec3(0.78)) + (1.0 - exp(-hi * 3.5)) * 0.22; // alte luci morbide
  float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = clamp(mix(vec3(lum), col, 1.12), 0.0, 1.0);   // colori piu' pieni
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.32);                                                 // contrasto da cinema
  vec2 sp = gl_FragCoord.xy / uRes - 0.5; col *= 1.0 - 0.32 * dot(sp, sp) * 1.6;                     // vignettatura
  gl_FragColor = vec4(col, uTint.a * tx.a);
}`;
const VSP = `attribute vec3 aP; attribute vec4 aC; attribute float aS; uniform mat4 uVP; uniform float uK; varying vec4 vC;
void main(){ vec4 p = uVP * vec4(aP,1.0); gl_Position = p; gl_PointSize = clamp(aS * uK / max(p.w, 1.0), 1.0, 220.0); vC = aC; }`;
const FSP = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
 varying vec4 vC; uniform float uSoft;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard;
  float a = uSoft > 0.5 ? (1.0 - r) * (1.0 - r) : smoothstep(1.0, 0.6, r); gl_FragColor = vec4(vC.rgb, vC.a * a); }`;
let P1, P2, whiteT, detT, blobT, netT, winT, hexT, fieldT = null;
function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
function prog(v, f, attrs) {
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}
function tex(src, opt) {
  opt = opt || {}; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (src.width) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(src));
  const pot = src.width && !(src.width & (src.width - 1)) && !(src.height & (src.height - 1));
  const wrap = opt.repeat && pot ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (EXT_ANISO) gl.texParameterf(gl.TEXTURE_2D, EXT_ANISO.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(EXT_ANISO.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); }
  else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return t;
}
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
let pbuf, pdata;
const PN = 1400;
function initGL() {
  P1 = prog(VS, FS, ['aP', 'aN', 'aC', 'aU']); P2 = prog(VSP, FSP, ['aP', 'aC', 'aS']);
  whiteT = tex([255, 255, 255, 255]);
  { const c = cnv(256, 256), x = c.getContext('2d'), im = x.createImageData(256, 256), d = im.data; rs = 3; // dettaglio: erba/grana
    for (let i = 0; i < d.length; i += 4) { const v = 118 + (rnd() - 0.5) * 34; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    x.putImageData(im, 0, 0);
    for (let i = 0; i < 2600; i++) { const px = rnd() * 256, py = rnd() * 256, l = 2 + rnd() * 5, v = rnd() < 0.5 ? 150 : 96;
      x.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 2, py - l); x.stroke(); }
    detT = tex(c, { repeat: true }); }
  { const c = cnv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); blobT = tex(c); }
  { const c = cnv(128, 128), x = c.getContext('2d'); x.clearRect(0, 0, 128, 128); x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 2.5;
    for (let i = 0; i <= 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
    netT = tex(c, { repeat: true }); }
  { const c = cnv(128, 256), x = c.getContext('2d'); rs = 9; x.fillStyle = '#20242e'; x.fillRect(0, 0, 128, 256); // finestre dei grattacieli
    for (let y = 6; y < 256; y += 12) for (let xx = 6; xx < 128; xx += 10) { const on = rnd() < 0.45;
      x.fillStyle = on ? (rnd() < 0.8 ? '#ffd890' : '#9fe0ff') : '#11141b'; x.fillRect(xx, y, 6, 7); }
    winT = tex(c, { repeat: true }); }
  { const c = cnv(256, 256), x = c.getContext('2d'); x.clearRect(0, 0, 256, 256); // G77: nido d'ape per pareti e porte
    const r = 256 / 6 / Math.sqrt(3) * 1.0, hw = r * Math.sqrt(3) / 2;
    x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 3;
    for (let row = -1; row < 9; row++) for (let col = -1; col < 8; col++) { const cx = col * hw * 2 + (row % 2 ? hw : 0), cy = row * r * 1.5;
      x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.stroke(); }
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0.22)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); hexT = tex(c, { repeat: true }); }
  pbuf = gl.createBuffer(); pdata = new Float32Array(PN * 8);
}
try { initGL(); } catch (e) { G3D.ok = false; G3D.err = String(e); cv3.remove(); return; }

// ---------------------------------------------------------------- costruttore di mesh
class MB {
  constructor() { this.a = []; }
  v(p, n, c, u) { this.a.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u ? u[0] : 0, u ? u[1] : 0); }
  tri(a, b, c, col, ua, ub, uc, nrm) {
    let n = nrm;
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; }
    this.v(a, n, col, ua); this.v(b, n, col, ub); this.v(c, n, col, uc);
  }
  quad(a, b, c, d, col, uv, nrm) { uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(a, b, c, col, uv[0], uv[1], uv[2], nrm); this.tri(a, c, d, col, uv[0], uv[2], uv[3], nrm); }
  // faccia orientata verso l'esterno rispetto al centro cen
  oquad(a, b, c, d, col, cen, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const fx = (a[0] + c[0]) / 2 - cen[0], fy = (a[1] + c[1]) / 2 - cen[1], fz = (a[2] + c[2]) / 2 - cen[2];
    if (nx * fx + ny * fy + nz * fz < 0) this.quad(d, c, b, a, col, uv); else this.quad(a, b, c, d, col, uv);
  }
  // esaedro: P[0..3] base, P[4..7] sopra (stesso ordine)
  hexa(P, col, colTop) {
    const cen = [0, 0, 0]; P.forEach(p => { cen[0] += p[0] / 8; cen[1] += p[1] / 8; cen[2] += p[2] / 8; });
    this.oquad(P[0], P[1], P[2], P[3], col, cen); this.oquad(P[4], P[5], P[6], P[7], colTop || col, cen);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.oquad(P[i], P[j], P[j + 4], P[i + 4], col, cen); }
  }
  box(x0, y0, z0, x1, y1, z1, col, colTop) {
    this.hexa([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col, colTop);
  }
  // cilindro lungo l'asse 'z' (ruote) o 'y' (pali), con tappi
  cyl(cx, cy, cz, r, h, axis, seg, col, capCol, r2) {
    r2 = r2 === undefined ? r : r2;
    const pt = (a, t, rr) => { const c = Math.cos(a) * rr, s = Math.sin(a) * rr;
      return axis === 'z' ? [cx + c, cy + s, cz + t] : axis === 'x' ? [cx + t, cy + c, cz + s] : [cx + c, cy + t, cz + s]; };
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
      const p0 = pt(a0, -h / 2, r), p1 = pt(a1, -h / 2, r), p2 = pt(a1, h / 2, r2), p3 = pt(a0, h / 2, r2);
      const nm = pt(am, 0, 1); const n = [nm[0] - (axis === 'x' ? cx : cx), nm[1] - cy, nm[2] - cz];
      if (axis === 'z') n[2] = 0; else if (axis === 'x') n[0] = 0; else n[1] = 0;
      const l = Math.hypot(n[0], n[1], n[2]) || 1; this.quad(p0, p1, p2, p3, col, null, [n[0] / l, n[1] / l, n[2] / l]);
      if (capCol) { const c0 = pt(0, -h / 2, 0), c1 = pt(0, h / 2, 0);
        const nb = axis === 'z' ? [0, 0, -1] : axis === 'x' ? [-1, 0, 0] : [0, -1, 0];
        this.tri(c0, p1, p0, capCol, null, null, null, nb); this.tri(c1, p3, p2, capCol, null, null, null, [-nb[0], -nb[1], -nb[2]]); }
    }
  }
  sphere(cx, cy, cz, r, seg, col, sy) {
    sy = sy || 1; const rings = Math.max(4, seg >> 1);
    const P = (i, j) => { const th = i / rings * Math.PI, ph = j / seg * Math.PI * 2; return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; };
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      const T = q => [cx + q[0] * r, cy + q[1] * r * sy, cz + q[2] * r];
      this.v(T(a), a, col); this.v(T(b), b, col); this.v(T(c), c, col);
      this.v(T(a), a, col); this.v(T(c), c, col); this.v(T(d), d, col);
    }
  }
  cone(cx, cy, cz, r, h, seg, col) { this.cyl(cx, cy + h / 2, cz, r, h, 'y', seg, col, null, 0.01); }
  build(o) {
    const m = Object.assign({ n: this.a.length / 11, tex: null, blend: 0, zw: true, spec: 0.25, emit: 0, tint: [1, 1, 1, 1], det: 0, ball: 0, fogMax: 1, refl: 0, gloss: 60, flake: 0, scroll: 0 }, o || {});
    if (!m.n) return null;
    m.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.a), gl.STATIC_DRAW);
    return m;
  }
}
const ID = m4();

// ---------------------------------------------------------------- scenari 3D
const SKY3 = {
  stadium: { zen: '#020309', hor: '#18213e', fog: '#0b1020', fogD: 0.00016, sun: [0.3, 0.85, 0.42], sunC: '#c9cfe6', sk: '#3a4566', gn: '#151822', ground: '#0d0f16', night: 1, stars: 1 },
  flowers: { zen: '#5fa3e8', hor: '#d8ecff', fog: '#cfe4f7', fogD: 0.00012, sun: [0.45, 0.8, 0.3], sunC: '#fff4dc', sk: '#93b6d8', gn: '#5b6a46', ground: '#5d9340' },
  sun: { zen: '#2d7fe0', hor: '#bfe3ff', fog: '#c9e6ff', fogD: 0.0001, sun: [0.35, 0.9, 0.25], sunC: '#fff7e0', sk: '#8eb8e6', gn: '#6c7a48', ground: '#6aa842' },
  trees: { zen: '#5b7fa8', hor: '#f0c890', fog: '#e7c79a', fogD: 0.00014, sun: [0.6, 0.55, 0.35], sunC: '#ffd8a0', sk: '#8a95a8', gn: '#6a4c32', ground: '#7d7a32' },
  mountains: { zen: '#6e95c8', hor: '#e8f0f9', fog: '#e4edf7', fogD: 0.00016, sun: [0.4, 0.7, 0.4], sunC: '#ffffff', sk: '#b7c8e0', gn: '#8a96a8', ground: '#eef3f9' },
  planets: { zen: '#000003', hor: '#100a24', fog: '#05030d', fogD: 0.00004, sun: [-0.4, 0.75, 0.3], sunC: '#d8e4ff', sk: '#3a3a6a', gn: '#140f22', ground: null, stars: 2 },
  sea: { zen: '#2e86de', hor: '#cdeaff', fog: '#cfe9fb', fogD: 0.00009, sun: [0.5, 0.75, -0.3], sunC: '#fff5df', sk: '#8ec4ee', gn: '#c9b07a', ground: '#1f6fae', water: 1 },
  reef: { zen: '#0a4f6e', hor: '#1d8aa3', fog: '#13708a', fogD: 0.00045, sun: [0.2, 0.95, 0.2], sunC: '#bff6ff', sk: '#4fb7c8', gn: '#30605a', ground: '#4f7c6a', fogMax: 0.85 },
  dunes: { zen: '#4d8fd6', hor: '#ffe2b0', fog: '#f4d4a0', fogD: 0.00012, sun: [0.55, 0.6, 0.4], sunC: '#fff0cf', sk: '#a9c2df', gn: '#b88850', ground: '#d6a663' },
  city: { zen: '#03040b', hor: '#2a2346', fog: '#14122a', fogD: 0.00022, sun: [0.2, 0.9, 0.3], sunC: '#a8b4d8', sk: '#3c3c66', gn: '#14141c', ground: '#1a1c22', night: 1, stars: 0 },
};
let built = '', statics = [], skyM = null, stars = null, L3 = null;
function T3() { const d = (typeof TH !== 'undefined' && TH.t && TH.t.deco) || 'stadium'; return SKY3[d] || SKY3.stadium; }

function fieldTexture() {
  const L = AR.L, WD = AR.WD, GW = AR.GW, GD = AR.GD, T = TH.t;
  const EX = L + GD + 90, EZ = WD + 90, cw = 2048, ch = 1024, c = cnv(cw, ch), g = c.getContext('2d');
  g.setTransform(cw / (2 * EX), 0, 0, ch / (2 * EZ), cw / 2, ch / 2);
  g.fillStyle = T.apron; g.fillRect(-EX, -EZ, EX * 2, EZ * 2);
  for (let sgn = -1; sgn <= 1; sgn += 2) { g.fillStyle = sgn > 0 ? '#2a1420' : '#121a36'; g.fillRect(Math.min(sgn * L, sgn * (L + GD)), -GW, GD, GW * 2); }
  fieldPath(g, 0);
  let gr = g.createLinearGradient(-L, -WD, L, WD); gr.addColorStop(0, T.pitch[0]); gr.addColorStop(0.5, T.pitch[1]); gr.addColorStop(1, T.pitch[0]);
  g.fillStyle = gr; g.fill();
  g.save(); fieldPath(g, 0); g.clip();
  for (let x = -L, i = 0; x < L; x += 90, i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,' + T.stripe[0] * 1.4 + ')' : 'rgba(0,0,0,' + T.stripe[1] * 1.4 + ')'; g.fillRect(x, -WD, 90, WD * 2); }
  for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) {
    gr = g.createRadialGradient(sx * L * 0.55, sy * WD * 0.7, 0, sx * L * 0.55, sy * WD * 0.7, 760);
    gr.addColorStop(0, 'rgba(255,248,225,' + T.pool + ')'); gr.addColorStop(1, 'rgba(255,248,225,0)'); g.fillStyle = gr; g.fillRect(-L, -WD, L * 2, WD * 2);
  }
  try { pitchMaterial(g, L, WD); } catch (_) {}
  if (T.arena) { // G77 Arena: colori delle squadre sul prato
    let ag = g.createLinearGradient(-L, 0, L, 0); ag.addColorStop(0, 'rgba(40,110,255,0.22)'); ag.addColorStop(0.42, 'rgba(40,110,255,0.05)'); ag.addColorStop(0.5, 'rgba(0,0,0,0)');
    ag.addColorStop(0.58, 'rgba(255,40,70,0.05)'); ag.addColorStop(1, 'rgba(255,40,70,0.22)'); g.fillStyle = ag; g.fillRect(-L, -WD, L * 2, WD * 2);
    g.save(); g.globalAlpha = 0.16; g.fillStyle = '#ffffff'; g.font = 'bold 150px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.translate(0, 0); g.rotate(Math.PI / 2); g.fillText('G77', 0, 8); g.restore();
    g.save(); g.globalAlpha = 0.2; g.strokeStyle = '#e8c98a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 140, 0, Math.PI * 2); g.stroke(); g.restore(); }
  fieldPath(g, 0); g.strokeStyle = T.edge || 'rgba(0,0,0,0.3)'; g.lineWidth = 70; g.stroke();
  g.restore();
  // basi delle piastre turbo
  for (let i = 0; i < PADS.length; i++) { const p = PADS[i];
    g.beginPath(); g.arc(p.x, p.y, p.big ? 44 : 25, 0, Math.PI * 2); g.fillStyle = 'rgba(3,5,10,0.7)'; g.fill();
    g.strokeStyle = 'rgba(232,201,138,0.6)'; g.lineWidth = p.big ? 5 : 3; g.stroke(); }
  // stemma centrale
  g.strokeStyle = 'rgba(232,201,138,0.55)'; g.lineWidth = 4; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * Math.PI * 2 / 16 - Math.PI / 2, r = i % 2 ? 34 : 82; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke(); g.fillStyle = 'rgba(232,201,138,0.12)'; g.fill();
  return { c, EX, EZ };
}
// righe del campo come geometria (nitide anche da vicino)
function lineMesh() {
  const L = AR.L, WD = AR.WD, GW = AR.GW, mb = new MB(), lc = hex(TH.t.line), col = [lc[0], lc[1], lc[2]], Y = 0.8;
  const seg = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
    mb.quad([x0 - nx, Y, y0 - ny], [x1 - nx, Y, y1 - ny], [x1 + nx, Y, y1 + ny], [x0 + nx, Y, y0 + ny], col, null, [0, 1, 0]); };
  const poly = (pts, w, close) => { for (let i = 0; i < pts.length - (close ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; seg(a[0], a[1], b[0], b[1], w); } };
  const arc = (cx, cy, r, a0, a1, w) => { const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r / 24)), pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } poly(pts, w, false); };
  const o = octPts(16); poly(o, 6, true);
  seg(0, -WD + 16, 0, WD - 16, 6); arc(0, 0, 165, 0, Math.PI * 2, 6); arc(0, 0, 120, 0, Math.PI * 2, 2.5);
  for (let sgn = -1; sgn <= 1; sgn += 2) {
    const ex = sgn * (L - 16);
    poly([[ex, -330], [sgn * (L - 270), -330], [sgn * (L - 270), 330], [ex, 330]], 5, false);
    poly([[ex, -GW - 50], [sgn * (L - 110), -GW - 50], [sgn * (L - 110), GW + 50], [ex, GW + 50]], 5, false);
    arc(sgn * (L - 270), 0, 95, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, sgn > 0 ? Math.PI * 1.5 : Math.PI / 2, 5);
  }
  return mb.build({ blend: 1, zw: false, emit: TH.t.arena ? 0.7 : 0.35, tint: [1, 1, 1, lc[3]], spec: 0.1 });
}
function rampMesh() { // G77: quarto di tubo lungo i bordi (stessa forma della fisica)
  if (typeof RAMP === 'undefined') return null;
  const mb = new MB(), em = new MB(), L = AR.L, WD = AR.WD, R = RAMP, N = 10, T = TH.t, g0 = hex(T.pitch[0]), g1 = hex(T.pitch[1]);
  const blue = hex('#2f7bff'), red = hex('#ff3048');
  const o = octPts(0), pieces = [];
  for (let i = 0; i < 8; i++) { const a = o[i], b = o[(i + 1) % 8];
    if (Math.abs(a[0] - b[0]) < 1) { const x = a[0], y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]); pieces.push([[x, y0], [x, -AR.GW - 40]], [[x, AR.GW + 40], [x, y1]]); }
    else pieces.push([a, b]); }
  for (const [a, b] of pieces) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 2) continue;
    let nx = -dy / len, ny = dx / len; if (nx * (a[0] + b[0]) / 2 + ny * (a[1] + b[1]) / 2 > 0) { nx = -nx; ny = -ny; } // verso il campo
    const P = (p, ph) => { const d = R - R * Math.sin(ph), z = R - R * Math.cos(ph); return [p[0] + nx * d, z, p[1] + ny * d]; };
    const Nn = ph => [nx * Math.sin(ph), Math.cos(ph), ny * Math.sin(ph)];
    const xm = (a[0] + b[0]) / 2, tc = xm < -60 ? blue : xm > 60 ? red : mixc(blue, red, 0.5 + xm / 120);
    for (let k = 0; k < N; k++) { const p0 = k / N * Math.PI / 2, p1 = (k + 1) / N * Math.PI / 2, col = mixc(k % 2 ? g0 : g1, [0, 0, 0], k / N * 0.35);
      const A = P(a, p0), B = P(b, p0), Cc = P(b, p1), D = P(a, p1), na = Nn(p0), nb = Nn(p1), u = len / 60;
      mb.v(A, na, col, [0, 0]); mb.v(B, na, col, [u, 0]); mb.v(Cc, nb, col, [u, 1]); mb.v(A, na, col, [0, 0]); mb.v(Cc, nb, col, [u, 1]); mb.v(D, nb, col, [0, 1]); }
    // linea luminosa dove la rampa diventa parete
    const e0 = P(a, Math.PI / 2 - 0.06), e1 = P(b, Math.PI / 2 - 0.06), e2 = P(b, Math.PI / 2 - 0.1), e3 = P(a, Math.PI / 2 - 0.1);
    em.quad(e0, e1, e2, e3, tc, null, [nx, 0, ny]);
  }
  return [mb.build({ tex: null, det: 0.7, detS: 0.7, spec: 0.25, gloss: 18 }), em.build({ emit: 1 })];
}
function arenaWalls() { // G77 Arena: vetri a nido d'ape colorati per squadra, bordi al neon, porte con cornice luminosa
  const L = AR.L, WD = AR.WD, GW = AR.GW, GD = AR.GD, GH = AR.GH, WHh = 260;
  const glass = new MB(), frame = new MB(), led = new MB(), back = new MB(), base = new MB();
  const o = octPts(0), dark = hex('#0d1019'), blue = hex('#2f7bff'), red = hex('#ff3048');
  const side = xm => xm < -60 ? blue : xm > 60 ? red : mixc(blue, red, 0.5 + xm / 120);
  const wallSeg = (x0, y0, x1, y1, z0, z1) => {
    const len = Math.hypot(x1 - x0, y1 - y0), xm = (x0 + x1) / 2, tc = side(xm), k = 1 / 95;
    glass.oquad([x0, z0, y0], [x1, z0, y1], [x1, z1, y1], [x0, z1, y0], mixc(tc, [1, 1, 1], 0.25), [0, z1 / 2, 0], [[0, z0 * k], [len * k, z0 * k], [len * k, z1 * k], [0, z1 * k]]);
    const n = Math.max(1, Math.round(len / 240));
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; frame.box(x - 2.5, z0, y - 2.5, x + 2.5, z1, y + 2.5, dark); }
    const nx = -(y1 - y0) / len, ny = (x1 - x0) / len, sg = (nx * xm + ny * (y0 + y1) / 2) > 0 ? -1 : 1, ix = nx * sg * 3, iy = ny * sg * 3;
    if (z0 === 0) { base.oquad([x0 + ix, 0, y0 + iy], [x1 + ix, 0, y1 + iy], [x1 + ix, 22, y1 + iy], [x0 + ix, 22, y0 + iy], dark, [0, 11, 0]);
      led.oquad([x0 + ix * 1.4, 22, y0 + iy * 1.4], [x1 + ix * 1.4, 22, y1 + iy * 1.4], [x1 + ix * 1.4, 27, y1 + iy * 1.4], [x0 + ix * 1.4, 27, y0 + iy * 1.4], tc, [0, 24, 0]);
      led.oquad([x0 + ix * 1.4, 0.6, y0 + iy * 1.4], [x1 + ix * 1.4, 0.6, y1 + iy * 1.4], [x1 + ix * 1.4, 3, y1 + iy * 1.4], [x0 + ix * 1.4, 3, y0 + iy * 1.4], tc, [0, 2, 0]); }
    led.oquad([x0, z1 - 4, y0], [x1, z1 - 4, y1], [x1, z1 + 2, y1], [x0, z1 + 2, y0], tc, [0, z1, 0]);
  };
  for (let i = 0; i < 8; i++) {
    const a = o[i], b = o[(i + 1) % 8];
    if (Math.abs(a[0] - b[0]) < 1 && Math.abs(Math.abs(a[0]) - L) < 1) {
      const x = a[0], y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
      wallSeg(x, y0, x, -GW - 10, 0, WHh); wallSeg(x, GW + 10, x, y1, 0, WHh); wallSeg(x, -GW - 10, x, GW + 10, GH + 10, WHh);
    } else wallSeg(a[0], a[1], b[0], b[1], 0, WHh);
  }
  for (let sgn = -1; sgn <= 1; sgn += 2) { // porte
    const x = sgn * L, xb = sgn * (L + GD), tc = sgn > 0 ? red : blue, k = 1 / 50, ins = mixc(tc, [0, 0, 0], 0.55);
    for (const py of [-1, 1]) led.box(x - 5, 0, py * (GW + 10) - 5, x + 5, GH + 10, py * (GW + 10) + 5, tc);           // montanti al neon
    led.box(x - 5, GH + 5, -GW - 15, x + 5, GH + 15, GW + 15, tc);                                                         // traversa al neon
    back.quad([xb, 0, -GW], [xb, 0, GW], [xb, GH, GW], [xb, GH, -GW], tc, [[0, 0], [GW * 2 * k, 0], [GW * 2 * k, GH * k], [0, GH * k]], [-sgn, 0, 0]);
    for (const py of [-1, 1]) back.quad([x, 0, py * GW], [xb, 0, py * GW], [xb, GH, py * GW], [x, GH, py * GW], tc, [[0, 0], [GD * k, 0], [GD * k, GH * k], [0, GH * k]], [0, 0, -py]);
    back.quad([x, GH, -GW], [xb, GH, -GW], [xb, GH, GW], [x, GH, GW], tc, [[0, 0], [GD * k, 0], [GD * k, GW * 2 * k], [0, GW * 2 * k]], [0, -1, 0]);
    base.quad([x, 0.4, -GW], [xb, 0.4, -GW], [xb, 0.4, GW], [x, 0.4, GW], ins, null, [0, 1, 0]);
    led.quad([x - sgn * 3, 1.2, -GW], [x + sgn * 3, 1.2, -GW], [x + sgn * 3, 1.2, GW], [x - sgn * 3, 1.2, GW], [1, 1, 1], null, [0, 1, 0]);
  }
  return [glass.build({ blend: 1, zw: false, tex: hexT, emit: 0.55, spec: 1.0, tint: [1, 1, 1, 0.42], fogMax: 0.6 }), frame.build({ spec: 0.6 }), base.build({ spec: 0.3 }),
    led.build({ emit: 1 }), back.build({ blend: 2, zw: false, tex: hexT, emit: 1, tint: [1, 1, 1, 0.7] })];
}
function arenaRig(T) { // anello di luci sopra le tribune + maxischermi sopra le porte
  const mb = new MB(), lamp = new MB(), scr = new MB(), pts = [];
  const out = AR.GD + 110 + 12 * 40 - 60, ring = octPts(-out), h = 600;
  for (let k = 0; k < 8; k++) { const a = ring[k], b = ring[(k + 1) % 8], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(len / 90));
    // trave reticolare
    const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len;
    const beam = (y0, y1, w) => { const px = -tz * w, pz = tx * w; mb.hexa([[a[0] - px, y0, a[1] - pz], [b[0] - px, y0, b[1] - pz], [b[0] + px, y0, b[1] + pz], [a[0] + px, y0, a[1] + pz],
      [a[0] - px, y1, a[1] - pz], [b[0] - px, y1, b[1] - pz], [b[0] + px, y1, b[1] + pz], [a[0] + px, y1, a[1] + pz]], hex('#2a2f3c')); };
    beam(h - 4, h + 4, 5); beam(h + 30, h + 36, 5);
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; mb.box(x - 2, h, z - 2, x + 2, h + 34, z + 2, hex('#2a2f3c'));
      if (i < n) { const xm = x + tx * len / n / 2, zm = z + tz * len / n / 2, l = Math.hypot(xm, zm) || 1, fx = -xm / l, fz = -zm / l;
        lamp.box(xm - 9 + fx * 6, h - 22, zm - 9 + fz * 6, xm + 9 + fx * 6, h - 6, zm + 9 + fz * 6, [1, 0.97, 0.9]); pts.push([xm + fx * 14, h - 14, zm + fz * 14]); } }
    // pilone fino a terra agli angoli
    mb.cyl(a[0], h / 2, a[1], 10, h, 'y', 8, hex('#262a35')); }
  // maxischermi
  const c = cnv(1024, 384), g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#0b2a7a'); gr.addColorStop(0.5, '#090d1a'); gr.addColorStop(1, '#7a0b1e'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 384);
  g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 2; for (let x = 0; x < 1024; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); }
  g.fillStyle = '#e8c98a'; g.font = 'bold 150px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('G77', 512, 150);
  g.fillStyle = '#ffffff'; g.font = 'bold 64px Arial, sans-serif'; g.fillText('GOAL DI LUSSO', 512, 290);
  const scrT = tex(c);
  for (const sgn of [-1, 1]) { const x = sgn * (AR.L + AR.GD + 230), w = 300, hh = 105, y = 400;
    mb.box(x - sgn * 10, y - hh - 10, -w - 10, x + sgn * 4, y + hh + 10, w + 10, hex('#11141c'));
    mb.cyl(x + sgn * 6, (y - hh) / 2, -w * 0.6, 6, y - hh, 'y', 6, hex('#262a35')); mb.cyl(x + sgn * 6, (y - hh) / 2, w * 0.6, 6, y - hh, 'y', 6, hex('#262a35'));
    const xs = x - sgn * 11; scr.quad([xs, y - hh, sgn * w], [xs, y - hh, -sgn * w], [xs, y + hh, -sgn * w], [xs, y + hh, sgn * w], [1, 1, 1], [[1, 1], [0, 1], [0, 0], [1, 0]], [-sgn, 0, 0]); }
  return { meshes: [mb.build({ spec: 0.4, refl: 0.2 }), lamp.build({ emit: 1 }), scr.build({ tex: scrT, emit: 1 })], glows: pts };
}
function wallsAndGoals() {
  const L = AR.L, WD = AR.WD, GW = AR.GW, GD = AR.GD, GH = AR.GH, WHh = 250;
  const glass = new MB(), frame = new MB(), led = new MB(), net = new MB(), base = new MB();
  const o = octPts(0), cen = [0, 120, 0], gold = hex('#d9b76f'), dark = hex('#121521');
  const blue = hex('#3d7bff'), red = hex('#ff4d5e');
  const wallSeg = (x0, y0, x1, y1, z0, z1) => {
    glass.oquad([x0, z0, y0], [x1, z0, y1], [x1, z1, y1], [x0, z1, y0], [0.75, 0.85, 1], [0, z1 / 2, 0]);
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / 210));
    for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; frame.box(x - 3, z0, y - 3, x + 3, z1, y + 3, dark); }
    // battiscopa scuro e striscia LED del colore della squadra
    const nx = -(y1 - y0) / len, ny = (x1 - x0) / len, s = (nx * (x0 + x1) / 2 + ny * (y0 + y1) / 2) > 0 ? -1 : 1, ix = nx * s * 4, iy = ny * s * 4;
    if (z0 === 0) base.oquad([x0 + ix, 0, y0 + iy], [x1 + ix, 0, y1 + iy], [x1 + ix, 26, y1 + iy], [x0 + ix, 26, y0 + iy], dark, [0, 13, 0]);
    const xm = (x0 + x1) / 2, lc = xm < -1 ? blue : xm > 1 ? red : mixc(blue, red, 0.5);
    if (z0 === 0) led.oquad([x0 + ix * 1.5, 26, y0 + iy * 1.5], [x1 + ix * 1.5, 26, y1 + iy * 1.5], [x1 + ix * 1.5, 32, y1 + iy * 1.5], [x0 + ix * 1.5, 32, y0 + iy * 1.5], lc, [0, 29, 0]);
    frame.oquad([x0, z1, y0], [x1, z1, y1], [x1, z1 + 7, y1], [x0, z1 + 7, y0], gold, [0, z1, 0]);
  };
  for (let i = 0; i < 8; i++) {
    const a = o[i], b = o[(i + 1) % 8];
    if (Math.abs(a[0] - b[0]) < 1 && Math.abs(Math.abs(a[0]) - L) < 1) { // parete di fondo con la porta
      const x = a[0], y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
      wallSeg(x, y0, x, -GW, 0, WHh); wallSeg(x, GW, x, y1, 0, WHh); wallSeg(x, -GW, x, GW, GH, WHh);
    } else wallSeg(a[0], a[1], b[0], b[1], 0, WHh);
  }
  // porte: pali, traversa, rete, luce
  for (let sgn = -1; sgn <= 1; sgn += 2) {
    const x = sgn * L, xb = sgn * (L + GD), tc = sgn > 0 ? red : blue;
    for (let py = -1; py <= 1; py += 2) { frame.cyl(x, GH / 2, py * GW, 7, GH, 'y', 12, [1, 1, 1]); frame.cyl(xb, GH / 2, py * GW, 4, GH, 'y', 8, [0.85, 0.85, 0.9]); }
    frame.cyl(x, GH, 0, 7, GW * 2 + 14, 'z', 12, [1, 1, 1]);
    frame.cyl(xb, GH, 0, 4, GW * 2, 'z', 8, [0.85, 0.85, 0.9]);
    for (let py = -1; py <= 1; py += 2) frame.cyl((x + xb) / 2, GH, py * GW, 4, GD, 'x', 8, [0.85, 0.85, 0.9]);
    const k = 1 / 60;
    net.quad([xb, 0, -GW], [xb, 0, GW], [xb, GH, GW], [xb, GH, -GW], tc, [[0, 0], [GW * 2 * k, 0], [GW * 2 * k, GH * k], [0, GH * k]], [-sgn, 0, 0]);
    net.quad([x, GH, -GW], [xb, GH, -GW], [xb, GH, GW], [x, GH, GW], tc, [[0, 0], [GD * k, 0], [GD * k, GW * 2 * k], [0, GW * 2 * k]], [0, -1, 0]);
    for (let py = -1; py <= 1; py += 2) net.quad([x, 0, py * GW], [xb, 0, py * GW], [xb, GH, py * GW], [x, GH, py * GW], tc, [[0, 0], [GD * k, 0], [GD * k, GH * k], [0, GH * k]], [0, 0, -py]);
    led.quad([x - sgn * 2, 1.2, -GW], [x + sgn * 2, 1.2, -GW], [x + sgn * 2, 1.2, GW], [x - sgn * 2, 1.2, GW], tc, null, [0, 1, 0]);
  }
  return [glass.build({ blend: 1, zw: false, spec: 1.2, tint: [1, 1, 1, 0.1], fogMax: 0.6 }), frame.build({ spec: 0.9 }), base.build({ spec: 0.3 }),
    led.build({ emit: 1 }), net.build({ blend: 1, zw: false, tex: netT, emit: 0.4, tint: [1, 1, 1, 0.55] })];
}
const TAU_ = Math.PI * 2, TEAMSEAT = [hex('#1f4dc4'), hex('#a91d34')]; let PHONES = [];
let ledT = null;
function ledTex() { if (ledT) return ledT; // striscia LED: G77 · GOAL DI LUSSO · colori delle squadre
  const c = cnv(1024, 64), g = c.getContext('2d'); g.fillStyle = '#05070d'; g.fillRect(0, 0, 1024, 64);
  const seg = [['#0b2f8a', 'G77'], ['#05070d', 'GOAL DI LUSSO'], ['#8a0b22', 'G77 ARENA'], ['#05070d', 'CALCIO A MOTORE']];
  for (let i = 0; i < 4; i++) { const x = i * 256; const gr = g.createLinearGradient(x, 0, x + 256, 0); gr.addColorStop(0, seg[i][0]); gr.addColorStop(1, '#05070d'); g.fillStyle = gr; g.fillRect(x, 0, 256, 64);
    g.fillStyle = i % 2 ? '#ffffff' : '#e8c98a'; g.font = 'bold 34px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(seg[i][1], x + 128, 33); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < 64; y += 3) g.fillRect(0, y, 1024, 1); // righe dei LED
  ledT = tex(c, { repeat: true }); return ledT; }
function stands(T) {
  const led = new MB(), vip = new MB(), vipL = new MB(), roofL = new MB(), stair = new MB(); // G77 3.13
  const mb = new MB(), crowd = new MB(), steps = 13, st = hex(TH.t.stand || '#2a2f3a'); PHONES = [];
  const pal = ['#1b1c21', '#2e313a', '#3b3f4a', '#4a4f5c', '#5a4a3a', '#b9b2a6', '#d6d2ca', '#2a5fd8', '#c32c44', '#c9ad78', '#6a7080', '#30333c', '#7d3328', '#28507a', '#3d5a3a', '#1e2a44'].map(hex);
  rs = 21;
  const out = AR.GD + 110; // le tribune partono oltre le porte
  for (let r = 0; r < steps; r++) {
    const lift = r >= 7 ? 60 : 0, i0 = -(out + r * 40), i1 = i0 - 40, h0 = 20 + r * (r >= 7 ? 33 : 30) + lift, h1 = h0 + 30; // secondo anello piu' alto e ripido
    const pa = octPts(i0), pb = octPts(i1), sc = r % 2 ? mixc(st, [1, 1, 1], 0.06) : mixc(st, [0, 0, 0], 0.15);
    for (let k = 0; k < 8; k++) {
      const a0 = pa[k], a1 = pa[(k + 1) % 8], b0 = pb[k], b1 = pb[(k + 1) % 8];
      mb.quad([a0[0], h0, a0[1]], [a1[0], h0, a1[1]], [b1[0], h0, b1[1]], [b0[0], h0, b0[1]], sc, null, [0, 1, 0]);
      const cx = (a0[0] + a1[0]) / 2, cy = (a0[1] + a1[1]) / 2, l = Math.hypot(cx, cy) || 1;
      const rise = r === 7 ? 30 + 60 + 3 : (r > 7 ? 33 : 30);
      mb.quad([a0[0], h0 - rise, a0[1]], [a1[0], h0 - rise, a1[1]], [a1[0], h0, a1[1]], [a0[0], h0, a0[1]], mixc(sc, [0, 0, 0], 0.3), null, [-cx / l, 0, -cy / l]);
      { const nx_ = -cx / l * 0.6, ny_ = -cy / l * 0.6, uu = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) / 420;
        if (r === 0) led.quad([a0[0] + nx_, h0 - 28, a0[1] + ny_], [a1[0] + nx_, h0 - 28, a1[1] + ny_], [a1[0] + nx_, h0 - 4, a1[1] + ny_], [a0[0] + nx_, h0 - 4, a0[1] + ny_], [1, 1, 1], [[0, 1], [uu, 1], [uu, 0], [0, 0]], [-cx / l, 0, -cy / l]);
        if (r === 7) { // fascia tra i due anelli: LED sotto, palchi VIP vetrati sopra
          led.quad([a0[0] + nx_, h0 - rise + 4, a0[1] + ny_], [a1[0] + nx_, h0 - rise + 4, a1[1] + ny_], [a1[0] + nx_, h0 - rise + 30, a1[1] + ny_], [a0[0] + nx_, h0 - rise + 30, a0[1] + ny_], [1, 1, 1], [[0, 1], [uu, 1], [uu, 0], [0, 0]], [-cx / l, 0, -cy / l]);
          vip.quad([a0[0] + nx_, h0 - rise + 34, a0[1] + ny_], [a1[0] + nx_, h0 - rise + 34, a1[1] + ny_], [a1[0] + nx_, h0 - 6, a1[1] + ny_], [a0[0] + nx_, h0 - 6, a0[1] + ny_], hex('#0a0d14'), null, [-cx / l, 0, -cy / l]);
          const nw = Math.max(2, Math.floor(Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) / 70));
          for (let w = 0; w < nw; w++) { const t0 = (w + 0.15) / nw, t1 = (w + 0.85) / nw, P = t => [a0[0] + (a1[0] - a0[0]) * t + nx_ * 1.3, a0[1] + (a1[1] - a0[1]) * t + ny_ * 1.3];
            const p0 = P(t0), p1 = P(t1), wc = rnd() < 0.7 ? [1, 0.78, 0.45] : [0.75, 0.85, 1];
            vipL.quad([p0[0], h0 - rise + 40, p0[1]], [p1[0], h0 - rise + 40, p1[1]], [p1[0], h0 - 14, p1[1]], [p0[0], h0 - 14, p0[1]], mixc(wc, [0, 0, 0], rnd() * 0.5), null, [-cx / l, 0, -cy / l]); } } }
      // pubblico
      const ex = a1[0] - a0[0], ey = a1[1] - a0[1], len = Math.hypot(ex, ey), n = Math.floor(len / 24), tx = ex / len, ty = ey / len, nx = -cx / l, ny = -cy / l;
      if (r === 7) continue;
      for (let j = 0; j < n; j++) {
        if (j % 16 === 8) { const t0 = (j + 0.05) / n, t1 = (j + 0.95) / n, A = t => [a0[0] + ex * t, a0[1] + ey * t], p0 = A(t0), p1 = A(t1), p2 = [p1[0] + nx * -40, p1[1] + ny * -40], p3 = [p0[0] + nx * -40, p0[1] + ny * -40];
          stair.quad([p0[0], h0 + 0.6, p0[1]], [p1[0], h0 + 0.6, p1[1]], [p2[0], h0 + 0.6, p2[1]], [p3[0], h0 + 0.6, p3[1]], hex('#6b6f78'), null, [0, 1, 0]);
          stair.quad([p0[0], h0 + 0.6, p0[1]], [p1[0], h0 + 0.6, p1[1]], [p1[0], h0 + 0.6 + 2, p1[1]], [p0[0], h0 + 0.6 + 2, p0[1]], hex('#e8c98a'), null, [nx, 0, ny]);
          continue; }
        if (rnd() < 0.1) continue;
        const t = (j + 0.5 + (rnd() - 0.5) * 0.4) / n, px = a0[0] + ex * t + nx * -14, py = a0[1] + ey * t + ny * -14, bc = pal[(rnd() * pal.length) | 0], w = 8 + rnd() * 2, hh = 16 + rnd() * 6;
        // G77: persone piu' realistiche - sedile, busto con spalle, testa rotonda, braccia alzate, flash dei telefoni
        const Q = (u, v) => [px + tx * u, h0 + v, py + ty * u], nn = [nx, 0.25, ny], dk = mixc(bc, [0, 0, 0], 0.35);
        crowd.quad(Q(-w * 1.15, -2), Q(w * 1.15, -2), Q(w * 1.15, 7), Q(-w * 1.15, 7), mixc(st, TEAMSEAT[(r + k) % 2], 0.55), null, nn);
        const tor = [Q(-w * 0.9, 2), Q(w * 0.9, 2), Q(w * 0.95, hh - 4), Q(w * 0.6, hh), Q(-w * 0.6, hh), Q(-w * 0.95, hh - 4)];
        for (let q = 1; q < 5; q++) crowd.tri(tor[0], tor[q], tor[q + 1], q < 3 ? dk : bc, null, null, null, nn);
        const sk = mixc(hex('#e9bf9a'), hex('#5a3a28'), rnd()), hs = 4.4, hy = h0 + hh + 5.6, hair = rnd() < 0.6 ? mixc(hex('#2a1d14'), hex('#8a6a40'), rnd() * 0.5) : sk;
        const H = a => [px + tx * Math.cos(a) * hs, hy + Math.sin(a) * hs * 1.15, py + ty * Math.cos(a) * hs];
        for (let q = 0; q < 6; q++) { const a0 = q / 6 * TAU_, a1 = (q + 1) / 6 * TAU_; crowd.tri([px, hy, py], H(a0), H(a1), q < 3 ? hair : sk, null, null, null, nn); }
        if (rnd() < 0.22) { const sd = rnd() < 0.5 ? -1 : 1; crowd.quad(Q(sd * w * 0.7, hh - 3), Q(sd * w * 1.05, hh - 4), Q(sd * w * 1.25, hh + 13), Q(sd * w * 0.95, hh + 14), bc, null, nn); }
        if (rnd() < 0.035) PHONES.push([px + nx * 2, h0 + hh + 8, py + ny * 2]);
      }
    }
  }
  // parete posteriore e tetto
  const pz = octPts(-(out + steps * 40)), pr = octPts(-(out + steps * 40 - 300)), top = 20 + steps * 33 + 60;
  for (let k = 0; k < 8; k++) { const a = pz[k], b = pz[(k + 1) % 8], c = pr[k], d = pr[(k + 1) % 8];
    mb.oquad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], top + 120, b[1]], [a[0], top + 120, a[1]], mixc(st, [0, 0, 0], 0.35), [0, 0, 0]);
    mb.quad([a[0], top + 120, a[1]], [b[0], top + 120, b[1]], [d[0], top + 150, d[1]], [c[0], top + 150, c[1]], mixc(st, [0, 0, 0], 0.5), null, [0, -1, 0]);
    mb.quad([c[0], top + 150, c[1]], [d[0], top + 150, d[1]], [d[0], top + 162, d[1]], [c[0], top + 162, c[1]], hex('#1a1e28'), null, [0, 0, 1]);
    const n = Math.max(2, Math.floor(Math.hypot(d[0] - c[0], d[1] - c[1]) / 60)); // faretti sotto la tettoia
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = c[0] + (d[0] - c[0]) * t, z = c[1] + (d[1] - c[1]) * t, l = Math.hypot(x, z) || 1, ix = x / l * 20, iz = z / l * 20;
      roofL.quad([x - 7 + ix, top + 146, z - 7 + iz], [x + 7 + ix, top + 146, z - 7 + iz], [x + 7 + ix, top + 146, z + 7 + iz], [x - 7 + ix, top + 146, z + 7 + iz], [1, 0.95, 0.85], null, [0, -1, 0]); } }
  return [mb.build({ spec: 0.1 }), crowd.build({ spec: 0.05 }), stair.build({ spec: 0.1 }), vip.build({ spec: 1.2, gloss: 200, refl: 0.8 }), vipL.build({ emit: 0.85 }),
    led.build({ tex: ledTex(), emit: 1, scroll: 0.035 }), roofL.build({ emit: 1 })].filter(Boolean);
}
function towers(T) { // torri dei riflettori
  const mb = new MB(), lamp = new MB(), pts = [];
  const R = [AR.L + AR.GD + 380, AR.WD + 560];
  for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) {
    const x = sx * R[0], z = sy * R[1], h = 820;
    mb.cyl(x, h / 2, z, 12, h, 'y', 8, hex('#3a3f4c'));
    const fx = -sx, fz = -sy, l = Math.hypot(fx, fz);
    const ux = -fz / l, uz = fx / l;
    for (let r = 0; r < 3; r++) for (let c = -2; c <= 2; c++) {
      const px = x + ux * c * 34 + fx / l * 10, pz = z + uz * c * 34 + fz / l * 10, py = h + r * 30;
      lamp.box(px - 13, py - 12, pz - 13, px + 13, py + 12, pz + 13, hex('#fff6e0'));
      pts.push([px + fx / l * 16, py, pz + fz / l * 16]);
    }
  }
  return { meshes: [mb.build({ spec: 0.4 }), lamp.build({ emit: 1 })], glows: pts };
}
function decoMeshes(T, S3) {
  const d = T.deco, mb = new MB(), em = new MB(), extra = []; rs = 77;
  const ringR = Math.max(AR.L + AR.GD, AR.WD) + 900;
  const tree = (x, z, s, leaf, trunk, kind) => {
    mb.cyl(x, 40 * s, z, 9 * s, 80 * s, 'y', 6, trunk);
    if (kind === 'round') { mb.sphere(x, 130 * s, z, 70 * s, 8, leaf, 1.1); mb.sphere(x + 30 * s, 110 * s, z + 20 * s, 45 * s, 7, mixc(leaf, [1, 1, 1], 0.08)); }
    else { mb.cone(x, 60 * s, z, 70 * s, 140 * s, 7, leaf); mb.cone(x, 130 * s, z, 52 * s, 110 * s, 7, mixc(leaf, [1, 1, 1], 0.1)); }
  };
  const ring = (n, r0, r1, fn) => { for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = r0 + rnd() * (r1 - r0); fn(Math.cos(a) * r * 1.25, Math.sin(a) * r, i); } };
  if (d === 'flowers' || d === 'sun' || d === 'trees') {
    const leaf = d === 'flowers' ? [hex('#4f9a3c'), hex('#f7a8c8'), hex('#ffffff')] : d === 'sun' ? [hex('#2f7d2b'), hex('#3f9a35')] : [hex('#d9682a'), hex('#b8402a'), hex('#e8a93a'), hex('#8a5a2a')];
    ring(90, ringR, ringR + 1700, (x, z) => tree(x, z, 1.4 + rnd() * 1.4, leaf[(rnd() * leaf.length) | 0], hex('#5b3d25'), rnd() < 0.55 ? 'round' : 'cone'));
    ring(14, ringR + 2200, ringR + 3200, (x, z) => { const h = 500 + rnd() * 700; mb.cone(x, 0, z, 900 + rnd() * 700, h, 10, d === 'trees' ? hex('#8a7a4a') : hex('#5f8a4a')); });
  } else if (d === 'mountains') {
    ring(70, ringR, ringR + 1500, (x, z) => tree(x, z, 1.3 + rnd() * 1.2, hex('#2f5a3d'), hex('#4a3a2a'), 'cone'));
    ring(70, ringR, ringR + 1500, (x, z) => mb.sphere(x, 0, z, 60 + rnd() * 50, 6, hex('#ffffff'), 0.5));
    ring(16, ringR + 2200, ringR + 3400, (x, z) => { const h = 1200 + rnd() * 1300, r = 900 + rnd() * 700;
      mb.cone(x, 0, z, r, h, 9, hex('#7f8aa0')); mb.cone(x, h * 0.55, z, r * 0.46, h * 0.46, 9, hex('#f7fbff')); });
  } else if (d === 'planets') {
    // piattaforma sospesa nello spazio
    const o = octPts(-(AR.GD + 160));
    for (let k = 0; k < 8; k++) { const a = o[k], b = o[(k + 1) % 8]; mb.oquad([a[0], -2, a[1]], [b[0], -2, b[1]], [b[0] * 0.8, -260, b[1] * 0.8], [a[0] * 0.8, -260, a[1] * 0.8], hex('#2a2e40'), [0, -100, 0]);
      em.oquad([a[0], -4, a[1]], [b[0], -4, b[1]], [b[0], -16, b[1]], [a[0], -16, a[1]], hex('#4fe3ff'), [0, -10, 0]); }
    mb.sphere(-5200, 1500, -3800, 1300, 24, hex('#d99a5e'));
    for (let i = 0; i < 48; i++) { const a0 = i / 48 * Math.PI * 2, a1 = (i + 1) / 48 * Math.PI * 2, r0 = 1800, r1 = 2500, cx = -5200, cy = 1500, cz = -3800, tl = 0.35;
      const P_ = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * tl, cz + Math.sin(a) * r]; em.quad(P_(a0, r0), P_(a1, r0), P_(a1, r1), P_(a0, r1), hex('#e8c08a'), null, [0, 1, 0]); }
    mb.sphere(4800, 700, 4200, 650, 20, hex('#6fb7ff'));
    mb.sphere(2600, 2600, -5200, 380, 16, hex('#c06ae0'));
  } else if (d === 'sea') {
    ring(40, ringR - 300, ringR + 300, (x, z) => { const s = 1.3 + rnd(), lean = (rnd() - 0.5) * 0.5; // palme
      for (let k = 0; k < 6; k++) mb.cyl(x + lean * k * 30 * s, 20 * s + k * 38 * s, z, (11 - k) * s, 40 * s, 'y', 6, hex('#8a6a45'));
      const tx = x + lean * 6 * 30 * s, ty = 250 * s;
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, ex = Math.cos(a) * 150 * s, ez = Math.sin(a) * 150 * s;
        mb.quad([tx, ty, z], [tx + ex * 0.5 - ez * 0.15, ty + 25 * s, z + ez * 0.5 + ex * 0.15], [tx + ex, ty - 60 * s, z + ez], [tx + ex * 0.5 + ez * 0.15, ty + 25 * s, z + ez * 0.5 - ex * 0.15], hex('#2f8a3a'), null, [0, 1, 0]); } });
    // isola di sabbia
    const sR = ringR + 500; for (let i = 0; i < 48; i++) { const a0 = i / 48 * Math.PI * 2, a1 = (i + 1) / 48 * Math.PI * 2;
      mb.tri([0, -1.5, 0], [Math.cos(a1) * sR * 1.25, -1.5, Math.sin(a1) * sR], [Math.cos(a0) * sR * 1.25, -1.5, Math.sin(a0) * sR], hex('#e6cf98'), null, null, null, [0, 1, 0]); }
  } else if (d === 'reef') {
    ring(120, ringR - 400, ringR + 1400, (x, z) => { const c = [hex('#ff6f91'), hex('#ffb347'), hex('#9a7bff'), hex('#4fe3c8'), hex('#ff4d6d')][(rnd() * 5) | 0];
      if (rnd() < 0.5) mb.sphere(x, 30, z, 40 + rnd() * 70, 7, c, 0.8); else { const h = 120 + rnd() * 260; mb.cone(x, 0, z, 30 + rnd() * 30, h, 6, c); } });
    ring(80, ringR - 200, ringR + 1600, (x, z) => { const h = 300 + rnd() * 600; mb.box(x - 6, 0, z - 6, x + 6, h, z + 6, hex('#2f7a3a')); });
    ring(18, ringR + 400, ringR + 2000, (x, z) => mb.sphere(x, 0, z, 250 + rnd() * 400, 9, hex('#5a6e66'), 0.5));
  } else if (d === 'dunes') {
    ring(26, ringR, ringR + 2600, (x, z) => mb.sphere(x, -60, z, 500 + rnd() * 700, 12, hex('#d9a35c'), 0.32));
    ring(40, ringR - 200, ringR + 900, (x, z) => { const s = 1 + rnd(), c = hex('#3f7a3a');
      mb.cyl(x, 90 * s, z, 16 * s, 180 * s, 'y', 8, c); mb.cyl(x - 30 * s, 110 * s, z, 9 * s, 60 * s, 'y', 6, c); mb.cyl(x + 30 * s, 125 * s, z, 9 * s, 50 * s, 'y', 6, c);
      mb.box(x - 30 * s, 80 * s, z - 6 * s, x, 92 * s, z + 6 * s, c); mb.box(x, 95 * s, z - 6 * s, x + 30 * s, 107 * s, z + 6 * s, c); });
  } else if (d === 'city') {
    const bm = new MB();
    ring(70, ringR + 200, ringR + 2600, (x, z) => { const w = 160 + rnd() * 260, dd = 160 + rnd() * 260, h = 500 + rnd() * 1900, c = mixc([1, 1, 1], hex('#9fb0ff'), rnd() * 0.3);
      bm.box(x - w / 2, 0, z - dd / 2, x + w / 2, h, z + dd / 2, c);
      const top = bm.a.length; for (let i = top - 36 * 11; i < top; i += 11) { const px = bm.a[i], py = bm.a[i + 1], pz = bm.a[i + 2]; // uv dalle coordinate
        const ny = bm.a[i + 4]; bm.a[i + 9] = (Math.abs(bm.a[i + 3]) > 0.5 ? pz : px) / 160; bm.a[i + 10] = ny > 0.5 ? 0.02 : py / 300; }
      if (rnd() < 0.5) em.box(x - w / 2 - 2, h * 0.3, z - dd / 2 - 2, x + w / 2 + 2, h * 0.3 + 14, z + dd / 2 + 2, [hex('#ff3cb4'), hex('#3cd2ff'), hex('#ffd65a')][(rnd() * 3) | 0]); });
    extra.push(bm.build({ tex: winT, emit: 0.85, spec: 0.3 }));
  }
  if (S3.water) { // acqua
    const wm = new MB(), R = 20000; wm.quad([-R, -6, -R], [R, -6, -R], [R, -6, R], [-R, -6, R], hex('#1f6fae'), null, [0, 1, 0]); extra.push(wm.build({ spec: 2.2 })); }
  return [mb.build({ spec: 0.12 }), em.build({ emit: 1 })].concat(extra);
}
function skyDome(S3) {
  const mb = new MB(), R = 16000, seg = 28, rings = 12, z = hex(S3.zen), h = hex(S3.hor), g = hex(S3.ground || S3.hor);
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const P = (ii, jj) => { const th = ii / rings * Math.PI, ph = jj / seg * Math.PI * 2; return [Math.sin(th) * Math.cos(ph) * R, Math.cos(th) * R, Math.sin(th) * Math.sin(ph) * R]; };
    const C = ii => { const y = Math.cos(ii / rings * Math.PI); return y >= 0 ? mixc(h, z, Math.pow(y, 0.55)) : mixc(h, S3.ground ? mixc(g, [0, 0, 0], 0.4) : z, Math.min(1, -y * 3)); };
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), ca = C(i), cb = C(i + 1), n = [0, 1, 0];
    mb.v(a, n, ca); mb.v(b, n, cb); mb.v(c, n, cb); mb.v(a, n, ca); mb.v(c, n, cb); mb.v(d, n, ca);
  }
  return mb.build({ emit: 1, zw: false, fogMax: 0 });
}
function groundMesh(S3, F) {
  const out = [];
  if (S3.ground && !S3.water) { const mb = new MB(), R = 20000; mb.quad([-R, -3, -R], [R, -3, -R], [R, -3, R], [-R, -3, R], hex(S3.ground), [[0, 0], [R / 300, 0], [R / 300, R / 300], [0, R / 300]], [0, 1, 0]);
    out.push(mb.build({ spec: S3.night ? 0.25 : 0.05, tex: null, det: 0.5, detS: 1 })); }
  const mb = new MB(), EX = F.EX, EZ = F.EZ;
  mb.quad([-EX, 0, -EZ], [EX, 0, -EZ], [EX, 0, EZ], [-EX, 0, EZ], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0]);
  out.push(FIELDM = mb.build({ tex: fieldT, det: 0.8, detS: 46, gloss: 18, refl: TH.t.mat === 'asphalt' || TH.t.mat === 'metal' ? 0.35 : 0.06, spec: TH.t.mat === 'asphalt' || TH.t.mat === 'metal' ? 0.6 : TH.t.mat === 'snow' ? 0.35 : 0.2 }));
  return out;
}
function starPts(S3) {
  const n = S3.stars === 2 ? 1400 : 700, a = new Float32Array(n * 8); rs = 5;
  for (let i = 0; i < n; i++) { let x = rnd() * 2 - 1, y = rnd() * (S3.stars === 2 ? 2 : 1) - (S3.stars === 2 ? 1 : 0.05), z = rnd() * 2 - 1; const l = Math.hypot(x, y, z) || 1;
    const R = 14000; a.set([x / l * R, Math.abs(y / l) * R * (S3.stars === 2 ? Math.sign(y) : 1) + 300, z / l * R, 60 + rnd() * 160, 1, 0.95 + rnd() * 0.05, 0.9 + rnd() * 0.1, 0.4 + rnd() * 0.6], i * 8); }
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); return { b, n };
}

// ---------------------------------------------------------------- G77: auto 3D realistiche
// Carrozzeria costruita come "loft": tante sezioni curve lungo l'auto, con normali morbide,
// passaruota veri, vetri, fari a LED, luci della squadra, specchietti, diffusore e ruote con cerchi.
const SHAPES = {
  // R ruota, hb fondo, cN/sN muso (centro/parafango), sF parafango ant., cW cofano al parabrezza, sD porta,
  // sR parafango post., cD cofano motore, cT/sT coda, hr tetto, xw..xb parabrezza/tetto/lunotto, tw larghezza tetto
  hyper: { R: 10.5, hb: 4, cN: 12, sN: 14, sF: 25.8, cW: 22, sD: 24, sR: 27.5, cD: 26.5, cT: 25.5, sT: 26, hr: 34.5, xw: 17, xr1: 2, xr2: -10, xb: -33, tw: 0.58, ww: 9 },
  gt:    { R: 10.8, hb: 4.5, cN: 14, sN: 16, sF: 26.6, cW: 25, sD: 25.5, sR: 27.5, cD: 26.5, cT: 26, sT: 26.5, hr: 37.5, xw: 13, xr1: -4, xr2: -20, xb: -38, tw: 0.64, ww: 9 },
  sedan: { R: 11.2, hb: 5, cN: 17, sN: 18.5, sF: 27.8, cW: 27, sD: 27.5, sR: 28.5, cD: 29, cT: 28.5, sT: 29, hr: 42, xw: 16, xr1: 2, xr2: -26, xb: -41, tw: 0.68, ww: 9.5 },
  roadster: { R: 10.8, hb: 4.5, cN: 14, sN: 16.5, sF: 26.5, cW: 24.5, sD: 25, sR: 27.5, cD: 27, cT: 26, sT: 26.5, hr: 30, xw: 8, xr1: 0, xr2: -10, xb: -14, tw: 0.6, ww: 9, open: 1 },
  offroad: { R: 14.5, hb: 10, cN: 31, sN: 32, sF: 37.5, cW: 36, sD: 37, sR: 38.5, cD: 39, cT: 38.5, sT: 39, hr: 57, xw: 20, xr1: 13, xr2: -45, xb: -50, tw: 0.86, ww: 12, rack: 1, flare: 1 },
  rally: { R: 11.5, hb: 8, cN: 18, sN: 20, sF: 30, cW: 28.5, sD: 29, sR: 30.5, cD: 30, cT: 29.5, sT: 30, hr: 42, xw: 12, xr1: -3, xr2: -20, xb: -36, tw: 0.66, ww: 10, rack: 1, flare: 1 },
  coupe: { R: 11, hb: 4.6, cN: 15, sN: 17, sF: 27, cW: 25.5, sD: 26, sR: 28.5, cD: 27.5, cT: 27, sT: 27.5, hr: 37.5, xw: 8, xr1: -8, xr2: -22, xb: -40, tw: 0.62, ww: 9.5 },
  suv:   { R: 13.5, hb: 7.5, cN: 27, sN: 28, sF: 34, cW: 34.5, sD: 35, sR: 36, cD: 37, cT: 36.5, sT: 37, hr: 54, xw: 21, xr1: 9, xr2: -42, xb: -50, tw: 0.78, ww: 11 },
};
const SHAPE_OF_OLD = { 'Aurelia GT': 'gt', 'Vortice R': 'hyper', 'Duchessa S': 'sedan', 'Monarca X': 'suv', 'Noctis': 'hyper', 'Perla': 'gt', 'Vesper': 'hyper', 'Abyss': 'hyper' };
const CALIPER = { 'Noctis': '#2d6bff', 'Perla': '#c8a24a', 'Vesper': '#ffd60a', 'Abyss': '#00d4ff', 'Vortice R': '#ff3b30' };
function cr(pts, x) { // interpolazione Catmull-Rom su punti [x, v] (ordinati da sola)
  const p = pts; if (x <= p[0][0]) return p[0][1]; if (x >= p[p.length - 1][0]) return p[p.length - 1][1];
  let i = 0; while (x > p[i + 1][0]) i++;
  const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
  const t = (x - p1[0]) / (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t;
  const m1 = (p2[1] - p0[1]) / Math.max(1e-6, p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / Math.max(1e-6, p3[0] - p1[0]) * (p2[0] - p1[0]);
  return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
}
function srt(a) { return a.sort((p, q) => p[0] - q[0]); }
const V3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
function buildCar(mi, md, T) {
  const sh = SHAPES[md.shape || SHAPE_OF_OLD[md.name] || 'gt'], L = md.sx || 51, W = md.hw || 24, R = sh.R, fa = md.fa || 31, ra = md.ra || -32;
  const wing = !!(md.wing || md.name === 'Vortice R');
  const paintC = hex(md.paint ? md.paint.base : T.base), dark = hex('#0c0d10'), trim = hex('#1a1b20'), glassC = hex('#06080c');
  const teamC = hex(T.base), carbon = hex('#141518'), chrome = hex('#d9dde3'), twoC = md.two ? hex(md.two) : null, accC = md.accent ? hex(md.accent) : teamC;
  const inter = hex(md.inter || '#2a2420');
  // profili lungo l'auto (x da coda -L a muso +L)
  const S = srt([[-L, sh.sT - 2.5], [-L + 4, sh.sT], [ra, sh.sR], [(ra + fa) / 2, sh.sD], [sh.xw - 2, sh.sD + 0.3], [fa, sh.sF], [L - 5, sh.sN + 1.5], [L, sh.sN - 1.5]]);
  const C = srt([[-L, sh.cT - 2.5], [-L + 5, sh.cT], [sh.xb, sh.cD], [sh.xw, sh.cW], [fa - 2, (sh.cW + sh.cN) / 2 + 1.2], [L - 5, sh.cN + 0.8], [L, sh.cN - 2]]);
  const Wd = srt([[-L, W * 0.8], [-L + 6, W * 0.95], [ra, W], [(ra + fa) / 2, W * 0.955], [fa, W * 0.99], [L - 7, W * 0.9], [L, W * 0.72]]);
  const ease = t => 1 - (1 - t) * (1 - t);
  const G = x => { // 0 = senza tetto, 1 = abitacolo pieno
    if (sh.open || x >= sh.xw || x <= sh.xb) return 0;
    if (x > sh.xr1) return ease((sh.xw - x) / (sh.xw - sh.xr1));
    if (x < sh.xr2) return ease((x - sh.xb) / (sh.xr2 - sh.xb));
    return 1;
  };
  const Bc = x => sh.hb + Math.max(0, Math.abs(x) - (L - 8)) * 0.9; // fondo al centro
  const B = x => { // fondo esterno con i passaruota
    let b = Bc(x);
    for (const xc of [fa, ra]) { const d = Math.abs(x - xc), Ra = R + 3.4; if (d < Ra) b = Math.max(b, R + Math.sqrt(Ra * Ra - d * d)); }
    return b;
  };
  const top = x => sh.hr - Math.pow((x - (sh.xr1 + sh.xr2) / 2) / Math.max(10, sh.xw - sh.xb), 2) * 5;
  function half(x) { // mezza sezione: P0 (fondo, centro) ... P9 (tetto, centro); [z, y, tipo]
    const b = B(x), bc = Bc(x), s = Math.max(cr(S, x), b + 3.5), c = cr(C, x), w = cr(Wd, x), g = G(x), tw = W * sh.tw, tp = top(x);
    const lp = (a, q, t) => a + (q - a) * t;
    return [
      [0, bc], [w * 0.56, bc], [w * 0.62, b], [w * 0.8, b], [w * 0.975, b + 1.6], [w, lp(b, s, 0.45)], [w * 0.985, lp(b, s, 0.82)], [w * 0.925, s],
      [lp(w * 0.72, w * 0.86, g), lp(Math.max(lp(s, c, 0.6), b + 1.2), s + 0.7, g)],
      [lp(w * 0.44, tw, g), lp(lp(s, c, 0.92), tp - 2.4, g)],
      [lp(w * 0.2, tw * 0.8, g), lp(c, tp, g)],
      [0, lp(c + 0.3, tp + 0.7, g)],
    ];
  }
  // stazioni (piu' fitte alle estremita') + tappi arrotondati
  const N = 52, xs = [];
  for (let i = 0; i < N; i++) xs.push(-L * Math.cos(Math.PI * i / (N - 1)));
  const rings = [], gs = [];
  const ringOf = (h, x) => { const r = []; for (let j = 0; j < 12; j++) r.push([x, h[j][1], h[j][0]]); for (let j = 10; j >= 1; j--) r.push([x, h[j][1], -h[j][0]]); return r; };
  const capR = (x0, dir) => { const h = half(x0), cy = (h[0][1] + h[11][1]) / 2; const out = [];
    for (let k = 1; k <= 3; k++) { const f = [0.9, 0.7, 0.42][k - 1], dx = [1.3, 2.3, 2.9][k - 1];
      out.push({ x: x0 + dir * dx, h: h.map(p => [p[0] * f, cy + (p[1] - cy) * (0.55 + 0.45 * f)]) }); }
    return out; };
  const tail = capR(-L, -1).reverse(), nose = capR(L, 1);
  for (const t of tail) { rings.push(ringOf(t.h, t.x)); gs.push(0); }
  for (const x of xs) { rings.push(ringOf(half(x), x)); gs.push(G(x)); }
  for (const t of nose) { rings.push(ringOf(t.h, t.x)); gs.push(0); }
  const NR = rings.length, NJ = rings[0].length;
  // normali morbide
  const nrm = rings.map((r, i) => r.map((p, j) => {
    const a = rings[Math.min(NR - 1, i + 1)][j], b = rings[Math.max(0, i - 1)][j], c = r[(j + 1) % NJ], d = r[(j - 1 + NJ) % NJ];
    let n = V3.norm(V3.cross(V3.sub(c, d), V3.sub(a, b)));
    const cy = (r[0][1] + r[11][1]) / 2, o = [0, p[1] - cy, p[2]]; if (n[1] * o[1] + n[2] * o[2] + n[0] * (i < 3 ? -1 : i > NR - 4 ? 1 : 0) * 3 < 0) n = [-n[0], -n[1], -n[2]];
    return n; }));
  const body = new MB(), glass = new MB(), trimM = new MB(), lights = new MB(), tl = new MB();
  const P3 = (p) => [p[0], p[1], p[2]]; // mondo GL: x lungo, y su, z largo
  const segType = (j, gA) => { // j = indice del segmento sulla mezza sezione (0..10)
    if (j <= 3) return 'dark';
    if (j === 8) return gA > 0.3 ? 'glass' : 'paint';
    if (j === 9) return gA > 0.08 && gA < 0.93 ? 'glass' : 'paint';
    if (j === 10) return gA > 0.05 && gA < 0.95 ? 'glass' : 'paint';
    return 'paint';
  };
  const put = (mb, col, a, b, c, d, na, nb, nc, nd) => { mb.v(a, na, col); mb.v(b, nb, col); mb.v(c, nc, col); mb.v(a, na, col); mb.v(c, nc, col); mb.v(d, nd, col); };
  for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NJ; j++) {
    const j2 = (j + 1) % NJ, hj = j < 11 ? j : 21 - j; // segmento della mezza sezione (specchiato)
    const gA = (gs[i] + gs[i + 1]) / 2, ty = segType(hj, gA);
    const a = rings[i][j], b = rings[i + 1][j], c = rings[i + 1][j2], d = rings[i][j2];
    const xm_ = (a[0] + b[0]) / 2;
    let mb = ty === 'glass' ? glass : ty === 'dark' ? trimM : body, col = ty === 'glass' ? glassC : ty === 'dark' ? dark : paintC;
    if (ty === 'paint' && twoC && (hj >= 9 || hj === 4)) col = twoC;                                       // bicolore
    if (ty === 'paint' && sh.open && hj >= 9 && xm_ < sh.xw - 1 && xm_ > -24) { mb = trimM; col = inter; } // abitacolo aperto
    if (ty === 'paint' && sh.flare && hj === 4) { mb = trimM; col = dark; }                                  // codolini neri
    put(mb, col, a, b, c, d, nrm[i][j], nrm[i + 1][j], nrm[i + 1][j2], nrm[i][j2]);
  }
  // tappi finali
  for (const [i, dir] of [[0, -1], [NR - 1, 1]]) { const r = rings[i], cy = (r[0][1] + r[11][1]) / 2, cen = [r[0][0] + dir * 0.4, cy, 0];
    for (let j = 0; j < NJ; j++) { const a = r[j], b = r[(j + 1) % NJ]; body.v(cen, [dir, 0, 0], paintC); body.v(a, nrm[i][j], paintC); body.v(b, nrm[i][(j + 1) % NJ], paintC); } }
  // striscia luminosa = punto sulla superficie spostato lungo la normale
  const surf = (i, j, t, off) => { const r = rings[i], a = r[j], b = r[(j + 1) % r.length], n = nrm[i][j]; return [a[0] + (b[0] - a[0]) * t + n[0] * off, a[1] + (b[1] - a[1]) * t + n[1] * off, a[2] + (b[2] - a[2]) * t + n[2] * off]; };
  const strip = (mb, col, i0, i1, j, t0, t1, off) => { for (let i = i0; i < i1; i++) for (const side of [1, -1]) {
    const jj = side > 0 ? j : 21 - j, ta = side > 0 ? t0 : 1 - t1, tb = side > 0 ? t1 : 1 - t0;
    const a = surf(i, jj, ta, off), b = surf(i + 1, jj, ta, off), c = surf(i + 1, jj, tb, off), d = surf(i, jj, tb, off), n = nrm[i][jj];
    mb.v(a, n, col); mb.v(b, n, col); mb.v(c, n, col); mb.v(a, n, col); mb.v(c, n, col); mb.v(d, n, col); } };
  const idxAt = x => { let k = 0; for (let i = 0; i < NR; i++) if (rings[i][0][0] <= x) k = i; return k; };
  // fari a LED (muso) e luci posteriori
  strip(lights, md.drl ? hex(md.drl) : [0.92, 0.96, 1], idxAt(L - 9), idxAt(L + 0.5), 6, 0.15, 0.75, 0.25);
  strip(tl, [1, 0.06, 0.1], idxAt(-L - 2.6), idxAt(-L + 3), 6, 0.1, 0.9, 0.25);
  // luce della squadra lungo la fiancata
  strip(lights, accC, idxAt(ra + R + 4), idxAt(fa - R - 4), 5, 0.42, 0.56, 0.22);
  // linea del cofano sul tetto (colore squadra) per riconoscere le squadre da dietro
  if (sh.open) strip(lights, teamC, idxAt(-L + 6), idxAt(-L + 13), 10, 0.82, 1.0, 0.2); else strip(lights, teamC, idxAt(sh.xr2 + 1), idxAt(sh.xr1 - 1), 10, 0.9, 1.0, 0.2);
  // roadster: parabrezza basso, sedili e roll-bar
  if (sh.open) { const xw = sh.xw, cw = cr(C, xw), wv = cr(Wd, xw) * 0.8;
    glass.hexa([[xw, cw, -wv], [xw + 0.8, cw, -wv], [xw + 0.8, cw, wv], [xw, cw, wv], [xw - 7, cw + 8, -wv * 0.92], [xw - 6.4, cw + 8, -wv * 0.92], [xw - 6.4, cw + 8, wv * 0.92], [xw - 7, cw + 8, wv * 0.92]], glassC);
    for (const z of [-W * 0.33, W * 0.33]) { const cs = cr(C, -8);
      trimM.box(-14, cs - 3, z - 5, -4, cs + 1, z + 5, inter); trimM.box(-16.5, cs - 3, z - 5, -13, cs + 9, z + 5, inter);
      body.sphere(-20, cr(C, -20) + 0.5, z, 5.5, 10, paintC, 0.9); } }
  // portapacchi con fari supplementari (fuoristrada e rally)
  if (sh.rack) { const y0 = sh.hr + 1.2, x0 = sh.xr1 - 2, x1 = sh.xr2 + 2, z0 = W * sh.tw * 0.85;
    for (const z of [-z0, z0]) trimM.box(x1, y0, z - 0.8, x0, y0 + 2.2, z + 0.8, carbon);
    for (let k = 0; k < 4; k++) { const xx = x1 + (x0 - x1) * (k + 0.5) / 4; trimM.box(xx - 0.6, y0 + 0.6, -z0, xx + 0.6, y0 + 1.6, z0, carbon); }
    if (sh.flare && sh.R < 13) { for (let k = 0; k < 4; k++) { const z = (k - 1.5) * W * 0.36; trimM.cyl(x0 + 1.2, y0 + 3.6, z, 3, 2.4, 'x', 12, carbon, null); lights.cyl(x0 + 2.6, y0 + 3.6, z, 2.4, 0.4, 'x', 12, [1, 0.98, 0.9], [1, 0.98, 0.9]); } }
    else lights.box(x0 + 1, y0 + 2.4, -z0 * 0.9, x0 + 2.2, y0 + 4.2, z0 * 0.9, [1, 0.98, 0.9]); }
  // G77 3.13: cromature di lusso
  const chromeM = new MB(), chr = [0.92, 0.93, 0.96];
  if (!sh.open) for (let i = 0; i < NR - 1; i++) { const gA = (gs[i] + gs[i + 1]) / 2; if (gA > 0.35) { // cornice dei finestrini
    for (const side of [1, -1]) { const jj = side > 0 ? 8 : 13, t0 = side > 0 ? 0 : 0.86, t1 = side > 0 ? 0.14 : 1;
      const a = surf(i, jj, t0, 0.18), b = surf(i + 1, jj, t0, 0.18), c = surf(i + 1, jj, t1, 0.18), d = surf(i, jj, t1, 0.18), n = nrm[i][jj];
      chromeM.v(a, n, chr); chromeM.v(b, n, chr); chromeM.v(c, n, chr); chromeM.v(a, n, chr); chromeM.v(c, n, chr); chromeM.v(d, n, chr); } } }
  strip(chromeM, chr, idxAt(ra + R + 3), idxAt(fa - R - 3), 4, 0.55, 0.7, 0.2);          // lama cromata sotto le porte
  { const xd = (fa + ra) / 2 + 6, yh = cr(S, xd) - 3, wd = cr(Wd, xd);                   // maniglie
    for (const sd of [1, -1]) chromeM.box(xd - 3.2, yh - 0.6, sd > 0 ? wd * 0.985 - 0.2 : -wd * 0.985 - 0.8, xd + 3.2, yh + 0.6, sd > 0 ? wd * 0.985 + 0.8 : -wd * 0.985 + 0.2, chr); }
  // presa d'aria, diffusore, scarichi
  const bN = Bc(L - 2), bT = Bc(-L + 2), wN = cr(Wd, L - 3), wT = cr(Wd, -L + 3);
  { const yb = Bc(L - 3) + 0.8; trimM.box(L - 6, yb, -wN * 0.46, L - 0.2, yb + 4.2, wN * 0.46, dark);
    for (let k = 0; k < 5; k++) chromeM.box(L - 1.6, yb + 0.3 + k * 0.8, -wN * 0.46, L + 0.1, yb + 0.55 + k * 0.8, wN * 0.46, chr); } // presa d'aria con griglia cromata
  trimM.box(-L - 2.4, bT - 0.5, -wT * 0.62, -L + 6, bT + 4.5, wT * 0.62, carbon);
  for (let k = -2; k <= 2; k++) trimM.box(-L - 2.6, bT - 0.6, k * wT * 0.22 - 0.4, -L + 4, bT + 4.2, k * wT * 0.22 + 0.4, dark);
  for (const z of [-wT * 0.42, -wT * 0.26, wT * 0.26, wT * 0.42]) chromeM.cyl(-L - 1.8, bT + 5.2, z, 1.6, 4.5, 'x', 12, chr, dark); // 4 scarichi
  // specchietti
  const xm = sh.xw - 3, wm = cr(Wd, xm), sm = cr(S, xm);
  for (const sd of [1, -1]) { const z0 = sd * (wm * 0.93), z1 = sd * (wm + 3.2), y0 = sm + 1.2;
    body.hexa([[xm - 2.5, y0, z0], [xm + 1, y0, z0], [xm + 1, y0 + 0.3, z1], [xm - 2.5, y0 + 0.3, z1],
      [xm - 2.8, y0 + 2.4, z0], [xm + 0.6, y0 + 2.4, z0], [xm + 0.4, y0 + 2.4, z1], [xm - 2.8, y0 + 2.4, z1]], paintC);
    trimM.box(xm - 2.9, y0 + 0.4, sd > 0 ? wm + 1.6 : -wm - 3.1, xm - 2.6, y0 + 2.1, sd > 0 ? wm + 3.1 : -wm - 1.6, glassC); }
  // alettone
  if (wing) { const xa = -L + 3, ya = cr(C, -L + 8) + 7;
    for (const z of [-W * 0.45, W * 0.45]) trimM.box(xa + 3, cr(C, xa + 4) - 1, z - 0.8, xa + 6, ya, z + 0.8, carbon);
    trimM.hexa([[xa - 3, ya, -W * 0.95], [xa + 10, ya + 1.2, -W * 0.95], [xa + 10, ya + 1.2, W * 0.95], [xa - 3, ya, W * 0.95],
      [xa - 3, ya + 1.0, -W * 0.95], [xa + 10, ya + 1.9, -W * 0.95], [xa + 10, ya + 1.9, W * 0.95], [xa - 3, ya + 1.0, W * 0.95]], carbon);
    for (const z of [-W * 0.97, W * 0.97]) trimM.box(xa - 3.5, ya - 2, z - 0.4, xa + 10.5, ya + 3, z + 0.4, carbon);
    lights.box(xa - 3.3, ya + 0.2, -W * 0.9, xa - 2.9, ya + 1.2, W * 0.9, [1, 0.06, 0.1]); }
  // pinze dei freni (non girano)
  const calC = hex(CALIPER[md.name] || '#c8a24a'), zw = W - sh.ww / 2 - 1.4;
  for (const xc of [fa, ra]) for (const sd of [1, -1]) {
    const a0 = 0.5, a1 = 1.25, r0 = R * 0.38, r1 = R * 0.6, zz = sd * (zw + sh.ww / 2 - 2.6);
    const P = (a, r, dz) => [xc - Math.cos(a) * r, R + Math.sin(a) * r, zz + dz];
    body.hexa([P(a0, r0, -1.2), P(a1, r0, -1.2), P(a1, r0, 1.2), P(a0, r0, 1.2), P(a0, r1, -1.2), P(a1, r1, -1.2), P(a1, r1, 1.2), P(a0, r1, 1.2)], calC);
  }
  const meshes = [
    body.build({ spec: 1.35, gloss: 190, refl: 1.1, flake: 1 }), glass.build({ spec: 1.5, gloss: 260, refl: 1.25 }), chromeM.build({ spec: 2, gloss: 300, refl: 1.5 }),
    trimM.build({ spec: 0.6, gloss: 40, refl: 0.25 }), lights.build({ emit: 1 }), tl.build({ emit: 1 }),
  ].filter(Boolean);
  meshes.wheel = wheelMesh(R, sh.ww, md.rim ? hex(md.rim) : chrome);
  meshes.wpos = [[fa, R, zw, 1], [fa, R, -zw, 1], [ra, R, zw, 0], [ra, R, -zw, 0]];
  meshes.R = R;
  return meshes;
}
const WHEELM = {};
function wheelMesh(R, w, rimC) { // ruota centrata nell'origine, asse z, faccia esterna verso +z
  const key = R + ':' + w + ':' + rimC.join(','); if (WHEELM[key]) return WHEELM[key];
  const tire = new MB(), rim = new MB(), disc = new MB(), seg = 24, tc = hex('#121214'), sideC = hex('#1b1b1e');
  const prof = [[R * 0.7, -w / 2], [R * 0.93, -w / 2 - 0.2], [R, -w / 2 + 1.4], [R, w / 2 - 1.4], [R * 0.93, w / 2 + 0.2], [R * 0.7, w / 2]];
  for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
    for (let k = 0; k < prof.length - 1; k++) { const [ra_, za] = prof[k], [rb, zb] = prof[k + 1];
      const P = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
      const nz = -(rb - ra_), nr = zb - za, l = Math.hypot(nz, nr) || 1; // normale del profilo
      const N = a => [Math.cos(a) * nr / l, Math.sin(a) * nr / l, nz / l];
      const col = k === 2 ? tc : sideC;
      tire.v(P(a0, ra_, za), N(a0), col); tire.v(P(a1, ra_, za), N(a1), col); tire.v(P(a1, rb, zb), N(a1), col);
      tire.v(P(a0, ra_, za), N(a0), col); tire.v(P(a1, rb, zb), N(a1), col); tire.v(P(a0, rb, zb), N(a0), col); } }
  const zf = w / 2 - 0.6, rr = R * 0.7;
  // canale del cerchio e disco del freno
  disc.cyl(0, 0, -0.5, rr * 0.98, w - 2, 'z', seg, hex('#2a2b30'), hex('#3a3b40'));
  // razze (5 doppie)
  const hiC = rimC.map(v => Math.min(1, v * 0.5 + 0.55));
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), px = -s, py = c, wd = 0.5;
    const r0 = rr * 0.2, r1 = rr * 0.97, z0 = zf - 0.3, z1 = zf + 0.9, z2 = zf - 1.8;
    rim.hexa([[c * r0 - px * wd, s * r0 - py * wd, z2], [c * r1 - px * wd * 1.4, s * r1 - py * wd * 1.4, z0 - 1.8], [c * r1 + px * wd * 1.4, s * r1 + py * wd * 1.4, z0 - 1.8], [c * r0 + px * wd, s * r0 + py * wd, z2],
      [c * r0 - px * wd, s * r0 - py * wd, z1], [c * r1 - px * wd * 1.4, s * r1 - py * wd * 1.4, z0], [c * r1 + px * wd * 1.4, s * r1 + py * wd * 1.4, z0], [c * r0 + px * wd, s * r0 + py * wd, z1]], k % 2 ? hiC : rimC); }
  // labbro del cerchio e mozzo
  for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, r0 = rr * 0.92, r1 = rr * 1.02;
    const P = (a, r) => [Math.cos(a) * r, Math.sin(a) * r, zf]; rim.v(P(a0, r0), [0, 0, 1], rimC); rim.v(P(a1, r0), [0, 0, 1], rimC); rim.v(P(a1, r1), [0, 0, 1], rimC);
    rim.v(P(a0, r0), [0, 0, 1], rimC); rim.v(P(a1, r1), [0, 0, 1], rimC); rim.v(P(a0, r1), [0, 0, 1], rimC); }
  rim.cyl(0, 0, zf + 0.2, rr * 0.22, 1.6, 'z', 12, rimC, hex('#202226'));
  const m = [tire.build({ spec: 0.3, gloss: 20 }), disc.build({ spec: 0.8, gloss: 50, refl: 0.2 }), rim.build({ spec: 1.8, gloss: 220, refl: 1.2 })].filter(Boolean);
  WHEELM[key] = m; return m;
}

// ---------------------------------------------------------------- veicoli 3D
const CARM = {};
function carMesh(mi, team) {
  const key = mi + ':' + team; if (CARM[key]) return CARM[key];
  const md = MODELS[mi], T = TEAM[team], paint = hex(md.paint ? md.paint.base : T.base), pd = hex(md.paint ? md.paint.mid : T.mid), glass = hex('#0b0f1c'), blk = hex('#15161a'), chrome = hex('#d8d2c4'), gold = hex('#e8c98a');
  const body = new MB(), glassM = new MB(), lights = new MB(), tl = new MB(), wheels = new MB();
  const len = md.sx || 51, hw = md.hw || 24, kind = md.kind || 'car';
  const rimC = md.rim ? hex(md.rim) : chrome;
  const wheel = (x, z, r, w) => { wheels.cyl(x, r, z, r, w, 'z', 14, blk, blk); wheels.cyl(x, r, z + Math.sign(z) * (w / 2 + 0.3), r * 0.62, 1, 'z', 12, rimC, rimC); };
  if (kind === 'moto') {
    body.hexa([[-34, 14, -7], [34, 14, -7], [34, 14, 7], [-34, 14, 7], [-28, 34, -6], [26, 40, -6], [26, 40, 6], [-28, 34, 6]], paint);
    body.hexa([[10, 38, -8], [36, 30, -8], [36, 30, 8], [10, 38, 8], [12, 52, -6], [30, 46, -6], [30, 46, 6], [12, 52, 6]], pd); // carenatura
    glassM.hexa([[26, 46, -6], [34, 44, -6], [34, 44, 6], [26, 46, 6], [22, 60, -5], [28, 58, -5], [28, 58, 5], [22, 60, 5]], glass);
    body.box(-14, 40, -11, 6, 70, 11, hex('#1e2230')); // pilota
    body.sphere(8, 80, 0, 11, 10, paint); glassM.box(14, 76, -7, 19, 84, 7, glass);
    body.box(-2, 58, -16, 14, 63, 16, blk);
    wheel(30, 0, 17, 7); wheel(-30, 0, 17, 9);
    lights.box(36, 32, -4, 38, 38, 4, [1, 1, 0.95]); tl.box(-36, 30, -4, -34, 34, 4, [1, 0.1, 0.15]);
  } else if (kind === 'truck') {
    body.box(10, 14, -hw, len, 74, hw, paint, pd); // cabina
    glassM.hexa([[34, 50, -hw - 0.5], [len + 0.5, 50, -hw - 0.5], [len + 0.5, 50, hw + 0.5], [34, 50, hw + 0.5], [36, 70, -hw - 0.5], [len - 2, 68, -hw - 0.5], [len - 2, 68, hw + 0.5], [36, 70, hw + 0.5]], glass);
    body.box(-len, 16, -hw + 1, 6, 82, hw - 1, hex('#e9e4d8'), hex('#d8d2c4')); // cassone
    body.box(-len, 46, -hw + 0.5, 6, 54, hw - 0.5, paint);
    body.box(-len - 2, 8, -hw + 2, len + 2, 16, hw - 2, blk);
    body.box(len - 1, 18, -hw + 4, len + 3, 40, hw - 4, chrome); // griglia
    body.cyl(14, 92, hw - 6, 3, 40, 'y', 6, chrome);
    lights.box(len + 2, 22, -hw + 2, len + 4, 30, -hw + 9, [1, 1, 0.95]); lights.box(len + 2, 22, hw - 9, len + 4, 30, hw - 2, [1, 1, 0.95]);
    lights.box(18, 76, -hw + 4, 30, 80, hw - 4, [1, 0.8, 0.4]);
    tl.box(-len - 1, 20, -hw + 2, -len, 30, -hw + 8, [1, 0.1, 0.15]); tl.box(-len - 1, 20, hw - 8, -len, 30, hw - 2, [1, 0.1, 0.15]);
    wheel(md.fa || 36, -hw + 1, 15, 10); wheel(md.fa || 36, hw - 1, 15, 10);
    for (const x of [-20, -42]) { wheel(x, -hw + 1, 15, 10); wheel(x, hw - 1, 15, 10); }
  } else { const cm = buildCar(mi, md, T); CARM[key] = cm; return cm; }
  const m = [body.build({ spec: 1.3 }), glassM.build({ spec: 2.2 }), wheels.build({ spec: 0.5 }), lights.build({ emit: 1 }), tl.build({ emit: 1 })].filter(Boolean);
  CARM[key] = m; return m;
}
let ballM = null, padRing = null, padGem = null, quadM = null;
function commonMeshes() {
  if (ballM) return;
  let mb = new MB(); mb.sphere(0, 0, 0, 1, 28, [0.97, 0.96, 0.93]); ballM = mb.build({ spec: 1.4, ball: 1 });
  mb = new MB(); for (let i = 0; i < 32; i++) { const a0 = i / 32 * Math.PI * 2, a1 = (i + 1) / 32 * Math.PI * 2, r0 = 0.72, r1 = 1;
    mb.quad([Math.cos(a0) * r0, 0, Math.sin(a0) * r0], [Math.cos(a1) * r0, 0, Math.sin(a1) * r0], [Math.cos(a1) * r1, 0, Math.sin(a1) * r1], [Math.cos(a0) * r1, 0, Math.sin(a0) * r1], [1, 1, 1], null, [0, 1, 0]); }
  padRing = mb.build({ emit: 1, blend: 2, zw: false });
  mb = new MB(); const v = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]];
  for (let i = 0; i < 4; i++) { mb.tri(v[0], v[1 + i], v[1 + (i + 1) % 4], [1, 0.85, 0.5]); mb.tri(v[5], v[1 + (i + 1) % 4], v[1 + i], [0.85, 0.65, 0.3]); }
  padGem = mb.build({ spec: 2, emit: 0.45 });
  mb = new MB(); mb.quad([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0]); quadM = mb.build({ tex: blobT, blend: 1, zw: false, emit: 1 });
}
const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const a = new Float32Array(36); v.forEach((p, i) => { const l = Math.hypot(p[0], p[1], p[2]); a[i * 3] = p[0] / l; a[i * 3 + 1] = p[1] / l; a[i * 3 + 2] = p[2] / l; }); return a; })();

// ---------------------------------------------------------------- costruzione della scena
let glows = [], S3cur = null;
function rebuild() {
  if (typeof TH === 'undefined' || typeof AR === 'undefined' || typeof PADS === 'undefined' || !PADS.length) return;
  const key = TH.i + ':' + AR.L + ':' + AR.WD + ':' + PADS.length;
  if (key === built) return;
  statics.forEach(m => m && gl.deleteBuffer(m.buf)); statics = []; glows = [];
  if (fieldT) gl.deleteTexture(fieldT);
  const T = TH.t, S3 = SKY3[T.deco] || SKY3.stadium; S3cur = S3;
  const F = fieldTexture(); fieldT = tex(F.c);
  skyM = skyDome(S3); stars = S3.stars ? starPts(S3) : null;
  statics.push(...groundMesh(S3, F), lineMesh(), ...(T.arena ? arenaWalls() : wallsAndGoals()), ...(rampMesh() || []));
  if (T.stands) statics.push(...stands(T));
  if (T.arena) { const tw = arenaRig(T); statics.push(...tw.meshes); glows = tw.glows; }
  else if (S3.night || T.deco === 'stadium') { const tw = towers(T); statics.push(...tw.meshes); glows = tw.glows; }
  statics.push(...decoMeshes(T, S3));
  statics = statics.filter(Boolean);
  commonMeshes(); built = key; envDirty = true; WSKY = {}; snowM = null; WX.seg = -1; if (FIELDM) { FIELDM.refl0 = FIELDM.refl; FIELDM.gloss0 = FIELDM.gloss; }
}
G3D.rebuild = () => { built = ''; rebuild(); };

// G77: cubemap dello stadio (riflessi veri su vernice, vetri e cerchi)
let envT = null, envFB = null, envRB = null, envDirty = true, dcube = null; const ENVS = 256;
function dummyCube() { if (dcube) return dcube; dcube = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, dcube);
  for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  return dcube; }
function renderEnv(S3) {
  try {
    if (!envT) { envT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, envT);
      for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA, ENVS, ENVS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      envFB = gl.createFramebuffer(); envRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, envRB); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, ENVS, ENVS); }
    const se = eye.slice(), sc_ = ctr.slice();
    gl.bindFramebuffer(gl.FRAMEBUFFER, envFB); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, envRB);
    gl.viewport(0, 0, ENVS, ENVS);
    const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], U = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
    const fog = hex(S3.fog);
    for (let f = 0; f < 6; f++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, envT, 0);
      eye[0] = 0; eye[1] = 70; eye[2] = 0; ctr[0] = D[f][0]; ctr[1] = 70 + D[f][1]; ctr[2] = D[f][2];
      persp(PR, Math.PI / 2, 1, 4, 40000); lookAt(VW, eye, ctr, U[f]); mul(VP, PR, VW);
      gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); blendState = -1; zwState = null; curProg = null;
      setFrameU(S3, false); gl.uniform2f(P1.u.uRes, 1e5, 1e5);
      model(MM, eye[0], 0, eye[2], 0, 0, 0, 1); draw(skyM, MM);
      for (const m of statics) if (!m.blend) draw(m);
      for (const m of statics) if (m.blend) draw(m);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    eye[0] = se[0]; eye[1] = se[1]; eye[2] = se[2]; ctr[0] = sc_[0]; ctr[1] = sc_[1]; ctr[2] = sc_[2];
    envDirty = false;
  } catch (e) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); envDirty = false; envT = null; }
}
function setFrameU(S3, useEnv) {
  const sun = S3.sun, sl = Math.hypot(sun[0], sun[1], sun[2]), sc = hex(S3.sunC), sk = hex(S3.sk), gn = hex(S3.gn), fog = hex(S3.fog);
  use(P1); const u = P1.u;
  gl.uniformMatrix4fv(u.uVP, false, VP);
  gl.uniform3f(u.uSun, sun[0] / sl, sun[1] / sl, sun[2] / sl); gl.uniform3f(u.uSunC, sc[0] * (S3.night ? 0.95 : 1.05), sc[1] * (S3.night ? 0.95 : 1.05), sc[2] * (S3.night ? 0.95 : 1.05));
  const ak = S3.night ? 1.7 : 0.8; gl.uniform3f(u.uSky, sk[0] * ak, sk[1] * ak, sk[2] * ak); const gk = S3.night ? 2.6 : 0.75; gl.uniform3f(u.uGnd, gn[0] * gk, gn[1] * gk, gn[2] * gk);
  gl.uniform3f(u.uFog, fog[0], fog[1], fog[2]); gl.uniform1f(u.uFogD, S3.fogD); gl.uniform3f(u.uEye, eye[0], eye[1], eye[2]);
  gl.uniform3fv(u.uIco, ICO); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uDet, 1); gl.uniform2f(u.uRes, cv3.width, cv3.height);
  { const z = hex(S3.zen), h = hex(S3.hor); gl.uniform3f(u.uZen, z[0], z[1], z[2]); gl.uniform3f(u.uHor, h[0], h[1], h[2]);
    gl.uniform1f(u.uNight, S3.night ? 1 : 0); gl.uniform1f(u.uExpo, WX.ex || 1); }
  gl.uniform1i(u.uEnv, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, useEnv && envT && !envDirty ? envT : dummyCube()); gl.uniform1f(u.uHasEnv, useEnv && envT && !envDirty ? 1 : 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, detT);
  return u;
}
// G77: ombre proiettate sul campo (stencil: niente doppie ombre)
const SHM = m4(), SHT = [0, 0, 0, 0.5], SHW = m4();
function shadowMat(S3) { const L = S3.sun, ly = Math.max(0.35, L[1]), h = 1.1;
  SHM.fill(0); SHM[0] = 1; SHM[4] = -L[0] / ly; SHM[6] = -L[2] / ly; SHM[10] = 1; SHM[12] = L[0] / ly * h; SHM[13] = h; SHM[14] = L[2] / ly * h; SHM[15] = 1; }
function drawShadow(m, M) { if (!m || m.emit >= 1) return; const b = m.blend, z = m.zw; m.blend = 1; m.zw = false; mul(SHW, SHM, M); draw(m, SHW, SHT, 1); m.blend = b; m.zw = z; }
// ---------------------------------------------------------------- G77 3.16: meteo dinamico
const WX_SEQ = ['sereno', 'pioggia', 'sole', 'neve', 'galassia', 'nuvoloso'], WX_LEN = 30, WX_FADE = 6; // 6 meteo in una partita da 3 minuti
const WX_NAME = { sereno: 'Sereno', pioggia: 'Pioggia', neve: 'Neve', sole: 'Sole', nuvoloso: 'Nuvoloso', galassia: 'Cielo galattico' };
const WX_P = {
  pioggia: { zen: '#05070c', hor: '#1a2130', fog: '#141a24', fogD: 0.00048, sunC: '#a9b2c6', sk: '#2f3747', gn: '#14171e', ground: '#0d0f14', night: 1 },
  neve: { zen: '#0d1222', hor: '#4d5970', fog: '#3e495e', fogD: 0.00042, sunC: '#d8e0f2', sk: '#606d88', gn: '#5f6a80', ground: '#c8d0dc', night: 1 },
  sole: { zen: '#2d7fe0', hor: '#bfe3ff', fog: '#c9e6ff', fogD: 0.0001, sun: [0.35, 0.9, 0.25], sunC: '#fff7e0', sk: '#8eb8e6', gn: '#6c7a48', ground: '#6aa842', night: 0 },
  galassia: { zen: '#03020e', hor: '#140c30', fog: '#080620', fogD: 0.00009, sunC: '#cfd6ff', sk: '#3c3a70', gn: '#171330', ground: '#0c0a18', night: 1, stars: 2 },
  nuvoloso: { zen: '#7d8a9a', hor: '#c9d0d8', fog: '#b7bfc8', fogD: 0.00024, sun: [0.3, 0.85, 0.42], sunC: '#d4d7dc', sk: '#a8b0ba', gn: '#5a6052', ground: '#7f8a6e', night: 0 },
};
const WX = { name: 'sereno', k: 1, rain: 0, snow: 0, cover: 0, wet: 0, day: 0, flash: 0, seg: -1, ex: 1 }; G3D.WX = WX;
let WXS = null, WSKY = {}, FIELDM = null, snowM = null, lastWt = 0;
const hx2 = v => '#' + v.map(c => Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, '0')).join('');
function wxPreset(n, base) { if (n === 'sereno' || !WX_P[n]) return base; return Object.assign({}, base, WX_P[n], { sun: WX_P[n].sun || base.sun, stars: WX_P[n].night ? base.stars : 0 }); }
function weatherS3(base, t, dt) {
  if (!base) return base;
  const seg = Math.floor(t / WX_LEN), cur = WX_SEQ[seg % WX_SEQ.length], prev = WX_SEQ[(seg + WX_SEQ.length - 1) % WX_SEQ.length];
  const k = seg === 0 ? 1 : Math.min(1, (t - seg * WX_LEN) / WX_FADE), A = wxPreset(prev, base), B = wxPreset(cur, base);
  if (seg !== WX.seg && k >= 1) { WX.seg = seg; envDirty = true; }                           // riflessi aggiornati al nuovo meteo
  WX.name = cur; WX.k = k; WX.label = WX_NAME[cur];
  const w = n => (prev === n ? 1 - k : 0) + (cur === n ? k : 0);
  WX.rain = w('pioggia'); WX.snow = w('neve'); WX.day = (A.night ? 0 : 1) * (1 - k) + (B.night ? 0 : 1) * k;
  WX.wet = Math.max(0, Math.min(1, WX.wet + (WX.rain > 0.3 ? 0.12 : -0.05) * dt));
  WX.cover = Math.max(0, Math.min(1, WX.cover + (WX.snow > 0.3 ? 0.06 : -0.04) * dt));
  if (k >= 1 && prev === cur) return B;
  const o = Object.assign({}, B), L = (a, b) => a + (b - a) * k;
  for (const f of ['zen', 'hor', 'fog', 'sunC', 'sk', 'gn', 'ground']) { const a = hex(A[f] || A.hor), b = hex(B[f] || B.hor); o[f] = hx2([L(a[0], b[0]), L(a[1], b[1]), L(a[2], b[2])]); }
  o.fogD = L(A.fogD, B.fogD); o.sun = [L(A.sun[0], B.sun[0]), L(A.sun[1], B.sun[1]), L(A.sun[2], B.sun[2])]; o.night = k < 0.5 ? A.night : B.night; o.stars = k < 0.5 ? A.stars : B.stars;
  return o;
}
let galM = null;
function galaxyDome() { if (galM) return galM; // G77: cielo stellato con la Via Lattea e nebulose colorate
  const W = 2048, H = 1024, c = cnv(W, H), g = c.getContext('2d'); rs = 77;
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#05041a'); gr.addColorStop(0.5, '#0d0a2a'); gr.addColorStop(1, '#05041a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const bandY = u => H * (0.42 + 0.2 * Math.sin(u * Math.PI * 2 + 0.6));
  g.globalCompositeOperation = 'lighter';
  const cols = ['120,80,255', '255,90,200', '80,160,255', '255,200,140', '150,110,255'];
  for (let i = 0; i < 900; i++) { const u = rnd(), x = u * W, y = bandY(u) + (rnd() + rnd() + rnd() - 1.5) * H * 0.07, r = 20 + rnd() * 90, cc = cols[(rnd() * cols.length) | 0];
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(' + cc + ',' + (0.018 + rnd() * 0.03) + ')'); rg.addColorStop(1, 'rgba(' + cc + ',0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 9000; i++) { const u = rnd(), near = rnd() < 0.6, x = u * W, y = near ? bandY(u) + (rnd() + rnd() - 1) * H * 0.1 : rnd() * H, a = 0.3 + rnd() * 0.7, s = rnd() < 0.97 ? 1 : 2;
    g.fillStyle = 'rgba(255,' + (230 + (rnd() * 25 | 0)) + ',' + (220 + (rnd() * 35 | 0)) + ',' + a + ')'; g.fillRect(x, y, s, s); }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'rgba(6,4,18,0.3)'; for (let i = 0; i < 0; i++) { const u = rnd(), x = u * W, y = bandY(u) + (rnd() - 0.5) * H * 0.03; g.beginPath(); g.ellipse(x, y, 30 + rnd() * 60, 4 + rnd() * 8, 0, 0, Math.PI * 2); g.fill(); } // polvere scura
  const T = tex(c), mb = new MB(), R = 15500, seg = 36, rings = 18;
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const P = (ii, jj) => { const th = ii / rings * Math.PI, ph = jj / seg * Math.PI * 2; return [Math.sin(th) * Math.cos(ph) * R, Math.cos(th) * R, Math.sin(th) * Math.sin(ph) * R]; };
    const U = (ii, jj) => [jj / seg, ii / rings];
    mb.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), [1, 1, 1], [U(i, j), U(i, j + 1), U(i + 1, j + 1), U(i + 1, j)], [0, -1, 0]); }
  galM = mb.build({ tex: T, emit: 1, zw: false, fogMax: 0, blend: 1 }); return galM; }
function wxSky(n, base) { if (n === 'galassia') return galaxyDome(); const key = n + ':' + (base === WX_P[n] ? '' : TH.t.deco); if (!WSKY[key]) { const m = skyDome(wxPreset(n, base)); if (m) { m.blend = 1; m.zw = false; } WSKY[key] = m; } return WSKY[key]; }
// ---------------------------------------------------------------- disegno
const BTR = [[], [], [], [], [], []], WSP = [0, 0, 0, 0, 0, 0], CM4 = m4(), WL = m4(), WM = m4();
const VP = m4(), PR = m4(), VW = m4(), MM = m4(), eye = [0, 600, 900], ctr = [0, 0, 0];
const camS = { yaw: 0, init: false, x: 0, y: 0, z: 0, t: 0, fov: 1 };
let W3 = 1, H3 = 1, RS = 1, FT = [], lastT = 0, slowN = 0;
G3D.resize = function (w, h) {
  W3 = w; H3 = h; const dpr = Math.min(window.devicePixelRatio || 1, 1.6) * RS;
  cv3.width = Math.max(1, Math.round(w * dpr)); cv3.height = Math.max(1, Math.round(h * dpr));
};
let curProg = null;
function use(p) { if (curProg !== p) { gl.useProgram(p.p); curProg = p; } }
function bindMesh(m) {
  gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 44, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 44, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 44, 36);
}
let blendState = -1, zwState = null;
function state(blend, zw) {
  if (blend !== blendState) { if (!blend) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); if (blend === 2) gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } blendState = blend; }
  if (zw !== zwState) { gl.depthMask(zw); zwState = zw; }
}
function draw(m, M, tint, emit) {
  if (!m) return; const u = P1.u; use(P1);
  state(m.blend, m.zw);
  gl.uniformMatrix4fv(u.uM, false, M || ID);
  const t = tint || m.tint; gl.uniform4f(u.uTint, t[0], t[1], t[2], t[3] === undefined ? 1 : t[3]);
  gl.uniform1f(u.uSpec, m.spec); gl.uniform1f(u.uEmit, emit === undefined ? m.emit : emit); gl.uniform1f(u.uDetK, m.det || 0); gl.uniform1f(u.uDetS, m.detS || 1);
  gl.uniform1f(u.uBall, m.ball); gl.uniform1f(u.uFogMax, m.fogMax === undefined ? 1 : m.fogMax);
  gl.uniform1f(u.uRefl, m.refl || 0); gl.uniform1f(u.uGloss, m.gloss || 60); gl.uniform1f(u.uFlake, m.flake || 0);
  gl.uniform2f(u.uUV, m.scroll ? (performance.now() * 0.001 * m.scroll) % 1 : 0, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex || whiteT);
  bindMesh(m); gl.drawArrays(gl.TRIANGLES, 0, m.n);
}
// punti luminosi e particelle (billboard)
let pn = 0, pnA = 0;
const padd = [], pnorm = [];
function pt(list, x, y, z, s, c, a) { list.push(x, z, y, s, c[0], c[1], c[2], a); } // coordinate MONDO
function flushPts(list, add) {
  const n = Math.min(PN, list.length / 8); if (!n) return;
  pdata.set(list.length > PN * 8 ? list.slice(0, PN * 8) : list);
  use(P2); gl.uniformMatrix4fv(P2.u.uVP, false, VP); gl.uniform1f(P2.u.uK, cv3.height / (2 * Math.tan(camS.fov / 2))); gl.uniform1f(P2.u.uSoft, add ? 1 : 0);
  state(add ? 2 : 1, false);
  gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, pdata.subarray(0, n * 8), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 12);
  gl.disableVertexAttribArray(3);
  gl.drawArrays(gl.POINTS, 0, n);
}
const GLC = [[0.91, 0.79, 0.54], [1, 0.98, 0.94], [0.31, 0.55, 1], [1, 0.31, 0.39], [1, 0.65, 0.27], [1, 0.93, 0.78]];
const SPC = ['#f1d59b', '#ffffff', '#86adff', '#ff8796', '#ffb15c', '#fff1cf'].map(hex), CFC = ['#e8c98a', '#fff1cf', '#5b8dff', '#ff5d70', '#c9a35c', '#f5efe2'].map(hex);
// ambiente: neve, petali, pioggia, bolle...
const AMB3 = { n: 260, x: new Float32Array(260), y: new Float32Array(260), z: new Float32Array(260), init: false };
function ambient(dt, add, norm) {
  const k = TH.t.amb; if (!k) return;
  const cx = ctr[0], cz = ctr[2], R = 1100;
  for (let i = 0; i < AMB3.n; i++) {
    if (!AMB3.init || AMB3.z[i] < -10 || AMB3.z[i] > 900 || Math.abs(AMB3.x[i] - cx) > R || Math.abs(AMB3.y[i] - cz) > R) {
      AMB3.x[i] = cx + (Math.random() * 2 - 1) * R; AMB3.y[i] = cz + (Math.random() * 2 - 1) * R; AMB3.z[i] = AMB3.init ? (k === 'bubbles' ? 0 : 880) : Math.random() * 880; }
    const ph = i * 1.7 + performance.now() / 1000;
    if (k === 'snow') { AMB3.z[i] -= 70 * dt; AMB3.x[i] += Math.sin(ph) * 20 * dt; pt(norm, AMB3.x[i], AMB3.y[i], AMB3.z[i], 7, [1, 1, 1], 0.9); }
    else if (k === 'rain') { AMB3.z[i] -= 900 * dt; pt(norm, AMB3.x[i], AMB3.y[i], AMB3.z[i], 3.5, [0.7, 0.8, 1], 0.55); pt(norm, AMB3.x[i], AMB3.y[i], AMB3.z[i] + 9, 3, [0.7, 0.8, 1], 0.35); }
    else if (k === 'bubbles') { AMB3.z[i] += 60 * dt; AMB3.x[i] += Math.sin(ph * 2) * 15 * dt; pt(add, AMB3.x[i], AMB3.y[i], AMB3.z[i], 9, [0.7, 1, 1], 0.35); }
    else if (k === 'petals') { AMB3.z[i] -= 45 * dt; AMB3.x[i] += (30 + Math.sin(ph) * 30) * dt; pt(norm, AMB3.x[i], AMB3.y[i], AMB3.z[i], 6, i % 3 ? [1, 0.7, 0.82] : [1, 1, 1], 0.9); }
    else if (k === 'leaves') { AMB3.z[i] -= 55 * dt; AMB3.x[i] += (40 + Math.sin(ph) * 40) * dt; pt(norm, AMB3.x[i], AMB3.y[i], AMB3.z[i], 8, [[0.85, 0.4, 0.16], [0.72, 0.25, 0.16], [0.91, 0.66, 0.23]][i % 3], 0.95); }
    else { AMB3.z[i] += Math.sin(ph) * 6 * dt; const tw = 0.5 + 0.5 * Math.sin(ph * 3); pt(add, AMB3.x[i], AMB3.y[i], AMB3.z[i], 6, [1, 0.92, 0.7], 0.5 * tw); }
  }
  AMB3.init = true;
}
function lerp_(a, b, t) { return a + (b - a) * t; }
function wa(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
const ballR = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
let ballLast = null;
function spinBall(dx, dy, dz, r) { // rotazione del pallone che rotola
  const ax = dz, az = -dx, l = Math.hypot(ax, az), ang = Math.hypot(dx, dz) / r; if (l < 1e-5 || ang < 1e-5) return;
  const ux = ax / l, uz = az / l, c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  const R = [t * ux * ux + c, -s * uz, t * ux * uz, s * uz, c, -s * ux, t * ux * uz, s * ux, t * uz * uz + c]; // asse (ux,0,uz)
  const o = new Float32Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = R[i * 3] * ballR[j] + R[i * 3 + 1] * ballR[3 + j] + R[i * 3 + 2] * ballR[6 + j];
  ballR.set(o);
}
function camera(dt) {
  const play = typeof scene !== 'undefined' && (scene === 'play' || scene === 'pause') && !M.demo;
  const portrait = H3 > W3 * 1.05, asp = W3 / H3;
  let fov;
  if (play) {
    const c = cars[0], A = typeof ALPHA === 'undefined' ? 1 : ALPHA;
    const x = lerp_(c.ox, c.x, A), y = lerp_(c.oy, c.y, A), z = lerp_(c.oz, c.z, A), h = c.oh + wa(c.h - c.oh) * A;
    const fs = c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h);
    let want = h; if (fs < -120) want = h; // in retromarcia la telecamera resta dietro
    if (!camS.init || camS.mode !== 1) { camS.yaw = want; camS.init = true; camS.mode = 1; camS.x = x; camS.y = y; camS.z = z; }
    camS.yaw += wa(want - camS.yaw) * Math.min(1, dt * 3.6);
    const k = Math.min(1, dt * 12); camS.x += (x - camS.x) * k; camS.y += (y - camS.y) * k; camS.z += (z - camS.z) * Math.min(1, dt * 6);
    const sp = Math.min(1, Math.hypot(c.vx, c.vy) / 1600);
    const dist = (portrait ? 390 : 330) + sp * 55, hgt = (portrait ? 205 : 165) + sp * 10;
    const fx = Math.cos(camS.yaw), fy = Math.sin(camS.yaw);
    let ex = camS.x - fx * dist, ey = camS.y - fy * dist;
    const lim = [AR.L + AR.GD + 60, AR.WD + 60]; ey = Math.max(-lim[1], Math.min(lim[1], ey)); if (Math.abs(ey) < AR.GW + 70) lim[0] = AR.L - 18; ex = Math.max(-lim[0], Math.min(lim[0], ex)); // G77: mai dentro la porta
    const lost = Math.max(0, dist - Math.hypot(ex - camS.x, ey - camS.y));
    eye[0] = ex; eye[1] = hgt + camS.z * 0.6 + lost * 1.1; eye[2] = ey;
    { const R0 = (typeof tune !== 'undefined' && tune.ball_radius) || 50, bdx = ball.x - eye[0], bdy = ball.y - eye[2], bdz = ball.z - eye[1], bd0 = Math.hypot(bdx, bdy, bdz); // G77 3.32: la palla non copre la visuale
      if (bd0 < R0 * 3.4) eye[1] += (R0 * 3.4 - bd0) * (bdz < 0 ? -0.6 : 1.3); }
    // guarda poco davanti all'auto e un po' verso il pallone
    const bx = ball.x - camS.x, by = ball.y - camS.y, bd = Math.hypot(bx, by) || 1, pull = Math.min(0.15, 200 / bd); // G77 3.32 (meno: l'auto resta al centro); 3.26: guarda un po' verso il pallone
    ctr[0] = camS.x + fx * 120 + bx * pull; ctr[1] = 28 + camS.z * 0.7 + Math.min(120, ball.z * 0.15); ctr[2] = camS.y + fy * 120 + by * pull;
    { const hf = (typeof HFOV !== 'undefined' ? HFOV : 120) * Math.PI / 180; // G77 3.15: campo visivo ORIZZONTALE scelto (90-120 gradi)
      fov = Math.min(124 * Math.PI / 180, Math.max(45 * Math.PI / 180, 2 * Math.atan(Math.tan(hf / 2) / asp))) + sp * 0.05; }
  } else {
    camS.mode = 0; camS.t += dt * 0.07;
    const r = Math.max(AR.L, AR.WD) * (portrait ? 1.6 : 1.3), a = camS.t; // G77: dentro l'anello di luci
    eye[0] = Math.cos(a) * r; eye[1] = portrait ? 1000 : 820; eye[2] = Math.sin(a) * r * 0.85;
    ctr[0] = 0; ctr[1] = 0; ctr[2] = 0; fov = (portrait ? 70 : 55) * Math.PI / 180;
  }
  if (M.shake > 0.05) { eye[0] += Math.sin(M.t * 71.3) * M.shake * 0.8; eye[1] += Math.cos(M.t * 53.7) * M.shake * 0.6; }
  camS.fov = fov;
  persp(PR, fov, asp, 8, 40000); lookAt(VW, eye, ctr, [0, 1, 0]); mul(VP, PR, VW);
  camS.fwd = [ctr[0] - eye[0], ctr[2] - eye[2]];
}
G3D.camYaw = () => { const f = camS.fwd || [1, 0]; return Math.atan2(f[1], f[0]); };
G3D.render = function () {
  if (G3D.lost) return;
  attach(); rebuild(); if (!built) return;
  const now = performance.now() / 1000, dt = Math.min(0.05, lastT ? now - lastT : 0.016); lastT = now;
  // risoluzione dinamica: se il telefono fatica, abbassa i pixel (meno ritardo al tocco)
  FT.push(dt); if (FT.length > 90) { FT.sort((a, b) => a - b); const med = FT[45]; FT = [];
    if (med > 0.026 && RS <= 0.6 && !G3D.noShadow) G3D.noShadow = true; // G77: telefono lento -> niente ombre proiettate
    if (med > 0.026 && RS > 0.6) { RS = Math.max(0.6, RS - 0.15); G3D.resize(W3, H3); } else if (med < 0.0175 && RS < 1) { RS = Math.min(1, RS + 0.1); G3D.resize(W3, H3); } }
  if (cv3.width !== Math.round(W3 * Math.min(window.devicePixelRatio || 1, 1.6) * RS)) G3D.resize(W3, H3);
  const wt = (typeof M !== 'undefined' && M.t) || 0; if (wt < lastWt) { WX.wet = 0; WX.cover = 0; WX.seg = -1; } lastWt = wt;
  const S3W = G3D.noWeather ? S3cur : weatherS3(S3cur, wt, dt);
  WX.flash = Math.max(0, WX.flash - dt * 6); if (WX.rain > 0.6 && S3W && S3W.night && Math.random() < dt * 0.12) WX.flash = 1; // fulmine
  WX.ex = 1 + WX.flash * 0.9;
  if (FIELDM && FIELDM.refl0 !== undefined) { FIELDM.refl = FIELDM.refl0 + WX.wet * 0.5; FIELDM.gloss = FIELDM.gloss0 + WX.wet * 140; FIELDM.spec = 0.2 + WX.wet * 0.9; }
  if (envDirty && S3W) renderEnv(S3W);
  camera(dt);
  const S3 = S3W, fog = hex(S3.fog), sun = S3.sun, sl = Math.hypot(sun[0], sun[1], sun[2]), sc = hex(S3.sunC), sk = hex(S3.sk), gn = hex(S3.gn);
  gl.viewport(0, 0, cv3.width, cv3.height);
  gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); blendState = -1; zwState = null; curProg = null;
  const u = setFrameU(S3, true);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, detT);
  // cielo
  model(MM, eye[0], 0, eye[2], 0, 0, 0, 1); draw(skyM, MM);
  if (!G3D.noWeather && WX.name !== 'sereno' || WX.k < 1) { const seg = WX.seg, cur = WX.name, prv = WX_SEQ[(WX_SEQ.indexOf(cur) + WX_SEQ.length - 1) % WX_SEQ.length];
    if (prv !== 'sereno' && WX.k < 1) { const sa = wxSky(prv, S3cur); if (sa) draw(sa, MM, [1, 1, 1, 1 - WX.k], 1); }
    if (cur !== 'sereno') { const sb = wxSky(cur, S3cur); if (sb) draw(sb, MM, [1, 1, 1, WX.k], 1); } }
  if (stars && WX.day < 0.5) { use(P2); gl.uniformMatrix4fv(P2.u.uVP, false, VP); gl.uniform1f(P2.u.uK, cv3.height / (2 * Math.tan(camS.fov / 2))); gl.uniform1f(P2.u.uSoft, 1); state(2, false);
    gl.bindBuffer(gl.ARRAY_BUFFER, stars.b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 12); gl.disableVertexAttribArray(3);
    gl.drawArrays(gl.POINTS, 0, stars.n); use(P1); }
  // opachi statici
  for (const m of statics) if (!m.blend) draw(m);
  if (WX.cover > 0.01) { if (!snowM) { const mb = new MB(), X = AR.L + 40, Z = AR.WD + 40, k = 1 / 90; mb.quad([-X, 0.7, -Z], [X, 0.7, -Z], [X, 0.7, Z], [-X, 0.7, Z], [1, 1, 1], [[0, 0], [2 * X * k, 0], [2 * X * k, 2 * Z * k], [0, 2 * Z * k]], [0, 1, 0]);
      snowM = mb.build({ tex: detT, blend: 1, zw: false, spec: 0.6, emit: 0.25 }); }
    model(MM, 0, 0, 0, 0, 0, 0, 1); draw(snowM, MM, [1.25, 1.28, 1.35, WX.cover * 0.8], 0.25); }
  const A = typeof ALPHA === 'undefined' ? 1 : ALPHA, add = [], norm = [];
  // ombre e luci a terra
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i], x = lerp_(c.ox, c.x, A), y = lerp_(c.oy, c.y, A), z = lerp_(c.oz, c.z, A), h = c.oh + wa(c.h - c.oh) * A, k = Math.max(0.25, 1 - z / 500);
    model(MM, x, 1.5, y, -h, 0, 0, 58, 1, 32); draw(quadM, MM, [0, 0, 0, 0.55 * k], 1);
    const tc = c.team ? GLC[3] : GLC[2]; state(2, false); model(MM, x, 1.8, y, -h, 0, 0, 90, 1, 58); quadM.blend = 2; draw(quadM, MM, [tc[0], tc[1], tc[2], 0.16 * k], 1);
    if (S3.night) { model(MM, x + Math.cos(h) * 150, 1.9, y + Math.sin(h) * 150, -h, 0, 0, 120, 1, 60); draw(quadM, MM, [1, 0.97, 0.9, 0.16 * k], 1); }
    quadM.blend = 1;
  }
  if (!ball.hidden) { const R = tune.ball_radius, z = lerp_(ball.oz, ball.z, A), k = Math.max(0.3, 1 - z / 900);
    model(MM, lerp_(ball.ox, ball.x, A), 1.6, lerp_(ball.oy, ball.y, A), 0, 0, 0, R * 1.15 * (0.6 + 0.4 * k)); draw(quadM, MM, [0, 0, 0, 0.7 * k], 1); }
  // piastre turbo
  for (let i = 0; i < PADS.length; i++) { const p = PADS[i], on = p.t <= 0, r = p.big ? 44 : 25, pl = 1 + 0.06 * Math.sin(M.t * 4 + i);
    model(MM, p.x, 2.2, p.y, 0, 0, 0, r * pl); draw(padRing, MM, on ? (TH.t.arena ? [1, 0.55, 0.12, 0.95] : [1, 0.82, 0.45, 0.9]) : [0.3, 0.3, 0.35, 0.5], 1);
    if (on) { pt(add, p.x, p.y, 8, (p.big ? 150 : 80), GLC[0], p.big ? 0.35 : 0.25);
      if (p.big) { model(MM, p.x, 34 + 8 * Math.sin(M.t * 3 + i), p.y, M.t * 2 + i, 0, 0, 16, 22, 16); draw(padGem, MM); } } }
  if (M.flash > 0) { pt(add, M.goalSide * AR.L, 0, 80, 1400, M.scorer ? GLC[3] : GLC[2], M.flash * 0.6);
    const f = 1 - M.flash, rr = 60 + f * 900, gc = M.scorer ? GLC[3] : GLC[2]; // G77: onda d'urto del gol
    for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2, el = Math.sin(k * 7.3) * 0.6;
      pt(add, M.goalSide * AR.L + Math.cos(a) * rr * Math.cos(el) * 0.6, Math.sin(a) * rr * Math.cos(el), 80 + Math.sin(el) * rr * 0.5 + rr * 0.15, 90 * M.flash + 20, k % 3 ? gc : [1, 1, 1], M.flash * 0.9); } }
  // veicoli
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i], x = lerp_(c.ox, c.x, A), y = lerp_(c.oy, c.y, A), z = lerp_(c.oz, c.z, A), h = c.oh + wa(c.h - c.oh) * A;
    let pitch = 0, roll = 0;
    if (c.dodgeT > 0) { const ph = (1 - c.dodgeT / 0.5) * Math.PI * 2; if (c.flipSide) roll = ph * (c.flipDir || 1); else pitch = -ph; }
    else if (c.rn) { const f0 = Math.cos(h), f1 = Math.sin(h), nf = c.rn[0] * f0 + c.rn[1] * f1, ns = -c.rn[0] * f1 + c.rn[1] * f0; // G77: sulla rampa
      pitch = -Math.atan2(nf, c.rn[2]); roll = Math.atan2(ns, c.rn[2]); }
    else if (!c.onGround) pitch = Math.max(-0.35, Math.min(0.35, c.vz / 2400));
    const rlean = c.onGround ? -c.steer * Math.min(1, Math.hypot(c.vx, c.vy) / 1200) * (MODELS[c.model].kind === 'moto' ? 0.45 : 0.05) : 0;
    model(MM, x, z, y, -h, pitch, roll + rlean, 1);
    const ms = carMesh(c.model, c.team);
    if (!G3D.noShadow) { shadowMat(S3); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      for (const m of ms) drawShadow(m, MM);
      if (ms.wheel) { CM4.set(MM); for (const w of ms.wpos) { model(WL, w[0], w[1], w[2], 0, 0, 0, 1, 1, w[2] > 0 ? 1 : -1); mul(WM, CM4, WL); drawShadow(ms.wheel[0], WM); } }
      gl.disable(gl.STENCIL_TEST); }
    for (const m of ms) draw(m, MM);
    if (ms.wheel) { // G77: ruote che girano e sterzano
      const fs = c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h); WSP[i] = (WSP[i] + (c.onGround ? fs : fs * 0.3) * dt / ms.R) % (Math.PI * 2);
      const st = (c.steer || 0) * 0.42; CM4.set(MM);
      for (const w of ms.wpos) { model(WL, w[0], w[1], w[2], w[3] ? -st : 0, -WSP[i], 0, 1, 1, w[2] > 0 ? 1 : -1); mul(WM, CM4, WL); for (const m of ms.wheel) draw(m, WM); }
    }
    const fx = Math.cos(h), fy = Math.sin(h), len = MODELS[c.model].sx || 51;
    pt(add, x - fx * (len + 6), y - fy * (len + 6), z + 22, c.boosting ? 110 : 30, c.boosting ? GLC[4] : GLC[3], c.boosting ? 0.95 : 0.45);
    if (i === 0 && typeof M !== 'undefined' && !M.demo) pt(add, x, y, z + 78 + Math.sin(M.t * 4) * 4, 30, [1, 0.86, 0.5], 0.95); // G77: segnalino del giocatore
    { const tr = BTR[i]; if (c.boosting) { tr.push([x - fx * (len + 10), y - fy * (len + 10), z + 18, 1]); if (tr.length > 26) tr.shift(); } // G77: scia di fuoco
      for (let k = tr.length - 1; k >= 0; k--) { const q = tr[k]; q[3] -= dt * 1.9; if (q[3] <= 0) { tr.splice(k, 1); continue; }
        const f = q[3], col = f > 0.75 ? [1, 0.92, 0.6] : f > 0.45 ? [1, 0.55, 0.15] : [0.9, 0.22, 0.08];
        pt(add, q[0], q[1], q[2] + (1 - f) * 14, 26 + (1 - f) * 60, col, f * 0.85); }
      if (c.boosting) for (let k = 0; k < 5; k++) { const t = k / 5, fl = 0.75 + 0.25 * Math.sin(M.t * 60 + k * 2.3);
        pt(add, x - fx * (len + 14 + t * 46), y - fy * (len + 14 + t * 46), z + 20 + Math.sin(M.t * 40 + k) * 2, (60 - t * 40) * fl, t < 0.3 ? [1, 0.95, 0.75] : [1, 0.5, 0.12], 0.9 - t * 0.5); } }
    if (c.boosting) pt(add, x - fx * (len + 30), y - fy * (len + 30), z + 22, 160, GLC[4], 0.45);
    const hw = (MODELS[c.model].hw || 24) - 8;
    pt(add, x + fx * len - fy * hw, y + fy * len + fx * hw, z + 20, 34, GLC[1], 0.6); pt(add, x + fx * len + fy * hw, y + fy * len - fx * hw, z + 20, 34, GLC[1], 0.6);
  }
  // pallone
  if (!ball.hidden) {
    const R = tune.ball_radius, x = lerp_(ball.ox, ball.x, A), y = lerp_(ball.oy, ball.y, A), z = lerp_(ball.oz, ball.z, A);
    if (ballLast) spinBall(x - ballLast[0], z - ballLast[2], y - ballLast[1], R); ballLast = [x, y, z];
    const r = ballR, sq = 1 + (ball.squash || 0) * 0.12;
    MM[0] = r[0] * R * sq; MM[1] = r[3] * R; MM[2] = r[6] * R; MM[3] = 0; MM[4] = r[1] * R; MM[5] = r[4] * R / sq; MM[6] = r[7] * R; MM[7] = 0;
    MM[8] = r[2] * R; MM[9] = r[5] * R; MM[10] = r[8] * R * sq; MM[11] = 0; MM[12] = x; MM[13] = z; MM[14] = y; MM[15] = 1;
    if (!G3D.noShadow) { shadowMat(S3); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); drawShadow(ballM, MM); gl.disable(gl.STENCIL_TEST); }
    const bh = (performance.now() * 0.00022) % 1, hc = k => { const t = Math.abs(((bh * 6 + k) % 6) - 3) - 1; return Math.max(0, Math.min(1, t)); }; // arcobaleno continuo
    const BC = [hc(0), hc(4), hc(2)], pulse = 0.85 + 0.15 * Math.sin(performance.now() * 0.006);
    draw(ballM, MM, [0.3 + BC[0] * 0.95, 0.3 + BC[1] * 0.95, 0.3 + BC[2] * 0.95, 1], 0.95);           // G77: pallone luminoso
    pt(add, x, y, z, R * 5 * pulse, BC, 0.8);                                                      // alone colorato
    pt(add, x, y, z, R * 2.2, [1, 1, 1], 0.25);
    G3D.ballC = BC;
    if (ball.power > 0) pt(add, x, y, z, R * 5, GLC[0], ball.power * 0.7);
    const sp = Math.hypot(ball.vx, ball.vy, ball.vz);
    if (trail.n > 2 && (sp > 1100 || ball.power > 0)) { const base = Math.min(1, Math.max(0, (sp - 900) / 1500)) * 0.5 + ball.power * 0.5, col = ball.power > 0 ? (ball.last === 1 ? GLC[3] : ball.last === 0 ? GLC[2] : GLC[0]) : (G3D.ballC || GLC[0]);
      for (let i = 1; i < trail.n; i++) { const idx = (trail.head - 1 - i + 36) % 18, f = 1 - i / trail.n; pt(add, trail.x[idx], trail.y[idx], trail.z[idx], R * 2.2 * f, col, base * f * 0.8); } }
  }
  // G77: flash dei telefoni tra il pubblico
  if (S3.night) for (let i = 0; i < PHONES.length; i++) { const f = Math.sin(M.t * (1.3 + (i % 7) * 0.37) + i * 2.1); if (f > 0.55) add.push(PHONES[i][0], PHONES[i][1], PHONES[i][2], 26, 1, 1, 0.95, (f - 0.55) * 1.6); }
  // luci dei riflettori
  for (const g of glows) add.push(g[0], g[1], g[2], 150, 1, 0.95, 0.85, 0.55);
  if (WX.rain > 0.02 || WX.snow > 0.02) { const tt = performance.now() * 0.001, B = 1500, Hh = 900, hsh = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
    const wrap = (v, c) => c + ((((v - c) % B) + B * 1.5) % B) - B / 2;
    if (WX.rain > 0.02) for (let i = 0, n = Math.round(1000 * WX.rain); i < n; i++) { // gocce
      const x = wrap(hsh(i) * B * 3, eye[0]), z = wrap(hsh(i + 77) * B * 3, eye[2]), y = Hh - ((hsh(i + 33) * Hh + tt * 1100) % Hh);
      for (let q = 0; q < 4; q++) add.push(x - q * 2.5, y + q * 10, z, 9, 0.78, 0.85, 1, 0.38 * WX.rain); }
    if (WX.snow > 0.02) for (let i = 0, n = Math.round(650 * WX.snow); i < n; i++) { // fiocchi
      const sp = 60 + hsh(i + 9) * 50, x = wrap(hsh(i + 5) * B * 3 + Math.sin(tt * 0.8 + i) * 30, eye[0]), z = wrap(hsh(i + 91) * B * 3 + Math.cos(tt * 0.6 + i) * 30, eye[2]), y = Hh - ((hsh(i + 13) * Hh + tt * sp) % Hh);
      add.push(x, y, z, 10 + hsh(i + 3) * 8, 1, 1, 1, 0.75 * WX.snow); } }
  if (S3.night) for (let i = 0; i < glows.length; i += 3) { const g = glows[i], tx = g[0] * 0.25, tz = g[2] * 0.25; // G77: fasci di luce nella foschia
    for (let k = 1; k <= 6; k++) { const t = k / 7; add.push(g[0] + (tx - g[0]) * t, g[1] * (1 - t * 0.85), g[2] + (tz - g[2]) * t, 90 + t * 260, 1, 0.95, 0.85, 0.045 * (1 - t * 0.6)); } }
  if (!S3.night && T3().deco !== 'reef') { const sd = [sun[0] / sl, sun[1] / sl, sun[2] / sl]; add.push(eye[0] + sd[0] * 12000, eye[1] + sd[1] * 12000, eye[2] + sd[2] * 12000, 2600, 1, 0.97, 0.88, 0.9); }
  // particelle del gioco
  for (let i = 0; i < P.x.length; i++) {
    if (P.life[i] <= 0) continue; const k = P.kind[i], f = P.life[i] / P.max[i];
    if (k === 3) pt(norm, P.x[i], P.y[i], P.z[i], P.size[i] * (2 - f) * 1.2, [0.6, 0.63, 0.7], f * 0.3);
    else if (k === 4) pt(norm, P.x[i], P.y[i], P.z[i], P.size[i] * 2.4 + 4, CFC[P.col[i]], Math.min(1, f * 3));
    else if (k === 1) { pt(add, P.x[i], P.y[i], P.z[i], Math.max(4, P.size[i] * 3 * f + 3), SPC[P.col[i]], f); pt(add, P.x[i] - P.vx[i] * 0.02, P.y[i] - P.vy[i] * 0.02, P.z[i] - P.vz[i] * 0.02, Math.max(3, P.size[i] * 2 * f), SPC[P.col[i]], f * 0.6); }
    else if (k === 2 || k === 6) pt(add, P.x[i], P.y[i], P.z[i], P.size[i] * (k === 6 ? (1.6 - f * 0.6) : (0.5 + f)) * 0.9, GLC[P.col[i]], k === 6 ? f * 0.8 : f * 0.85);
    else if (k === 5) { const e = 1 - f * f * f, r = P.size[i] * (1 - (1 - e)); for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; pt(add, P.x[i] + Math.cos(a) * r, P.y[i] + Math.sin(a) * r, P.z[i], 14 * f + 4, SPC[P.col[i]], f * 0.8); } }
  }
  ambient(dt, add, norm);
  // trasparenti: righe, vetri, reti
  for (const m of statics) if (m.blend) draw(m);
  flushPts(norm, false); flushPts(add, true);
  state(0, true);
};
// G77: showroom 3D per la scelta del veicolo (auto vera che gira sulla pedana)
let showM = null;
G3D.showroom = function (mi, team, rot, sx, sy, size) {
  if (G3D.lost) return; attach();
  if (cv3.width !== Math.round(W3 * Math.min(window.devicePixelRatio || 1, 1.6) * RS)) G3D.resize(W3, H3);
  if (!showM) { // pedana: disco scuro lucido + anello dorato luminoso
    const mb = new MB(), em = new MB(), seg = 72;
    for (let i = 0; i < seg; i++) { const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
      mb.tri([0, 0, 0], P(a1, 92, 0), P(a0, 92, 0), [0.07, 0.075, 0.09], null, null, null, [0, 1, 0]);
      mb.quad(P(a0, 92, 0), P(a1, 92, 0), P(a1, 95, -4), P(a0, 95, -4), [0.05, 0.05, 0.06]);
      em.quad(P(a0, 92.2, 0.3), P(a1, 92.2, 0.3), P(a1, 93.6, 0.3), P(a0, 93.6, 0.3), [0.91, 0.79, 0.54], null, [0, 1, 0]);
      for (let k = 0; k < 3; k++) { const r0 = 40 + k * 18; em.quad(P(a0, r0, 0.2), P(a1, r0, 0.2), P(a1, r0 + 0.35, 0.2), P(a0, r0 + 0.35, 0.2), [0.35, 0.3, 0.22], null, [0, 1, 0]); } }
    showM = [mb.build({ spec: 1.2, gloss: 90, refl: 0.55 }), em.build({ emit: 1 })];
  }
  const fov = 30 * Math.PI / 180, d = 125 * H3 / (2 * size * Math.tan(fov / 2)), asp = W3 / H3;
  eye[0] = Math.cos(rot) * d; eye[1] = d * 0.42; eye[2] = Math.sin(rot) * d; ctr[0] = 0; ctr[1] = 14; ctr[2] = 0;
  persp(PR, fov, asp, 8, 40000); PR[8] = -(sx / W3 * 2 - 1); PR[9] = (sy / H3 * 2 - 1);
  lookAt(VW, eye, ctr, [0, 1, 0]); mul(VP, PR, VW);
  gl.viewport(0, 0, cv3.width, cv3.height); gl.clearColor(0.025, 0.03, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); blendState = -1; zwState = null; curProg = null;
  use(P1); const u = P1.u;
  gl.uniformMatrix4fv(u.uVP, false, VP);
  const sl = Math.hypot(0.35, 0.9, 0.4); gl.uniform3f(u.uSun, 0.35 / sl, 0.9 / sl, 0.4 / sl); gl.uniform3f(u.uSunC, 1.0, 0.97, 0.92);
  gl.uniform3f(u.uSky, 0.32, 0.34, 0.42); gl.uniform3f(u.uGnd, 0.08, 0.08, 0.1); gl.uniform3f(u.uFog, 0.025, 0.03, 0.05); gl.uniform1f(u.uFogD, 0.0);
  gl.uniform3f(u.uEye, eye[0], eye[1], eye[2]); gl.uniform3fv(u.uIco, ICO); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uDet, 1); gl.uniform2f(u.uRes, cv3.width, cv3.height);
  gl.uniform3f(u.uZen, 0.05, 0.055, 0.08); gl.uniform3f(u.uHor, 0.42, 0.44, 0.52); gl.uniform1f(u.uNight, 1); gl.uniform1f(u.uExpo, 1.0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, detT);
  gl.uniform1i(u.uEnv, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, dummyCube()); gl.uniform1f(u.uHasEnv, 0); gl.uniform2f(u.uRes, cv3.width, cv3.height);
  model(MM, 0, 0, 0, 0, 0, 0, 1); for (const m of showM) draw(m, MM);
  commonMeshes(); const md = MODELS[mi];
  model(MM, 0, 0.6, 0, 0, 0, 0, (md.sx || 51) * 1.25, 1, (md.hw || 24) * 1.7); draw(quadM, MM, [0, 0, 0, 0.85], 1); quadM.blend = 1;
  model(MM, 0, 0, 0, 0, 0, 0, 1);
  const ms = carMesh(mi, team); for (const m of ms) draw(m, MM);
  if (ms.wheel) { CM4.set(MM); for (const w of ms.wpos) { model(WL, w[0], w[1], w[2], w[3] ? -0.25 : 0, 0, 0, 1, 1, w[2] > 0 ? 1 : -1); mul(WM, CM4, WL); for (const m of ms.wheel) draw(m, WM); } }
  state(0, true);
};
// mondo -> schermo (pixel CSS), per testi e indicatori 2D
G3D.proj = function (x, y, z) {
  const X = x, Y = z, Z = y, m = VP;
  const cx = m[0] * X + m[4] * Y + m[8] * Z + m[12], cy = m[1] * X + m[5] * Y + m[9] * Z + m[13], cw = m[3] * X + m[7] * Y + m[11] * Z + m[15];
  if (cw <= 1) return [-9999, -9999, -1];
  return [(cx / cw * 0.5 + 0.5) * W3, (1 - (cy / cw * 0.5 + 0.5)) * H3, cw];
};
// schermo -> punto del campo (per guidare col mouse)
G3D.unproj = function (sx, sy) {
  const nx = sx / W3 * 2 - 1, ny = 1 - sy / H3 * 2, t = Math.tan(camS.fov / 2), asp = W3 / H3;
  let fx = ctr[0] - eye[0], fy = ctr[1] - eye[1], fz = ctr[2] - eye[2]; let l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
  let rx = -fz, rz = fx; l = Math.hypot(rx, rz); rx /= l; rz /= l; // destra = avanti x su
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const dx = fx + rx * nx * t * asp + ux * ny * t, dy = fy + uy * ny * t, dz = fz + rz * nx * t * asp + uz * ny * t;
  if (dy > -1e-4) return [ctr[0], ctr[2]];
  const k = -eye[1] / dy; return [eye[0] + dx * k, eye[2] + dz * k];
};

// G77 3.22: livree del campionato - window.G77_LIVERY = [ {id, c1, c2} | null, {..} | null ] (squadra 0 e 1)
{ const cm0 = carMesh;
  carMesh = function (mi, team) {
    const L = window.G77_LIVERY && window.G77_LIVERY[team]; if (!L) return cm0(mi, team);
    const key = mi + ':' + team + ':' + L.id; if (CARM[key]) return CARM[key];
    const k0 = mi + ':' + team, keep = CARM[k0], md0 = MODELS[mi]; delete CARM[k0];
    MODELS[mi] = Object.assign({}, md0, { paint: { base: L.c1, mid: L.c1, dark: L.c1, light: L.c2 }, two: L.c2, accent: L.c2, caliper: L.c2 });
    let r; try { r = cm0(mi, team); } finally { MODELS[mi] = md0; if (keep) CARM[k0] = keep; else delete CARM[k0]; }
    CARM[key] = r; return r; };
  G3D.GLC = GLC; }
})();
