// G77 Presentazioni — by Simone Gamba
"use strict";
(function () {
  const P = { path: null, name: "Presentazione 1", dirty: false, n: 1, deck: null, cur: 0, sel: null, undo: [], redo: [], scale: 1, editing: null };
  const stage = $("#stage"), wrapEl = $("#stageWrap");
  fillSelect($("#pFont"), FONTS, "Calibri");
  fillSelect($("#pSize"), SIZES, "24");
  const THEMES = {
    chiaro: { bg: "#ffffff", color: "#1d1d1f", accent: "#0a84ff" },
    g77: { bg: "#1d1d1f", color: "#f5f5f7", accent: "#0a84ff" },
    oro: { bg: "#0b0b0c", color: "#f3e6b5", accent: "#d4af37" },
    blu: { bg: "#0f2b5b", color: "#ffffff", accent: "#64d2ff" },
    verde: { bg: "#0f3d2e", color: "#ffffff", accent: "#30d158" },
  };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const slide = () => P.deck.slides[P.cur];
  const item = () => P.sel && slide().items.find(i => i.id === P.sel);

  function layout(kind, theme) {
    const t = theme || P.theme || THEMES.chiaro; const W = P.deck ? P.deck.w : 960, H = P.deck ? P.deck.h : 540;
    const tx = (x, y, w, h, size, ph, extra = {}) => ({ id: uid(), t: "text", x, y, w, h, size, color: t.color, html: "", ph, ...extra });
    let items = [];
    if (kind === "title") items = [tx(60, H * 0.32, W - 120, 110, 48, "Titolo della presentazione", { bold: true, al: "center", va: "middle", html: "" }),
      tx(60, H * 0.32 + 120, W - 120, 60, 24, "Sottotitolo", { al: "center" })];
    else if (kind === "content") items = [tx(50, 30, W - 100, 80, 36, "Titolo", { bold: true, va: "middle" }), tx(50, 125, W - 100, H - 165, 22, "Fai clic per aggiungere il testo")];
    else if (kind === "two") items = [tx(50, 30, W - 100, 80, 36, "Titolo", { bold: true, va: "middle" }), tx(50, 125, (W - 120) / 2, H - 165, 20, "Colonna sinistra"), tx(70 + (W - 120) / 2, 125, (W - 120) / 2, H - 165, 20, "Colonna destra")];
    else if (kind === "section") items = [tx(60, H / 2 - 50, W - 120, 100, 44, "Titolo della sezione", { bold: true, va: "middle" }),
      { id: uid(), t: "shape", shape: "rect", x: 60, y: H / 2 + 56, w: 160, h: 6, fill: t.accent, line: null, html: "" }];
    items.forEach(i => { if (i.t === "text" && i.al) i.html = ""; });
    return { bg: t.bg, notes: "", items };
  }
  function newDeck(theme) { P.theme = THEMES[theme || "chiaro"]; return { w: 960, h: 540, slides: [layout("title")] }; }

  function setDirty(v) { P.dirty = v; status(); }
  function status() { $("#pStatus").textContent = (P.dirty ? "● " : "") + P.name + (P.path ? "  —  " + P.path : "");
    $("#pInfo").textContent = `Diapositiva ${P.cur + 1} di ${P.deck.slides.length}`; if (CURVIEW === "deck") document.title = (P.dirty ? "• " : "") + P.name + " — G77 Presentazioni"; }
  function snapshot() { P.undo.push(JSON.stringify({ d: P.deck, c: P.cur })); if (P.undo.length > 60) P.undo.shift(); P.redo = []; }
  function restore(js) { const o = JSON.parse(js); P.deck = o.d; P.cur = Math.min(o.c, P.deck.slides.length - 1); P.sel = null; renderAll(); setDirty(true); }

  // ---------- disegno
  function itemStyle(it) {
    let s = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;`;
    if (it.rot) s += `transform:rotate(${it.rot}deg);`;
    if (it.t === "image") return s;
    s += `font-size:${it.size || 18}px;`; if (it.color) s += `color:${it.color};`; if (it.font) s += `font-family:'${it.font}';`;
    if (it.bold) s += "font-weight:bold;"; const va = it.va || (it.t === "shape" ? "middle" : "top");
    s += `justify-content:${va === "middle" ? "center" : va === "bottom" ? "flex-end" : "flex-start"};`;
    const al = it.al || (it.t === "shape" ? "center" : ""); if (al) s += `text-align:${al};`;
    if (it.t === "shape") {
      if (it.fill) s += `background:${it.fill};`; if (it.line) s += `border:${it.lw || 1}px solid ${it.line};`;
      if (it.shape === "ellipse") s += "border-radius:50%;"; else if (it.shape === "round") s += "border-radius:12px;";
      else if (it.shape === "triangle") s += "clip-path:polygon(50% 0,100% 100%,0 100%);";
      else if (it.shape === "arrow") s += "clip-path:polygon(0 30%,65% 30%,65% 0,100% 50%,65% 100%,65% 70%,0 70%);";
    }
    return s;
  }
  function slideHtml(s, edit) {
    return s.items.map(it => {
      if (it.t === "image") return `<div class="it img" data-id="${it.id}" style="${itemStyle(it)}"><img src="${esc(it.src)}" alt=""></div>`;
      const empty = !it.html || it.html.replace(/<[^>]*>|&nbsp;|\s/g, "") === "";
      return `<div class="it${empty && edit ? " empty" : ""}" data-id="${it.id}" data-ph="${esc(it.ph || "")}" style="${itemStyle(it)}"><div class="tx">${it.html || ""}</div></div>`;
    }).join("");
  }
  function renderStage() {
    const s = slide(); const D = P.deck;
    stage.style.width = D.w + "px"; stage.style.height = D.h + "px"; stage.style.background = s.bg || "#fff";
    stage.innerHTML = slideHtml(s, true);
    fit(); drawSel(); $("#pNotes").value = s.notes || ""; $("#pTrans").value = s.tr || ""; $("#pBg").value = toHex(s.bg || "#ffffff"); status();
  }
  function fit() {
    const D = P.deck, W = wrapEl.clientWidth - 40, H = wrapEl.clientHeight - 30;
    P.scale = Math.max(0.1, Math.min(W / D.w, H / D.h));
    stage.style.transform = `scale(${P.scale})`;
    stage.style.left = Math.max(20, (wrapEl.clientWidth - D.w * P.scale) / 2) + "px";
    stage.style.top = Math.max(15, (wrapEl.clientHeight - D.h * P.scale) / 2) + "px";
  }
  window.addEventListener("resize", () => { if (CURVIEW === "deck") { fit(); drawSel(); thumbs(); } });
  function thumbs() {
    const L = $("#slideList"); const D = P.deck; const tw = 164, k = tw / D.w;
    L.innerHTML = D.slides.map((s, i) => `<div class="sthumb${i === P.cur ? " on" : ""}" data-i="${i}" draggable="true"><span class="n">${i + 1}</span>
      <div class="box" style="height:${D.h * k}px">${s.tr ? '<span class="tri">✦</span>' : ""}<div class="inner sl" style="width:${D.w}px;height:${D.h}px;background:${esc(s.bg || "#fff")};transform:scale(${k})">${slideHtml(s, false)}</div></div></div>`).join("");
  }
  function thumbOne() { const t = $(`#slideList .sthumb[data-i="${P.cur}"] .inner`); if (t) { t.style.background = slide().bg || "#fff"; t.innerHTML = slideHtml(slide(), false); } }
  function renderAll() { renderStage(); thumbs(); }
  function toHex(c) { if (/^#[0-9a-f]{6}$/i.test(c)) return c; const m = /rgba?\((\d+)\D+(\d+)\D+(\d+)/.exec(c || ""); return m ? "#" + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, "0")).join("") : "#ffffff"; }

  // ---------- selezione, spostamento, ridimensionamento
  function drawSel() {
    $$(".selbox", stage).forEach(x => x.remove());
    const it = item(); if (!it) return;
    const b = document.createElement("div"); b.className = "selbox";
    b.style.cssText = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;border-width:${1.5 / P.scale}px`;
    for (const h of ["nw", "n", "ne", "e", "se", "s", "sw", "w"]) { const d = document.createElement("div"); d.className = "h " + h; d.dataset.h = h;
      d.style.transform = `scale(${1 / P.scale})`; b.appendChild(d); }
    stage.appendChild(b);
    if (it.t !== "image") { $("#pSize").value = String(it.size || 18); if (it.font) $("#pFont").value = it.font; }
  }
  function selectItem(id) { if (P.editing && P.editing !== id) stopEdit(); P.sel = id; drawSel(); }
  function pt(e) { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / P.scale, y: (e.clientY - r.top) / P.scale }; }
  stage.addEventListener("mousedown", e => {
    const h = e.target.closest(".h"); const el = e.target.closest(".it");
    if (P.editing && el && el.dataset.id === P.editing) return;
    if (h) { e.preventDefault(); return dragOp(e, "resize", h.dataset.h); }
    if (el) { e.preventDefault(); selectItem(el.dataset.id); return dragOp(e, "move"); }
    stopEdit(); P.sel = null; drawSel();
  });
  stage.addEventListener("dblclick", e => { const el = e.target.closest(".it"); if (el && !el.classList.contains("img")) startEdit(el.dataset.id); });
  function dragOp(e, kind, handle) {
    const it = item(); if (!it) return; const p0 = pt(e); const o = { x: it.x, y: it.y, w: it.w, h: it.h }; let moved = false;
    const el = stage.querySelector(`.it[data-id="${it.id}"]`);
    const mv = ev => { const p = pt(ev); let dx = p.x - p0.x, dy = p.y - p0.y; if (!moved && Math.abs(dx) + Math.abs(dy) < 2) return;
      if (!moved) { snapshot(); moved = true; }
      if (kind === "move") { let nx = o.x + dx, ny = o.y + dy; const sn = 6;
        const cx = P.deck.w / 2 - o.w / 2, cy = P.deck.h / 2 - o.h / 2; if (Math.abs(nx - cx) < sn) nx = cx; if (Math.abs(ny - cy) < sn) ny = cy;
        it.x = Math.round(nx); it.y = Math.round(ny); }
      else { let { x, y, w, h } = o;
        if (handle.includes("e")) w = o.w + dx; if (handle.includes("s")) h = o.h + dy;
        if (handle.includes("w")) { w = o.w - dx; x = o.x + dx; } if (handle.includes("n")) { h = o.h - dy; y = o.y + dy; }
        if (ev.shiftKey && it.t === "image" && handle.length === 2) h = w * o.h / o.w;
        it.x = Math.round(x); it.y = Math.round(y); it.w = Math.max(10, Math.round(w)); it.h = Math.max(10, Math.round(h)); }
      el.style.cssText = itemStyle(it); drawSel(); };
    const up = () => { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); if (moved) { setDirty(true); thumbOne(); } };
    document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up);
  }
  function startEdit(id) {
    selectItem(id); const el = stage.querySelector(`.it[data-id="${id}"] .tx`); if (!el) return;
    P.editing = id; snapshot(); el.parentNode.classList.remove("empty"); el.contentEditable = "true"; el.focus();
    const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    el.oninput = () => { setDirty(true); };
  }
  function stopEdit() {
    if (!P.editing) return; const it = slide().items.find(i => i.id === P.editing); const el = stage.querySelector(`.it[data-id="${P.editing}"] .tx`);
    P.editing = null; if (!it || !el) return;
    el.contentEditable = "false"; let h = el.innerHTML;
    if (h && !/^\s*<(p|div)/i.test(h)) h = "<p>" + h + "</p>";
    h = h.replace(/<div>/gi, "<p>").replace(/<\/div>/gi, "</p>").replace(/<p><br><\/p>$/i, "");
    it.html = h.replace(/<[^>]*>|&nbsp;|\s/g, "") ? h : ""; renderStage(); thumbOne();
  }
  // formattazione del testo in modifica oppure di tutta la casella
  function fmtText(cmd) {
    if (P.editing) { document.execCommand(cmd); setDirty(true); return; }
    const it = item(); if (!it || it.t === "image") return; snapshot();
    if (cmd === "bold") { it.bold = !it.bold; it.html = (it.html || "").replace(/<\/?b>/g, ""); }
    else { const tag = cmd === "italic" ? "i" : "u"; const has = new RegExp("^<p[^>]*><" + tag + ">").test(it.html || "");
      it.html = has ? it.html.replace(new RegExp("</?" + tag + ">", "g"), "") : (it.html || "").replace(/(<p[^>]*>)(.*?)(<\/p>)/g, `$1<${tag}>$2</${tag}>$3`); }
    setDirty(true); renderStage(); thumbOne();
  }
  function setProp(k, v) {
    const it = item(); if (!it) return toast("Seleziona prima un oggetto");
    if (P.editing && (k === "color") ) { document.execCommand("styleWithCSS", false, true); document.execCommand("foreColor", false, v); setDirty(true); return; }
    if (P.editing && k === "size") { const sel = getSelection(); if (sel.toString()) { document.execCommand("styleWithCSS", false, false); document.execCommand("fontSize", false, "7");
      stage.querySelectorAll('font[size="7"]').forEach(f => { const s = document.createElement("span"); s.style.fontSize = v + "px"; s.innerHTML = f.innerHTML; f.replaceWith(s); }); setDirty(true); return; } }
    stopEdit(); snapshot(); if (v === null) delete it[k]; else it[k] = v;
    if (k === "color" || k === "size" || k === "font") it.html = (it.html || "").replace(new RegExp(`(${k === "size" ? "font-size" : k === "font" ? "font-family" : "color"}):[^;"]*;?`, "g"), "");
    setDirty(true); renderStage(); thumbOne();
  }
  function addItem(it) { stopEdit(); snapshot(); it.id = uid(); slide().items.push(it); P.sel = it.id; setDirty(true); renderStage(); thumbOne(); return it; }

  // ---------- azioni
  async function action(a) {
    const D = P.deck;
    if (a === "new") return newDeckUI();
    if (a === "open") return pickAndOpen("deck");
    if (a === "save") return save();
    if (a === "saveas") return save(true);
    if (a === "pdf") { stopEdit(); return exportDialog("deck", () => ({ model: cleanDeck() }), P.name.replace(/\.[^.]+$/, "")); }
    if (a === "print") { stopEdit(); const r = await api("/api/html", { kind: "deck", model: cleanDeck() }); return printHtml(r.html); }
    if (a === "play") return play();
    if (a === "undo") { stopEdit(); if (!P.undo.length) return; P.redo.push(JSON.stringify({ d: P.deck, c: P.cur })); return restore(P.undo.pop()); }
    if (a === "redo") { if (!P.redo.length) return; P.undo.push(JSON.stringify({ d: P.deck, c: P.cur })); return restore(P.redo.pop()); }
    if (a === "addslide") {
      const v = await modal("Nuova diapositiva", `<div class="opts">
        <label><input type="radio" name="ly" value="content" checked><span><b>Titolo e contenuto</b></span></label>
        <label><input type="radio" name="ly" value="title"><span><b>Diapositiva titolo</b></span></label>
        <label><input type="radio" name="ly" value="two"><span><b>Due colonne</b></span></label>
        <label><input type="radio" name="ly" value="section"><span><b>Intestazione di sezione</b></span></label>
        <label><input type="radio" name="ly" value="blank"><span><b>Vuota</b></span></label></div>`, [{ label: "Annulla", value: null, cancel: true }, { label: "Aggiungi", value: "ok", kind: "primary" }]);
      if (v !== "ok") return; stopEdit(); snapshot();
      const cur = slide(); const th = { bg: cur.bg, color: (cur.items.find(i => i.color) || {}).color || "#1d1d1f", accent: (P.theme || THEMES.chiaro).accent };
      D.slides.splice(P.cur + 1, 0, layout($("input[name=ly]:checked").value, th)); P.cur++; P.sel = null; setDirty(true); return renderAll();
    }
    if (a === "dup") { stopEdit(); snapshot(); const c = clone(slide()); c.items.forEach(i => i.id = uid()); D.slides.splice(P.cur + 1, 0, c); P.cur++; setDirty(true); return renderAll(); }
    if (a === "delslide") { if (D.slides.length < 2) return toast("Deve restare almeno una diapositiva"); stopEdit(); snapshot(); D.slides.splice(P.cur, 1); P.cur = Math.min(P.cur, D.slides.length - 1); P.sel = null; setDirty(true); return renderAll(); }
    const col = (slide().items.find(i => i.color) || {}).color || "#1d1d1f";
    if (a === "text") { const it = addItem({ t: "text", x: D.w / 2 - 200, y: D.h / 2 - 40, w: 400, h: 80, size: 24, color: col, html: "" }); return startEdit(it.id); }
    if (a.startsWith("shape-")) return addItem({ t: "shape", shape: a.slice(6), x: D.w / 2 - 110, y: D.h / 2 - 70, w: 220, h: a === "shape-arrow" ? 100 : 140, fill: $("#pFill").value, line: null, lw: 2, size: 20, color: "#ffffff", html: "" });
    if (a === "image") { const r = await api("/api/image"); if (!r.ok) { if (r.msg) toast(r.msg); return; }
      const img = new Image(); img.src = r.src; await new Promise(res => { img.onload = res; img.onerror = res; });
      let w = img.naturalWidth || 400, h = img.naturalHeight || 300; const k = Math.min(1, (D.w * 0.6) / w, (D.h * 0.6) / h); w *= k; h *= k;
      return addItem({ t: "image", x: (D.w - w) / 2, y: (D.h - h) / 2, w: Math.round(w), h: Math.round(h), src: r.src }); }
    if (a === "table") { const v = await modal("Tabella", `<label class="f">Righe</label><input type="number" id="tbR" value="3" min="1" max="20"><label class="f">Colonne</label><input type="number" id="tbC" value="3" min="1" max="10">`,
        [{ label: "Annulla", value: null, cancel: true }, { label: "Inserisci", value: "ok", kind: "primary" }]); if (v !== "ok") return;
      const R = Math.max(1, +$("#tbR").value || 3), Cn = Math.max(1, +$("#tbC").value || 3);
      const html = `<table>${[...Array(R)].map((_, i) => `<tr>${[...Array(Cn)].map((_, j) => `<td>${i === 0 ? "<b>Titolo " + (j + 1) + "</b>" : "&nbsp;"}</td>`).join("")}</tr>`).join("")}</table>`;
      return addItem({ t: "text", x: 80, y: 150, w: D.w - 160, h: Math.min(D.h - 200, 40 * R + 10), size: 18, color: col, html }); }
    if (a === "draw") { toast("Disegna, poi premi «In diapositiva»"); return EDITORS.draw.newDoc(); }
    if (a === "formula") { toast("Scrivi la formula, poi premi «In diapositiva»"); return EDITORS.math.newDoc(); }
    if (a === "front" || a === "back") { const it = item(); if (!it) return; snapshot(); const arr = slide().items; arr.splice(arr.indexOf(it), 1); a === "front" ? arr.push(it) : arr.unshift(it); setDirty(true); renderStage(); return thumbOne(); }
    if (a === "del") { const it = item(); if (!it) return; stopEdit(); snapshot(); slide().items.splice(slide().items.indexOf(it), 1); P.sel = null; setDirty(true); renderStage(); return thumbOne(); }
  }
  $$("#view-deck [data-p]").forEach(b => b.onmousedown = e => { e.preventDefault(); action(b.dataset.p); });
  $$("#view-deck [data-pc]").forEach(b => b.onmousedown = e => { e.preventDefault(); fmtText(b.dataset.pc); });
  $$("#view-deck [data-pal]").forEach(b => b.onmousedown = e => { e.preventDefault(); setProp("al", b.dataset.pal); });
  $("#pSize").onchange = e => setProp("size", +e.target.value);
  $("#pFont").onchange = e => setProp("font", e.target.value);
  $("#pColor").onchange = e => setProp("color", e.target.value);
  $("#pFill").onchange = e => { const it = item(); if (it && it.t === "shape") setProp("fill", e.target.value); };
  $("#pLine").onchange = e => { const it = item(); if (it && it.t === "shape") setProp("line", e.target.value); };
  $("#pBg").onchange = e => { snapshot(); slide().bg = e.target.value; setDirty(true); renderStage(); thumbOne(); };
  $("#pTheme").onchange = e => { const t = THEMES[e.target.value]; e.target.value = ""; if (!t) return; stopEdit(); snapshot(); P.theme = t;
    for (const s of P.deck.slides) { s.bg = t.bg; for (const i of s.items) { if (i.t === "text") { i.color = t.color; i.html = (i.html || "").replace(/color:[^;"]*;?/g, ""); } else if (i.t === "shape") i.fill = t.accent; } }
    setDirty(true); renderAll(); };
  $("#pTrans").onchange = e => { const v = e.target.value; snapshot();
    if (v === "all") { const t = slide().tr || "fade"; P.deck.slides.forEach(s => s.tr = t); toast("Transizione applicata a tutte le diapositive"); }
    else slide().tr = v; setDirty(true); thumbs(); e.target.value = slide().tr || ""; };
  $("#pNotes").oninput = e => { slide().notes = e.target.value; setDirty(true); };

  $("#slideList").addEventListener("click", e => { const t = e.target.closest(".sthumb"); if (!t) return; stopEdit(); P.cur = +t.dataset.i; P.sel = null; renderStage();
    $$("#slideList .sthumb").forEach(x => x.classList.toggle("on", +x.dataset.i === P.cur)); });
  let dragFrom = null;
  $("#slideList").addEventListener("dragstart", e => { const t = e.target.closest(".sthumb"); dragFrom = t ? +t.dataset.i : null; });
  $("#slideList").addEventListener("dragover", e => { e.preventDefault(); $$(".sthumb").forEach(x => x.classList.remove("drop-before")); const t = e.target.closest(".sthumb"); if (t) t.classList.add("drop-before"); });
  $("#slideList").addEventListener("drop", e => { e.preventDefault(); const t = e.target.closest(".sthumb"); if (dragFrom === null || !t) return; let to = +t.dataset.i;
    snapshot(); const [s] = P.deck.slides.splice(dragFrom, 1); if (to > dragFrom) to--; P.deck.slides.splice(to, 0, s); P.cur = to; setDirty(true); renderAll(); });

  document.addEventListener("keydown", e => {
    if (CURVIEW !== "deck" || !$("#modal").classList.contains("hidden") || !$("#show").classList.contains("hidden")) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey && k === "s") { e.preventDefault(); return save(e.shiftKey); }
    if (e.ctrlKey && k === "o") { e.preventDefault(); return action("open"); }
    if (k === "f5") { e.preventDefault(); return play(); }
    if (P.editing) { if (k === "escape") { e.preventDefault(); stopEdit(); } return; }
    if (document.activeElement && ["TEXTAREA", "INPUT", "SELECT"].includes(document.activeElement.tagName)) return;
    if (e.ctrlKey && k === "z") { e.preventDefault(); return action("undo"); }
    if (e.ctrlKey && k === "y") { e.preventDefault(); return action("redo"); }
    if (e.ctrlKey && k === "d") { e.preventDefault(); const it = item(); if (it) { const c = clone(it); c.x += 20; c.y += 20; addItem(c); } return; }
    if ((k === "delete" || k === "backspace") && item()) { e.preventDefault(); return action("del"); }
    if (item() && k.startsWith("arrow")) { e.preventDefault(); const it = item(); const d = e.shiftKey ? 10 : 1; snapshot();
      if (k === "arrowleft") it.x -= d; if (k === "arrowright") it.x += d; if (k === "arrowup") it.y -= d; if (k === "arrowdown") it.y += d; setDirty(true); renderStage(); return thumbOne(); }
    if (!item() && (k === "arrowdown" || k === "pagedown") && P.cur < P.deck.slides.length - 1) { P.cur++; renderAll(); }
    if (!item() && (k === "arrowup" || k === "pageup") && P.cur > 0) { P.cur--; renderAll(); }
    if (item() && k === "enter" && item().t !== "image") { e.preventDefault(); startEdit(item().id); }
  });

  // ---------- modalità presentazione
  let SH = { i: 0 };
  function play(from) {
    stopEdit(); SH.i = from !== undefined ? from : P.cur; $("#show").classList.remove("hidden");
    try { document.documentElement.requestFullscreen(); } catch (_) {} showSlide();
  }
  function showSlide() {
    const D = P.deck, s = D.slides[SH.i], st = $("#showStage");
    const k = Math.min(innerWidth / D.w, innerHeight / D.h);
    st.className = "sl"; st.style.cssText = `width:${D.w}px;height:${D.h}px;background:${s.bg || "#fff"};transform:scale(${k});left:${(innerWidth - D.w * k) / 2}px;top:${(innerHeight - D.h * k) / 2}px`;
    st.innerHTML = slideHtml(s, false); st.classList.remove("t-fade", "t-push", "t-wipe", "t-zoom", "t-cover"); void st.offsetWidth; if (s.tr) st.classList.add("t-" + s.tr);
    $("#showInfo").textContent = `${SH.i + 1} / ${D.slides.length}`;
  }
  function endShow() { $("#show").classList.add("hidden"); if (document.fullscreenElement) document.exitFullscreen(); P.cur = SH.i; renderAll(); }
  document.addEventListener("keydown", e => {
    if ($("#show").classList.contains("hidden")) return; e.preventDefault();
    if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) { if (SH.i < P.deck.slides.length - 1) { SH.i++; showSlide(); } else endShow(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) { if (SH.i > 0) { SH.i--; showSlide(); } }
    else if (e.key === "Home") { SH.i = 0; showSlide(); } else if (e.key === "End") { SH.i = P.deck.slides.length - 1; showSlide(); }
    else if (e.key === "Escape") endShow();
  }, true);
  $("#show").addEventListener("click", () => { if (SH.i < P.deck.slides.length - 1) { SH.i++; showSlide(); } else endShow(); });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && !$("#show").classList.contains("hidden")) endShow(); });
  window.addEventListener("resize", () => { if (!$("#show").classList.contains("hidden")) showSlide(); });

  // ---------- file
  function cleanDeck() { const d = clone(P.deck); for (const s of d.slides) for (const i of s.items) { delete i.id; delete i.ph; } return d; }
  async function save(as) {
    stopEdit();
    const r = await api("/api/save", { kind: "deck", model: cleanDeck(), path: as ? null : P.path, ask: as || !P.path, name: P.name.replace(/\.[^.]+$/, "") });
    if (r.cancel) return false; if (!r.ok) { alertBox("Salvataggio non riuscito", esc(r.msg)); return false; }
    P.path = r.path; P.name = r.name; setDirty(false); toast("Salvato: " + r.name); return true;
  }
  function load(d) {
    for (const s of d.slides) { s.items = s.items || []; for (const i of s.items) i.id = i.id || uid(); }
    P.deck = d; P.cur = 0; P.sel = null; P.undo = []; P.redo = []; P.editing = null;
    const first = d.slides[0]; P.theme = Object.values(THEMES).find(t => t.bg === (first && first.bg)) || THEMES.chiaro;
    renderAll();
  }
  async function newDeckUI(deck, name) {
    if (P.dirty) { const a = await askSave(P.name); if (a === "cancel") return; if (a === "yes" && !(await save())) return; }
    P.path = null; P.name = name || "Presentazione " + (++P.n); showView("deck"); load(deck || newDeck()); setDirty(false);
  }
  P.deck = newDeck();
  EDITORS.deck = {
    open(path, m, name) { P.path = path; P.name = name; showView("deck"); load(m); setDirty(false); },
    isDirty: () => P.dirty, name: () => P.name, save: () => save(), newDoc: newDeckUI,
    insertImage(src, w, h) { setTimeout(() => { const D = P.deck; const k = Math.min(1, D.w * 0.7 / (w || 600), D.h * 0.7 / (h || 400));
      const W = (w || 600) * k, H = (h || 400) * k; addItem({ t: "image", x: (D.w - W) / 2, y: (D.h - H) / 2, w: Math.round(W), h: Math.round(H), src }); }, 60); },
    activate() { setTimeout(() => { renderAll(); }, 0); },
    themed: t => { P.theme = THEMES[t]; const a = layout("title", THEMES[t]), b = layout("content", THEMES[t]);
      a.items[0].html = "<p>Titolo della presentazione</p>"; a.items[1].html = "<p>by Simone Gamba</p>";
      b.items[0].html = "<p>Argomenti</p>"; b.items[1].html = "<p>• Primo punto</p><p>• Secondo punto</p><p>• Terzo punto</p>";
      return { w: 960, h: 540, slides: [a, b] }; },
    _P: P,
  };
})();
