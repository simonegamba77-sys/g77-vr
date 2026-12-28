// G77 Documenti — videoscrittura — by Simone Gamba
"use strict";
(function () {
  const PAGE_MM = { A4: [210, 297], A5: [148, 210], A3: [297, 420], Letter: [215.9, 279.4], Legal: [215.9, 355.6] };
  const pg = $("#docPage");
  const D = { path: null, name: "Documento 1", page: { size: "A4", orient: "portrait", margin: 20 }, title: "", dirty: false, zoom: 1, n: 1 };

  document.execCommand("defaultParagraphSeparator", false, "p");
  fillSelect($("#dFont"), FONTS, "Calibri");
  fillSelect($("#dSize"), SIZES, "11");

  function setDirty(v) { D.dirty = v; status(); }
  function status() {
    $("#dStatus").textContent = (D.dirty ? "● " : "") + D.name + (D.path ? "  —  " + D.path : "");
    if (CURVIEW === "doc") document.title = (D.dirty ? "• " : "") + D.name + " — G77 Documenti";
  }
  function applyPage() {
    let [w, h] = PAGE_MM[D.page.size] || PAGE_MM.A4;
    if (D.page.orient === "landscape") [w, h] = [h, w];
    const px = mm => mm / 25.4 * 96;
    pg.style.width = px(w) + "px";
    pg.style.minHeight = px(h) + "px";
    pg.style.padding = px(D.page.margin) + "px";
    pg.style.setProperty("--ph", px(h) + "px");
    pg.style.transform = `scale(${D.zoom})`;
    pg.style.columnCount = D.page.cols > 1 ? D.page.cols : ""; pg.style.columnGap = "10mm";
    pg.style.backgroundColor = D.page.bg || "#fff";
    if (D.page.watermark) pg.dataset.wm = D.page.watermark; else delete pg.dataset.wm;
    if (D.page.border) pg.dataset.border = D.page.border; else delete pg.dataset.border;
    pg.style.hyphens = D.page.hyph ? "auto" : "";
    pg.style.marginBottom = (pg.offsetHeight * (D.zoom - 1)) + "px";
  }
  function counts() {
    const t = pg.innerText || "";
    const words = (t.match(/[\p{L}\p{N}’']+/gu) || []).length;
    let [w, h] = PAGE_MM[D.page.size] || PAGE_MM.A4; if (D.page.orient === "landscape") [w, h] = [h, w];
    const pages = Math.max(1, Math.ceil(pg.scrollHeight / (h / 25.4 * 96)) + $$("hr.pb", pg).length);
    $("#dCount").textContent = `${words} parole · ${t.replace(/\s/g, "").length} caratteri · circa ${pages} pag.`;
  }

  // ---------- annulla/ripeti propri (oltre a quello del browser) per le operazioni strutturali
  pg.addEventListener("input", () => { setDirty(true); clearTimeout(counts.t); counts.t = setTimeout(counts, 400); });

  function model() {
    const c = pg.cloneNode(true);
    c.querySelectorAll("img.sel").forEach(i => i.classList.remove("sel"));
    c.querySelectorAll(".painter,.g77tmp").forEach(i => i.classList.remove("painter", "g77tmp"));
    c.querySelectorAll("font").forEach(f => {             // <font> del browser -> span con stile
      const s = document.createElement("span");
      if (f.color) s.style.color = f.color; if (f.face) s.style.fontFamily = f.face;
      s.innerHTML = f.innerHTML; f.replaceWith(s);
    });
    const P = D.props || {};
    return { html: c.innerHTML, page: D.page, title: D.title || D.name.replace(/\.[^.]+$/, ""), lang: pg.lang || "it-IT",
      author: P.author || "", subject: P.subject || "", keywords: P.keywords || "", comments: P.comments || "" };
  }
  function load(m) {
    pg.innerHTML = (m && m.html) || "<p><br></p>";
    D.page = Object.assign({ size: "A4", orient: "portrait", margin: 20 }, (m && m.page) || {});
    D.title = (m && m.title) || "";
    D.props = { author: (m && m.author) || "", subject: (m && m.subject) || "", keywords: (m && m.keywords) || "", comments: (m && m.comments) || "" };
    applyPage(); counts();
    if (EDITORS.doc && EDITORS.doc.onLoad) EDITORS.doc.onLoad();
  }

  // ---------- comandi
  function cmd(c, v) { pg.focus(); document.execCommand("styleWithCSS", false, c === "hiliteColor" || c === "foreColor"); document.execCommand(c, false, v); setDirty(true); refreshState(); }
  $$("#view-doc [data-cmd]").forEach(b => b.onmousedown = e => { e.preventDefault(); cmd(b.dataset.cmd); });
  $("#dStyle").onchange = e => { cmd("formatBlock", e.target.value); };
  $("#dFont").onchange = e => { cmd("fontName", e.target.value); };
  $("#dSize").onchange = e => setSize(parseFloat(e.target.value));
  $("#dColor").oninput = e => { restoreSel(); cmd("foreColor", e.target.value); e.target.parentNode.style.borderBottomColor = e.target.value; };
  $("#dHl").oninput = e => { restoreSel(); cmd("hiliteColor", e.target.value); e.target.parentNode.style.borderBottomColor = e.target.value; };
  let savedRange = null;
  document.addEventListener("selectionchange", () => {
    const s = getSelection(); if (s.rangeCount && pg.contains(s.anchorNode)) { savedRange = s.getRangeAt(0).cloneRange(); refreshState(); }
  });
  function restoreSel() { if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } }
  ["#dColor", "#dHl"].forEach(id => $(id).addEventListener("mousedown", () => { const s = getSelection(); if (s.rangeCount && pg.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); }));

  function setSize(pt) {
    restoreSel(); pg.focus();
    document.execCommand("styleWithCSS", false, false);
    document.execCommand("fontSize", false, "7");
    pg.querySelectorAll('font[size="7"]').forEach(f => {
      const s = document.createElement("span"); s.style.fontSize = pt + "pt"; s.innerHTML = f.innerHTML;
      s.querySelectorAll("span").forEach(x => { if (x.style.fontSize) x.style.fontSize = ""; });
      f.replaceWith(s);
    });
    setDirty(true);
  }
  function refreshState() {
    for (const c of ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList", "justifyLeft", "justifyCenter", "justifyRight", "justifyFull"]) {
      const b = $(`#view-doc [data-cmd=${c}]`); if (b) b.classList.toggle("on", document.queryCommandState(c));
    }
    const s = getSelection(); if (!s.rangeCount) return;
    let n = s.anchorNode; if (n && n.nodeType === 3) n = n.parentNode;
    if (!n || !pg.contains(n)) return;
    const blk = n.closest("h1,h2,h3,h4,blockquote,pre,p,li,div");
    if (blk) $("#dStyle").value = ["H1", "H2", "H3", "H4", "BLOCKQUOTE", "PRE"].includes(blk.tagName) ? blk.tagName.toLowerCase() : "p";
    const cs = getComputedStyle(n);
    const pt = Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2;
    if (![...$("#dSize").options].some(o => o.value == pt)) $("#dSize").add(new Option(pt, pt));
    $("#dSize").value = String(pt);
    const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    if (FONTS.includes(fam)) $("#dFont").value = fam;
    $("#dTableTools").classList.toggle("hidden", !n.closest("td,th"));
  }

  // ---------- blocchi selezionati (interlinea, spaziatura)
  function selBlocks() {
    const s = getSelection(); if (!s.rangeCount) return []; const r = s.getRangeAt(0);
    const all = $$("p,h1,h2,h3,h4,h5,h6,li,blockquote,pre", pg).filter(b => r.intersectsNode(b) && !b.querySelector("p,li"));
    if (!all.length) { let n = s.anchorNode; if (n && n.nodeType === 3) n = n.parentNode; const b = n && n.closest && n.closest("p,h1,h2,h3,h4,h5,h6,li,blockquote,pre"); if (b && pg.contains(b)) return [b]; }
    return all;
  }
  $("#dLine").onchange = e => { restoreSel(); const v = e.target.value; e.target.value = ""; selBlocks().forEach(b => b.style.lineHeight = v); setDirty(true); };
  $("#dSpace").onchange = e => { restoreSel(); const v = e.target.value; e.target.value = ""; selBlocks().forEach(b => b.style.marginBottom = v); setDirty(true); };
  $("#dCase").onchange = e => { restoreSel(); const m = e.target.value; e.target.value = ""; const s = getSelection(); const t = s.toString(); if (!t) return toast("Seleziona prima il testo");
    const out = m === "up" ? t.toUpperCase() : m === "low" ? t.toLowerCase() : m === "cap" ? t.toLowerCase().replace(/(^|[\s(«"'-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase())
      : t.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (a, b, c) => b + c.toUpperCase());
    document.execCommand("insertText", false, out); setDirty(true); };
  function buildToc() {
    const hs = $$("h1,h2,h3", pg).filter(h => !h.closest(".toc"));
    if (!hs.length) { toast("Usa prima gli stili Titolo 1, 2, 3"); return null; }
    const n = [0, 0, 0]; const numbered = hs.some(h => /^\s*\d+(\.\d+)*[.)]?\s/.test(h.textContent));
    const top = Math.min(...hs.map(h => +h.tagName[1])); const many = hs.filter(h => +h.tagName[1] === top).length > 1;
    const base = many ? top : top + 1;                       // un solo titolo principale (il titolo del documento) non entra nel sommario
    const list = hs.filter(h => +h.tagName[1] >= base);
    return `<div class="toc" contenteditable="false"><p><b>Sommario</b></p>${list.map(h => { const l = +h.tagName[1] - base; n[l]++; for (let k = l + 1; k < 3; k++) n[k] = 0;
      return `<p style="margin-left:${l * 18}px">${numbered ? "" : n.slice(0, l + 1).join(".") + ". "}${esc(h.textContent)}</p>`; }).join("")}</div>`;
  }

  // ---------- tastiera
  pg.addEventListener("keydown", e => {
    if (e.key === "Tab") {
      const cell = getSelection().anchorNode && (getSelection().anchorNode.nodeType === 3 ? getSelection().anchorNode.parentNode : getSelection().anchorNode).closest("td,th");
      if (cell) { e.preventDefault(); const cells = $$("td,th", cell.closest("table")); let i = cells.indexOf(cell) + (e.shiftKey ? -1 : 1);
        if (i >= cells.length) { tableOp("rowBelow"); i = cells.length; } const t = $$("td,th", cell.closest("table"))[i]; if (t) placeCaret(t); return; }
      if (document.queryCommandState("insertUnorderedList") || document.queryCommandState("insertOrderedList")) { e.preventDefault(); cmd(e.shiftKey ? "outdent" : "indent"); return; }
      e.preventDefault(); document.execCommand("insertHTML", false, "&emsp;"); return;
    }
    if (e.ctrlKey && e.key === "Enter") { e.preventDefault(); insertHTML('<hr class="pb"><p><br></p>'); }
  });
  function placeCaret(el) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function insertHTML(h) { pg.focus(); restoreSel(); document.execCommand("insertHTML", false, h); setDirty(true); }
  pg.addEventListener("paste", e => {
    const html = e.clipboardData.getData("text/html");
    if (!html) return;
    e.preventDefault();
    const tmp = document.createElement("div"); tmp.innerHTML = html;
    tmp.querySelectorAll("script,style,meta,link,title,xml,o\\:p").forEach(x => x.remove());
    tmp.querySelectorAll("*").forEach(x => { [...x.attributes].forEach(a => { if (!["href", "src", "colspan", "rowspan", "style"].includes(a.name)) x.removeAttribute(a.name); });
      if (x.style) { const keep = ["font-weight", "font-style", "text-decoration", "color", "background-color", "text-align", "font-size", "font-family"];
        const st = keep.map(k => x.style.getPropertyValue(k) ? `${k}:${x.style.getPropertyValue(k)}` : "").filter(Boolean).join(";");
        if (st) x.setAttribute("style", st); else x.removeAttribute("style"); } });
    document.execCommand("insertHTML", false, tmp.innerHTML);
  });

  // ---------- immagini
  let selImg = null;
  pg.addEventListener("click", e => {
    $$("img.sel", pg).forEach(i => i.classList.remove("sel"));
    selImg = e.target.tagName === "IMG" ? e.target : null;
    if (selImg) selImg.classList.add("sel");
    $("#dImgTools").classList.toggle("hidden", !selImg);
  });
  $$("#dImgTools [data-w]").forEach(b => b.onclick = () => { if (!selImg) return;
    if (b.dataset.w === "del") { selImg.remove(); selImg = null; $("#dImgTools").classList.add("hidden"); }
    else selImg.style.width = b.dataset.w + "%"; setDirty(true); });
  $$("#dImgTools [data-al]").forEach(b => b.onclick = () => { if (!selImg) return;
    const p = selImg.closest("p,div,h1,h2,h3,li") || selImg.parentNode; p.style.textAlign = b.dataset.al; setDirty(true); });

  // ---------- tabelle
  function curCell() { const s = getSelection(); let n = s.anchorNode; if (!n) return null; if (n.nodeType === 3) n = n.parentNode; return pg.contains(n) ? n.closest("td,th") : null; }
  function tableOp(op) {
    const c = curCell(); if (!c) return; const tr = c.parentNode, t = c.closest("table"); const ci = [...tr.children].indexOf(c);
    const rows = $$("tr", t);
    if (op === "rowAbove" || op === "rowBelow") { const n = tr.cloneNode(true); n.querySelectorAll("td,th").forEach(x => x.innerHTML = "<br>"); tr.parentNode.insertBefore(n, op === "rowAbove" ? tr : tr.nextSibling); }
    if (op === "colLeft" || op === "colRight") rows.forEach(r => { const ref = r.children[ci]; if (!ref) return; const n = document.createElement(ref.tagName); n.innerHTML = "<br>"; r.insertBefore(n, op === "colLeft" ? ref : ref.nextSibling); });
    if (op === "delRow") { if (rows.length > 1) tr.remove(); else t.remove(); }
    if (op === "delCol") { if (tr.children.length > 1) rows.forEach(r => r.children[ci] && r.children[ci].remove()); else t.remove(); }
    if (op === "head") { const first = rows[0]; [...first.children].forEach(x => { const n = document.createElement(x.tagName === "TH" ? "td" : "th"); n.innerHTML = x.innerHTML; x.replaceWith(n); }); }
    if (op === "delTable") t.remove();
    setDirty(true);
  }
  $$("#dTableTools [data-t]").forEach(b => b.onmousedown = e => { e.preventDefault(); tableOp(b.dataset.t); });

  // ---------- azioni della barra
  const SYMBOLS = "€£$¥©®™°±×÷≠≈≤≥∞√∑πΩµ§¶•…–—«»“”‘’←→↑↓⇒✓✗★☆♥☎✉✂⚠½¼¾¹²³αβγδλσ".split("");
  async function action(a) {
    if (a === "new") return newDoc();
    if (a === "open") return pickAndOpen("doc");
    if (a === "save") return save();
    if (a === "saveas") return save(true);
    if (a === "pdf") return exportDialog("doc", () => ({ model: model() }), D.name.replace(/\.[^.]+$/, ""));
    if (a === "print") { const r = await api("/api/html", { kind: "doc", model: model() }); return printHtml(r.html); }
    if (a === "link") {
      restoreSel(); const sel = getSelection().toString();
      const url = await promptBox("Collegamento", "Indirizzo (https://…)", "https://"); if (!url) return;
      restoreSel(); if (sel) cmd("createLink", url); else insertHTML(`<a href="${esc(url)}">${esc(url)}</a>`); return;
    }
    if (a === "image") { restoreSel(); const r = await api("/api/image"); if (r.ok) insertHTML(`<img src="${r.src}" style="width:50%">`); else if (r.msg) toast(r.msg); return; }
    if (a === "table") {
      const v = await modal("Inserisci tabella", `<label class="f">Righe</label><input type="number" id="tR" value="3" min="1" max="200">
        <label class="f">Colonne</label><input type="number" id="tC" value="3" min="1" max="30">
        <label style="display:flex;gap:8px;margin-top:10px"><input type="checkbox" id="tH" checked> Prima riga come intestazione</label>`,
        [{ label: "Annulla", value: null, cancel: true }, { label: "Inserisci", value: "ok", kind: "primary" }]);
      if (v !== "ok") return;
      const R = Math.max(1, +$("#tR").value || 3), C = Math.max(1, +$("#tC").value || 3), H = $("#tH").checked;
      let h = "<table>"; for (let r = 0; r < R; r++) { h += "<tr>"; for (let c = 0; c < C; c++) h += (H && r === 0 ? "<th><br></th>" : "<td><br></td>"); h += "</tr>"; }
      return insertHTML(h + "</table><p><br></p>");
    }
    if (a === "hr") return insertHTML("<hr><p><br></p>");
    if (a === "pagebreak") return insertHTML('<hr class="pb"><p><br></p>');
    if (a === "toc") { const old = $(".toc", pg); const h = buildToc(); if (!h) return;
      if (old) { old.outerHTML = h; setDirty(true); return toast("Sommario aggiornato"); } return insertHTML(h + "<p><br></p>"); }
    if (a === "draw") { toast("Disegna, poi premi «In documento»"); return EDITORS.draw.newDoc(); }
    if (a === "formula") { toast("Scrivi la formula, poi premi «In documento»"); return EDITORS.math.newDoc(); }
    if (a === "box") return insertHTML('<div class="box"><p>Testo nel riquadro</p></div><p><br></p>');
    if (a === "date") return insertHTML(esc(new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })));
    if (a === "special") {
      const v = await modal("Simboli", `<div class="symgrid">${SYMBOLS.map(s => `<button data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div>`,
        [{ label: "Chiudi", value: null, cancel: true }]); void v; return;
    }
    if (a === "find") return findReplace();
    if (a === "page") return pageSetup();
  }
  $("#mBody").addEventListener("click", e => { const b = e.target.closest(".symgrid button"); if (b && CURVIEW === "doc") { insertHTML(esc(b.dataset.s)); } });
  $$("#view-doc [data-d]").forEach(b => b.onmousedown = e => { e.preventDefault(); action(b.dataset.d); });

  async function pageSetup() {
    const P = D.page;
    const v = await modal("Impostazioni pagina", `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 14px">
      <div><label class="f">Formato</label><select id="psz">${Object.keys(PAGE_MM).map(k => `<option ${k === P.size ? "selected" : ""}>${k}</option>`).join("")}</select></div>
      <div><label class="f">Orientamento</label><select id="por"><option value="portrait">Verticale</option><option value="landscape" ${P.orient === "landscape" ? "selected" : ""}>Orizzontale</option></select></div>
      <div><label class="f">Margini (mm)</label><input type="number" id="pmg" value="${P.margin}" min="5" max="60"></div>
      <div><label class="f">Colonne</label><select id="pcol">${[1, 2, 3].map(n => `<option ${+(P.cols || 1) === n ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div><label class="f">Intestazione (in alto su ogni pagina)</label><input type="text" id="phd" value="${esc(P.header || "")}"></div>
      <div><label class="f">Piè di pagina</label><input type="text" id="pft" value="${esc(P.footer || "")}"></div>
      <div><label class="f">Colore della pagina</label><input type="color" id="pbg" value="${P.bg || "#ffffff"}" style="height:34px;width:100%"></div>
      <div><label class="f">Filigrana (es. BOZZA, RISERVATO)</label><input type="text" id="pwm" value="${esc(P.watermark || "")}"></div></div>
      <label style="display:flex;gap:8px;margin-top:12px"><input type="checkbox" id="ppn" ${P.pagenum ? "checked" : ""}> Numeri di pagina in basso</label>
      <label class="f">Titolo del documento (proprietà del file e del PDF)</label><input type="text" id="pti" value="${esc(D.title)}">
      <p class="small muted">Intestazione, piè di pagina, numeri, colonne e colore pagina vengono salvati anche nel .docx; la filigrana compare nel PDF e nella stampa.</p>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Applica", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    D.page = { size: $("#psz").value, orient: $("#por").value, margin: Math.min(60, Math.max(5, +$("#pmg").value || 20)), cols: +$("#pcol").value,
      header: $("#phd").value.trim(), footer: $("#pft").value.trim(), pagenum: $("#ppn").checked, bg: $("#pbg").value === "#ffffff" ? "" : $("#pbg").value, watermark: $("#pwm").value.trim() };
    D.title = $("#pti").value; applyPage(); setDirty(true);
  }

  async function findReplace(replaceMode) {
    const v = await modal("Trova e sostituisci", `<label class="f">Trova</label><input type="text" id="frF">
      <label class="f">Sostituisci con</label><input type="text" id="frR">
      <label style="display:flex;gap:8px;margin-top:10px"><input type="checkbox" id="frC"> Maiuscole/minuscole</label>`,
      [{ label: "Chiudi", value: null, cancel: true }, { label: "Sostituisci tutto", value: "all" }, { label: "Trova", value: "find", kind: "primary" }]);
    if (!v) return;
    const f = $("#frF").value, r = $("#frR").value, cs = $("#frC").checked; if (!f) return;
    if (v === "find") { pg.focus(); const ok = window.find(f, cs, false, true); if (!ok) toast("Nessun risultato"); return; }
    const re = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), cs ? "g" : "gi"); let n = 0;
    const w = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT); const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(t => { const nv = t.nodeValue.replace(re, () => { n++; return r; }); if (nv !== t.nodeValue) t.nodeValue = nv; });
    if (n) setDirty(true); toast(n ? `Sostituite ${n} occorrenze` : "Nessun risultato");
    void replaceMode;
  }

  // ---------- file
  async function save(as) {
    const r = await api("/api/save", { kind: "doc", model: model(), path: as ? null : D.path, ask: as || !D.path, name: D.name.replace(/\.[^.]+$/, "") });
    if (r.cancel) return false;
    if (!r.ok) { alertBox("Salvataggio non riuscito", esc(r.msg)); return false; }
    D.path = r.path; D.name = r.name; setDirty(false); toast("Salvato: " + r.name); return true;
  }
  async function newDoc(m, name) {
    if (D.dirty) { const a = await askSave(D.name); if (a === "cancel") return; if (a === "yes" && !(await save())) return; }
    D.path = null; D.name = name || "Documento " + (++D.n); load(m || { html: "<p><br></p>" }); setDirty(false);
    showView("doc"); setTimeout(() => { pg.focus(); placeCaret(pg.firstElementChild || pg); }, 50);
  }
  $("#dZoom").oninput = e => { D.zoom = e.target.value / 100; $("#dZoomV").textContent = e.target.value + "%"; applyPage(); };

  document.addEventListener("keydown", e => {
    if (CURVIEW !== "doc" || !$("#modal").classList.contains("hidden")) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey && k === "s") { e.preventDefault(); save(e.shiftKey); }
    else if (e.ctrlKey && k === "o") { e.preventDefault(); action("open"); }
    else if (e.ctrlKey && k === "n") { e.preventDefault(); newDoc(); }
    else if (e.ctrlKey && k === "p") { e.preventDefault(); action("print"); }
    else if (e.ctrlKey && (k === "f" || k === "h")) { e.preventDefault(); findReplace(); }
    else if (e.ctrlKey && k === "k") { e.preventDefault(); action("link"); }
  });

  load({ html: "<p><br></p>" }); status();
  EDITORS.doc = {
    open(path, m, name) { D.path = path; D.name = name; load(m); setDirty(false); },
    isDirty: () => D.dirty, name: () => D.name, save: () => save(), newDoc,
    insertImage(src, w) { this.insertHTML(`<p style="text-align:center"><img src="${src}" style="width:${Math.min(100, Math.round((w || 600) / 7))}%"></p><p><br></p>`); },
    insertHTML(h) {
      const n0 = pg.querySelectorAll("img").length;
      const okRange = savedRange && pg.contains(savedRange.startContainer) && !(savedRange.startContainer.nodeType === 1 ? savedRange.startContainer : savedRange.startContainer.parentNode).closest("[contenteditable=false]");
      if (!okRange) { savedRange = null; placeCaret(pg.lastElementChild || pg); }
      try { insertHTML(h); } catch (_) {}
      if (pg.querySelectorAll("img").length === n0 && /<img/.test(h)) { pg.insertAdjacentHTML("beforeend", h); setDirty(true); }
    },
    activate() { applyPage(); counts(); status(); },
    _model: model,
    _x: { pg, D, cmd, insertHTML, action, setDirty, applyPage, counts, selBlocks, restoreSel, placeCaret, tableOp, save, newDoc,
      model, load, status, curCell, refreshState, findReplace, pageSetup, setSize, buildToc, PAGE_MM,
      get savedRange() { return savedRange; }, set savedRange(r) { savedRange = r; } },
  };
})();
