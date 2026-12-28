// G77 Office 2.4 — funzioni comuni — by Simone Gamba
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FONTS = ["Calibri", "Arial", "Times New Roman", "Cambria", "Georgia", "Garamond", "Verdana", "Tahoma", "Segoe UI",
  "Trebuchet MS", "Century Gothic", "Courier New", "Consolas", "Comic Sans MS", "Impact"];
const SIZES = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 44, 48, 54, 60, 72, 96];

function toast(msg, ms = 2600) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), ms);
}
function busy(on, msg) { $("#busy").classList.toggle("hidden", !on); if (msg) $("#busyMsg").textContent = msg; }
async function api(path, body) {
  const r = await fetch(path, { method: "POST", headers: { "X-G77": window.G77_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(body || {}) });
  if (!r.ok) throw new Error("Errore " + r.status);
  return r.json();
}
function fillSelect(sel, items, val) {
  sel.innerHTML = items.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
  if (val !== undefined) sel.value = val;
}

// ------------------------------------------------------------------ dialoghi
function modal(title, html, buttons) {
  return new Promise(resolve => {
    $("#mTitleBox").textContent = title; $("#mBody").innerHTML = html;
    const bb = $("#mBtns"); bb.innerHTML = "";
    const close = v => { $("#modal").classList.add("hidden"); document.removeEventListener("keydown", onKey, true); resolve(v); };
    const onKey = e => {
      if (e.key === "Escape") { e.preventDefault(); close(buttons.find(b => b.cancel)?.value ?? null); }
      if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") { const p = buttons.find(b => b.kind === "primary");
        if (p) { e.preventDefault(); if (!p.check || p.check()) close(p.value === undefined ? p.label : p.value); } }
    };
    for (const b of buttons) {
      const el = document.createElement("button"); el.className = "btn " + (b.kind || ""); el.textContent = b.label;
      el.onclick = () => { if (b.check && !b.check()) return; close(b.value === undefined ? b.label : b.value); };
      bb.appendChild(el);
    }
    document.addEventListener("keydown", onKey, true);
    $("#modal").classList.remove("hidden");
    setTimeout(() => { const i = $("#mBody input:not([type=radio]):not([type=checkbox]):not([type=color]), #mBody textarea"); if (i) { i.focus(); i.select?.(); } }, 30);
  });
}
const alertBox = (t, m) => modal(t, "<p>" + m + "</p>", [{ label: "OK", kind: "primary", value: true, cancel: true }]);
const confirmBox = (t, m, yes = "Sì", no = "Annulla") => modal(t, "<p>" + m + "</p>", [{ label: no, value: false, cancel: true }, { label: yes, value: true, kind: "primary" }]);
async function promptBox(t, label, value = "") {
  const r = await modal(t, `<label class="f">${esc(label)}</label><input type="text" id="pbx" value="${esc(value)}">`,
    [{ label: "Annulla", value: null, cancel: true }, { label: "OK", kind: "primary", value: "ok" }]);
  return r === "ok" ? $("#pbx").value : null;
}
async function askSave(name) {
  return modal("Modifiche non salvate", `<p>Vuoi salvare le modifiche a «${esc(name)}»?</p>`,
    [{ label: "Annulla", value: "cancel", cancel: true }, { label: "Non salvare", value: "no" }, { label: "Salva", value: "yes", kind: "primary" }]);
}
function findingsHtml(f) {
  if (!f || !f.length) return "";
  return "<ul class='finds'>" + f.slice(0, 10).map(x => "<li>" + esc(typeof x === "string" ? x : `[${x.rule || ""}] ${x.msg || ""}`) + "</li>").join("") +
    (f.length > 10 ? `<li>… e altri ${f.length - 10}</li>` : "") + "</ul>";
}

// ------------------------------------------------------------------ esportazione PDF / PDF-A e stampa (comuni)
async function exportDialog(kind, getPayload, title) {
  const extra = kind === "doc" ? `<label style="display:flex;gap:8px;margin-top:10px"><input type="checkbox" id="exPn"> Numeri di pagina in basso</label>` : "";
  const v = await modal("Esporta in PDF", `<div class="opts">
    <label><input type="radio" name="ex" value="" checked><span><b>PDF</b>Il formato più comune, da leggere e stampare.</span></label>
    <label><input type="radio" name="ex" value="1a"><span><b>PDF/A-1a</b>Archiviazione a lungo termine, livello accessibile: struttura logica, lingua e testo ricercabile (ISO 19005-1).</span></label>
    <label><input type="radio" name="ex" value="1b"><span><b>PDF/A-1b</b>Archiviazione a lungo termine: aspetto identico garantito nel tempo (ISO 19005-1).</span></label>
    </div>${extra}`, [{ label: "Annulla", value: null, cancel: true }, { label: "Esporta…", kind: "primary", value: "ok" }]);
  if (v !== "ok") return;
  const level = ($("input[name=ex]:checked") || {}).value || null;
  const pn = !!($("#exPn") && $("#exPn").checked);
  busy(true, level ? "Creo il PDF/A-" + level + " e lo verifico…" : "Creo il PDF…");
  try {
    const r = await api("/api/export", { kind, level, title, pageNumbers: pn, ...getPayload() });
    busy(false);
    if (r.cancel) return;
    if (!r.ok) return alertBox("PDF non creato", esc(r.msg) + findingsHtml(r.findings));
    const ok = r.verify ? (level === "1a" ? r.verify.a.ok : r.verify.b.ok) : true;
    const go = await modal("PDF creato", `<p>${level ? "<b>PDF/A-" + level + " verificato: conforme ✓</b><br>" : ""}${esc(r.path)}</p>`,
      [{ label: "Chiudi", value: null, cancel: true }, { label: "Mostra nella cartella", value: "reveal" }, { label: "Apri in G77 PDF", value: "open", kind: "primary" }]);
    if (go === "reveal") api("/api/reveal", { path: r.path });
    if (go === "open") api("/api/pdf", { path: r.path });
    void ok;
  } catch (e) { busy(false); alertBox("Errore", esc(e.message)); }
}
async function printHtml(html) {
  const f = $("#printFrame");
  f.srcdoc = html;
  await new Promise(r => { f.onload = r; });
  await sleep(250);
  f.contentWindow.focus(); f.contentWindow.print();
}

// ------------------------------------------------------------------ splash: scritta argento nello spazio con il sistema solare
(function splash() {
  const by = $("#splashBy"); const txt = "by Simone Gamba";
  [...txt].forEach((ch, i) => {
    const s = document.createElement("span"); s.className = "ch" + (ch === " " ? " sp" : "");
    if (ch !== " ") s.innerHTML = `<span class="back">${ch}</span><span class="front">${ch}</span><span class="shine">${ch}</span>`;
    s.style.animationDelay = (0.45 + i * 0.08) + "s";
    by.appendChild(s);
  });
  const cv = $("#splashFx"), g = cv.getContext("2d"); let W, H; const dpr = window.devicePixelRatio || 1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let stars = [], dust = [], BG = null;
  // sfondo tipo ammasso di galassie (stile Mac OS X Leopard): bagliore viola, galassie dorate, stelle a croce, archi di luce
  function makeBg(w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
    const R = Math.max(w, h);
    x.fillStyle = "#07031a"; x.fillRect(0, 0, w, h);
    const glow = (cx, cy, r, stops) => { const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach(([o, c]) => gr.addColorStop(o, c)); x.fillStyle = gr; x.fillRect(0, 0, w, h); };
    x.globalCompositeOperation = "lighter";
    glow(w * 0.47, h * 0.46, R * 0.75, [[0, "rgba(120,60,255,0.55)"], [0.35, "rgba(90,30,210,0.38)"], [0.7, "rgba(50,15,140,0.18)"], [1, "rgba(0,0,0,0)"]]);
    glow(w * 0.44, h * 0.42, R * 0.28, [[0, "rgba(230,200,255,0.55)"], [0.4, "rgba(170,120,255,0.3)"], [1, "rgba(0,0,0,0)"]]);
    glow(w * 0.62, h * 0.62, R * 0.25, [[0, "rgba(140,90,255,0.25)"], [1, "rgba(0,0,0,0)"]]);
    glow(w * 0.2, h * 0.8, R * 0.3, [[0, "rgba(60,40,200,0.18)"], [1, "rgba(0,0,0,0)"]]);
    const cxm = w * 0.46, cym = h * 0.45;
    x.globalCompositeOperation = "source-over";
    // galassie: più fitte verso il centro dell'ammasso
    for (let i = 0; i < 420; i++) {
      const a = Math.random() * 6.283, d = Math.pow(Math.random(), 1.6) * R * 0.62;
      const gx = cxm + Math.cos(a) * d, gy = cym + Math.sin(a) * d * 0.95;
      const big = Math.random() < 0.06, sz = (big ? rnd(7, 16) : rnd(1.5, 6)) * dpr;
      const e = rnd(0.25, 1), rot = Math.random() * Math.PI;
      const warm = Math.random() < 0.8, col = warm ? [255, rnd(215, 240) | 0, rnd(150, 200) | 0] : [rnd(180, 220) | 0, rnd(200, 230) | 0, 255];
      x.save(); x.translate(gx, gy); x.rotate(rot); x.scale(1, e);
      const gr = x.createRadialGradient(0, 0, 0, 0, 0, sz * 2.4);
      gr.addColorStop(0, `rgba(255,250,230,1)`); gr.addColorStop(0.12, `rgba(${col},0.95)`); gr.addColorStop(0.4, `rgba(${col},0.35)`); gr.addColorStop(0.7, `rgba(${col},0.08)`); gr.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = gr; x.beginPath(); x.arc(0, 0, sz * 2.4, 0, 6.283); x.fill();
      if (big && Math.random() < 0.5) { x.strokeStyle = `rgba(${col},0.18)`; x.lineWidth = sz * 0.5; x.beginPath(); x.arc(0, 0, sz * 1.5, 0.3, 2.6); x.stroke(); x.beginPath(); x.arc(0, 0, sz * 1.5, 3.4, 5.8); x.stroke(); }
      x.restore();
    }
    x.globalCompositeOperation = "lighter";
    // archi di luce (lenti gravitazionali) intorno al centro
    for (let i = 0; i < 38; i++) { const rr = rnd(0.08, 0.5) * R * 0.6, a0 = Math.random() * 6.283, len = rnd(0.03, 0.12);
      x.strokeStyle = Math.random() < 0.5 ? "rgba(255,220,170,0.28)" : "rgba(190,210,255,0.28)"; x.lineWidth = rnd(0.6, 1.6) * dpr;
      x.beginPath(); x.arc(cxm, cym, rr, a0, a0 + len); x.stroke(); }
    // pulviscolo di stelline
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(255,${rnd(220, 255) | 0},${rnd(200, 255) | 0},${rnd(0.15, 0.7)})`; x.fillRect(Math.random() * w, Math.random() * h, dpr * rnd(0.5, 1.4), dpr * rnd(0.5, 1.4)); }
    x.globalCompositeOperation = "source-over";
    const vg = x.createRadialGradient(w * 0.47, h * 0.46, R * 0.25, w * 0.47, h * 0.46, R * 0.78);   // bordi scuri
    vg.addColorStop(0, "rgba(4,2,14,0)"); vg.addColorStop(1, "rgba(4,2,14,0.72)"); x.fillStyle = vg; x.fillRect(0, 0, w, h);
    return c;
  }
  function spike(x0, y0, L, a) {               // stella con raggi a croce (diffrazione)
    g.globalAlpha = a;
    let gr = g.createLinearGradient(x0 - L, y0, x0 + L, y0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(x0 - L, y0 - 0.6 * dpr, 2 * L, 1.2 * dpr);
    gr = g.createLinearGradient(x0, y0 - L, x0, y0 + L); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(x0 - 0.6 * dpr, y0 - L, 1.2 * dpr, 2 * L);
    const cg = g.createRadialGradient(x0, y0, 0, x0, y0, L * 0.22); cg.addColorStop(0, "#fff"); cg.addColorStop(0.3, "rgba(220,225,255,0.7)"); cg.addColorStop(1, "rgba(200,200,255,0)");
    g.fillStyle = cg; g.beginPath(); g.arc(x0, y0, L * 0.22, 0, 6.283); g.fill(); g.globalAlpha = 1;
  }
  function fit() {
    W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr;
    BG = makeBg(Math.round(W * 1.12), Math.round(H * 1.12));
    stars = []; for (let i = 0; i < 26; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, L: rnd(6, 22) * dpr, p: Math.random() * 6, s: rnd(0.6, 2) });
    dust = []; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.283, r = rnd(0.37, 0.42); dust.push({ a, r, z: Math.random() }); }   // fascia degli asteroidi
  }
  fit(); addEventListener("resize", fit);
  // pianeti: raggio dell'orbita (frazione), dimensione, velocità, colori, anelli
  const PL = [
    { n: "Mercurio", o: 0.10, s: 3.2, v: 4.1, c: ["#d9d4cf", "#8d8781", "#3d3935"] },
    { n: "Venere", o: 0.15, s: 5.5, v: 1.6, c: ["#fff2cf", "#e3bf7a", "#6b5028"] },
    { n: "Terra", o: 0.21, s: 6, v: 1.0, c: ["#bfe3ff", "#2f7be0", "#0b2650"], land: true },
    { n: "Marte", o: 0.27, s: 4.4, v: 0.53, c: ["#ffc9a8", "#d0532a", "#4d1608"] },
    { n: "Giove", o: 0.50, s: 15, v: 0.084, c: ["#f7e6cc", "#c99a6b", "#4f341c"], bands: true },
    { n: "Saturno", o: 0.63, s: 12.5, v: 0.034, c: ["#fff3d2", "#d9bd85", "#5a4421"], ring: true },
    { n: "Urano", o: 0.76, s: 8.5, v: 0.012, c: ["#e9ffff", "#7fd9e3", "#1b4e57"] },
    { n: "Nettuno", o: 0.88, s: 8.2, v: 0.006, c: ["#d8e6ff", "#3c62e0", "#0c1a52"] },
  ];
  PL.forEach(p => p.a = Math.random() * 6.283);
  const t0 = performance.now();
  function planet(x, y, r, p, sunX, sunY) {
    const ang = Math.atan2(sunY - y, sunX - x);                  // luce che arriva dal Sole
    const lx = x + Math.cos(ang) * r * 0.45, ly = y + Math.sin(ang) * r * 0.45;
    const gr = g.createRadialGradient(lx, ly, r * 0.1, x, y, r);
    gr.addColorStop(0, p.c[0]); gr.addColorStop(0.55, p.c[1]); gr.addColorStop(1, p.c[2]);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    if (p.bands) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.clip(); g.globalAlpha = 0.28;
      for (let k = -3; k <= 3; k++) { g.fillStyle = k % 2 ? "#8a5a33" : "#fff0d8"; g.fillRect(x - r, y + k * r * 0.26 - r * 0.07, r * 2, r * 0.13); }
      g.fillStyle = "#b5442a"; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(x + r * 0.3, y + r * 0.32, r * 0.2, r * 0.11, 0, 0, 6.283); g.fill(); g.restore(); }
    if (p.land) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.clip(); g.globalAlpha = 0.65; g.fillStyle = "#3fa34d";
      g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.1, r * 0.35, r * 0.5, 0.6, 0, 6.283); g.fill();
      g.beginPath(); g.ellipse(x + r * 0.45, y + r * 0.3, r * 0.25, r * 0.2, 0, 0, 6.283); g.fill(); g.restore(); }
  }
  function ring(x, y, r, front) {
    g.save(); g.lineWidth = r * 0.28; g.strokeStyle = "rgba(226,206,160,0.75)";
    g.beginPath(); g.ellipse(x, y, r * 2.2, r * 0.62, -0.35, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI); g.stroke();
    g.lineWidth = r * 0.1; g.strokeStyle = "rgba(255,240,210,0.55)";
    g.beginPath(); g.ellipse(x, y, r * 1.75, r * 0.48, -0.35, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI); g.stroke(); g.restore();
  }
  function frame(t) {
    if ($("#splash").classList.contains("hidden")) return;
    const el = Math.max(0, (t - t0) / 1000);
    g.clearRect(0, 0, W, H);
    // sfondo dell'ammasso con lento avvicinamento (effetto Ken Burns)
    const z = 1 + Math.min(el, 6) * 0.012, bw = W * 1.12 / 1.12 * z, bh = H * z;
    g.drawImage(BG, (W - bw * 1.0) / 2 - W * 0.06 * z, (H - bh) / 2 - H * 0.06 * z, W * 1.12 * z, H * 1.12 * z);
    for (const s of stars) spike(s.x, s.y, s.L * (0.85 + 0.15 * Math.sin(el * s.s + s.p)), 0.55 + 0.45 * Math.sin(el * s.s + s.p) ** 2);
    // sistema solare visto un po' dall'alto, con lenta rotazione d'insieme
    const sx = W / 2, sy = H * 0.36, R = Math.min(W * 0.62, H * 1.1), tilt = 0.30;
    const enter = Math.min(1, el / 1.6), ease = 1 - Math.pow(1 - enter, 3);
    g.strokeStyle = "rgba(170,185,255,0.10)"; g.lineWidth = 1 * dpr;
    for (const p of PL) { g.beginPath(); g.ellipse(sx, sy, R * p.o * ease, R * p.o * tilt * ease, 0, 0, 6.283); g.stroke(); }
    for (const d of dust) { const a = d.a + el * 0.05; g.fillStyle = `rgba(200,190,170,${0.25 + d.z * 0.4})`;
      g.fillRect(sx + Math.cos(a) * R * d.r * ease, sy + Math.sin(a) * R * d.r * tilt * ease, 1.2 * dpr, 1.2 * dpr); }
    const pos = PL.map(p => { const a = p.a + el * p.v * 0.6; return { p, x: sx + Math.cos(a) * R * p.o * ease, y: sy + Math.sin(a) * R * p.o * tilt * ease, behind: Math.sin(a) < 0 }; });
    const drawP = q => { const k = 1 + (q.behind ? -0.12 : 0.12) * Math.abs(Math.sin(Math.atan2(q.y - sy, q.x - sx)));
      const r = q.p.s * dpr * k * (W / dpr > 1200 ? 1.15 : 1); if (q.p.ring) ring(q.x, q.y, r, false); planet(q.x, q.y, r, q.p, sx, sy); if (q.p.ring) ring(q.x, q.y, r, true); };
    pos.filter(q => q.behind).forEach(drawP);
    // il Sole con corona pulsante
    const sr = 34 * dpr * (0.6 + 0.4 * ease), pulse = 1 + 0.05 * Math.sin(el * 2.3);
    let cg = g.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 5 * pulse);
    cg.addColorStop(0, "rgba(255,210,120,0.55)"); cg.addColorStop(0.3, "rgba(255,140,40,0.18)"); cg.addColorStop(1, "rgba(255,90,0,0)");
    g.fillStyle = cg; g.beginPath(); g.arc(sx, sy, sr * 5 * pulse, 0, 6.283); g.fill();
    cg = g.createRadialGradient(sx - sr * 0.3, sy - sr * 0.3, sr * 0.1, sx, sy, sr);
    cg.addColorStop(0, "#fffbe6"); cg.addColorStop(0.5, "#ffd257"); cg.addColorStop(1, "#ff8a1e");
    g.fillStyle = cg; g.beginPath(); g.arc(sx, sy, sr, 0, 6.283); g.fill();
    pos.filter(q => !q.behind).forEach(drawP);
    // stella cadente ogni tanto
    const sh = (el * 0.45) % 1; if (el > 1.5 && sh < 0.18) { const k = sh / 0.18, x0 = W * 0.85 - k * W * 0.35, y0 = H * 0.08 + k * H * 0.18;
      const gl = g.createLinearGradient(x0, y0, x0 + 120 * dpr, y0 - 60 * dpr); gl.addColorStop(0, "rgba(255,255,255,0.9)"); gl.addColorStop(1, "rgba(255,255,255,0)");
      g.strokeStyle = gl; g.lineWidth = 1.6 * dpr; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 120 * dpr, y0 - 60 * dpr); g.stroke(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const end = () => { $("#splash").classList.add("out"); setTimeout(() => $("#splash").classList.add("hidden"), 750); };
  setTimeout(end, 4800); $("#splash").addEventListener("click", end);
})();
const G77_APP = window.G77_APP || "";      // finestra di un solo programma (G77 Documenti, G77 Fogli…)

// ------------------------------------------------------------------ navigazione
const EDITORS = {};          // doc, sheet, deck -> { open(path,model,name), isDirty(), name(), activate() }
let CURVIEW = "home";
function showView(v) {
  CURVIEW = v;
  const nav = $(`nav a[data-view=${v}]`); if (nav) nav.classList.remove("hidden");
  $$(".view").forEach(x => x.classList.toggle("active", x.id === "view-" + v));
  $$("nav a[data-view]").forEach(a => a.classList.toggle("active", a.dataset.view === v));
  if (EDITORS[v] && EDITORS[v].activate) EDITORS[v].activate();
  if (v === "home") document.title = G77_APP ? APP_NAMES[G77_APP] : "G77 Office";
  if (v === "home" && window.loadRecent) window.loadRecent();
}
$$("nav a[data-view]").forEach(a => a.onclick = () => showView(a.dataset.view));
$$("[data-pdf]").forEach(a => a.onclick = () => { api("/api/pdf", {}); toast("Apertura di G77 PDF…"); });
function markDirtyNav() {
  for (const k of ["doc", "sheet", "deck", "draw", "math", "base"]) {
    const a = $(`nav a[data-view=${k}]`); if (!a) continue; let d = a.querySelector(".dot");
    const on = EDITORS[k] && EDITORS[k].isDirty();
    if (on && !d) { d = document.createElement("span"); d.className = "dot"; a.appendChild(d); }
    if (!on && d) d.remove();
  }
}
setInterval(markDirtyNav, 1500);

async function openPath(path) {
  busy(true, "Apertura…");
  try {
    const r = await api("/api/load", { path });
    busy(false);
    if (!r.ok) return alertBox("Impossibile aprire", esc(r.msg));
    if (r.kind === "pdf") return toast("Apertura in G77 PDF…");
    const ed = EDITORS[r.kind];
    if (ed.isDirty()) { const a = await askSave(ed.name()); if (a === "cancel") return; if (a === "yes" && !(await ed.save())) return; }
    showView(r.kind);
    ed.open(r.path, r.model, r.name);
  } catch (e) { busy(false); alertBox("Errore", esc(e.message)); }
}
async function pickAndOpen(kind) {
  const r = await api("/api/pick", { kind: kind || "any" });
  if (r.paths && r.paths[0]) openPath(r.paths[0]);
}
window.addEventListener("beforeunload", e => {
  if (["doc", "sheet", "deck", "draw", "math", "base"].some(k => EDITORS[k] && EDITORS[k].isDirty())) { e.preventDefault(); e.returnValue = ""; }
});
// file aperto da Esplora risorse mentre G77 Office è già aperto

// programmi installati e finestra di un singolo programma
const APP_NAMES = { doc: "G77 Documenti", sheet: "G77 Fogli", deck: "G77 Presentazioni", draw: "G77 Disegno", math: "G77 Math", base: "G77 Base" };
function applyModules(moduli) {
  const show = k => (!moduli || moduli.includes(k)) && (!G77_APP || k === G77_APP);
  for (const k of Object.keys(APP_NAMES)) {
    const a = $(`nav a[data-view=${k}]`); if (a) a.classList.toggle("hidden", !show(k));
    const t = $(`[data-new=${k}]`); if (t) t.classList.toggle("hidden", !show(k));
  }
  const pdfOn = (!moduli || moduli.includes("pdf")) && !G77_APP;
  $$("[data-pdf]").forEach(x => x.classList.toggle("hidden", !pdfOn));
}
