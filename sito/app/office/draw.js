// G77 Disegno — disegno vettoriale — by Simone Gamba
"use strict";
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const svg = $("#gSvg"), wrapEl = $("#gWrap");
  const G = { path: null, name: "Disegno 1", n: 1, dirty: false, doc: null, sel: [], tool: "select", zoom: 1, undo: [], redo: [], clip: null,
    grid: true, snap: true, def: { fill: "#4f8cff", stroke: "#1d1d1f", sw: 2, op: 1, dash: "", font: "Calibri", size: 28, color: "#1d1d1f" } };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const PAGES = { "A4 orizzontale": [1123, 794], "A4 verticale": [794, 1123], "A3 orizzontale": [1587, 1123], "16:9 (1920×1080)": [1920, 1080],
    "Quadrato 1080": [1080, 1080], "Letter orizzontale": [1056, 816] };
  // forme predefinite: punti normalizzati 0..1
  const SHAPES = {
    triangle: [[0.5, 0], [1, 1], [0, 1]], diamond: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]],
    hexagon: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]],
    star: [...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.2 : 0.5; return [0.5 + Math.cos(a) * r, 0.52 + Math.sin(a) * r]; }),
    heart: [...Array(40)].map((_, i) => { const t = i / 40 * 2 * Math.PI; const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); return [(x + 17) / 34, (y + 17.5) / 30]; }),
    cloud: [[0.1, 0], [0.9, 0], [1, 0.1], [1, 0.62], [0.9, 0.72], [0.42, 0.72], [0.2, 1], [0.26, 0.72], [0.1, 0.72], [0, 0.62], [0, 0.1]],
  };
  const PALETTE = ["#000000", "#ffffff", "#1d1d1f", "#8e8e93", "#ff3b30", "#ff9500", "#ffcc00", "#34c759", "#00c7be", "#0a84ff", "#5856d6", "#af52de", "#ff2d55", "#a2845e", "#d4af37", "none"];

  function newDoc() { return { w: 1123, h: 794, bg: "#ffffff", items: [] }; }
  function setDirty(v) { G.dirty = v; status(); }
  function status() { $("#gStatus").textContent = (G.dirty ? "● " : "") + G.name + (G.path ? "  —  " + G.path : "");
    $("#gInfo").textContent = G.sel.length ? `${G.sel.length} oggett${G.sel.length > 1 ? "i" : "o"} selezionat${G.sel.length > 1 ? "i" : "o"}` : `${G.doc.items.length} oggetti · ${G.doc.w}×${G.doc.h}`;
    if (CURVIEW === "draw") document.title = (G.dirty ? "• " : "") + G.name + " — G77 Disegno"; }
  function snapshot() { G.undo.push(JSON.stringify(G.doc)); if (G.undo.length > 80) G.undo.shift(); G.redo = []; }
  const byId = id => G.doc.items.find(i => i.id === id);
  const selItems = () => G.sel.map(byId).filter(Boolean);

  // ------------------------------------------------------------------ SVG degli oggetti (anche per esportare)
  const r1 = v => Math.round(v * 100) / 100;
  function ptsAbs(it) { return (it.pts || []).map(([u, v]) => [it.x + (it.fx ? 1 - u : u) * it.w, it.y + (it.fy ? 1 - v : v) * it.h]); }
  function strokeAttrs(it) {
    const sw = it.sw ?? 2; let a = ` stroke="${it.stroke && it.stroke !== "none" ? it.stroke : "none"}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
    if (it.dash === "dash") a += ` stroke-dasharray="${sw * 4} ${sw * 3}"`; else if (it.dash === "dot") a += ` stroke-dasharray="0.1 ${sw * 2.5}"`;
    return a;
  }
  function arrowHead(p1, p2, it) {
    const a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), L = Math.max(10, (it.sw || 2) * 4.5), W = L * 0.55;
    const b = [p2[0] - Math.cos(a) * L, p2[1] - Math.sin(a) * L];
    const q1 = [b[0] + Math.cos(a + Math.PI / 2) * W, b[1] + Math.sin(a + Math.PI / 2) * W], q2 = [b[0] - Math.cos(a + Math.PI / 2) * W, b[1] - Math.sin(a + Math.PI / 2) * W];
    return `<polygon points="${[p2, q1, q2].map(p => p.map(r1).join(",")).join(" ")}" fill="${it.stroke || "#000"}"/>`;
  }
  function smoothPath(P) {
    if (P.length < 3) return "M" + P.map(p => p.map(r1).join(" ")).join(" L");
    let d = `M${r1(P[0][0])} ${r1(P[0][1])}`;
    for (let i = 1; i < P.length - 1; i++) { const m = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]; d += ` Q${r1(P[i][0])} ${r1(P[i][1])} ${r1(m[0])} ${r1(m[1])}`; }
    const l = P[P.length - 1]; return d + ` L${r1(l[0])} ${r1(l[1])}`;
  }
  function textLines(it) { return String(it.text || "").split("\n"); }
  function itemSvg(it) {
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    const tr = it.rot ? ` transform="rotate(${r1(it.rot)} ${r1(cx)} ${r1(cy)})"` : "";
    const op = (it.op ?? 1) < 1 ? ` opacity="${it.op}"` : "";
    const fill = it.fill && it.fill !== "none" ? it.fill : "none";
    let body = "";
    switch (it.t) {
      case "rect": body = `<rect x="${r1(it.x)}" y="${r1(it.y)}" width="${r1(it.w)}" height="${r1(it.h)}" rx="${it.rx || 0}" fill="${fill}"${strokeAttrs(it)}/>`; break;
      case "ellipse": body = `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(it.w / 2)}" ry="${r1(it.h / 2)}" fill="${fill}"${strokeAttrs(it)}/>`; break;
      case "poly": body = `<polygon points="${ptsAbs(it).map(p => p.map(r1).join(",")).join(" ")}" fill="${fill}"${strokeAttrs(it)}/>`; break;
      case "line": { const P = ptsAbs(it); body = `<polyline points="${P.map(p => p.map(r1).join(",")).join(" ")}" fill="none"${strokeAttrs(it)}/>`;
        if (it.arrow === 1 || it.arrow === 2) body += arrowHead(P[P.length - 2], P[P.length - 1], it);
        if (it.arrow === 2) body += arrowHead(P[1], P[0], it); break; }
      case "pen": body = `<path d="${smoothPath(ptsAbs(it))}" fill="none"${strokeAttrs(it)}/>`; break;
      case "text": {
        const L = textLines(it), lh = it.size * 1.2, anchor = { left: "start", center: "middle", right: "end" }[it.al || "left"];
        const tx = it.al === "center" ? cx : it.al === "right" ? it.x + it.w : it.x;
        body = `<text x="${r1(tx)}" y="${r1(it.y + it.size)}" font-family="${esc(it.font || "Calibri")}, Carlito, Arial, sans-serif" font-size="${it.size}" fill="${it.color || "#000"}" text-anchor="${anchor}"` +
          `${it.bold ? ' font-weight="bold"' : ""}${it.italic ? ' font-style="italic"' : ""}${it.u ? ' text-decoration="underline"' : ""}>` +
          L.map((l, i) => `<tspan x="${r1(tx)}" dy="${i ? lh : 0}">${esc(l) || " "}</tspan>`).join("") + "</text>";
        if (fill !== "none" || (it.stroke && it.stroke !== "none")) body = `<rect x="${r1(it.x - 6)}" y="${r1(it.y - 4)}" width="${r1(it.w + 12)}" height="${r1(it.h + 8)}" rx="6" fill="${fill}"${strokeAttrs(it)}/>` + body;
        break; }
      case "image": { const sx = it.fx ? -1 : 1, sy = it.fy ? -1 : 1;
        const flip = (it.fx || it.fy) ? ` transform="translate(${r1(it.fx ? 2 * it.x + it.w : 0)} ${r1(it.fy ? 2 * it.y + it.h : 0)}) scale(${sx} ${sy})"` : "";
        body = `<image href="${esc(it.src)}" x="${r1(it.x)}" y="${r1(it.y)}" width="${r1(it.w)}" height="${r1(it.h)}" preserveAspectRatio="none"${flip}/>`; break; }
      case "group": body = (it.kids || []).map(itemSvg).join(""); break;
    }
    return `<g data-id="${it.id}"${tr}${op}>${body}</g>`;
  }
  function measureText(it) {
    const c = measureText.c || (measureText.c = document.createElement("canvas").getContext("2d"));
    c.font = `${it.italic ? "italic " : ""}${it.bold ? "bold " : ""}${it.size}px ${it.font || "Calibri"}, Carlito, Arial`;
    const L = textLines(it); it.w = Math.max(20, ...L.map(l => c.measureText(l).width)); it.h = L.length * it.size * 1.2;
  }
  function docSvg(withMeta = true) {
    const D = G.doc;
    const meta = withMeta ? `<metadata id="g77">${btoa(unescape(encodeURIComponent(JSON.stringify(D))))}</metadata>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${D.w}" height="${D.h}" viewBox="0 0 ${D.w} ${D.h}">${meta}` +
      (D.bg && D.bg !== "none" ? `<rect width="${D.w}" height="${D.h}" fill="${D.bg}"/>` : "") + D.items.map(itemSvg).join("") + "</svg>";
  }

  // ------------------------------------------------------------------ disegno a schermo
  function render() {
    const D = G.doc;
    svg.setAttribute("viewBox", `0 0 ${D.w} ${D.h}`); svg.setAttribute("width", D.w * G.zoom); svg.setAttribute("height", D.h * G.zoom);
    let grid = "";
    if (G.grid) { grid = `<defs><pattern id="gGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#0000000f" stroke-width="${1 / G.zoom}"/></pattern></defs><rect width="${D.w}" height="${D.h}" fill="url(#gGrid)" pointer-events="none"/>`; }
    svg.innerHTML = `<rect width="${D.w}" height="${D.h}" fill="${D.bg && D.bg !== "none" ? D.bg : "#fff"}"/>` + grid + `<g id="gItems">${D.items.map(itemSvg).join("")}</g><g id="gOver"></g>`;
    drawSel(); status(); props();
  }
  function bbox(list) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const it of list) { x1 = Math.min(x1, it.x); y1 = Math.min(y1, it.y); x2 = Math.max(x2, it.x + it.w); y2 = Math.max(y2, it.y + it.h); }
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }
  function drawSel() {
    const o = $("#gOver", svg); if (!o) return; const L = selItems(); if (!L.length) { o.innerHTML = ""; return; }
    const k = 1 / G.zoom, hs = 8 * k;
    let h = "";
    if (L.length === 1) {
      const it = L[0], cx = it.x + it.w / 2, cy = it.y + it.h / 2;
      h += `<g transform="rotate(${it.rot || 0} ${cx} ${cy})"><rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="none" stroke="#1a73e8" stroke-width="${1.5 * k}" stroke-dasharray="${4 * k} ${3 * k}"/>`;
      const H = { nw: [it.x, it.y], n: [cx, it.y], ne: [it.x + it.w, it.y], e: [it.x + it.w, cy], se: [it.x + it.w, it.y + it.h], s: [cx, it.y + it.h], sw: [it.x, it.y + it.h], w: [it.x, cy] };
      for (const [n, [x, y]] of Object.entries(H)) h += `<rect data-h="${n}" x="${x - hs / 2}" y="${y - hs / 2}" width="${hs}" height="${hs}" fill="#fff" stroke="#1a73e8" stroke-width="${1.5 * k}" style="cursor:${n.length === 2 ? (n === "nw" || n === "se" ? "nwse" : "nesw") : n === "n" || n === "s" ? "ns" : "ew"}-resize"/>`;
      h += `<line x1="${cx}" y1="${it.y}" x2="${cx}" y2="${it.y - 26 * k}" stroke="#1a73e8" stroke-width="${1.5 * k}"/><circle data-h="rot" cx="${cx}" cy="${it.y - 26 * k}" r="${6 * k}" fill="#fff" stroke="#1a73e8" stroke-width="${1.5 * k}" style="cursor:grab"/></g>`;
    } else { const b = bbox(L); h += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="#1a73e8" stroke-width="${1.5 * k}" stroke-dasharray="${4 * k} ${3 * k}"/>`;
      for (const it of L) h += `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="none" stroke="#1a73e880" stroke-width="${k}"/>`; }
    o.innerHTML = h;
  }
  function pt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  const snapV = v => G.snap ? Math.round(v / 10) * 10 : v;

  // ------------------------------------------------------------------ interazione
  let op = null;
  svg.addEventListener("pointerdown", e => {
    if (e.button !== 0) return; svg.setPointerCapture(e.pointerId); const p = pt(e);
    if (G.tool === "select") {
      const h = e.target.closest("[data-h]");
      if (h && G.sel.length === 1) { const it = selItems()[0]; snapshot(); op = { kind: h.dataset.h === "rot" ? "rot" : "resize", h: h.dataset.h, it, o: { ...it }, p0: p }; return; }
      const g = e.target.closest("#gItems > g[data-id]");
      if (g) { const id = g.dataset.id;
        if (e.shiftKey) G.sel = G.sel.includes(id) ? G.sel.filter(x => x !== id) : [...G.sel, id]; else if (!G.sel.includes(id)) G.sel = [id];
        drawSel(); props(); status();
        op = { kind: "move", p0: p, orig: selItems().map(it => ({ it, x: it.x, y: it.y })), moved: false }; return; }
      if (!e.shiftKey) G.sel = [];
      op = { kind: "band", p0: p }; drawSel(); props(); status(); return;
    }
    const d = G.def;
    if (G.tool === "text") { addText(p); return; }
    snapshot();
    let it;
    if (G.tool === "pen") it = { id: uid(), t: "pen", x: p.x, y: p.y, w: 1, h: 1, raw: [[p.x, p.y]], stroke: d.stroke === "none" ? "#000" : d.stroke, sw: d.sw, op: d.op, dash: d.dash };
    else if (["line", "arrow", "darrow"].includes(G.tool)) it = { id: uid(), t: "line", x: p.x, y: p.y, w: 0, h: 0, pts: [[0, 0], [1, 1]], arrow: { line: 0, arrow: 1, darrow: 2 }[G.tool], stroke: d.stroke === "none" ? "#000" : d.stroke, sw: d.sw, op: d.op, dash: d.dash };
    else if (G.tool === "rect" || G.tool === "round") it = { id: uid(), t: "rect", rx: G.tool === "round" ? 16 : 0, x: snapV(p.x), y: snapV(p.y), w: 0, h: 0, fill: d.fill, stroke: d.stroke, sw: d.sw, op: d.op, dash: d.dash };
    else if (G.tool === "ellipse") it = { id: uid(), t: "ellipse", x: snapV(p.x), y: snapV(p.y), w: 0, h: 0, fill: d.fill, stroke: d.stroke, sw: d.sw, op: d.op, dash: d.dash };
    else if (SHAPES[G.tool]) it = { id: uid(), t: "poly", pts: SHAPES[G.tool].map(q => [...q]), x: snapV(p.x), y: snapV(p.y), w: 0, h: 0, fill: d.fill, stroke: d.stroke, sw: d.sw, op: d.op, dash: d.dash };
    if (!it) return;
    G.doc.items.push(it); op = { kind: "create", it, p0: { x: it.x, y: it.y } }; render();
  });
  svg.addEventListener("pointermove", e => {
    if (!op) return; const p = pt(e);
    if (op.kind === "move") { let dx = p.x - op.p0.x, dy = p.y - op.p0.y; if (!op.moved && Math.hypot(dx, dy) < 2 / G.zoom) return;
      if (!op.moved) { snapshot(); op.moved = true; }
      if (G.snap && op.orig.length) { const f = op.orig[0]; dx = snapV(f.x + dx) - f.x; dy = snapV(f.y + dy) - f.y; }
      if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      for (const o of op.orig) { moveItem(o.it, o.x + dx - o.it.x, o.y + dy - o.it.y); } refreshItems(); return; }
    if (op.kind === "band") { const x = Math.min(p.x, op.p0.x), y = Math.min(p.y, op.p0.y), w = Math.abs(p.x - op.p0.x), h = Math.abs(p.y - op.p0.y);
      op.r = { x, y, w, h }; $("#gOver", svg).innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1a73e81a" stroke="#1a73e8" stroke-width="${1 / G.zoom}"/>`; return; }
    if (op.kind === "rot") { const it = op.it, cx = it.x + it.w / 2, cy = it.y + it.h / 2; let a = Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90;
      if (e.shiftKey || G.snap) a = Math.round(a / 15) * 15; it.rot = ((a % 360) + 360) % 360; refreshItems(); return; }
    if (op.kind === "resize") { resizeItem(op, p, e.shiftKey); refreshItems(); return; }
    if (op.kind === "create") { const it = op.it;
      if (it.t === "pen") { it.raw.push([p.x, p.y]); const xs = it.raw.map(q => q[0]), ys = it.raw.map(q => q[1]);
        it.x = Math.min(...xs); it.y = Math.min(...ys); it.w = Math.max(1, Math.max(...xs) - it.x); it.h = Math.max(1, Math.max(...ys) - it.y);
        it.pts = it.raw.map(([x, y]) => [(x - it.x) / it.w, (y - it.y) / it.h]); }
      else if (it.t === "line") { let ex = p.x, ey = p.y; const sx = op.p0.x, sy = op.p0.y;
        if (e.shiftKey) { const a = Math.round(Math.atan2(ey - sy, ex - sx) / (Math.PI / 4)) * Math.PI / 4, L = Math.hypot(ex - sx, ey - sy); ex = sx + Math.cos(a) * L; ey = sy + Math.sin(a) * L; }
        it.x = Math.min(sx, ex); it.y = Math.min(sy, ey); it.w = Math.max(0.01, Math.abs(ex - sx)); it.h = Math.max(0.01, Math.abs(ey - sy));
        it.pts = [[sx <= ex ? 0 : 1, sy <= ey ? 0 : 1], [sx <= ex ? 1 : 0, sy <= ey ? 1 : 0]]; }
      else { let x2 = snapV(p.x), y2 = snapV(p.y); let w = x2 - op.p0.x, h = y2 - op.p0.y;
        if (e.shiftKey) { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; }
        it.x = Math.min(op.p0.x, op.p0.x + w); it.y = Math.min(op.p0.y, op.p0.y + h); it.w = Math.abs(w); it.h = Math.abs(h); }
      refreshItems(); }
  });
  svg.addEventListener("pointerup", e => {
    if (!op) return; const o = op; op = null;
    if (o.kind === "band") { if (o.r) { const r = o.r; const hit = G.doc.items.filter(it => it.x >= r.x && it.y >= r.y && it.x + it.w <= r.x + r.w && it.y + it.h <= r.y + r.h).map(i => i.id);
        G.sel = e.shiftKey ? [...new Set([...G.sel, ...hit])] : hit; } drawSel(); props(); status(); return; }
    if (o.kind === "create") { const it = o.it;
      if (it.t !== "pen" && it.t !== "line" && (it.w < 4 || it.h < 4)) { it.w = it.w < 4 ? 120 : it.w; it.h = it.h < 4 ? (it.t === "rect" || it.t === "ellipse" || it.t === "poly" ? 90 : it.h) : it.h; }
      if (it.t === "line" && it.w < 2 && it.h < 2) { it.w = 150; it.pts = [[0, 0], [1, 0]]; it.h = 0.01; }
      if (it.t === "pen") delete it.raw;
      G.sel = [it.id]; setDirty(true); setTool("select"); render(); return; }
    if (o.kind === "move" && !o.moved) return;
    setDirty(true); render();
  });
  svg.addEventListener("dblclick", e => { const g = e.target.closest("#gItems > g[data-id]"); if (!g) return; const it = byId(g.dataset.id); if (it && it.t === "text") editText(it);
    else if (it && ["rect", "ellipse", "poly"].includes(it.t)) addText({ x: it.x + it.w / 2, y: it.y + it.h / 2 }, it); });
  function refreshItems() { $("#gItems", svg).innerHTML = G.doc.items.map(itemSvg).join(""); drawSel(); }
  function moveItem(it, dx, dy) { it.x += dx; it.y += dy; if (it.t === "group") for (const k of it.kids) moveItem(k, dx, dy); }
  function scaleItem(it, ox, oy, sx, sy, nx, ny) {     // ox,oy origine vecchia; nx,ny nuova
    it.x = nx + (it.x - ox) * sx; it.y = ny + (it.y - oy) * sy; it.w *= sx; it.h *= sy;
    if (it.t === "text") it.size = Math.max(4, it.size * Math.min(sx, sy));
    if (it.t === "group") for (const k of it.kids) scaleItem(k, ox, oy, sx, sy, nx, ny);
  }
  function resizeItem(o, p, keep) {
    const it = o.it, O = o.o; const a = (it.rot || 0) * Math.PI / 180;
    const dxs = p.x - o.p0.x, dys = p.y - o.p0.y; const dx = dxs * Math.cos(-a) - dys * Math.sin(-a), dy = dxs * Math.sin(-a) + dys * Math.cos(-a);
    let { x, y, w, h } = O; const H = o.h;
    if (H.includes("e")) w = O.w + dx; if (H.includes("s")) h = O.h + dy; if (H.includes("w")) { w = O.w - dx; x = O.x + dx; } if (H.includes("n")) { h = O.h - dy; y = O.y + dy; }
    if ((keep || it.t === "image" || it.t === "text" || it.t === "group") && H.length === 2) { const k = Math.max(w / O.w, h / O.h); const nw = O.w * k, nh = O.h * k;
      if (H.includes("w")) x = O.x + O.w - nw; if (H.includes("n")) y = O.y + O.h - nh; w = nw; h = nh; }
    w = Math.max(2, w); h = Math.max(it.t === "line" ? 0.01 : 2, h);
    if (it.t === "group") { const sx = w / it.w, sy = h / it.h; scaleItem(it, it.x, it.y, sx, sy, x, y); return; }
    if (it.t === "text") { it.size = Math.max(4, O.size * w / O.w); it.x = x; it.y = y; measureText(it); return; }
    it.x = x; it.y = y; it.w = w; it.h = h;
  }

  // ------------------------------------------------------------------ testo
  async function addText(p, inside) {
    const r = await modal("Testo", `<textarea id="gTxt" rows="4" placeholder="Scrivi il testo (Invio = a capo)"></textarea>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Inserisci", value: "ok", kind: "primary" }]);
    setTool("select"); if (r !== "ok" || !$("#gTxt").value.trim()) return;
    snapshot(); const d = G.def;
    const it = { id: uid(), t: "text", text: $("#gTxt").value, x: p.x, y: p.y, w: 10, h: 10, size: d.size, font: d.font, color: d.color, al: inside ? "center" : "left", fill: "none", stroke: "none" };
    measureText(it); if (inside) { it.x = p.x - it.w / 2; it.y = p.y - it.h / 2; }
    G.doc.items.push(it); G.sel = [it.id]; setDirty(true); render();
  }
  async function editText(it) {
    const r = await modal("Modifica testo", `<textarea id="gTxt" rows="5">${esc(it.text)}</textarea>`, [{ label: "Annulla", value: null, cancel: true }, { label: "OK", value: "ok", kind: "primary" }]);
    if (r !== "ok") return; snapshot(); it.text = $("#gTxt").value; const cx = it.x + it.w / 2; measureText(it); if (it.al === "center") it.x = cx - it.w / 2; setDirty(true); render();
  }

  // ------------------------------------------------------------------ pannello proprietà
  function sw(prop) { return `<div class="swatches">${PALETTE.map(c => `<b data-sw="${prop}" data-c="${c}" style="background:${c === "none" ? "linear-gradient(45deg,#fff 45%,#f00 45%,#f00 55%,#fff 55%)" : c}" title="${c === "none" ? "nessuno" : c}"></b>`).join("")}</div>`; }
  function props() {
    const P = $("#gProps"); const L = selItems(); const it = L[0]; const D = G.doc;
    if (!it) {
      P.innerHTML = `<h4>Pagina</h4>
        <div class="pr"><label>Formato</label><select id="gpPage"><option value="">personalizzato</option>${Object.keys(PAGES).map(k => `<option ${PAGES[k][0] === D.w && PAGES[k][1] === D.h ? "selected" : ""}>${k}</option>`).join("")}</select></div>
        <div class="pr"><label>Larghezza</label><input type="number" id="gpW" value="${D.w}" min="50" max="8000"></div>
        <div class="pr"><label>Altezza</label><input type="number" id="gpH" value="${D.h}" min="50" max="8000"></div>
        <div class="pr"><label>Sfondo</label><input type="color" id="gpBg" value="${D.bg && D.bg !== "none" ? D.bg : "#ffffff"}"><button class="chip" id="gpBgN">trasparente</button></div>
        <div class="pr"><label>Griglia</label><input type="checkbox" id="gpGrid" ${G.grid ? "checked" : ""}></div>
        <div class="pr"><label>Aggancia alla griglia</label><input type="checkbox" id="gpSnap" ${G.snap ? "checked" : ""}></div>
        <h4>Nuove forme</h4>
        <div class="pr"><label>Riempimento</label><input type="color" data-def="fill" value="${G.def.fill === "none" ? "#ffffff" : G.def.fill}"></div>${sw("dfill")}
        <div class="pr"><label>Bordo</label><input type="color" data-def="stroke" value="${G.def.stroke === "none" ? "#000000" : G.def.stroke}"></div>${sw("dstroke")}
        <div class="pr"><label>Spessore</label><input type="number" data-def="sw" value="${G.def.sw}" min="0" max="60" step="0.5"></div>
        <p class="small muted">Suggerimenti: Maiusc mentre disegni = proporzioni fisse o linee a 45°. Doppio clic su una forma per scriverci dentro.
          Ctrl+rotellina = zoom. Frecce = sposta di 1 (con Maiusc di 10).</p>`;
      $("#gpPage").onchange = e => { const v = PAGES[e.target.value]; if (!v) return; snapshot(); [D.w, D.h] = v; setDirty(true); render(); fit(); };
      $("#gpW").onchange = e => { snapshot(); D.w = Math.max(50, +e.target.value); setDirty(true); render(); };
      $("#gpH").onchange = e => { snapshot(); D.h = Math.max(50, +e.target.value); setDirty(true); render(); };
      $("#gpBg").oninput = e => { D.bg = e.target.value; setDirty(true); render(); };
      $("#gpBgN").onclick = () => { D.bg = "none"; setDirty(true); render(); };
      $("#gpGrid").onchange = e => { G.grid = e.target.checked; render(); };
      $("#gpSnap").onchange = e => { G.snap = e.target.checked; };
      $$("[data-def]", P).forEach(el => el.onchange = () => { G.def[el.dataset.def] = el.type === "number" ? +el.value : el.value; });
      return;
    }
    const isText = it.t === "text", hasFill = ["rect", "ellipse", "poly", "text"].includes(it.t), hasStroke = it.t !== "image" && it.t !== "group";
    P.innerHTML = `<h4>${L.length > 1 ? L.length + " oggetti" : { rect: "Rettangolo", ellipse: "Ellisse", poly: "Forma", line: "Linea", pen: "Tratto a mano", text: "Testo", image: "Immagine", group: "Gruppo" }[it.t]}</h4>
      ${L.length === 1 ? `<div class="grid4"><input type="number" data-p="x" value="${Math.round(it.x)}" title="X"><input type="number" data-p="y" value="${Math.round(it.y)}" title="Y">
        <input type="number" data-p="w" value="${Math.round(it.w)}" title="Larghezza"><input type="number" data-p="h" value="${Math.round(it.h)}" title="Altezza"></div>
        <div class="pr"><label>Rotazione °</label><input type="number" data-p="rot" value="${Math.round(it.rot || 0)}"></div>` : ""}
      ${hasFill ? `<div class="pr"><label>Riempimento</label><input type="color" data-p="fill" value="${it.fill && it.fill !== "none" ? it.fill : "#ffffff"}"></div>${sw("fill")}` : ""}
      ${hasStroke ? `<div class="pr"><label>Bordo / linea</label><input type="color" data-p="stroke" value="${it.stroke && it.stroke !== "none" ? it.stroke : "#000000"}"></div>${sw("stroke")}
        <div class="pr"><label>Spessore</label><input type="number" data-p="sw" value="${it.sw ?? 2}" min="0" max="80" step="0.5"></div>
        <div class="pr"><label>Tratto</label><select data-p="dash"><option value="">continuo</option><option value="dash" ${it.dash === "dash" ? "selected" : ""}>tratteggiato</option><option value="dot" ${it.dash === "dot" ? "selected" : ""}>puntinato</option></select></div>` : ""}
      ${it.t === "line" ? `<div class="pr"><label>Frecce</label><select data-p="arrow"><option value="0">nessuna</option><option value="1" ${it.arrow === 1 ? "selected" : ""}>alla fine</option><option value="2" ${it.arrow === 2 ? "selected" : ""}>a entrambe le estremità</option></select></div>` : ""}
      ${it.t === "rect" ? `<div class="pr"><label>Angoli arrotondati</label><input type="number" data-p="rx" value="${it.rx || 0}" min="0" max="500"></div>` : ""}
      <div class="pr"><label>Opacità</label><input type="range" data-p="op" min="0.05" max="1" step="0.05" value="${it.op ?? 1}"></div>
      ${isText ? `<h4>Testo</h4><div class="pr"><label>Carattere</label><select data-p="font">${FONTS.map(f => `<option ${f === it.font ? "selected" : ""}>${f}</option>`).join("")}</select></div>
        <div class="pr"><label>Dimensione</label><input type="number" data-p="size" value="${Math.round(it.size)}" min="4" max="600"></div>
        <div class="pr"><label>Colore</label><input type="color" data-p="color" value="${it.color || "#000000"}"></div>${sw("color")}
        <div class="pr"><button class="chip" data-tb="bold"><b>G</b></button><button class="chip" data-tb="italic"><i>C</i></button><button class="chip" data-tb="u"><u>S</u></button>
          <select data-p="al"><option value="left">sinistra</option><option value="center" ${it.al === "center" ? "selected" : ""}>centro</option><option value="right" ${it.al === "right" ? "selected" : ""}>destra</option></select></div>
        <div class="pr"><button class="chip" id="gEditT">Modifica testo…</button></div>` : ""}`;
    $$("[data-p]", P).forEach(el => el.onchange = el.oninput = () => {
      const k = el.dataset.p; let v = el.type === "number" || el.type === "range" ? +el.value : el.value; if (k === "arrow") v = +v;
      if (el.type !== "range" || !applyProps.snap) { snapshot(); applyProps.snap = el.type === "range"; }
      for (const x of L) applyProp(x, k, v); setDirty(true); refreshItems(); status();
      if (["x", "y", "w", "h", "size", "font"].includes(k) && el.type === "number") props();
    });
    $$("[data-tb]", P).forEach(b => b.onclick = () => { snapshot(); for (const x of L) if (x.t === "text") { x[b.dataset.tb] = !x[b.dataset.tb]; measureText(x); } setDirty(true); refreshItems(); });
    if ($("#gEditT")) $("#gEditT").onclick = () => editText(it);
  }
  function applyProps() {}
  function applyProp(it, k, v) {
    if (k === "x" || k === "y") { moveItem(it, k === "x" ? v - it.x : 0, k === "y" ? v - it.y : 0); return; }
    if (k === "w" || k === "h") { if (it.t === "group") { scaleItem(it, it.x, it.y, k === "w" ? v / it.w : 1, k === "h" ? v / it.h : 1, it.x, it.y); } else it[k] = Math.max(1, v); return; }
    if (it.t === "group" && ["fill", "stroke", "sw", "dash", "color", "font"].includes(k)) { for (const c of it.kids) applyProp(c, k, v); return; }
    it[k] = v; if (it.t === "text" && ["size", "font", "bold", "italic"].includes(k)) measureText(it);
  }
  $("#gProps").addEventListener("click", e => { const b = e.target.closest("[data-sw]"); if (!b) return; const prop = b.dataset.sw, c = b.dataset.c;
    if (prop.startsWith("d")) { G.def[prop.slice(1)] = c; toast("Colore per le nuove forme impostato"); return; }
    snapshot(); for (const it of selItems()) applyProp(it, prop, c); setDirty(true); refreshItems(); props(); });

  // ------------------------------------------------------------------ azioni
  function setTool(t) { G.tool = t; $$("#gTools [data-tool]").forEach(b => b.classList.toggle("on", b.dataset.tool === t));
    svg.className.baseVal = t === "select" ? "" : t === "text" ? "t-text" : "t-cross"; }
  $$("#gTools [data-tool]").forEach(b => b.onclick = () => setTool(b.dataset.tool));
  function align(k) {
    const L = selItems(); if (!L.length) return; snapshot();
    const B = L.length > 1 ? bbox(L) : { x: 0, y: 0, w: G.doc.w, h: G.doc.h };
    if (k === "dh" || k === "dv") { if (L.length < 3) return toast("Servono almeno 3 oggetti");
      const ax = k === "dh" ? "x" : "y", dim = k === "dh" ? "w" : "h"; const S = [...L].sort((a, b) => a[ax] - b[ax]);
      const total = S.reduce((t, i) => t + i[dim], 0), gap = (B[dim] - total) / (S.length - 1); let pos = B[ax];
      for (const it of S) { moveItem(it, ax === "x" ? pos - it.x : 0, ax === "y" ? pos - it.y : 0); pos += it[dim] + gap; } }
    else for (const it of L) { const dx = { l: B.x - it.x, c: B.x + B.w / 2 - (it.x + it.w / 2), r: B.x + B.w - (it.x + it.w) }[k] || 0;
      const dy = { t: B.y - it.y, m: B.y + B.h / 2 - (it.y + it.h / 2), b: B.y + B.h - (it.y + it.h) }[k] || 0; moveItem(it, dx, dy); }
    setDirty(true); render();
  }
  $$("#view-draw [data-al]").forEach(b => b.onclick = () => align(b.dataset.al));
  function cloneItem(it, d = 20) { const c = clone(it); const re = x => { x.id = uid(); if (x.kids) x.kids.forEach(re); }; re(c); moveItem(c, d, d); return c; }
  async function action(a) {
    const D = G.doc, L = selItems();
    if (a === "new") return newDrawing();
    if (a === "open") return pickAndOpen("draw");
    if (a === "save") return save();
    if (a === "saveas") return save(true);
    if (a === "png") { const url = await toPng(2); const r = await api("/api/savebin", { name: G.name.replace(/\.[^.]+$/, "") + ".png", kind: "png", data: url.split(",")[1] });
      if (r.ok) toast("Immagine salvata: " + r.path); else if (!r.cancel) alertBox("Errore", esc(r.msg)); return; }
    if (a === "pdf") return exportDialog("draw", () => ({ html: pageHtml() }), G.name.replace(/\.[^.]+$/, ""));
    if (a === "print") return printHtml(pageHtml());
    if (a === "todoc" || a === "todeck") { const url = await toPng(2); const target = a === "todoc" ? "doc" : "deck";
      showView(target); EDITORS[target].insertImage(url, D.w, D.h); toast("Disegno inserito"); return; }
    if (a === "undo") { if (!G.undo.length) return; G.redo.push(JSON.stringify(G.doc)); G.doc = JSON.parse(G.undo.pop()); G.sel = G.sel.filter(byId); setDirty(true); return render(); }
    if (a === "redo") { if (!G.redo.length) return; G.undo.push(JSON.stringify(G.doc)); G.doc = JSON.parse(G.redo.pop()); setDirty(true); return render(); }
    if (a === "image") { const r = await api("/api/image"); if (!r.ok) { if (r.msg) toast(r.msg); return; }
      const img = new Image(); img.src = r.src; await new Promise(res => { img.onload = res; img.onerror = res; });
      let w = img.naturalWidth || 400, h = img.naturalHeight || 300; const k = Math.min(1, D.w * 0.7 / w, D.h * 0.7 / h); w *= k; h *= k;
      snapshot(); const it = { id: uid(), t: "image", src: r.src, x: (D.w - w) / 2, y: (D.h - h) / 2, w, h }; D.items.push(it); G.sel = [it.id]; setDirty(true); return render(); }
    if (!L.length) return toast("Seleziona prima un oggetto");
    snapshot();
    if (a === "del") { D.items = D.items.filter(i => !G.sel.includes(i.id)); G.sel = []; }
    if (a === "dup") { const c = L.map(i => cloneItem(i)); D.items.push(...c); G.sel = c.map(i => i.id); }
    if (a === "front") { D.items = [...D.items.filter(i => !G.sel.includes(i.id)), ...L]; }
    if (a === "back") { D.items = [...L, ...D.items.filter(i => !G.sel.includes(i.id))]; }
    if (a === "flipH" || a === "flipV") for (const it of L) { const k = a === "flipH" ? "fx" : "fy"; if (it.t === "group") continue; it[k] = !it[k]; }
    if (a === "group") { if (L.length < 2) return toast("Seleziona almeno 2 oggetti"); const b = bbox(L);
      const g = { id: uid(), t: "group", kids: L, ...b }; D.items = D.items.filter(i => !G.sel.includes(i.id)); D.items.push(g); G.sel = [g.id]; }
    if (a === "ungroup") { const out = []; for (const it of D.items) { if (G.sel.includes(it.id) && it.t === "group") out.push(...it.kids); else out.push(it); }
      G.sel = L.flatMap(i => i.t === "group" ? i.kids.map(k => k.id) : [i.id]); D.items = out; }
    setDirty(true); render();
  }
  $$("#view-draw [data-g]").forEach(b => b.onclick = () => action(b.dataset.g));

  document.addEventListener("keydown", e => {
    if (CURVIEW !== "draw" || !$("#modal").classList.contains("hidden")) return;
    if (document.activeElement && ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey && k === "s") { e.preventDefault(); return save(e.shiftKey); }
    if (e.ctrlKey && k === "o") { e.preventDefault(); return action("open"); }
    if (e.ctrlKey && k === "z") { e.preventDefault(); return action("undo"); }
    if (e.ctrlKey && k === "y") { e.preventDefault(); return action("redo"); }
    if (e.ctrlKey && k === "d") { e.preventDefault(); return action("dup"); }
    if (e.ctrlKey && k === "g") { e.preventDefault(); return action(e.shiftKey ? "ungroup" : "group"); }
    if (e.ctrlKey && k === "a") { e.preventDefault(); G.sel = G.doc.items.map(i => i.id); drawSel(); props(); return status(); }
    if (e.ctrlKey && k === "c") { if (G.sel.length) { G.clip = clone(selItems()); toast("Copiato"); } return; }
    if (e.ctrlKey && k === "x") { if (G.sel.length) { G.clip = clone(selItems()); action("del"); } return; }
    if (e.ctrlKey && k === "v") { if (G.clip) { snapshot(); const c = G.clip.map(i => cloneItem(i)); G.doc.items.push(...c); G.sel = c.map(i => i.id); G.clip = c.map(i => clone(i)); setDirty(true); render(); } return; }
    if (k === "delete" || k === "backspace") { e.preventDefault(); return action("del"); }
    if (k === "escape") { G.sel = []; setTool("select"); return render(); }
    if (k.startsWith("arrow") && G.sel.length) { e.preventDefault(); snapshot(); const d = e.shiftKey ? 10 : 1;
      for (const it of selItems()) moveItem(it, k === "arrowleft" ? -d : k === "arrowright" ? d : 0, k === "arrowup" ? -d : k === "arrowdown" ? d : 0); setDirty(true); return render(); }
    if (!e.ctrlKey && !e.altKey) { const T = { v: "select", r: "rect", e: "ellipse", l: "line", a: "arrow", p: "pen", t: "text" }[k]; if (T) setTool(T); }
  });

  // ------------------------------------------------------------------ zoom
  function setZoom(z) { G.zoom = Math.min(4, Math.max(0.1, z)); $("#gZoom").value = Math.round(G.zoom * 100); $("#gZoomV").textContent = Math.round(G.zoom * 100) + "%"; render(); }
  function fit() { const W = wrapEl.clientWidth - 60, H = wrapEl.clientHeight - 60; if (W > 0 && H > 0) setZoom(Math.min(W / G.doc.w, H / G.doc.h, 2)); }
  $("#gZoom").oninput = e => setZoom(e.target.value / 100);
  $("#gFit").onclick = fit;
  wrapEl.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(G.zoom * (e.deltaY < 0 ? 1.1 : 0.9)); }, { passive: false });

  // ------------------------------------------------------------------ esportazione
  async function toPng(scale = 1) {
    const D = G.doc; const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(docSvg(false));
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    const c = document.createElement("canvas"); c.width = D.w * scale; c.height = D.h * scale; const x = c.getContext("2d");
    x.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/png");
  }
  function pageHtml() {
    const D = G.doc;
    return `<!DOCTYPE html><html lang="it-IT"><head><meta charset="utf-8"><title>${esc(G.name.replace(/\.[^.]+$/, ""))}</title><style>@page{size:${D.w * 0.75}pt ${D.h * 0.75}pt;margin:0}
      html,body{margin:0}svg{display:block;width:${D.w * 0.75}pt;height:${D.h * 0.75}pt}</style></head><body>${docSvg(false)}</body></html>`;
  }

  // ------------------------------------------------------------------ file
  async function save(as) {
    const r = await api("/api/save", { kind: "draw", model: G.doc, svg: docSvg(true), path: as ? null : G.path, ask: as || !G.path, name: G.name.replace(/\.[^.]+$/, "") });
    if (r.cancel) return false; if (!r.ok) { alertBox("Salvataggio non riuscito", esc(r.msg)); return false; }
    G.path = r.path; G.name = r.name; setDirty(false); toast("Salvato: " + r.name); return true;
  }
  function load(m) {
    if (m && m.importSvg) { const url = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(m.importSvg)));
      m = { w: m.w || 1123, h: m.h || 794, bg: "#ffffff", items: [{ id: uid(), t: "image", src: url, x: 0, y: 0, w: m.w || 1123, h: m.h || 794 }] }; }
    G.doc = m && m.items ? m : newDoc(); G.sel = []; G.undo = []; G.redo = []; setTool("select");
    const fix = it => { it.id = it.id || uid(); if (it.kids) it.kids.forEach(fix); }; G.doc.items.forEach(fix);
    render(); setTimeout(fit, 30);
  }
  async function newDrawing(m, name) {
    if (G.dirty) { const a = await askSave(G.name); if (a === "cancel") return; if (a === "yes" && !(await save())) return; }
    G.path = null; G.name = name || "Disegno " + (++G.n); showView("draw"); load(m ? clone(m) : newDoc()); setDirty(false);
  }
  G.doc = newDoc();
  EDITORS.draw = {
    open(path, m, name) { G.path = path; G.name = name; showView("draw"); load(m); setDirty(false); },
    isDirty: () => G.dirty, name: () => G.name, save: () => save(), newDoc: newDrawing,
    activate() { setTimeout(() => { render(); if (!G.fitted) { G.fitted = true; fit(); } }, 0); },
    _G: G, svg: docSvg,
  };
})();
