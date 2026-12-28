// G77 Documenti — barra dei menu completa (File, Modifica, Visualizza, Inserisci, Formato, Layout, Tabella,
// Riferimenti, Revisione, Strumenti, Aiuto), menu contestuale, trova/sostituisci, revisioni, commenti — by Simone Gamba
"use strict";
(function () {
  const ED = EDITORS.doc, X = ED._x, pg = X.pg, D = X.D;
  const VIEW = $("#view-doc");
  const LS = {
    get(k, d) { try { const v = localStorage.getItem("g77doc." + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem("g77doc." + k, JSON.stringify(v)); } catch (_) {} },
  };
  const OPT = Object.assign({ author: "Simone Gamba", autosave: 5, acCaps: true, acQuotes: true, acLists: true, acRepl: true, acDash: true,
    userRepl: [], quick: [], spell: true, lang: "it-IT", ruler: true, nav: false, marks: false, toolbar: true }, LS.get("opt", {}));
  const saveOpt = () => LS.set("opt", OPT);
  const ITA_MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  const uid = () => Math.random().toString(36).slice(2, 9);
  const nowStr = () => new Date().toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  // =====================================================================  selezione e utilità
  function sel() { return getSelection(); }
  function range() {
    const s = sel(); if (s.rangeCount && pg.contains(s.getRangeAt(0).commonAncestorContainer)) { X.savedRange = s.getRangeAt(0).cloneRange(); return s.getRangeAt(0); }
    X.restoreSel(); return s.rangeCount && pg.contains(s.getRangeAt(0).commonAncestorContainer) ? s.getRangeAt(0) : null;
  }
  function node() { const r = range(); if (!r) return null; let n = r.startContainer; if (n.nodeType === 3) n = n.parentNode; return n; }
  function block() { const n = node(); return n && n.closest("p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,div.box,td,th"); }
  function passiveBlock() {      // senza toccare la selezione (non deve rubare il focus ai dialoghi)
    const s = sel(); let r = s.rangeCount && pg.contains(s.getRangeAt(0).commonAncestorContainer) ? s.getRangeAt(0) : X.savedRange;
    if (!r) return null; let n = r.startContainer; if (n.nodeType === 3) n = n.parentNode; return n && n.closest && n.closest("p,h1,h2,h3,h4,h5,h6,li,blockquote,pre,div.box,td,th");
  }
  function selText() { const r = range(); return r ? r.toString() : ""; }
  function setRange(r) { const s = sel(); s.removeAllRanges(); s.addRange(r); X.savedRange = r.cloneRange(); }
  function caretAfter(n) { const r = document.createRange(); r.setStartAfter(n); r.collapse(true); setRange(r); }
  function insertNode(n) {
    let r = range(); if (!r) { X.placeCaret(pg.lastElementChild || pg); r = sel().getRangeAt(0); }
    r.deleteContents(); r.insertNode(n); caretAfter(n); X.setDirty(true);
  }
  function blocksInSel() { X.restoreSel(); return X.selBlocks(); }
  function headings() { return $$("h1,h2,h3,h4", pg).filter(h => !h.closest(".toc,.footnotes,.biblio,.g77index,.g77tof")); }
  function ensureId(el, pre) { if (!el.id) el.id = pre + "-" + uid(); return el.id; }
  const pageH = () => { let [w, h] = X.PAGE_MM[D.page.size] || X.PAGE_MM.A4; if (D.page.orient === "landscape") [w, h] = [h, w]; return h / 25.4 * 96; };
  const pageOf = el => Math.max(1, Math.floor((el.getBoundingClientRect().top - pg.getBoundingClientRect().top) / D.zoom / pageH()) + 1
    + $$("hr.pb", pg).filter(b => b.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).length);

  // ---------- annulla/ripeti per le operazioni dei menu (le modifiche alla struttura non passano dal browser)
  const HIST = [], REDO = [];
  function snap(fn) {
    const before = pg.innerHTML; let res;
    try { res = fn(); } finally {
      const after = pg.innerHTML;
      if (before !== after) { HIST.push({ before, after }); if (HIST.length > 100) HIST.shift(); REDO.length = 0; X.setDirty(true); afterChange(); }
    }
    return res;
  }
  function undo() {
    const h = HIST[HIST.length - 1];
    if (h && h.after === pg.innerHTML) { HIST.pop(); REDO.push(h); pg.innerHTML = h.before; X.setDirty(true); afterChange(); return; }
    pg.focus(); X.restoreSel(); document.execCommand("undo"); X.setDirty(true);
  }
  function redo() {
    const h = REDO[REDO.length - 1];
    if (h && h.before === pg.innerHTML) { REDO.pop(); HIST.push(h); pg.innerHTML = h.after; X.setDirty(true); afterChange(); return; }
    pg.focus(); X.restoreSel(); document.execCommand("redo"); X.setDirty(true);
  }
  $$('#view-doc [data-cmd=undo]').forEach(b => b.onmousedown = e => { e.preventDefault(); undo(); });
  $$('#view-doc [data-cmd=redo]').forEach(b => b.onmousedown = e => { e.preventDefault(); redo(); });
  function afterChange() { X.counts(); refreshPanes(); }

  // ---------- stile in linea sulla selezione (anche su più paragrafi)
  function applySpan(css, clearProps) {
    const r = range(); if (!r || r.collapsed) { toast("Seleziona prima il testo"); return false; }
    return snap(() => {
      pg.focus(); document.execCommand("styleWithCSS", false, false); document.execCommand("fontSize", false, "7");
      $$('font[size="7"]', pg).forEach(f => {
        const s = document.createElement("span"); Object.assign(s.style, css); s.innerHTML = f.innerHTML;
        (clearProps || Object.keys(css)).forEach(p => s.querySelectorAll("span").forEach(x => { x.style[p] = ""; if (!x.getAttribute("style")) x.removeAttribute("style"); }));
        f.replaceWith(s);
      });
      return true;
    });
  }

  // =====================================================================  barra dei menu
  const bar = document.createElement("div"); bar.className = "menubar"; bar.id = "dMenu";
  VIEW.insertBefore(bar, VIEW.firstChild);
  let OPEN = null;
  function closeMenus() { $$(".mdrop", document).forEach(d => d.remove()); $$(".menubar > .mtop.open").forEach(b => b.classList.remove("open")); OPEN = null; }
  function itemsHtml(items) {
    return items.map((it, i) => {
      if (it === "-") return '<div class="msep"></div>';
      if (it.grid) return `<div class="mgrid" data-i="${i}">${Array.from({ length: 64 }, (_, k) => `<i data-r="${(k >> 3) + 1}" data-c="${(k & 7) + 1}"></i>`).join("")}</div><div class="mgridl">Tabella</div>`;
      const dis = it.dis && it.dis() ? " dis" : "";
      const chk = it.chk ? (it.chk() ? "✓" : "") : (it.ic || "");
      return `<div class="mi${dis}${it.sub ? " hassub" : ""}" data-i="${i}"><span class="mk">${chk}</span><span class="ml">${esc(typeof it.l === "function" ? it.l() : it.l)}</span>` +
        `<span class="ms">${it.sub ? "›" : esc(it.k || "")}</span></div>`;
    }).join("");
  }
  function openDrop(items, x, y, parent) {
    const d = document.createElement("div"); d.className = "mdrop"; d.innerHTML = itemsHtml(items); d._items = items; d._parent = parent || null;
    document.body.appendChild(d);
    const W = innerWidth, H = innerHeight, rc = d.getBoundingClientRect();
    d.style.left = Math.max(4, Math.min(x, W - rc.width - 6)) + "px";
    d.style.top = Math.max(4, Math.min(y, H - rc.height - 6)) + "px";
    d.addEventListener("mousedown", e => e.preventDefault());
    d.addEventListener("mouseover", e => {
      const mi = e.target.closest(".mi"); if (!mi) return;
      $$(".mi.hot", d).forEach(m => m.classList.remove("hot")); mi.classList.add("hot");
      // chiude i sottomenu di altri rami
      $$(".mdrop").filter(x => x._parent === d && x._from !== mi).forEach(closeTree);
      const it = items[+mi.dataset.i];
      if (it.sub && !$$(".mdrop").some(x => x._from === mi)) {
        const r = mi.getBoundingClientRect(); const sub = openDrop(typeof it.sub === "function" ? it.sub() : it.sub, r.right - 2, r.top - 5, d); sub._from = mi;
        if (sub.getBoundingClientRect().left < r.right - 10) sub.style.left = Math.max(4, r.left - sub.offsetWidth + 2) + "px";
      }
    });
    d.addEventListener("click", e => {
      const g = e.target.closest(".mgrid i"); if (g) { closeMenus(); return quickTable(+g.dataset.r, +g.dataset.c); }
      const mi = e.target.closest(".mi"); if (!mi || mi.classList.contains("dis")) return;
      const it = items[+mi.dataset.i]; if (it.sub) return;
      closeMenus(); if (it.a) setTimeout(() => { try { it.a(); } catch (err) { console.error(err); toast("Errore: " + err.message); } }, 0);
    });
    d.addEventListener("mousemove", e => { const g = e.target.closest(".mgrid i"); if (!g) return; const R = +g.dataset.r, C = +g.dataset.c;
      $$(".mgrid i", d).forEach(i => i.classList.toggle("on", +i.dataset.r <= R && +i.dataset.c <= C)); $(".mgridl", d).textContent = `Tabella ${R} × ${C}`; });
    return d;
  }
  function closeTree(d) { $$(".mdrop").filter(x => x._parent === d).forEach(closeTree); d.remove(); }
  function openTop(btn) {
    closeMenus(); btn.classList.add("open"); OPEN = btn; const r = btn.getBoundingClientRect();
    openDrop(MENUS[+btn.dataset.m].items, r.left, r.bottom + 2);
  }
  document.addEventListener("mousedown", e => { if (!e.target.closest(".mdrop,.menubar")) closeMenus(); });
  window.addEventListener("blur", closeMenus); window.addEventListener("resize", closeMenus);

  function menuKeys(e) {
    const drops = $$(".mdrop"); if (!drops.length) return false;
    const d = drops[drops.length - 1], mis = $$(".mi:not(.dis)", d); let i = mis.indexOf($(".mi.hot", d));
    const hot = j => { mis.forEach(m => m.classList.remove("hot")); if (mis[j]) { mis[j].classList.add("hot"); mis[j].scrollIntoView({ block: "nearest" }); } };
    if (e.key === "Escape") { if (drops.length > 1) d.remove(); else closeMenus(); }
    else if (e.key === "ArrowDown") hot((i + 1) % mis.length);
    else if (e.key === "ArrowUp") hot((i - 1 + mis.length) % mis.length);
    else if (e.key === "ArrowRight") { const m = mis[i]; if (m && m.classList.contains("hassub")) { m.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
        setTimeout(() => { const s = $$(".mdrop").pop(); const f = $(".mi:not(.dis)", s); if (f) f.classList.add("hot"); }, 0); }
      else if (OPEN) { const tops = $$(".menubar .mtop"); openTop(tops[(tops.indexOf(OPEN) + 1) % tops.length]); setTimeout(() => hotFirst(), 0); } }
    else if (e.key === "ArrowLeft") { if (drops.length > 1) d.remove(); else if (OPEN) { const tops = $$(".menubar .mtop"); openTop(tops[(tops.indexOf(OPEN) - 1 + tops.length) % tops.length]); setTimeout(() => hotFirst(), 0); } }
    else if (e.key === "Enter") { const m = mis[i]; if (m) m.click(); }
    else return true;
    e.preventDefault(); e.stopPropagation(); return true;
  }
  function hotFirst() { const d = $$(".mdrop").pop(); const f = d && $(".mi:not(.dis)", d); if (f) f.classList.add("hot"); }

  // =====================================================================  comandi semplici
  const C = (c, v) => () => { X.cmd(c, v); afterChange(); };
  const A = a => () => X.action(a);
  function setStyleBlock(tag, cls) {
    snap(() => {
      X.restoreSel(); pg.focus(); document.execCommand("formatBlock", false, tag);
      const b = block(); if (!b) return;
      b.classList.remove("title", "subtitle", "iquote", "caption"); if (cls) b.classList.add(cls); if (!b.className) b.removeAttribute("class");
    });
  }
  function setLine(v) { snap(() => blocksInSel().forEach(b => b.style.lineHeight = v)); }
  function setAfter(v) { snap(() => blocksInSel().forEach(b => b.style.marginBottom = v)); }
  function setBefore(v) { snap(() => blocksInSel().forEach(b => b.style.marginTop = v)); }
  function changeCase(m) {
    const t = selText(); if (!t) return toast("Seleziona prima il testo");
    const out = m === "up" ? t.toUpperCase() : m === "low" ? t.toLowerCase() : m === "cap" ? t.toLowerCase().replace(/(^|[\s(«"'-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase())
      : m === "tog" ? [...t].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join("")
      : t.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (a, b, c) => b + c.toUpperCase());
    X.restoreSel(); pg.focus(); document.execCommand("insertText", false, out); X.setDirty(true);
  }
  async function clip(kind) {
    X.restoreSel(); pg.focus();
    if (kind !== "paste" && kind !== "plain") { if (!document.execCommand(kind)) toast(kind === "copy" ? "Usa Ctrl+C" : "Usa Ctrl+X"); return; }
    try {
      if (kind === "plain") { const t = await navigator.clipboard.readText(); X.restoreSel(); document.execCommand("insertText", false, t); return; }
      const items = await navigator.clipboard.read();
      for (const it of items) {
        if (it.types.includes("text/html")) { let h = await (await it.getType("text/html")).text(); h = h.replace(/<(script|style|meta|link|title)[^>]*>[\s\S]*?<\/\1>|<(meta|link)[^>]*>/gi, "");
          X.restoreSel(); document.execCommand("insertHTML", false, h); X.setDirty(true); return; }
        const im = it.types.find(t => t.startsWith("image/"));
        if (im) { const b = await it.getType(im); const src = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
          X.insertHTML(`<img src="${src}" style="width:50%">`); return; }
        if (it.types.includes("text/plain")) { const t = await (await it.getType("text/plain")).text(); X.restoreSel(); document.execCommand("insertText", false, t); return; }
      }
    } catch (_) { toast(kind === "plain" ? "Usa Ctrl+Maiusc+V" : "Usa Ctrl+V per incollare"); }
  }
  function selectBlock() { const b = block(); if (!b) return; const r = document.createRange(); r.selectNodeContents(b); setRange(r); }

  // =====================================================================  File
  async function openRecent() {
    let list = []; try { list = await api("/api/recent"); } catch (_) {}
    const docs = (list || []).filter(r => r.kind === "doc").slice(0, 12);
    if (!docs.length) return [{ l: "Nessun documento recente", dis: () => true }];
    return docs.map(r => ({ l: (r.name || r.path.split(/[\\/]/).pop()), a: () => openPath(r.path) }));
  }
  let RECENT_CACHE = [{ l: "Caricamento…", dis: () => true }];
  async function refreshRecent() { RECENT_CACHE = await openRecent(); }
  const tpl = k => () => { const b = $(`[data-tpl="${k}"]`); if (b) b.click(); };
  async function properties() {
    const P = D.props || (D.props = {});
    const t = (pg.innerText || "");
    const v = await modal("Proprietà del documento", `<label class="f">Titolo</label><input type="text" id="prT" value="${esc(D.title || D.name.replace(/\.[^.]+$/, ""))}">
      <label class="f">Autore</label><input type="text" id="prA" value="${esc(P.author || OPT.author)}">
      <label class="f">Oggetto</label><input type="text" id="prS" value="${esc(P.subject || "")}">
      <label class="f">Parole chiave (separate da virgola)</label><input type="text" id="prK" value="${esc(P.keywords || "")}">
      <label class="f">Commenti</label><textarea id="prC" rows="2">${esc(P.comments || "")}</textarea>
      <p class="small muted">File: ${esc(D.path || "non ancora salvato")}<br>${(t.match(/[\p{L}\p{N}’']+/gu) || []).length} parole · ${$$("img", pg).length} immagini · ${$$("table", pg).length} tabelle</p>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "OK", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    D.title = $("#prT").value; Object.assign(P, { author: $("#prA").value, subject: $("#prS").value, keywords: $("#prK").value, comments: $("#prC").value }); X.setDirty(true);
  }
  async function preview() {
    try { const r = await api("/api/html", { kind: "doc", model: X.model() }); showPreview(r.html); }
    catch (e) { toast("Anteprima non disponibile: " + e.message); }
  }
  function showPreview(html) {
    const ov = document.createElement("div"); ov.className = "pvw";
    ov.innerHTML = `<div class="pvbar"><b>Anteprima di stampa</b><span class="muted">${esc(D.name)}</span><span style="flex:1"></span>
      <button class="btn" data-p="print">🖨 Stampa…</button><button class="btn" data-p="pdf">PDF…</button><button class="btn primary" data-p="close">Chiudi (Esc)</button></div><iframe></iframe>`;
    document.body.appendChild(ov);
    const fr = $("iframe", ov); fr.srcdoc = html.replace("</head>", "<style>@media screen{html{background:#525659}body{background:#fff;width:fit-content;max-width:900px;margin:20px auto;padding:20mm;box-shadow:0 4px 20px #0008}}</style></head>");
    const close = () => { ov.remove(); document.removeEventListener("keydown", k, true); };
    const k = e => { if (e.key === "Escape") { e.preventDefault(); close(); } };
    document.addEventListener("keydown", k, true);
    ov.onclick = e => { const b = e.target.closest("[data-p]"); if (!b) return; const p = b.dataset.p; close(); if (p === "print") X.action("print"); if (p === "pdf") X.action("pdf"); };
  }
  async function closeDoc() { await X.newDoc(); }

  // =====================================================================  Trova e sostituisci (pannello)
  const fb = document.createElement("div"); fb.className = "findbar hidden";
  fb.innerHTML = `<input id="fF" placeholder="Trova" spellcheck="false"><span id="fN" class="muted">0</span>
    <button class="ib" id="fP" title="Precedente (Maiusc+Invio)">▲</button><button class="ib" id="fX" title="Successivo (Invio)">▼</button>
    <label title="Maiuscole/minuscole"><input type="checkbox" id="fC">Aa</label><label title="Solo parole intere"><input type="checkbox" id="fW">Parola</label>
    <label title="Espressione regolare"><input type="checkbox" id="fR">.*</label>
    <input id="fS" placeholder="Sostituisci con" spellcheck="false"><button class="btn" id="fS1">Sostituisci</button><button class="btn" id="fSA">Sostituisci tutto</button>
    <button class="ib" id="fZ" title="Chiudi (Esc)">✕</button>`;
  $(".tbar", VIEW).after(fb);
  let MATCHES = [], MI = -1;
  function textMap() {
    const w = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode.closest("[contenteditable=false],del.trk") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const map = []; let str = "", lastBlk = null;
    while (w.nextNode()) { const n = w.currentNode; const b = n.parentNode.closest("p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,pre,div") || pg;
      if (lastBlk && b !== lastBlk) str += "\n"; lastBlk = b; map.push({ n, s: str.length }); str += n.data; }
    return { map, str };
  }
  function posToRange(map, a, b) {
    const at = (p, end) => {
      for (let i = 0; i < map.length; i++) { const s0 = map[i].s, e0 = s0 + map[i].n.data.length;
        if (end ? (p > s0 && p <= e0) : (p >= s0 && p < e0)) return [map[i].n, p - s0]; }
      const L = map[map.length - 1]; return [L.n, L.n.data.length];
    };
    const [sn, so] = at(a, false), [en, eo] = at(b, true); const r = document.createRange(); r.setStart(sn, so); r.setEnd(en, eo); return r;
  }
  function buildRe() {
    const f = $("#fF").value; if (!f) return null; let src = $("#fR").checked ? f : f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if ($("#fW").checked) src = `(?<![\\p{L}\\p{N}_])(?:${src})(?![\\p{L}\\p{N}_])`;
    try { return new RegExp(src, "gu" + ($("#fC").checked ? "" : "i")); } catch (_) { $("#fN").textContent = "espressione non valida"; return null; }
  }
  function doFind(keep) {
    MATCHES = []; const re = buildRe(); if (CSS.highlights) { CSS.highlights.delete("g77find"); CSS.highlights.delete("g77cur"); }
    if (!re) { $("#fN").textContent = $("#fF").value ? $("#fN").textContent : "0"; return; }
    const { map, str } = textMap(); if (!map.length) return;
    let m; while ((m = re.exec(str))) { if (!m[0].length) { re.lastIndex++; continue; } MATCHES.push(posToRange(map, m.index, m.index + m[0].length)); if (MATCHES.length > 5000) break; }
    if (CSS.highlights && MATCHES.length) CSS.highlights.set("g77find", new Highlight(...MATCHES));
    if (!keep) MI = MATCHES.length ? 0 : -1; else MI = Math.min(MI, MATCHES.length - 1);
    showCur();
  }
  function showCur() {
    $("#fN").textContent = MATCHES.length ? `${MI + 1} di ${MATCHES.length}` : ($("#fF").value ? "nessun risultato" : "0");
    if (CSS.highlights) CSS.highlights.delete("g77cur");
    const r = MATCHES[MI]; if (!r) return;
    if (CSS.highlights) CSS.highlights.set("g77cur", new Highlight(r));
    const el = r.startContainer.parentNode; el.scrollIntoView({ block: "center", behavior: "smooth" });
    X.savedRange = r.cloneRange();
  }
  function step(d) { if (!MATCHES.length) doFind(); if (!MATCHES.length) return; MI = (MI + d + MATCHES.length) % MATCHES.length; showCur(); }
  function replaceOne() {
    const r = MATCHES[MI]; if (!r) return step(1);
    setRange(r); pg.focus(); const rep = $("#fR").checked ? r.toString().replace(buildRe(), $("#fS").value) : $("#fS").value;
    document.execCommand("insertText", false, rep); X.setDirty(true); doFind(true); showCur();
  }
  function replaceAll() {
    const re = buildRe(); if (!re) return; doFind(); const n = MATCHES.length; if (!n) return toast("Nessun risultato");
    snap(() => { for (let i = MATCHES.length - 1; i >= 0; i--) { const r = MATCHES[i]; const t = r.toString();
      const rep = $("#fR").checked ? t.replace(new RegExp(re.source, re.flags.replace("g", "")), $("#fS").value) : $("#fS").value;
      r.deleteContents(); if (rep) r.insertNode(document.createTextNode(rep)); } pg.normalize(); });
    doFind(); toast(`Sostituite ${n} occorrenze`);
  }
  function openFind(rep) {
    fb.classList.remove("hidden"); fb.classList.toggle("rep", !!rep);
    const t = selText(); if (t && t.length < 120 && !t.includes("\n")) $("#fF").value = t;
    $("#fF").focus(); $("#fF").select(); doFind();
  }
  function closeFind() { fb.classList.add("hidden"); if (CSS.highlights) { CSS.highlights.delete("g77find"); CSS.highlights.delete("g77cur"); }
    const r = MATCHES[MI]; if (r) { try { setRange(r); } catch (_) {} } pg.focus(); }
  $("#fF").addEventListener("input", () => doFind());
  ["#fC", "#fW", "#fR"].forEach(i => $(i).addEventListener("change", () => doFind()));
  $("#fX").onclick = () => step(1); $("#fP").onclick = () => step(-1); $("#fZ").onclick = closeFind;
  $("#fS1").onclick = () => { fb.classList.add("rep"); replaceOne(); }; $("#fSA").onclick = () => { fb.classList.add("rep"); replaceAll(); };
  fb.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeFind(); }
    else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (e.target.id === "fS") replaceOne(); else step(e.shiftKey ? -1 : 1); }
  });
  async function goTo() {
    const hs = headings(), bms = $$("a.bm", pg);
    const v = await modal("Vai a", `<label class="f">Pagina</label><input type="number" id="gP" min="1" value="1">
      ${hs.length ? `<label class="f">oppure titolo</label><select id="gH"><option value="">—</option>${hs.map((h, i) => `<option value="${i}">${" ".repeat(+h.tagName[1] - 1)}${esc(h.textContent.slice(0, 70))}</option>`).join("")}</select>` : ""}
      ${bms.length ? `<label class="f">oppure segnalibro</label><select id="gB"><option value="">—</option>${bms.map((b, i) => `<option value="${i}">${esc(b.dataset.name || b.id)}</option>`).join("")}</select>` : ""}`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Vai", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    const h = $("#gH") && $("#gH").value, b = $("#gB") && $("#gB").value;
    if (h) return jump(hs[+h]); if (b) return jump(bms[+b]);
    const p = Math.max(1, +$("#gP").value || 1); $("#docArea").scrollTo({ top: pg.offsetTop + (p - 1) * pageH() * D.zoom - 10, behavior: "smooth" });
  }
  function jump(el) { if (!el) return; el.scrollIntoView({ block: "start", behavior: "smooth" }); const r = document.createRange(); r.selectNodeContents(el); r.collapse(true); setRange(r);
    el.classList.add("g77tmp", "flash"); setTimeout(() => { el.classList.remove("flash", "g77tmp"); if (!el.className) el.removeAttribute("class"); }, 1300); }

  // =====================================================================  Visualizza
  const main = document.createElement("div"); main.className = "dmain"; const area = $("#docArea");
  area.parentNode.insertBefore(main, area);
  const navP = document.createElement("div"); navP.className = "dpane nav hidden"; navP.innerHTML = `<div class="ph">Struttura<button class="ib" data-close>✕</button></div><div class="pb" id="navList"></div>`;
  const cmtP = document.createElement("div"); cmtP.className = "dpane cmts hidden"; cmtP.innerHTML = `<div class="ph">Commenti e revisioni<button class="ib" data-close>✕</button></div><div class="pb" id="cmtList"></div>`;
  main.append(navP, area, cmtP);
  navP.querySelector("[data-close]").onclick = () => toggleNav(false); cmtP.querySelector("[data-close]").onclick = () => toggleCmts(false);
  const ruler = document.createElement("div"); ruler.className = "ruler"; ruler.innerHTML = "<canvas></canvas>"; area.insertBefore(ruler, pg);
  function drawRuler() {
    if (!OPT.ruler || VIEW.classList.contains("weblayout")) { ruler.style.display = "none"; return; } ruler.style.display = "";
    const cv = $("canvas", ruler), wpx = pg.offsetWidth * D.zoom, dpr = devicePixelRatio || 1;
    cv.width = wpx * dpr; cv.height = 22 * dpr; cv.style.width = wpx + "px"; cv.style.height = "22px";
    const g = cv.getContext("2d"); g.scale(dpr, dpr); const cm = 96 / 2.54 * D.zoom, m = D.page.margin / 10 * cm;
    g.fillStyle = "#d9d9de"; g.fillRect(0, 0, wpx, 22); g.fillStyle = "#fff"; g.fillRect(m, 0, wpx - 2 * m, 22);
    g.fillStyle = "#555"; g.strokeStyle = "#777"; g.font = "9px Segoe UI, Arial"; g.textAlign = "center";
    for (let i = 0, x = m; x <= wpx - m + 1; i++, x = m + i * cm / 2) { g.beginPath(); const big = i % 2 === 0; g.moveTo(x, big ? 14 : 17); g.lineTo(x, 22); g.stroke(); if (big && i) g.fillText(i / 2, x, 11); }
    const b = passiveBlock(); if (b && pg.contains(b)) { const cs = getComputedStyle(b); const li = (parseFloat(cs.marginLeft) || 0) * D.zoom, ti = (parseFloat(cs.textIndent) || 0) * D.zoom;
      g.fillStyle = "#0a84ff"; tri(g, m + li + ti, 0, true); tri(g, m + li, 22, false); }
  }
  function tri(g, x, y, down) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.lineTo(x, down ? y + 6 : y - 6); g.closePath(); g.fill(); }
  const pgObs = new ResizeObserver(() => drawRuler()); pgObs.observe(pg);
  document.addEventListener("selectionchange", () => { if (CURVIEW === "doc") { clearTimeout(drawRuler.t); drawRuler.t = setTimeout(drawRuler, 80); } });

  function refreshNav() {
    if (navP.classList.contains("hidden")) return;
    const hs = headings();
    $("#navList").innerHTML = hs.length ? hs.map((h, i) => `<div class="nv l${h.tagName[1]}" data-i="${i}">${esc(h.textContent || "(titolo vuoto)")}</div>`).join("")
      : `<p class="muted small">Usa gli stili Titolo 1, 2, 3 per vedere qui la struttura del documento.</p>`;
    $("#navList")._hs = hs;
  }
  $("#navList").onclick = e => { const n = e.target.closest(".nv"); if (n) jump($("#navList")._hs[+n.dataset.i]); };
  function toggleNav(v) { OPT.nav = v === undefined ? !OPT.nav : v; saveOpt(); navP.classList.toggle("hidden", !OPT.nav); refreshNav(); }
  function toggleCmts(v) { const on = v === undefined ? cmtP.classList.contains("hidden") : v; cmtP.classList.toggle("hidden", !on); refreshCmts(); }
  function refreshPanes() { clearTimeout(refreshPanes.t); refreshPanes.t = setTimeout(() => { refreshNav(); refreshCmts(); drawRuler(); }, 250); }
  pg.addEventListener("input", refreshPanes);
  function toggleMarks(v) { OPT.marks = v === undefined ? !OPT.marks : v; saveOpt(); pg.classList.toggle("showmarks", OPT.marks); }
  function toggleRuler() { OPT.ruler = !OPT.ruler; saveOpt(); drawRuler(); }
  function toggleToolbar() { OPT.toolbar = !OPT.toolbar; saveOpt(); $(".tbar", VIEW).classList.toggle("hidden", !OPT.toolbar); }
  function setLayout(m) { VIEW.classList.toggle("weblayout", m === "web"); drawRuler(); }
  function reading(on) {
    VIEW.classList.toggle("reading", on); pg.contentEditable = on || LOCK.on ? "false" : "true";
    if (on) { toast("Modalità lettura — Esc per tornare a modificare"); const k = e => { if (e.key === "Escape") { reading(false); document.removeEventListener("keydown", k, true); } }; document.addEventListener("keydown", k, true); }
  }
  function focusMode() {
    const on = !document.body.classList.contains("focusmode"); document.body.classList.toggle("focusmode", on);
    if (on) { document.documentElement.requestFullscreen?.().catch(() => {}); toast("Schermo intero — F11 o Esc per uscire"); }
    else if (document.fullscreenElement) document.exitFullscreen();
  }
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) document.body.classList.remove("focusmode"); });
  function zoom(z) { D.zoom = z / 100; $("#dZoom").value = z; $("#dZoomV").textContent = z + "%"; X.applyPage(); drawRuler(); }
  function zoomFit(kind) { const aw = area.clientWidth - 40; let z = kind === "page" ? Math.min(aw / pg.offsetWidth, (area.clientHeight - 40) / pageH()) : aw / pg.offsetWidth;
    zoom(Math.max(30, Math.min(300, Math.round(z * 100)))); }
  $("#dZoom").addEventListener("input", drawRuler);

  // =====================================================================  Inserisci
  function quickTable(R, Cn) { let h = "<table>"; for (let r = 0; r < R; r++) { h += "<tr>"; for (let c = 0; c < Cn; c++) h += r === 0 ? "<th><br></th>" : "<td><br></td>"; h += "</tr>"; } X.insertHTML(h + "</table><p><br></p>"); }
  function dateIns(fmt) {
    const d = new Date(), p = n => String(n).padStart(2, "0");
    const f = { long: `${d.getDate()} ${ITA_MONTHS[d.getMonth()]} ${d.getFullYear()}`, short: `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`,
      full: d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }), time: `${p(d.getHours())}:${p(d.getMinutes())}`,
      dt: `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`, iso: d.toISOString().slice(0, 10) }[fmt];
    X.insertHTML(esc(f));
  }
  async function bookmark() {
    const name = await promptBox("Segnalibro", "Nome del segnalibro (es. capitolo2)", ""); if (!name) return;
    const a = document.createElement("a"); a.className = "bm"; a.id = "bm-" + name.trim().replace(/[^\p{L}\p{N}_-]+/gu, "_"); a.dataset.name = name.trim(); a.textContent = "​";
    snap(() => insertNode(a)); toast("Segnalibro «" + name + "» inserito");
  }
  async function crossRef() {
    const hs = headings(), bms = $$("a.bm", pg), caps = $$("p.caption", pg);
    const opts = [...hs.map(h => ["Titolo", h]), ...bms.map(b => ["Segnalibro", b]), ...caps.map(c => ["Didascalia", c])];
    if (!opts.length) return alertBox("Riferimento incrociato", "Nel documento non ci sono titoli, segnalibri o didascalie a cui fare riferimento.");
    const v = await modal("Riferimento incrociato", `<label class="f">Fai riferimento a</label><select id="xrT" size="10" style="height:auto">${opts.map((o, i) =>
      `<option value="${i}" ${i ? "" : "selected"}>${o[0]}: ${esc((o[1].dataset.name || o[1].textContent).slice(0, 80))}</option>`).join("")}</select>
      <label class="f">Inserisci</label><select id="xrW"><option value="t">Testo (titolo o didascalia)</option><option value="p">Numero di pagina</option><option value="n">Etichetta e numero (es. Figura 2)</option></select>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Inserisci", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    const [, el] = opts[+$("#xrT").value]; const id = ensureId(el, "ref"); const w = $("#xrW").value;
    let txt = el.dataset.name || el.textContent.trim(); if (w === "p") txt = "pag. " + pageOf(el); if (w === "n") txt = (txt.match(/^(\S+\s+\d+)/) || [, txt])[1];
    X.insertHTML(`<a href="#${id}" class="xref">${esc(txt)}</a>&nbsp;`);
  }
  // ---------- note
  async function footnote(kind) {
    const t = await promptBox(kind === "end" ? "Nota di chiusura" : "Nota a piè di pagina", "Testo della nota", ""); if (t === null) return;
    const id = uid();
    snap(() => {
      const s = document.createElement("sup"); s.className = "fnref"; s.dataset.fn = id; s.innerHTML = `<a href="#fn-${id}">0</a>`; insertNode(s);
      let box = $(".footnotes", pg); if (!box) { box = document.createElement("div"); box.className = "footnotes"; box.innerHTML = `<hr><p class="fnh"><b>Note</b></p><ol></ol>`; pg.appendChild(box); }
      const li = document.createElement("li"); li.id = "fn-" + id; li.textContent = t || "…"; $("ol", box).appendChild(li);
      renumberNotes();
    });
  }
  function renumberNotes() {
    const refs = $$("sup.fnref", pg), box = $(".footnotes", pg); if (!box) return;
    const ol = $("ol", box), byId = {}; $$("li", ol).forEach(li => byId[li.id.replace(/^fn-/, "")] = li);
    refs.forEach((r, i) => { $("a", r) ? $("a", r).textContent = i + 1 : r.textContent = i + 1; const li = byId[r.dataset.fn]; if (li) { ol.appendChild(li); delete byId[r.dataset.fn]; } });
    Object.values(byId).forEach(li => li.remove());
    if (!refs.length) box.remove();
  }
  // ---------- commenti
  async function addComment() {
    const r = range(); if (!r || r.collapsed) return toast("Seleziona il testo da commentare");
    const t = await promptBox("Nuovo commento", "Commento", ""); if (!t) return;
    X.restoreSel(); const rr = range();
    const ok = snap(() => {
      const s = document.createElement("span"); s.className = "cmt"; s.dataset.c = t; s.dataset.a = OPT.author; s.dataset.t = nowStr(); s.title = `${OPT.author}: ${t}`;
      try { rr.surroundContents(s); return true; } catch (_) {
        const sb = (rr.startContainer.nodeType === 3 ? rr.startContainer.parentNode : rr.startContainer).closest("p,li,h1,h2,h3,h4,td,th,blockquote");
        const eb = (rr.endContainer.nodeType === 3 ? rr.endContainer.parentNode : rr.endContainer).closest("p,li,h1,h2,h3,h4,td,th,blockquote");
        if (sb !== eb) return false; s.appendChild(rr.extractContents()); rr.insertNode(s); return true;
      }
    });
    if (!ok) return toast("Seleziona il testo all'interno di un solo paragrafo");
    toggleCmts(true);
  }
  function refreshCmts() {
    if (cmtP.classList.contains("hidden")) return;
    const cs = $$("span.cmt", pg), tr = $$("ins.trk,del.trk", pg);
    $("#cmtList").innerHTML = (cs.length ? cs.map((c, i) => `<div class="cm" data-i="${i}"><div class="ca"><b>${esc(c.dataset.a || "")}</b><span>${esc(c.dataset.t || "")}</span></div>
      <div class="cq">«${esc(c.textContent.slice(0, 60))}»</div><div class="ct">${esc(c.dataset.c || "")}</div>
      <div class="cb"><button class="chip" data-e="${i}">Modifica</button><button class="chip" data-d="${i}">Elimina</button></div></div>`).join("") : `<p class="muted small">Nessun commento. Seleziona del testo e usa Revisione › Nuovo commento.</p>`)
      + (tr.length ? `<div class="trh">Revisioni: ${tr.length}</div>` + tr.slice(0, 200).map((t, i) => `<div class="tr ${t.tagName.toLowerCase()}" data-t="${i}"><b>${t.tagName === "INS" ? "Inserito" : "Eliminato"}</b> «${esc(t.textContent.slice(0, 50))}»
        <span class="muted small">${esc(t.dataset.a || "")} ${esc(t.dataset.t || "")}</span><span class="cb"><button class="chip" data-ok="${i}">✓</button><button class="chip" data-no="${i}">✕</button></span></div>`).join("") : "");
    $("#cmtList")._c = cs; $("#cmtList")._t = tr;
  }
  $("#cmtList").addEventListener("click", async e => {
    const L = $("#cmtList"), b = e.target.closest("button");
    if (b && b.dataset.d !== undefined) { const c = L._c[+b.dataset.d]; snap(() => c.replaceWith(...c.childNodes)); return; }
    if (b && b.dataset.e !== undefined) { const c = L._c[+b.dataset.e]; const t = await promptBox("Modifica commento", "Commento", c.dataset.c); if (t !== null) snap(() => { c.dataset.c = t; c.title = (c.dataset.a || "") + ": " + t; }); return; }
    if (b && b.dataset.ok !== undefined) { snap(() => acceptEl(L._t[+b.dataset.ok], true)); return; }
    if (b && b.dataset.no !== undefined) { snap(() => acceptEl(L._t[+b.dataset.no], false)); return; }
    const cm = e.target.closest(".cm"); if (cm) { const c = L._c[+cm.dataset.i]; jump(c); const r = document.createRange(); r.selectNodeContents(c); setRange(r); }
    const t = e.target.closest(".tr"); if (t) jump(L._t[+t.dataset.t]);
  });
  function delCommentHere() { const n = node(); const c = n && n.closest("span.cmt"); if (!c) return toast("Metti il cursore su un testo commentato"); snap(() => c.replaceWith(...c.childNodes)); }
  function delAllComments() { const cs = $$("span.cmt", pg); if (!cs.length) return toast("Nessun commento"); snap(() => cs.forEach(c => c.replaceWith(...c.childNodes))); toast(`Eliminati ${cs.length} commenti`); }

  // =====================================================================  Revisioni (traccia modifiche)
  let TRACK = false;
  function setTrack(v) { TRACK = v === undefined ? !TRACK : v; VIEW.classList.toggle("tracking", TRACK); $("#dTrk").classList.toggle("hidden", !TRACK); toast(TRACK ? "Revisioni attive: le modifiche vengono registrate" : "Revisioni disattivate"); }
  const trkBadge = document.createElement("span"); trkBadge.id = "dTrk"; trkBadge.className = "trkbadge hidden"; trkBadge.textContent = "● REVISIONI";
  $(".statusbar", VIEW).insertBefore(trkBadge, $("#dCount"));
  function mkTrk(tag) { const e = document.createElement(tag); e.className = "trk"; e.dataset.a = OPT.author; e.dataset.t = nowStr(); e.title = (tag === "ins" ? "Inserito da " : "Eliminato da ") + OPT.author + " · " + e.dataset.t; return e; }
  function textNodesIn(r) {
    const root = r.commonAncestorContainer.nodeType === 3 ? r.commonAncestorContainer.parentNode : r.commonAncestorContainer;
    if (r.commonAncestorContainer.nodeType === 3) return [r.commonAncestorContainer];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const out = []; while (w.nextNode()) if (r.intersectsNode(w.currentNode)) out.push(w.currentNode); return out;
  }
  function markDeleted(r) {
    const nodes = textNodesIn(r); let start = null, end = null;
    const at = (n, o) => { const x = document.createRange(); x.setStart(n, o); x.collapse(true); return x; };
    const before = el => { const x = document.createRange(); x.setStartBefore(el); x.collapse(true); return x; };
    const after = el => { const x = document.createRange(); x.setStartAfter(el); x.collapse(true); return x; };
    for (let n of nodes) {
      if (n.parentNode.closest("[contenteditable=false]")) continue;
      let a = n === r.startContainer ? r.startOffset : 0, b = n === r.endContainer ? r.endOffset : n.data.length; if (b <= a) continue;
      const ins = n.parentNode.closest("ins.trk");
      if (ins) { n.deleteData(a, b - a); let p;
        if (!ins.textContent) { p = before(ins); const keep = p.cloneRange(); ins.remove(); p = keep; } else p = at(n, a);
        start = start || p; end = p.cloneRange(); continue; }
      const od = n.parentNode.closest("del.trk");
      if (od) { start = start || before(od); end = after(od); continue; }
      if (b < n.data.length) n.splitText(b); if (a > 0) n = n.splitText(a);
      const prev = n.previousSibling, nxt = n.nextSibling; let d;
      if (prev && prev.nodeName === "DEL" && prev.classList.contains("trk")) { prev.appendChild(n); d = prev; }
      else { d = mkTrk("del"); n.parentNode.insertBefore(d, n); d.appendChild(n); }
      if (nxt && nxt.nodeName === "DEL" && nxt.classList.contains("trk") && nxt !== d) { while (nxt.firstChild) d.appendChild(nxt.firstChild); nxt.remove(); }
      start = start || before(d); end = after(d);
    }
    return { start, end };
  }
  pg.addEventListener("beforeinput", e => {
    if (!TRACK) return;
    const t = e.inputType, s = sel(); if (!s.rangeCount) return;
    if (t === "insertText" || t === "insertReplacementText" || t === "insertFromPaste" || t === "insertFromDrop") {
      let data = e.data; if (data == null && e.dataTransfer) data = e.dataTransfer.getData("text/plain"); if (!data) return;
      e.preventDefault(); let r = s.getRangeAt(0);
      if (!r.collapsed) { const m = markDeleted(r); if (m.end) r = m.end; else r.collapse(false); }
      let n = r.startContainer, o = r.startOffset;
      const inDel = (n.nodeType === 3 ? n.parentNode : n).closest("del.trk"); if (inDel) { r = document.createRange(); r.setStartAfter(inDel); r.collapse(true); n = r.startContainer; o = r.startOffset; }
      const insP = (n.nodeType === 3 ? n.parentNode : n).closest("ins.trk");
      if (insP && n.nodeType === 3 && insP.dataset.a === OPT.author) { n.insertData(o, data); r = document.createRange(); r.setStart(n, o + data.length); }
      else { const ins = mkTrk("ins"); ins.textContent = data; r.insertNode(ins); r = document.createRange(); r.setStart(ins.firstChild, data.length); }
      r.collapse(true); setRange(r); X.setDirty(true); refreshPanes(); return;
    }
    if (t.startsWith("delete")) {
      if (t === "deleteByCut" || t === "deleteByDrag") return;
      e.preventDefault(); let r = s.getRangeAt(0).cloneRange(); const back = /Backward/.test(t);
      if (r.collapsed) { s.modify("extend", back ? "backward" : "forward", /Word/.test(t) ? "word" : /Line|Soft|Hard/.test(t) ? "lineboundary" : "character"); r = s.getRangeAt(0).cloneRange(); }
      if (r.collapsed) return;
      const txt = r.toString(); if (!txt.replace(/​/g, "")) { // solo un a capo: unisci i paragrafi normalmente
        document.execCommand("delete"); return; }
      const m = markDeleted(r); const nr = (back ? m.start : m.end) || r; nr.collapse(true); setRange(nr); X.setDirty(true); refreshPanes();
    }
  });
  function acceptEl(el, yes) {
    if (!el || !el.parentNode) return;
    if ((el.tagName === "INS") === yes) el.replaceWith(...el.childNodes); else el.remove();
  }
  function acceptAll(yes) { const els = $$("ins.trk,del.trk", pg); if (!els.length) return toast("Nessuna revisione nel documento"); snap(() => els.forEach(e => acceptEl(e, yes)));
    toast((yes ? "Accettate " : "Rifiutate ") + els.length + " revisioni"); }
  function acceptSel(yes) { const r = range(); if (!r) return; const els = $$("ins.trk,del.trk", pg).filter(e => r.intersectsNode(e) || e.contains(r.startContainer));
    if (!els.length) return toast("Nessuna revisione nella selezione"); snap(() => els.forEach(e => acceptEl(e, yes))); }
  function nextChange() { const els = $$("ins.trk,del.trk,span.cmt", pg); if (!els.length) return toast("Nessuna revisione o commento"); const r = range();
    const nx = els.find(e => !r || (r.endContainer.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING && !e.contains(r.endContainer))) || els[0]; jump(nx);
    const rr = document.createRange(); rr.selectNodeContents(nx); setRange(rr); }

  // ---------- confronta documenti
  async function compareDocs() {
    const p = await api("/api/pick", { kind: "doc", title: "Scegli la versione revisionata da confrontare" }); if (!p.paths || !p.paths[0]) return;
    busy(true, "Confronto i documenti…");
    try {
      const r = await api("/api/load", { path: p.paths[0] }); if (!r.ok || r.kind !== "doc") throw new Error(r.msg || "Non è un documento di testo");
      const tmp = document.createElement("div"); tmp.innerHTML = r.model.html || "";
      const paras = el => $$("p,h1,h2,h3,h4,h5,h6,li,td,th,blockquote,pre", el).filter(b => !b.querySelector("p,li,td")).map(b => ({ tag: /^H\d$/.test(b.tagName) ? b.tagName.toLowerCase() : "p", t: b.textContent.replace(/\s+/g, " ").trim() })).filter(x => x.t);
      const A0 = paras(pg), B0 = paras(tmp);
      const ops = lcs(A0.map(x => x.t), B0.map(x => x.t)); let html = "", ndel = 0, nins = 0; const stamp = `data-a="${esc(OPT.author)}" data-t="${esc(nowStr())}"`;
      for (let i = 0; i < ops.length; i++) {
        const o = ops[i];
        if (o[0] === "=") { html += `<${B0[o[2]].tag}>${esc(B0[o[2]].t)}</${B0[o[2]].tag}>`; continue; }
        if (o[0] === "-" && ops[i + 1] && ops[i + 1][0] === "+") { // paragrafo modificato: confronto per parole
          const a = A0[o[1]].t.split(/(\s+)/), b = B0[ops[i + 1][2]].t.split(/(\s+)/); const w = lcs(a, b); let s = "";
          for (const x of w) { if (x[0] === "=") s += esc(b[x[2]]); else if (x[0] === "-") { s += `<del class="trk" ${stamp}>${esc(a[x[1]])}</del>`; ndel++; } else { s += `<ins class="trk" ${stamp}>${esc(b[x[2]])}</ins>`; nins++; } }
          html += `<${B0[ops[i + 1][2]].tag}>${s.replace(/<\/del><del class="trk"[^>]*>|<\/ins><ins class="trk"[^>]*>/g, "")}</${B0[ops[i + 1][2]].tag}>`; i++; continue;
        }
        if (o[0] === "-") { html += `<p><del class="trk" ${stamp}>${esc(A0[o[1]].t)}</del></p>`; ndel++; }
        else { html += `<${B0[o[2]].tag}><ins class="trk" ${stamp}>${esc(B0[o[2]].t)}</ins></${B0[o[2]].tag}>`; nins++; }
      }
      busy(false);
      await X.newDoc({ html: html || "<p><br></p>", page: clone(D.page) }, "Confronto " + D.name.replace(/\.[^.]+$/, "") + " - " + r.name.replace(/\.[^.]+$/, ""));
      toggleCmts(true); toast(`Confronto pronto: ${nins} inserimenti, ${ndel} eliminazioni`);
    } catch (e) { busy(false); alertBox("Confronto non riuscito", esc(e.message)); }
  }
  function lcs(a, b) {
    const n = a.length, m = b.length;
    if (n * m > 4e6) return [...a.map((_, i) => ["-", i]), ...b.map((_, j) => ["+", 0, j])];
    const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { out.push(["=", i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(["-", i++]); else out.push(["+", i, j++]); }
    while (i < n) out.push(["-", i++]); while (j < m) out.push(["+", i, j++]); return out;
  }

  // ---------- protezione
  const LOCK = { on: false, pw: "" };
  async function protect() {
    if (LOCK.on) {
      if (LOCK.pw) { const p = await modal("Rimuovi protezione", `<label class="f">Password</label><input type="password" id="lkP" style="width:100%">`, [{ label: "Annulla", value: null, cancel: true }, { label: "Sblocca", value: "ok", kind: "primary" }]);
        if (p !== "ok") return; if ($("#lkP").value !== LOCK.pw) return alertBox("Password errata", "Il documento resta protetto."); }
      LOCK.on = false; LOCK.pw = ""; pg.contentEditable = "true"; VIEW.classList.remove("locked"); return toast("Protezione rimossa");
    }
    const v = await modal("Proteggi documento", `<p>Il documento diventa di sola lettura in G77 Office finché non togli la protezione.</p>
      <label class="f">Password (facoltativa)</label><input type="password" id="lkP" style="width:100%"><p class="small muted">La protezione vale per questa sessione: per un file protetto da password usa l'esportazione PDF di G77 PDF.</p>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Proteggi", value: "ok", kind: "primary" }]);
    if (v !== "ok") return; LOCK.on = true; LOCK.pw = $("#lkP").value; pg.contentEditable = "false"; VIEW.classList.add("locked"); toast("Documento protetto (sola lettura)");
  }

  // ---------- conteggio e leggibilità
  function stats() {
    const t = pg.innerText || "", words = (t.match(/[\p{L}\p{N}’']+/gu) || []), letters = (t.match(/\p{L}/gu) || []).length;
    const sentences = Math.max(1, (t.match(/[.!?…]+(\s|$)/g) || []).length), paras = $$("p,h1,h2,h3,h4,li", pg).filter(p => p.textContent.trim()).length;
    const W = Math.max(1, words.length), gulp = Math.round(89 + (300 * sentences - 10 * letters) / W);
    return { t, words: words.length, chars: t.replace(/\n/g, "").length, nospace: t.replace(/\s/g, "").length, sentences, paras, gulp: Math.max(0, Math.min(100, gulp)),
      pages: Math.max(1, Math.ceil(pg.scrollHeight / pageH()) + $$("hr.pb", pg).length), min: Math.max(1, Math.round(words.length / 200)) };
  }
  function wordCount() {
    const r = range(), s = stats(), st = r && !r.collapsed ? r.toString() : "";
    alertBox("Conteggio parole", `<table class="stt"><tr><td>Pagine (circa)</td><td>${s.pages}</td></tr><tr><td>Parole</td><td>${s.words}</td></tr>
      <tr><td>Caratteri (spazi esclusi)</td><td>${s.nospace}</td></tr><tr><td>Caratteri (spazi inclusi)</td><td>${s.chars}</td></tr>
      <tr><td>Paragrafi</td><td>${s.paras}</td></tr><tr><td>Frasi</td><td>${s.sentences}</td></tr><tr><td>Tempo di lettura</td><td>${s.min} min</td></tr>
      ${st ? `<tr><td><b>Nella selezione</b></td><td>${(st.match(/[\p{L}\p{N}’']+/gu) || []).length} parole · ${st.replace(/\s/g, "").length} caratteri</td></tr>` : ""}</table>`);
  }
  function readability() {
    const s = stats(); const g = s.gulp;
    const lvl = g >= 80 ? "facile per chi ha la licenza elementare" : g >= 60 ? "facile per chi ha la licenza media" : g >= 40 ? "facile per chi ha un diploma superiore" : "difficile, adatto a lettori esperti";
    alertBox("Leggibilità (indice Gulpease)", `<p style="font-size:34px;margin:4px 0"><b>${g}</b><span class="muted" style="font-size:14px"> / 100</span></p>
      <p>Il testo risulta <b>${lvl}</b>.</p><p class="small muted">L'indice Gulpease è la misura standard di leggibilità per l'italiano: più è alto, più il testo è semplice.
      Frasi medie: ${Math.round(s.words / s.sentences)} parole. Per migliorarlo usa frasi più corte e parole più semplici.</p>`);
  }
  // ---------- lettura ad alta voce
  function speak() {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return toast("Lettura interrotta"); }
    const t = selText() || pg.innerText; if (!t.trim()) return;
    const u = new SpeechSynthesisUtterance(t); u.lang = pg.lang || "it-IT";
    const vs = speechSynthesis.getVoices().filter(v => v.lang.replace("_", "-").startsWith((pg.lang || "it").slice(0, 2)));
    const male = vs.find(v => /diego|cosimo|giuseppe|luca|male|uomo/i.test(v.name)); if (male || vs[0]) u.voice = male || vs[0];
    speechSynthesis.speak(u); toast("Lettura in corso — ripeti il comando per fermarla");
  }
  function setLang(l) { pg.lang = l; OPT.lang = l; saveOpt(); refreshSpell(); toast("Lingua del documento: " + l); }
  function refreshSpell() { pg.spellcheck = OPT.spell; X.restoreSel(); pg.blur(); pg.focus(); X.restoreSel(); }

  // =====================================================================  Formato: carattere, paragrafo, bordi
  async function fontDialog() {
    const n = node(); const cs = n ? getComputedStyle(n) : getComputedStyle(pg);
    const fam = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim(), size = Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2;
    const bold = document.queryCommandState("bold"), ital = document.queryCommandState("italic");
    const v = await modal("Carattere", `<div style="display:grid;grid-template-columns:2fr 1.2fr 1fr;gap:0 12px">
      <div><label class="f">Tipo di carattere</label><select id="cfF">${FONTS.map(f => `<option ${f === fam ? "selected" : ""} style="font-family:'${f}'">${f}</option>`).join("")}</select></div>
      <div><label class="f">Stile</label><select id="cfS"><option value="n">Normale</option><option value="b" ${bold && !ital ? "selected" : ""}>Grassetto</option><option value="i" ${ital && !bold ? "selected" : ""}>Corsivo</option><option value="bi" ${bold && ital ? "selected" : ""}>Grassetto corsivo</option></select></div>
      <div><label class="f">Dimensione</label><input type="number" id="cfZ" value="${size}" min="4" max="400" step="0.5"></div>
      <div><label class="f">Colore</label><input type="color" id="cfC" value="${rgbHex(cs.color)}" style="width:100%;height:34px"></div>
      <div><label class="f">Sottolineatura</label><select id="cfU"><option value="">(nessuna modifica)</option><option value="none">Nessuna</option><option value="solid">Singola</option><option value="double">Doppia</option><option value="dotted">Punteggiata</option><option value="dashed">Tratteggiata</option><option value="wavy">Ondulata</option></select></div>
      <div><label class="f">Spaziatura</label><select id="cfL"><option value="">Normale</option><option value="-0.5pt">Condensata 0,5 pt</option><option value="-1pt">Condensata 1 pt</option><option value="1pt">Espansa 1 pt</option><option value="2pt">Espansa 2 pt</option><option value="4pt">Espansa 4 pt</option></select></div></div>
      <div class="ckgrid"><label><input type="checkbox" id="cfX"> Barrato</label><label><input type="checkbox" id="cfP"> Apice</label><label><input type="checkbox" id="cfB"> Pedice</label>
      <label><input type="checkbox" id="cfM"> Maiuscoletto</label><label><input type="checkbox" id="cfA"> Tutto maiuscolo</label><label><input type="checkbox" id="cfH"> Evidenziato <input type="color" id="cfHc" value="#ffff00"></label><label><input type="checkbox" id="cfO"> Ombra</label></div>
      <label class="f">Anteprima</label><div id="cfPrev" class="cprev">${esc(selText().slice(0, 40) || "AaBbCc Anteprima del testo")}</div>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "OK", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    const st = {}, st0 = bold && ital ? "bi" : bold ? "b" : ital ? "i" : "n";
    if ($("#cfF").value !== fam) st.fontFamily = $("#cfF").value; if ((+$("#cfZ").value || size) !== size) st.fontSize = (+$("#cfZ").value || size) + "pt";
    if ($("#cfC").value !== rgbHex(cs.color)) st.color = $("#cfC").value;
    if ($("#cfS").value !== st0) { st.fontWeight = /b/.test($("#cfS").value) ? "bold" : "normal"; st.fontStyle = /i/.test($("#cfS").value) ? "italic" : "normal"; }
    const deco = []; if ($("#cfU").value && $("#cfU").value !== "none") deco.push("underline"); if ($("#cfX").checked) deco.push("line-through");
    if ($("#cfU").value || $("#cfX").checked) { st.textDecorationLine = deco.join(" ") || "none"; if ($("#cfU").value && $("#cfU").value !== "none") st.textDecorationStyle = $("#cfU").value; }
    if ($("#cfL").value) st.letterSpacing = $("#cfL").value;
    if ($("#cfM").checked) st.fontVariant = "small-caps"; if ($("#cfA").checked) st.textTransform = "uppercase"; if ($("#cfH").checked) st.backgroundColor = $("#cfHc").value;
    if ($("#cfO").checked) st.textShadow = "1px 1px 2px rgba(0,0,0,.45)";
    if ($("#cfP").checked) st.verticalAlign = "super"; if ($("#cfB").checked) st.verticalAlign = "sub"; if (st.verticalAlign) st.fontSize = Math.round((+$("#cfZ").value || size) * 0.65) + "pt";
    if (!Object.keys(st).length) return;
    applySpan(st);
  }
  function rgbHex(c) { const m = (c || "").match(/\d+/g); return m ? "#" + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, "0")).join("") : "#000000"; }
  async function paraDialog() {
    const b = block(); if (!b) return toast("Metti il cursore in un paragrafo");
    const cs = getComputedStyle(b), pt = px => Math.round(parseFloat(px) * 0.75 * 10) / 10, cm = px => Math.round(parseFloat(px) / 96 * 2.54 * 100) / 100;
    const ti = parseFloat(cs.textIndent) || 0, ml = parseFloat(cs.marginLeft) || 0;
    const lh = cs.lineHeight === "normal" ? 1.15 : Math.round(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) * 100) / 100;
    const v = await modal("Paragrafo", `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 14px">
      <div><label class="f">Allineamento</label><select id="ppA">${[["left", "A sinistra"], ["center", "Centrato"], ["right", "A destra"], ["justify", "Giustificato"]].map(([a, l]) => `<option value="${a}" ${(cs.textAlign === a || (a === "left" && /start|left/.test(cs.textAlign))) ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div><label class="f">Livello struttura</label><select id="ppO"><option value="">Corpo del testo</option><option value="h1">Livello 1</option><option value="h2">Livello 2</option><option value="h3">Livello 3</option><option value="h4">Livello 4</option></select></div>
      <div><label class="f">Rientro a sinistra (cm)</label><input type="number" id="ppL" step="0.1" value="${cm(ti < 0 ? ml + ti : ml)}"></div>
      <div><label class="f">Rientro a destra (cm)</label><input type="number" id="ppR" step="0.1" value="${cm(cs.marginRight)}"></div>
      <div><label class="f">Speciale</label><select id="ppS"><option value="">(nessuno)</option><option value="first" ${ti > 0 ? "selected" : ""}>Prima riga</option><option value="hang" ${ti < 0 ? "selected" : ""}>Sporgente</option></select></div>
      <div><label class="f">Di (cm)</label><input type="number" id="ppSv" step="0.1" min="0" value="${Math.abs(cm(ti)) || 1.25}"></div>
      <div><label class="f">Spaziatura prima (pt)</label><input type="number" id="ppB" step="1" min="0" value="${pt(cs.marginTop)}"></div>
      <div><label class="f">Spaziatura dopo (pt)</label><input type="number" id="ppD" step="1" min="0" value="${pt(cs.marginBottom)}"></div>
      <div><label class="f">Interlinea (multipla)</label><select id="ppI">${[["1.15", "Singola"], ["1.4", "1,15"], ["1.7", "1,5 righe"], ["2.3", "Doppia"], ["3", "2,5"], ["3.5", "Tripla"]].map(([x, l]) => `<option value="${x}" ${Math.abs(+x - lh) < 0.12 ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div><label class="f">Colore di sfondo</label><input type="color" id="ppG" value="${cs.backgroundColor === "rgba(0, 0, 0, 0)" ? "#ffffff" : rgbHex(cs.backgroundColor)}" style="width:100%;height:34px"></div></div>
      <div class="ckgrid"><label><input type="checkbox" id="ppP" ${b.style.breakBefore === "page" ? "checked" : ""}> Interruzione di pagina prima</label>
      <label><input type="checkbox" id="ppK" ${b.style.breakInside === "avoid" ? "checked" : ""}> Mantieni le righe insieme</label>
      <label><input type="checkbox" id="ppN" ${b.style.breakAfter === "avoid" ? "checked" : ""}> Mantieni con il successivo</label></div>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "OK", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    const al = $("#ppA").value, L = +$("#ppL").value || 0, R = +$("#ppR").value || 0, S = $("#ppS").value, Sv = +$("#ppSv").value || 0;
    const opts = { al, L, R, S, Sv, B: $("#ppB").value, Dd: $("#ppD").value, I: $("#ppI").value, G: $("#ppG").value, P: $("#ppP").checked, K: $("#ppK").checked, N: $("#ppN").checked, O: $("#ppO").value };
    snap(() => {
      let bl = blocksInSel(); if (!bl.length) bl = [b];
      if (opts.O) { X.restoreSel(); document.execCommand("formatBlock", false, opts.O); bl = blocksInSel(); }
      bl.forEach(x => {
        x.style.textAlign = al === "left" ? "" : al;
        const left = S === "hang" ? L + Sv : L; x.style.marginLeft = left ? left + "cm" : ""; x.style.marginRight = R ? R + "cm" : "";
        x.style.textIndent = S === "first" ? Sv + "cm" : S === "hang" ? -Sv + "cm" : "";
        x.style.marginTop = opts.B !== "" ? opts.B + "pt" : ""; x.style.marginBottom = opts.Dd !== "" ? opts.Dd + "pt" : ""; x.style.lineHeight = opts.I;
        x.style.backgroundColor = opts.G.toLowerCase() === "#ffffff" ? "" : opts.G;
        x.style.breakBefore = opts.P ? "page" : ""; x.style.breakInside = opts.K ? "avoid" : ""; x.style.breakAfter = opts.N ? "avoid" : "";
      });
    });
  }
  async function bordersDialog() {
    const b = block(); if (!b) return toast("Metti il cursore in un paragrafo");
    const v = await modal("Bordi e sfondo del paragrafo", `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 12px">
      <div><label class="f">Bordo</label><select id="bdT"><option value="none">Nessuno</option><option value="box" selected>Riquadro</option><option value="top">Sopra</option><option value="bottom">Sotto</option><option value="tb">Sopra e sotto</option><option value="left">A sinistra</option></select></div>
      <div><label class="f">Stile</label><select id="bdS"><option value="solid">Continuo</option><option value="double">Doppio</option><option value="dashed">Tratteggiato</option><option value="dotted">Punteggiato</option></select></div>
      <div><label class="f">Spessore</label><select id="bdW"><option value="1px">Sottile</option><option value="2px">Medio</option><option value="3px">Spesso</option><option value="5px">Molto spesso</option></select></div>
      <div><label class="f">Colore bordo</label><input type="color" id="bdC" value="#2b6cd8" style="width:100%;height:34px"></div>
      <div><label class="f">Sfondo</label><input type="color" id="bdG" value="#ffffff" style="width:100%;height:34px"></div>
      <div><label class="f">Distanza dal testo</label><select id="bdP"><option value="2pt">Stretta</option><option value="6pt" selected>Normale</option><option value="12pt">Ampia</option></select></div></div>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Applica", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    const T = $("#bdT").value, line = `${$("#bdW").value} ${$("#bdS").value} ${$("#bdC").value}`, bg = $("#bdG").value, pad = $("#bdP").value;
    snap(() => (blocksInSel().length ? blocksInSel() : [b]).forEach(x => {
      ["border", "borderTop", "borderBottom", "borderLeft", "borderRight", "padding"].forEach(p => x.style[p] = "");
      if (T === "box") x.style.border = line; if (T === "top" || T === "tb") x.style.borderTop = line; if (T === "bottom" || T === "tb") x.style.borderBottom = line; if (T === "left") x.style.borderLeft = line;
      if (T !== "none") x.style.padding = pad; x.style.backgroundColor = bg.toLowerCase() === "#ffffff" ? "" : bg;
    }));
  }
  // ---------- elenchi
  function listStyle(kind, type) {
    snap(() => {
      let n = node(); let L = n && n.closest("ul,ol");
      if (!L || L.tagName.toLowerCase() !== kind) { X.restoreSel(); pg.focus(); document.execCommand(kind === "ul" ? "insertUnorderedList" : "insertOrderedList"); n = node(); L = n && n.closest("ul,ol"); }
      if (!L) return; L.classList.remove("chk"); L.style.listStyleType = type || "";
    });
  }
  async function restartNum() { const n = node(); const L = n && n.closest("ol"); if (!L) return toast("Metti il cursore in un elenco numerato");
    const v = await promptBox("Numerazione", "Inizia da", L.getAttribute("start") || "1"); if (v === null) return; snap(() => { if (+v > 1) L.setAttribute("start", +v); else L.removeAttribute("start"); }); }
  function checklist() { X.insertHTML(`<p class="chkp"><span class="cbx" contenteditable="false">☐</span> Attività</p>`); }
  pg.addEventListener("mousedown", e => { const c = e.target.closest(".cbx"); if (!c) return; e.preventDefault(); snap(() => { c.textContent = c.textContent === "☐" ? "☑" : "☐"; c.parentNode.classList.toggle("done", c.textContent === "☑"); }); });
  // ---------- capolettera
  function dropCap() {
    const b = block(); if (!b || !/^(P|DIV)$/.test(b.tagName)) return toast("Metti il cursore in un paragrafo");
    const ex = $(".dropcap", b); if (ex) return snap(() => ex.replaceWith(ex.textContent));
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode()) && !t.data.trim()) ; if (!t) return;
    snap(() => { const i = t.data.search(/\S/); const rest = t.splitText(i); rest.splitText(1); const s = document.createElement("span"); s.className = "dropcap";
      s.style.cssText = "float:left;font-size:34pt;line-height:.85;padding:4px 6px 0 0;font-weight:bold"; rest.replaceWith(s); s.appendChild(rest); });
  }
  // ---------- copia formato (pennello)
  let PAINT = null;
  function copyFormat() {
    const n = node(); if (!n) return; const cs = getComputedStyle(n);
    PAINT = { fontFamily: cs.fontFamily.split(",")[0].replace(/["']/g, ""), fontSize: Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2 + "pt", fontWeight: +cs.fontWeight >= 600 ? "bold" : "normal",
      fontStyle: cs.fontStyle, color: rgbHex(cs.color), textDecorationLine: cs.textDecorationLine, backgroundColor: n.closest("[style*=background]") ? rgbHex(getComputedStyle(n.closest("[style*=background]")).backgroundColor) : "" };
    pg.classList.add("painter"); toast("Formato copiato: seleziona il testo a cui applicarlo (Esc per annullare)");
  }
  pg.addEventListener("mouseup", () => { if (!PAINT) return; setTimeout(() => { const r = range(); if (r && !r.collapsed) { const p = PAINT; PAINT = null; pg.classList.remove("painter"); const st = { ...p }; if (!st.backgroundColor) delete st.backgroundColor; applySpan(st); } }, 0); });

  // =====================================================================  Layout pagina
  function page(props) { Object.assign(D.page, props); X.applyPage(); X.setDirty(true); drawRuler(); }
  async function customWatermark() { const t = await promptBox("Filigrana", "Testo della filigrana", D.page.watermark || ""); if (t !== null) page({ watermark: t.trim() }); }
  async function pageColor() { const v = await modal("Colore pagina", `<input type="color" id="pcC" value="${D.page.bg || "#ffffff"}" style="width:100%;height:60px">`, [{ label: "Nessun colore", value: "none" }, { label: "Annulla", value: null, cancel: true }, { label: "Applica", value: "ok", kind: "primary" }]);
    if (v === "none") page({ bg: "" }); else if (v === "ok") page({ bg: $("#pcC").value.toLowerCase() === "#ffffff" ? "" : $("#pcC").value }); }
  async function headerFooter() {
    const P = D.page; const v = await modal("Intestazione e piè di pagina", `<label class="f">Intestazione</label><input type="text" id="hfH" value="${esc(P.header || "")}">
      <label class="f">Piè di pagina</label><input type="text" id="hfF" value="${esc(P.footer || "")}">
      <label style="display:flex;gap:8px;margin-top:10px"><input type="checkbox" id="hfN" ${P.pagenum ? "checked" : ""}> Numeri di pagina</label>
      <div class="chips" style="margin-top:8px"><span class="muted small">Rapidi:</span> <button class="chip" data-hf="name">nome documento</button><button class="chip" data-hf="date">data</button><button class="chip" data-hf="author">autore</button><button class="chip" data-hf="conf">Riservato</button></div>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Applica", value: "ok", kind: "primary" }]);
    if (v === "ok") page({ header: $("#hfH").value.trim(), footer: $("#hfF").value.trim(), pagenum: $("#hfN").checked });
  }
  $("#mBody").addEventListener("click", e => { const b = e.target.closest("[data-hf]"); if (!b) return; const t = { name: D.name.replace(/\.[^.]+$/, ""), date: new Date().toLocaleDateString("it-IT"), author: OPT.author, conf: "RISERVATO" }[b.dataset.hf];
    const inp = document.activeElement && document.activeElement.id === "hfF" ? $("#hfF") : $("#hfH"); inp.value = (inp.value ? inp.value + "  ·  " : "") + t; });

  // =====================================================================  Tabella
  function cellsInSel() { const r = range(); if (!r) return []; const c = X.curCell(); const t = c && c.closest("table"); if (!t) return [];
    const cs = $$("td,th", t).filter(x => r.intersectsNode(x)); return cs.length ? cs : [c]; }
  function needTable() { const c = X.curCell(); if (!c) { toast("Metti il cursore in una tabella"); return null; } return c; }
  const T = op => () => { if (needTable()) snap(() => X.tableOp(op)); };
  function mergeCells() {
    const cs = cellsInSel(); if (cs.length < 2) return toast("Seleziona due o più celle vicine nella stessa riga");
    const tr = cs[0].parentNode; if (cs.some(c => c.parentNode !== tr)) return toast("Si possono unire solo celle della stessa riga");
    snap(() => { const f = cs[0]; let span = +(f.getAttribute("colspan") || 1);
      cs.slice(1).forEach(c => { span += +(c.getAttribute("colspan") || 1); const h = c.innerHTML.replace(/^<br>$/, ""); if (h.trim()) f.innerHTML = f.innerHTML.replace(/<br>$/, "") + " " + h; c.remove(); });
      f.setAttribute("colspan", span); });
  }
  function splitCell() { const c = needTable(); if (!c) return; const n = +(c.getAttribute("colspan") || 1); if (n < 2) return toast("La cella non è unita");
    snap(() => { c.removeAttribute("colspan"); for (let i = 1; i < n; i++) { const x = document.createElement(c.tagName); x.innerHTML = "<br>"; c.after(x); } }); }
  const TSTYLES = { grid: ["Griglia", "#eef1f6", null, "1px solid #888"], stripes: ["Righe alterne", "#2b6cd8", "#eef4ff", "1px solid #c9d4ea"], header: ["Intestazione colorata", "#1f9d55", null, "1px solid #9bc9ad"],
    plain: ["Senza bordi", "", null, "none"], dark: ["G77 scuro", "#1c1c1e", "#f2f2f4", "1px solid #48484a"], gold: ["Oro", "#d4af37", "#fbf6e6", "1px solid #e6d39a"] };
  function tableStyle(k) {
    const c = needTable(); if (!c) return; const t = c.closest("table"), [, hd, alt, bd] = TSTYLES[k];
    snap(() => { t.dataset.ts = k; $$("tr", t).forEach((tr, i) => [...tr.children].forEach(x => {
      x.style.border = bd === "1px solid #888" ? "" : bd; x.style.backgroundColor = ""; x.style.color = "";
      if (i === 0 && x.tagName === "TH" && hd) { x.style.backgroundColor = hd === "#eef1f6" ? "" : hd; if (/^#(2b6cd8|1f9d55|1c1c1e|d4af37)$/.test(hd)) x.style.color = "#ffffff"; }
      else if (alt && i % 2 === 0) x.style.backgroundColor = alt; })); });
  }
  async function cellColor() { const cs = cellsInSel(); if (!cs.length) return toast("Metti il cursore in una tabella");
    const v = await modal("Colore celle", `<input type="color" id="ccC" value="#fff2cc" style="width:100%;height:60px">`, [{ label: "Nessuno", value: "none" }, { label: "Annulla", value: null, cancel: true }, { label: "Applica", value: "ok", kind: "primary" }]);
    if (v) snap(() => cs.forEach(c => c.style.backgroundColor = v === "none" ? "" : $("#ccC").value)); }
  function cellAlign(va) { const cs = cellsInSel(); if (!cs.length) return toast("Metti il cursore in una tabella"); snap(() => cs.forEach(c => c.style.verticalAlign = va)); }
  function tableWidth(m) { const c = needTable(); if (!c) return; const t = c.closest("table");
    snap(() => { if (m === "full") { t.style.width = "100%"; t.style.tableLayout = ""; } else if (m === "auto") { t.style.width = ""; t.style.tableLayout = ""; } else { t.style.width = "100%"; t.style.tableLayout = "fixed"; } }); }
  function tableAlign(a) { const c = needTable(); if (!c) return; const t = c.closest("table"); snap(() => { t.style.marginLeft = a === "left" ? "" : "auto"; t.style.marginRight = a === "right" ? "" : a === "center" ? "auto" : ""; if (a === "left") t.style.marginRight = ""; }); }
  async function sortTable() {
    const c = needTable(); if (!c) return; const t = c.closest("table"), ci = [...c.parentNode.children].indexOf(c); const rows = $$("tr", t);
    const v = await modal("Ordina tabella", `<p>Ordina in base alla colonna <b>${ci + 1}</b> (quella del cursore).</p><div class="opts"><label><input type="radio" name="so" value="asc" checked><span><b>Crescente</b>A → Z, 0 → 9</span></label>
      <label><input type="radio" name="so" value="desc"><span><b>Decrescente</b>Z → A, 9 → 0</span></label></div><label style="display:flex;gap:8px;margin-top:8px"><input type="checkbox" id="soH" ${rows[0].querySelector("th") ? "checked" : ""}> La prima riga è l'intestazione</label>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Ordina", value: "ok", kind: "primary" }]);
    if (v !== "ok") return; const desc = $("input[name=so]:checked").value === "desc", head = $("#soH").checked;
    const body = rows.slice(head ? 1 : 0), key = r => (r.children[ci] ? r.children[ci].textContent.trim() : "");
    const num = s => { const x = s.replace(/[€%\s]/g, "").replace(/\./g, "").replace(",", "."); return /^-?\d+(\.\d+)?$/.test(x) ? +x : null; };
    const isNum = body.every(r => !key(r) || num(key(r)) !== null);
    body.sort((a, b) => { const x = key(a), y = key(b); const r = isNum ? (num(x) ?? -Infinity) - (num(y) ?? -Infinity) : x.localeCompare(y, "it", { numeric: true, sensitivity: "base" }); return desc ? -r : r; });
    snap(() => body.forEach(r => r.parentNode.appendChild(r)));
  }
  function sumColumn() {
    const c = needTable(); if (!c) return; const t = c.closest("table"), ci = [...c.parentNode.children].indexOf(c), rows = $$("tr", t), ri = rows.indexOf(c.parentNode);
    let s = 0, n = 0; rows.slice(0, ri).forEach(r => { const x = r.children[ci]; if (!x) return; const v = x.textContent.replace(/[€%\s]/g, "").replace(/\./g, "").replace(",", "."); if (/^-?\d+(\.\d+)?$/.test(v)) { s += +v; n++; } });
    if (!n) return toast("Nessun numero nelle celle sopra"); snap(() => { c.textContent = s.toLocaleString("it-IT", { maximumFractionDigits: 2 }); c.style.fontWeight = "bold"; });
  }
  function textToTable() {
    const bl = blocksInSel().filter(b => b.tagName === "P"); if (!bl.length) return toast("Seleziona i paragrafi da convertire (colonne separate da tabulazione, ; o |)");
    const sep = bl.some(b => /\t| /.test(b.textContent)) ? /\t| / : bl.some(b => b.textContent.includes(";")) ? /;/ : bl.some(b => b.textContent.includes("|")) ? /\|/ : /,/;
    snap(() => { const rows = bl.map(b => b.textContent.split(sep).map(s => s.trim())); const n = Math.max(...rows.map(r => r.length));
      const t = document.createElement("table"); t.innerHTML = rows.map((r, i) => "<tr>" + Array.from({ length: n }, (_, j) => `<${i ? "td" : "th"}>${esc(r[j] || "") || "<br>"}</${i ? "td" : "th"}>`).join("") + "</tr>").join("");
      bl[0].before(t); bl.forEach(b => b.remove()); });
  }
  function tableToText() { const c = needTable(); if (!c) return; const t = c.closest("table");
    snap(() => { const frag = document.createDocumentFragment(); $$("tr", t).forEach(r => { const p = document.createElement("p"); p.textContent = [...r.children].map(x => x.textContent.trim()).join("\t"); frag.appendChild(p); }); t.replaceWith(frag); }); }
  function repeatHeader() { const c = needTable(); if (!c) return; const t = c.closest("table"); const r0 = $("tr", t);
    snap(() => { if (!t.tHead) { const th = document.createElement("thead"); t.insertBefore(th, t.firstChild); th.appendChild(r0); [...r0.children].forEach(x => { if (x.tagName === "TD") { const n = document.createElement("th"); n.innerHTML = x.innerHTML; x.replaceWith(n); } }); toast("L'intestazione si ripeterà in cima a ogni pagina stampata"); }
      else { const tb = t.tBodies[0] || t; tb.insertBefore(t.tHead.firstChild, tb.firstChild); t.tHead.remove(); toast("Intestazione ripetuta disattivata"); } }); }

  // =====================================================================  Riferimenti: didascalie, indici, bibliografia
  async function caption() {
    const v = await modal("Didascalia", `<label class="f">Etichetta</label><select id="caL"><option>Figura</option><option>Tabella</option><option>Grafico</option><option>Equazione</option></select>
      <label class="f">Testo</label><input type="text" id="caT" placeholder="descrizione">
      <label class="f">Posizione</label><select id="caP"><option value="after">Sotto l'elemento selezionato</option><option value="before">Sopra l'elemento selezionato</option></select>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Inserisci", value: "ok", kind: "primary" }]);
    if (v !== "ok") return; const L = $("#caL").value, txt = $("#caT").value, pos = $("#caP").value;
    snap(() => { const n = node(); const target = (n && (n.closest("table") || n.closest("p,h1,h2,h3,h4,li,div.box"))) || pg.lastElementChild;
      const p = document.createElement("p"); p.className = "caption"; p.dataset.label = L; p.innerHTML = `<b>${esc(L)} <span class="capn">0</span></b>${txt ? ": " + esc(txt) : ""}`;
      const top = target.closest("table") || target; if (pos === "before") top.before(p); else top.after(p); renumberCaptions(); });
  }
  function renumberCaptions() { const cnt = {}; $$("p.caption", pg).forEach(p => { const L = p.dataset.label || "Figura"; cnt[L] = (cnt[L] || 0) + 1; const s = $(".capn", p); if (s) s.textContent = cnt[L]; }); }
  function tableOfFigures() {
    renumberCaptions(); const caps = $$("p.caption", pg); if (!caps.length) return toast("Inserisci prima delle didascalie (Riferimenti › Didascalia)");
    const h = `<div class="g77tof" contenteditable="false"><p><b>Indice delle figure e delle tabelle</b></p>${caps.map(c => `<p>${esc(c.textContent)}<span class="tofp">${pageOf(c)}</span></p>`).join("")}</div>`;
    const old = $(".g77tof", pg); if (old) { snap(() => old.outerHTML = h); toast("Indice aggiornato"); } else X.insertHTML(h + "<p><br></p>");
  }
  function updateToc() { const old = $(".toc", pg); if (!old) return X.action("toc"); const h = X.buildToc(); if (h) snap(() => { old.outerHTML = h; }); toast("Sommario aggiornato"); }
  async function markIndex() { const r = range(); if (!r || r.collapsed) return toast("Seleziona la parola da mettere nell'indice analitico");
    const t = await promptBox("Voce dell'indice analitico", "Voce", r.toString().trim()); if (!t) return; X.restoreSel(); const rr = range();
    snap(() => { const s = document.createElement("span"); s.className = "idx"; s.dataset.idx = t; try { rr.surroundContents(s); } catch (_) { s.appendChild(rr.extractContents()); rr.insertNode(s); } }); toast("Voce segnata: " + t); }
  function insertIndex() {
    const es = $$("span.idx", pg); if (!es.length) return toast("Segna prima delle voci (Riferimenti › Segna voce)");
    const m = {}; es.forEach(e => { const k = e.dataset.idx; (m[k] = m[k] || new Set()).add(pageOf(e)); });
    const keys = Object.keys(m).sort((a, b) => a.localeCompare(b, "it", { sensitivity: "base" })); let last = "", h = "";
    keys.forEach(k => { const L = k[0].toUpperCase(); if (L !== last) { h += `<p class="ixl"><b>${esc(L)}</b></p>`; last = L; } h += `<p>${esc(k)}, ${[...m[k]].sort((a, b) => a - b).join(", ")}</p>`; });
    const html = `<div class="g77index" contenteditable="false"><p><b>Indice analitico</b></p>${h}</div>`;
    const old = $(".g77index", pg); if (old) { snap(() => old.outerHTML = html); toast("Indice analitico aggiornato"); } else X.insertHTML(html + "<p><br></p>");
  }
  function sources() { const b = $(".biblio", pg); try { return b ? JSON.parse(b.dataset.sources || "[]") : (D.sources || []); } catch (_) { return D.sources || []; } }
  async function addSource() {
    const v = await modal("Nuova fonte", `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">
      <div><label class="f">Tipo</label><select id="soT"><option value="libro">Libro</option><option value="articolo">Articolo di rivista</option><option value="web">Sito web</option></select></div>
      <div><label class="f">Anno</label><input type="text" id="soY"></div></div>
      <label class="f">Autore (Cognome, Nome; più autori separati da ;)</label><input type="text" id="soA">
      <label class="f">Titolo</label><input type="text" id="soN"><label class="f">Editore / Rivista / Sito</label><input type="text" id="soE">
      <label class="f">Città, pagine o indirizzo web</label><input type="text" id="soX">`, [{ label: "Annulla", value: null, cancel: true }, { label: "Aggiungi e cita", value: "ok", kind: "primary" }]);
    if (v !== "ok") return; const s = { k: uid(), t: $("#soT").value, y: $("#soY").value.trim(), a: $("#soA").value.trim(), n: $("#soN").value.trim(), e: $("#soE").value.trim(), x: $("#soX").value.trim() };
    if (!s.a && !s.n) return; D.sources = [...sources(), s]; const b = $(".biblio", pg); if (b) b.dataset.sources = JSON.stringify(D.sources); cite(s);
  }
  function cite(s) { const sur = (s.a.split(/[;,]/)[0] || s.n).trim(); X.insertHTML(`<span class="cite" data-k="${s.k}">(${esc(sur)}${s.y ? ", " + esc(s.y) : ""})</span>&nbsp;`); }
  function citeMenu() { const S = sources(); return S.length ? S.map(s => ({ l: `${s.a.split(";")[0] || "—"} ${s.y ? "(" + s.y + ")" : ""} — ${s.n}`.slice(0, 70), a: () => cite(s) })) : [{ l: "Nessuna fonte: aggiungine una", dis: () => true }]; }
  function bibliography() {
    const S = sources(); if (!S.length) return toast("Aggiungi prima delle fonti (Riferimenti › Nuova fonte)");
    const fmt = s => `${esc(s.a)}${s.y ? " (" + esc(s.y) + ")" : ""}. <i>${esc(s.n)}</i>.${s.e ? " " + esc(s.e) + "." : ""}${s.x ? " " + esc(s.x) + "." : ""}`;
    const list = [...S].sort((a, b) => (a.a || a.n).localeCompare(b.a || b.n, "it")).map(s => `<p style="margin-left:1cm;text-indent:-1cm">${fmt(s)}</p>`).join("");
    const html = `<div class="biblio" data-sources='${esc(JSON.stringify(S))}'><h2>Bibliografia</h2>${list}</div>`;
    const old = $(".biblio", pg); if (old) { snap(() => old.outerHTML = html); toast("Bibliografia aggiornata"); } else X.insertHTML(html + "<p><br></p>");
  }

  // =====================================================================  Strumenti
  async function autocorrectDialog() {
    const v = await modal("Correzione automatica", `<div class="ckgrid one">
      <label><input type="checkbox" id="acC" ${OPT.acCaps ? "checked" : ""}> Maiuscola a inizio frase</label>
      <label><input type="checkbox" id="acQ" ${OPT.acQuotes ? "checked" : ""}> Virgolette e apostrofi tipografici (“ ” ’)</label>
      <label><input type="checkbox" id="acL" ${OPT.acLists ? "checked" : ""}> Elenchi automatici (scrivi «- » o «1. » a inizio riga)</label>
      <label><input type="checkbox" id="acD" ${OPT.acDash ? "checked" : ""}> Trattini: «--» → «–», «---» → «—»</label>
      <label><input type="checkbox" id="acR" ${OPT.acRepl ? "checked" : ""}> Sostituisci durante la digitazione (perchè → perché, (c) → ©, -> → →, pò → po'…)</label></div>
      <label class="f">Sostituzioni personali (una per riga: testo=sostituzione)</label><textarea id="acU" rows="6" placeholder="sg=Simone Gamba&#10;g77=G77 Office">${esc(OPT.userRepl.map(r => r[0] + "=" + r[1]).join("\n"))}</textarea>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "OK", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    Object.assign(OPT, { acCaps: $("#acC").checked, acQuotes: $("#acQ").checked, acLists: $("#acL").checked, acDash: $("#acD").checked, acRepl: $("#acR").checked,
      userRepl: $("#acU").value.split("\n").map(l => l.split("=")).filter(p => p.length >= 2 && p[0].trim()).map(p => [p[0].trim(), p.slice(1).join("=")]) }); saveOpt();
  }
  const REPL = { "(c)": "©", "(r)": "®", "(tm)": "™", "->": "→", "<-": "←", "=>": "⇒", "<=>": "⇔", "1/2": "½", "1/4": "¼", "3/4": "¾", "...": "…",
    "perchè": "perché", "poichè": "poiché", "affinchè": "affinché", "finchè": "finché", "benchè": "benché", "sicchè": "sicché", "nè": "né", "pò": "po'", "qual'è": "qual è",
    "Perchè": "Perché", "Poichè": "Poiché", "E'": "È", "Pò": "Po'", "Qual'è": "Qual è", "un'altro": "un altro", "c'è": "c'è", "xchè": "perché" };
  const NOCAP = /(?:\b(?:ecc|es|pag|pagg|dott|sig|sigg|ing|avv|prof|arch|geom|rag|n|nr|art|cap|fig|tab|vol|ca|cfr|p|pp|tel|ad|sez|v|vs)\.\s+)$/i;
  pg.addEventListener("input", e => {
    if (TRACK || LOCK.on || e.inputType !== "insertText" || !e.data) return;
    const s = sel(); if (!s.rangeCount || !s.isCollapsed) return; const n = s.anchorNode, o = s.anchorOffset;
    if (!n || n.nodeType !== 3 || n.parentNode.closest("pre,code,.toc,[contenteditable=false]")) return;
    const ch = e.data, before = n.data.slice(0, o);
    const rep = (len, txt) => { const r = document.createRange(); r.setStart(n, o - len); r.setEnd(n, o); setRange(r); document.execCommand("insertText", false, txt); };
    // virgolette
    if (OPT.acQuotes && (ch === '"' || ch === "'")) { const p = before.slice(-2, -1); const open = !p || /[\s(\[{«—–-]/.test(p);
      return rep(1, ch === '"' ? (open ? "“" : "”") : (open ? "‘" : "’")); }
    // maiuscola a inizio frase
    if (OPT.acCaps && /^\p{Ll}$/u.test(ch)) { const b = n.parentNode.closest("p,li,h1,h2,h3,h4,h5,h6,td,th,blockquote,div");
      if (b) { const r = document.createRange(); r.setStart(b, 0); r.setEnd(n, o - 1); const pre = r.toString().replace(/​/g, "");
        if ((pre.trim() === "" || (/[.!?…]\s+$/.test(pre) && !NOCAP.test(pre))) && !/\S$/.test(before.slice(0, -1))) return rep(1, ch.toUpperCase()); } }
    if (ch === " " || ch === " ") {
      const b = n.parentNode.closest("p");
      // elenchi automatici
      if (OPT.acLists && b && !b.closest("li,td,th")) { const r = document.createRange(); r.setStart(b, 0); r.setEnd(n, o); const pre = r.toString().replace(/ /g, " ");
        const bul = /^[-*•]\s$/.test(pre), num = /^1[.)]\s$/.test(pre);
        if (bul || num) {
          const L = document.createElement(bul ? "ul" : "ol"), li = document.createElement("li");
          const r2 = document.createRange(); r2.setStart(b, 0); r2.setEnd(n, o); r2.deleteContents();
          li.innerHTML = b.innerHTML.replace(/^(&nbsp;|\s)+/, "") || "<br>"; if (!li.textContent && !li.querySelector("br")) li.innerHTML = "<br>";
          L.appendChild(li); b.replaceWith(L); X.placeCaret(li); X.setDirty(true); return; } }
      const m = before.slice(0, -1).match(/(\S+)$/); if (!m) return; const w = m[1];
      const user = OPT.userRepl.find(r => r[0] === w);
      let out = user ? user[1] : null;
      if (!out && OPT.acRepl && REPL[w]) out = REPL[w];
      if (!out && OPT.acRepl && REPL[w.toLowerCase()] && /^[(\-<=.]/.test(w)) out = REPL[w.toLowerCase()];
      if (!out && OPT.acDash) { if (w === "---") out = "—"; else if (w === "--") out = "–"; }
      if (out && out !== w) rep(w.length + 1, out + ch);
    }
  });
  function cleanSpaces() { snap(() => { const w = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT); let n, c = 0; while ((n = w.nextNode())) { if (n.parentNode.closest("pre")) continue; const v = n.data.replace(/ {2,}/g, " ").replace(/ +([,.;:!?])/g, "$1"); if (v !== n.data) { n.data = v; c++; } } toast(c ? "Spazi sistemati" : "Nessuno spazio doppio"); }); }
  function removeEmpty() { snap(() => { let c = 0; $$("p", pg).forEach(p => { if (!p.textContent.replace(/[\s​ ]/g, "") && !p.querySelector("img,br+br,span.cbx") && p.parentNode === pg && p !== pg.lastElementChild) { p.remove(); c++; } }); toast(c ? `Eliminati ${c} paragrafi vuoti` : "Nessun paragrafo vuoto"); }); }
  function sortParas(desc) { const bl = blocksInSel().filter(b => b.parentNode === blocksInSel()[0].parentNode); if (bl.length < 2) return toast("Seleziona almeno due paragrafi o voci di elenco");
    snap(() => { const par = bl[0].parentNode, anchor = bl[bl.length - 1].nextSibling; const s = [...bl].sort((a, b) => a.textContent.localeCompare(b.textContent, "it", { numeric: true, sensitivity: "base" }) * (desc ? -1 : 1)); s.forEach(b => par.insertBefore(b, anchor)); }); }
  // ---------- stampa unione
  async function mailMerge() {
    const p = await api("/api/pick", { kind: "data", title: "Scegli l'elenco dei destinatari (CSV o Excel)" }); if (!p.paths || !p.paths[0]) return;
    busy(true, "Leggo l'elenco…"); let r; try { r = await api("/api/load", { path: p.paths[0] }); } finally { busy(false); }
    if (!r.ok || r.kind !== "sheet") return alertBox("Stampa unione", "Il file deve essere un CSV o un foglio Excel con i nomi dei campi nella prima riga.");
    const sh = r.model.sheets[r.model.active || 0], cells = sh.cells, colN = s => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0);
    const grid = []; for (const k in cells) { const m = k.match(/^([A-Z]+)(\d+)$/); if (!m) continue; const ri = +m[2] - 1, ci = colN(m[1]) - 1; (grid[ri] = grid[ri] || [])[ci] = cells[k].v; }
    const head = (grid[0] || []).map(x => String(x ?? "").trim()); const rows = grid.slice(1).filter(r => r && r.some(x => x !== undefined && x !== ""));
    if (!head.length || !rows.length) return alertBox("Stampa unione", "L'elenco è vuoto.");
    const v = await modal("Stampa unione", `<p>Trovati <b>${rows.length}</b> destinatari e i campi qui sotto. Clicca un campo per inserirlo nel punto del cursore, poi premi <b>Crea documenti</b>.</p>
      <div class="chips">${head.filter(Boolean).map(h => `<button class="chip" data-mf="${esc(h)}">«${esc(h)}»</button>`).join("")}</div>
      <p class="small muted">Nel testo i campi appaiono come «Nome». Il risultato è un nuovo documento con una pagina per ogni destinatario.</p>`,
      [{ label: "Chiudi", value: null, cancel: true }, { label: "Crea documenti", value: "ok", kind: "primary" }]);
    if (v !== "ok") return;
    const tplHtml = X.model().html; if (!/«[^»]+»/.test(tplHtml)) return alertBox("Stampa unione", "Nel documento non ci sono campi «…». Inseriscili e riprova.");
    const out = rows.map(r => tplHtml.replace(/«([^»]+)»/g, (a, f) => { const i = head.indexOf(f.trim()); return i < 0 ? a : esc(r[i] ?? ""); })).join('<hr class="pb">');
    await X.newDoc({ html: out, page: clone(D.page) }, "Stampa unione " + rows.length); toast(`Creati ${rows.length} documenti`);
  }
  $("#mBody").addEventListener("click", e => { const b = e.target.closest("[data-mf]"); if (b) { X.insertHTML("«" + esc(b.dataset.mf) + "»"); toast("Campo inserito: «" + b.dataset.mf + "»"); } });
  // ---------- blocchi rapidi
  async function saveQuick() { const r = range(); if (!r || r.collapsed) return toast("Seleziona il testo da salvare come blocco rapido");
    const d = document.createElement("div"); d.appendChild(r.cloneContents()); const name = await promptBox("Blocco rapido", "Nome del blocco", r.toString().trim().slice(0, 30)); if (!name) return;
    OPT.quick = OPT.quick.filter(q => q.n !== name).concat([{ n: name, h: d.innerHTML }]); saveOpt(); toast("Blocco «" + name + "» salvato"); }
  function quickMenu() { return OPT.quick.length ? [...OPT.quick.map(q => ({ l: q.n, a: () => X.insertHTML(q.h) })), "-", { l: "Elimina un blocco…", a: delQuick }] : [{ l: "Nessun blocco: seleziona testo e salvalo", dis: () => true }]; }
  async function delQuick() { const v = await modal("Elimina blocco rapido", `<select id="qkD">${OPT.quick.map((q, i) => `<option value="${i}">${esc(q.n)}</option>`).join("")}</select>`, [{ label: "Annulla", value: null, cancel: true }, { label: "Elimina", value: "ok", kind: "primary" }]);
    if (v === "ok") { OPT.quick.splice(+$("#qkD").value, 1); saveOpt(); } }
  // ---------- inserisci testo da file
  async function insertFile() {
    const p = await api("/api/pick", { kind: "doc", title: "Inserisci il testo da un file" }); if (!p.paths || !p.paths[0]) return;
    busy(true, "Leggo il file…"); try { const r = await api("/api/load", { path: p.paths[0] }); busy(false); if (!r.ok || r.kind !== "doc") return alertBox("Inserisci da file", esc(r.msg || "Non è un documento di testo")); X.insertHTML(r.model.html || ""); }
    catch (e) { busy(false); alertBox("Inserisci da file", esc(e.message)); }
  }
  // ---------- salvataggio automatico e recupero
  async function autosaveDialog() {
    const v = await modal("Salvataggio automatico", `<label class="f">Ogni</label><select id="asM">${[[0, "Disattivato"], [1, "1 minuto"], [2, "2 minuti"], [5, "5 minuti"], [10, "10 minuti"], [15, "15 minuti"]].map(([m, l]) => `<option value="${m}" ${OPT.autosave == m ? "selected" : ""}>${l}</option>`).join("")}</select>
      <p class="small muted">I documenti già salvati vengono salvati sul loro file. Quelli nuovi vengono tenuti in una copia di recupero che G77 Office ti propone alla prossima apertura.</p>
      <label class="f">Nome autore (commenti, revisioni, proprietà)</label><input type="text" id="asA" value="${esc(OPT.author)}">`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "OK", value: "ok", kind: "primary" }]);
    if (v !== "ok") return; OPT.autosave = +$("#asM").value; OPT.author = $("#asA").value.trim() || "Simone Gamba"; saveOpt(); startAutosave();
  }
  let AST = null;
  function startAutosave() { clearInterval(AST); if (!OPT.autosave) return; AST = setInterval(async () => {
    if (!D.dirty) return; if (D.path && /\.docx?$|\.odt$|\.html?$|\.txt$/i.test(D.path)) { if (await X.save()) toast("Salvataggio automatico"); }
    else LS.set("recover", { t: Date.now(), name: D.name, model: X.model() }); }, OPT.autosave * 60000); }
  startAutosave();
  setTimeout(async () => { const rc = LS.get("recover", null); if (!rc || Date.now() - rc.t > 7 * 864e5) return;
    const v = await modal("Documento recuperato", `<p>È stata trovata una copia di recupero di «${esc(rc.name)}» del ${new Date(rc.t).toLocaleString("it-IT")}.</p>`, [{ label: "Elimina la copia", value: "del" }, { label: "Più tardi", value: null, cancel: true }, { label: "Apri", value: "ok", kind: "primary" }]);
    if (v === "ok") { await X.newDoc(rc.model, rc.name + " (recuperato)"); X.setDirty(true); LS.set("recover", null); } if (v === "del") LS.set("recover", null); }, 4500);
  new MutationObserver(() => { if (!D.dirty && LS.get("recover", null)) LS.set("recover", null); }).observe($("#dStatus"), { childList: true, characterData: true, subtree: true });
  ED.save = async () => { const ok = await X.save(); if (ok) LS.set("recover", null); return ok; };

  // =====================================================================  Aiuto
  function shortcuts() {
    const K = [["Ctrl+N / Ctrl+O / Ctrl+S", "Nuovo / Apri / Salva"], ["Ctrl+Maiusc+S", "Salva con nome"], ["Ctrl+P", "Stampa"], ["Ctrl+Z / Ctrl+Y", "Annulla / Ripeti"],
      ["Ctrl+F / Ctrl+H", "Trova / Sostituisci"], ["Ctrl+G", "Vai a pagina o titolo"], ["Ctrl+B / I / U", "Grassetto / Corsivo / Sottolineato"], ["Ctrl+D", "Carattere…"],
      ["Ctrl+Maiusc+P", "Paragrafo…"], ["Ctrl+L / E / R / J", "Allinea sinistra / centro / destra / giustifica"], ["Ctrl+1 / 2 / 5", "Interlinea singola / doppia / 1,5"],
      ["Ctrl+Maiusc+1…4", "Titolo 1…4"], ["Ctrl+Maiusc+N", "Stile Normale"], ["Ctrl+Maiusc+L", "Elenco puntato"], ["Ctrl+Maiusc+C", "Copia formato (pennello)"], ["Ctrl+Maiusc+V", "Incolla solo testo"],
      ["Ctrl+Maiusc+E", "Revisioni on/off"], ["Ctrl+Maiusc+M", "Nuovo commento"], ["Ctrl+Maiusc+F", "Nota a piè di pagina"], ["Ctrl+Maiusc+A", "Tutto maiuscolo"], ["Ctrl+K", "Collegamento"],
      ["Ctrl+Invio", "Interruzione di pagina"], ["Maiusc+Invio", "A capo senza nuovo paragrafo"], ["Ctrl+Spazio", "Cancella formattazione caratteri"], ["Ctrl+< / Ctrl+>", "Riduci / ingrandisci carattere"],
      ["Ctrl+= / Ctrl+Maiusc+=", "Pedice / Apice"], ["F7", "Ortografia e conteggio"], ["Maiusc+F3", "Cambia maiuscole/minuscole"], ["F11", "Schermo intero"], ["Alt+lettera", "Apre il menu (es. Alt+F = File)"], ["Ctrl+clic su collegamento", "Apre il collegamento"]];
    alertBox("Scorciatoie da tastiera", `<table class="stt">${K.map(k => `<tr><td><b>${esc(k[0])}</b></td><td>${esc(k[1])}</td></tr>`).join("")}</table>`);
  }
  async function about() { let v = ""; try { v = (await api("/api/info")).version || ""; } catch (_) {}
    alertBox("G77 Documenti", `<p style="display:flex;gap:14px;align-items:center"><img src="logo64.png" width="56"><span><b style="font-size:18px">G77 Office ${esc(v)}</b><br>Documenti — videoscrittura<br><span class="muted">by Simone Gamba</span></span></p>`); }

  // =====================================================================  struttura dei menu
  const MENUS = [
    { t: "File", k: "f", items: [
      { l: "Nuovo documento", k: "Ctrl+N", ic: "＋", a: () => X.newDoc() },
      { l: "Nuovo da modello", sub: [{ l: "Lettera", a: tpl("lettera") }, { l: "Relazione", a: tpl("relazione") }, { l: "Curriculum", a: tpl("cv") }, { l: "Fattura (foglio)", a: tpl("fattura") }] },
      { l: "Apri…", k: "Ctrl+O", ic: "📂", a: A("open") }, { l: "Apri recenti", sub: () => RECENT_CACHE }, "-",
      { l: "Salva", k: "Ctrl+S", ic: "💾", a: () => ED.save() }, { l: "Salva con nome…", k: "Ctrl+Maiusc+S", a: A("saveas") },
      { l: "Esporta", sub: [{ l: "PDF…", a: A("pdf") }, { l: "Word .docx, pagina web, testo…", a: A("saveas") }] },
      { l: "Salvataggio automatico…", a: autosaveDialog }, "-",
      { l: "Anteprima di stampa", ic: "👁", a: preview }, { l: "Stampa…", k: "Ctrl+P", ic: "🖨", a: A("print") }, { l: "Imposta pagina…", a: X.pageSetup }, "-",
      { l: "Proprietà…", a: properties }, { l: "Apri G77 PDF", a: () => api("/api/pdf", {}) }, { l: "Chiudi documento", a: closeDoc } ] },
    { t: "Modifica", k: "m", items: [
      { l: "Annulla", k: "Ctrl+Z", ic: "↶", a: undo }, { l: "Ripeti", k: "Ctrl+Y", ic: "↷", a: redo }, "-",
      { l: "Taglia", k: "Ctrl+X", ic: "✂", a: () => clip("cut") }, { l: "Copia", k: "Ctrl+C", a: () => clip("copy") }, { l: "Incolla", k: "Ctrl+V", a: () => clip("paste") },
      { l: "Incolla solo testo", k: "Ctrl+Maiusc+V", a: () => clip("plain") }, { l: "Elimina", k: "Canc", a: C("delete") }, "-",
      { l: "Seleziona tutto", k: "Ctrl+A", a: C("selectAll") }, { l: "Seleziona paragrafo", a: selectBlock }, "-",
      { l: "Trova…", k: "Ctrl+F", ic: "🔍", a: () => openFind(false) }, { l: "Sostituisci…", k: "Ctrl+H", a: () => openFind(true) }, { l: "Vai a…", k: "Ctrl+G", a: goTo }, "-",
      { l: "Copia formato (pennello)", k: "Ctrl+Maiusc+C", ic: "🖌", a: copyFormat } ] },
    { t: "Visualizza", k: "v", items: [
      { l: "Layout di stampa", chk: () => !VIEW.classList.contains("weblayout"), a: () => setLayout("print") }, { l: "Layout web", chk: () => VIEW.classList.contains("weblayout"), a: () => setLayout("web") },
      { l: "Modalità lettura", a: () => reading(true) }, { l: "Schermo intero", k: "F11", a: focusMode }, "-",
      { l: "Barra degli strumenti", chk: () => OPT.toolbar, a: toggleToolbar }, { l: "Righello", chk: () => OPT.ruler, a: toggleRuler },
      { l: "Riquadro di spostamento (struttura)", chk: () => OPT.nav, a: () => toggleNav() }, { l: "Commenti e revisioni", chk: () => !cmtP.classList.contains("hidden"), a: () => toggleCmts() },
      { l: "Mostra segni di formattazione ¶", k: "Ctrl+*", chk: () => OPT.marks, a: () => toggleMarks() }, "-",
      { l: "Zoom", sub: [50, 75, 100, 125, 150, 200].map(z => ({ l: z + "%", chk: () => Math.round(D.zoom * 100) === z, a: () => zoom(z) })).concat(["-", { l: "Larghezza pagina", a: () => zoomFit("width") }, { l: "Pagina intera", a: () => zoomFit("page") }]) } ] },
    { t: "Inserisci", k: "i", items: [
      { l: "Interruzione", sub: [{ l: "Di pagina", k: "Ctrl+Invio", a: A("pagebreak") }, { l: "A capo (stesso paragrafo)", k: "Maiusc+Invio", a: () => X.insertHTML("<br>") }] }, "-",
      { l: "Tabella rapida", sub: [{ grid: true }] }, { l: "Tabella…", ic: "▦", a: A("table") }, { l: "Immagine…", ic: "🖼", a: A("image") },
      { l: "Disegno o schema", ic: "✏️", a: A("draw") }, { l: "Equazione (G77 Math)", ic: "∑", a: A("formula") },
      { l: "Casella di testo", sub: [["Blu", "#2b6cd8", "#eef4ff"], ["Verde", "#1f9d55", "#eaf7ef"], ["Gialla (nota)", "#d4a017", "#fff8dc"], ["Rossa (avviso)", "#d93025", "#fdecea"], ["Grigia", "#888888", "#f3f3f3"]]
        .map(([l, b, g]) => ({ l, a: () => X.insertHTML(`<div class="box" style="border-color:${b};background-color:${g}"><p>Testo nel riquadro</p></div><p><br></p>`) })) },
      { l: "Elenco di controllo ☐", a: checklist }, { l: "Linea orizzontale", a: A("hr") }, { l: "Riga per la firma", a: () => X.insertHTML(`<p><br></p><p>______________________________<br>${esc(OPT.author)}</p>`) }, "-",
      { l: "Collegamento…", k: "Ctrl+K", ic: "🔗", a: A("link") }, { l: "Segnalibro…", a: bookmark }, { l: "Riferimento incrociato…", a: crossRef }, "-",
      { l: "Nota a piè di pagina", k: "Ctrl+Maiusc+F", a: () => footnote("foot") }, { l: "Commento", k: "Ctrl+Maiusc+M", a: addComment }, "-",
      { l: "Intestazione e piè di pagina…", a: headerFooter }, { l: "Numeri di pagina", chk: () => !!D.page.pagenum, a: () => page({ pagenum: !D.page.pagenum }) },
      { l: "Data e ora", sub: [["long", "24 novembre 2026"], ["full", "martedì 24 novembre 2026"], ["short", "24/11/2026"], ["iso", "2026-11-24"], ["time", "Ora (11:50)"], ["dt", "Data e ora"]].map(([f, l]) => ({ l: f === "time" || f === "dt" ? l : dateLabel(f) || l, a: () => dateIns(f) })) },
      { l: "Campo", sub: [{ l: "Nome del documento", a: () => X.insertHTML(esc(D.name.replace(/\.[^.]+$/, ""))) }, { l: "Autore", a: () => X.insertHTML(esc((D.props && D.props.author) || OPT.author)) },
        { l: "Numero di parole", a: () => X.insertHTML(String(stats().words)) }, { l: "Percorso del file", a: () => X.insertHTML(esc(D.path || D.name)) }] },
      { l: "Simbolo…", ic: "Ω", a: A("special") },
      { l: "Carattere speciale", sub: [["Trattino medio –", "–"], ["Trattino lungo —", "—"], ["Spazio unificatore", " "], ["Puntini …", "…"], ["Virgolette « »", "«»"], ["Copyright ©", "©"], ["Marchio registrato ®", "®"], ["Euro €", "€"], ["Paragrafo §", "§"], ["Gradi °", "°"], ["Freccia →", "→"], ["Spunta ✓", "✓"]]
        .map(([l, c]) => ({ l, a: () => X.insertHTML(c === " " ? "&nbsp;" : esc(c)) })) },
      { l: "Capolettera", a: dropCap }, { l: "Blocchi rapidi", sub: quickMenu }, { l: "Testo da file…", a: insertFile } ] },
    { t: "Formato", k: "o", items: [
      { l: "Carattere…", k: "Ctrl+D", ic: "A", a: fontDialog }, { l: "Paragrafo…", k: "Ctrl+Maiusc+P", ic: "¶", a: paraDialog }, { l: "Bordi e sfondo…", a: bordersDialog }, "-",
      { l: "Stile del testo", sub: [{ l: "Grassetto", k: "Ctrl+B", a: C("bold") }, { l: "Corsivo", k: "Ctrl+I", a: C("italic") }, { l: "Sottolineato", k: "Ctrl+U", a: C("underline") },
        { l: "Doppia sottolineatura", a: () => applySpan({ textDecorationLine: "underline", textDecorationStyle: "double" }) }, { l: "Barrato", a: C("strikeThrough") },
        { l: "Apice", k: "Ctrl+Maiusc+=", a: C("superscript") }, { l: "Pedice", k: "Ctrl+=", a: C("subscript") }, { l: "Maiuscoletto", a: () => applySpan({ fontVariant: "small-caps" }) },
        { l: "Ombreggiato", a: () => applySpan({ textShadow: "1px 1px 2px rgba(0,0,0,.45)" }) }, { l: "Ingrandisci carattere", k: "Ctrl+>", a: () => growFont(1) }, { l: "Riduci carattere", k: "Ctrl+<", a: () => growFont(-1) }] },
      { l: "Maiuscole/minuscole", k: "Maiusc+F3", sub: [{ l: "Come in una frase.", a: () => changeCase("sent") }, { l: "minuscolo", a: () => changeCase("low") }, { l: "MAIUSCOLO", k: "Ctrl+Maiusc+A", a: () => changeCase("up") },
        { l: "Iniziali Maiuscole", a: () => changeCase("cap") }, { l: "iNVERTI mAIUSCOLE", a: () => changeCase("tog") }] },
      { l: "Stili", sub: [{ l: "Normale", k: "Ctrl+Maiusc+N", a: () => setStyleBlock("p") }, { l: "Titolo del documento", a: () => setStyleBlock("h1", "title") }, { l: "Sottotitolo", a: () => setStyleBlock("p", "subtitle") },
        { l: "Titolo 1", k: "Ctrl+Maiusc+1", a: () => setStyleBlock("h1") }, { l: "Titolo 2", k: "Ctrl+Maiusc+2", a: () => setStyleBlock("h2") }, { l: "Titolo 3", k: "Ctrl+Maiusc+3", a: () => setStyleBlock("h3") },
        { l: "Titolo 4", k: "Ctrl+Maiusc+4", a: () => setStyleBlock("h4") }, { l: "Citazione", a: () => setStyleBlock("blockquote") }, { l: "Citazione intensa", a: () => setStyleBlock("blockquote", "iquote") },
        { l: "Codice", a: () => setStyleBlock("pre") }, { l: "Didascalia", a: () => setStyleBlock("p", "caption") }] },
      { l: "Allineamento", sub: [{ l: "A sinistra", k: "Ctrl+L", a: C("justifyLeft") }, { l: "Al centro", k: "Ctrl+E", a: C("justifyCenter") }, { l: "A destra", k: "Ctrl+R", a: C("justifyRight") }, { l: "Giustificato", k: "Ctrl+J", a: C("justifyFull") }] },
      { l: "Interlinea", sub: [["1.15", "Singola", "Ctrl+1"], ["1.4", "1,15", ""], ["1.7", "1,5 righe", "Ctrl+5"], ["2.3", "Doppia", "Ctrl+2"], ["3", "2,5", ""], ["3.5", "Tripla", ""]].map(([v, l, k]) => ({ l, k, a: () => setLine(v) })) },
      { l: "Spaziatura paragrafo", sub: [...[0, 6, 12, 18, 24].map(p => ({ l: "Dopo: " + p + " pt", a: () => setAfter(p + "pt") })), "-", ...[0, 6, 12, 24].map(p => ({ l: "Prima: " + p + " pt", a: () => setBefore(p + "pt") }))] },
      { l: "Rientro", sub: [{ l: "Aumenta rientro", a: C("indent") }, { l: "Riduci rientro", a: C("outdent") }, { l: "Prima riga 1,25 cm", a: () => snap(() => blocksInSel().forEach(b => b.style.textIndent = "1.25cm")) },
        { l: "Sporgente 1,25 cm", a: () => snap(() => blocksInSel().forEach(b => { b.style.textIndent = "-1.25cm"; b.style.marginLeft = "1.25cm"; })) }, { l: "Nessun rientro", a: () => snap(() => blocksInSel().forEach(b => { b.style.textIndent = ""; b.style.marginLeft = ""; b.style.marginRight = ""; })) }] },
      { l: "Elenchi puntati", sub: [["disc", "● Pallino"], ["circle", "○ Cerchio"], ["square", "■ Quadrato"], ["'– '", "– Trattino"], ["'✓ '", "✓ Spunta"], ["'➤ '", "➤ Freccia"], ["'★ '", "★ Stella"]].map(([t, l]) => ({ l, a: () => listStyle("ul", t) })) },
      { l: "Elenchi numerati", sub: [...[["decimal", "1. 2. 3."], ["decimal-leading-zero", "01. 02. 03."], ["lower-alpha", "a. b. c."], ["upper-alpha", "A. B. C."], ["lower-roman", "i. ii. iii."], ["upper-roman", "I. II. III."]].map(([t, l]) => ({ l, a: () => listStyle("ol", t) })),
        "-", { l: "Inizia numerazione da…", a: restartNum }, { l: "Livello successivo", k: "Tab", a: C("indent") }, { l: "Livello precedente", k: "Maiusc+Tab", a: C("outdent") }] },
      { l: "Colonne", sub: [1, 2, 3].map(n => ({ l: n === 1 ? "Una" : n === 2 ? "Due" : "Tre", chk: () => +(D.page.cols || 1) === n, a: () => page({ cols: n }) })) },
      { l: "Capolettera", a: dropCap }, "-",
      { l: "Copia formato (pennello)", k: "Ctrl+Maiusc+C", ic: "🖌", a: copyFormat }, { l: "Cancella formattazione", k: "Ctrl+Spazio", ic: "⌫", a: C("removeFormat") } ] },
    { t: "Layout", k: "l", items: [
      { l: "Margini", sub: [[20, "Normali (2 cm)"], [12.7, "Stretti (1,27 cm)"], [19, "Moderati (1,9 cm)"], [25, "Ampi (2,5 cm)"], [30, "Molto ampi (3 cm)"]].map(([m, l]) => ({ l, chk: () => +D.page.margin === m, a: () => page({ margin: m }) })).concat(["-", { l: "Personalizzati…", a: X.pageSetup }]) },
      { l: "Orientamento", sub: [{ l: "Verticale", chk: () => D.page.orient !== "landscape", a: () => page({ orient: "portrait" }) }, { l: "Orizzontale", chk: () => D.page.orient === "landscape", a: () => page({ orient: "landscape" }) }] },
      { l: "Dimensioni", sub: Object.keys(X.PAGE_MM).map(k => ({ l: `${k} (${X.PAGE_MM[k][0]} × ${X.PAGE_MM[k][1]} mm)`, chk: () => D.page.size === k, a: () => page({ size: k }) })) },
      { l: "Colonne", sub: [1, 2, 3].map(n => ({ l: n + (n === 1 ? " colonna" : " colonne"), chk: () => +(D.page.cols || 1) === n, a: () => page({ cols: n }) })) },
      { l: "Interruzione di pagina", k: "Ctrl+Invio", a: A("pagebreak") }, "-",
      { l: "Filigrana", sub: [...["BOZZA", "RISERVATO", "COPIA", "URGENTE", "NON COPIARE", "CAMPIONE"].map(w => ({ l: w, chk: () => D.page.watermark === w, a: () => page({ watermark: w }) })), "-", { l: "Personalizzata…", a: customWatermark }, { l: "Rimuovi filigrana", a: () => page({ watermark: "" }) }] },
      { l: "Colore pagina…", a: pageColor },
      { l: "Bordo pagina", sub: [["", "Nessuno"], ["thin", "Linea sottile"], ["thick", "Linea spessa"], ["double", "Doppia linea"], ["gold", "Cornice oro"]].map(([b, l]) => ({ l, chk: () => (D.page.border || "") === b, a: () => page({ border: b }) })) },
      { l: "Intestazione e piè di pagina…", a: headerFooter }, { l: "Numeri di pagina", chk: () => !!D.page.pagenum, a: () => page({ pagenum: !D.page.pagenum }) },
      { l: "Sillabazione automatica", chk: () => !!D.page.hyph, a: () => page({ hyph: !D.page.hyph }) }, "-",
      { l: "Imposta pagina…", a: X.pageSetup } ] },
    { t: "Tabella", k: "t", items: [
      { l: "Inserisci tabella…", ic: "▦", a: A("table") }, { l: "Tabella rapida", sub: [{ grid: true }] }, "-",
      { l: "Inserisci", sub: [{ l: "Riga sopra", a: T("rowAbove") }, { l: "Riga sotto", a: T("rowBelow") }, { l: "Colonna a sinistra", a: T("colLeft") }, { l: "Colonna a destra", a: T("colRight") }] },
      { l: "Elimina", sub: [{ l: "Riga", a: T("delRow") }, { l: "Colonna", a: T("delCol") }, { l: "Tabella", a: T("delTable") }] },
      { l: "Unisci celle", a: mergeCells }, { l: "Dividi cella", a: splitCell }, "-",
      { l: "Stile tabella", sub: Object.keys(TSTYLES).map(k => ({ l: TSTYLES[k][0], a: () => tableStyle(k) })) },
      { l: "Colore celle…", a: cellColor }, { l: "Allineamento verticale celle", sub: [["top", "In alto"], ["middle", "Al centro"], ["bottom", "In basso"]].map(([v, l]) => ({ l, a: () => cellAlign(v) })) },
      { l: "Larghezza", sub: [{ l: "Adatta alla pagina (100%)", a: () => tableWidth("full") }, { l: "Colonne tutte uguali", a: () => tableWidth("equal") }, { l: "Adatta al contenuto", a: () => tableWidth("auto") }] },
      { l: "Posizione tabella", sub: [["left", "A sinistra"], ["center", "Al centro"], ["right", "A destra"]].map(([v, l]) => ({ l, a: () => tableAlign(v) })) },
      { l: "Prima riga come intestazione", a: T("head") }, { l: "Ripeti intestazione su ogni pagina", a: repeatHeader }, "-",
      { l: "Ordina…", a: sortTable }, { l: "Somma della colonna (cella corrente)", ic: "Σ", a: sumColumn }, "-",
      { l: "Converti testo in tabella", a: textToTable }, { l: "Converti tabella in testo", a: tableToText } ] },
    { t: "Riferimenti", k: "r", items: [
      { l: "Sommario", sub: [{ l: "Inserisci sommario", a: A("toc") }, { l: "Aggiorna sommario", a: updateToc }] }, "-",
      { l: "Nota a piè di pagina", k: "Ctrl+Maiusc+F", a: () => footnote("foot") }, { l: "Nota di chiusura", a: () => footnote("end") }, { l: "Vai alle note", a: () => { const f = $(".footnotes", pg); f ? jump(f) : toast("Nessuna nota"); } }, "-",
      { l: "Didascalia…", a: caption }, { l: "Indice delle figure e tabelle", a: tableOfFigures }, { l: "Riferimento incrociato…", a: crossRef }, { l: "Segnalibro…", a: bookmark }, "-",
      { l: "Nuova fonte e citazione…", a: addSource }, { l: "Cita una fonte", sub: citeMenu }, { l: "Inserisci / aggiorna bibliografia", a: bibliography }, "-",
      { l: "Segna voce per l'indice analitico…", a: markIndex }, { l: "Inserisci / aggiorna indice analitico", a: insertIndex } ] },
    { t: "Revisione", k: "e", items: [
      { l: "Controllo ortografico", k: "F7", chk: () => OPT.spell, a: () => { OPT.spell = !OPT.spell; saveOpt(); refreshSpell(); toast(OPT.spell ? "Controllo ortografico attivo: le parole sbagliate sono sottolineate in rosso, clic destro per i suggerimenti (Maiusc+F10)" : "Controllo ortografico disattivato"); } },
      { l: "Lingua del documento", sub: [["it-IT", "Italiano"], ["en-GB", "Inglese (Regno Unito)"], ["en-US", "Inglese (Stati Uniti)"], ["fr-FR", "Francese"], ["de-DE", "Tedesco"], ["es-ES", "Spagnolo"]].map(([c, l]) => ({ l, chk: () => (pg.lang || "it-IT") === c, a: () => setLang(c) })) },
      { l: "Conteggio parole…", ic: "#", a: wordCount }, { l: "Leggibilità (indice Gulpease)", a: readability }, { l: "Leggi ad alta voce / ferma", ic: "🔊", a: speak }, "-",
      { l: "Nuovo commento", k: "Ctrl+Maiusc+M", ic: "💬", a: addComment }, { l: "Elimina commento", a: delCommentHere }, { l: "Elimina tutti i commenti", a: delAllComments },
      { l: "Mostra commenti e revisioni", chk: () => !cmtP.classList.contains("hidden"), a: () => toggleCmts() }, "-",
      { l: "Revisioni (traccia modifiche)", k: "Ctrl+Maiusc+E", chk: () => TRACK, a: () => setTrack() },
      { l: "Accetta", sub: [{ l: "Revisioni nella selezione", a: () => acceptSel(true) }, { l: "Tutte le revisioni", a: () => acceptAll(true) }] },
      { l: "Rifiuta", sub: [{ l: "Revisioni nella selezione", a: () => acceptSel(false) }, { l: "Tutte le revisioni", a: () => acceptAll(false) }] },
      { l: "Successiva revisione o commento", a: nextChange }, { l: "Confronta con un altro documento…", a: compareDocs }, "-",
      { l: () => LOCK.on ? "Rimuovi protezione…" : "Proteggi documento…", ic: "🔒", a: protect } ] },
    { t: "Strumenti", k: "s", items: [
      { l: "Correzione automatica…", a: autocorrectDialog }, { l: "Stampa unione (lettere da elenco)…", a: mailMerge }, "-",
      { l: "Blocchi rapidi", sub: () => [{ l: "Salva selezione come blocco…", a: saveQuick }, "-", ...quickMenu()] },
      { l: "Ordina paragrafi", sub: [{ l: "A → Z", a: () => sortParas(false) }, { l: "Z → A", a: () => sortParas(true) }] },
      { l: "Pulisci spazi doppi", a: cleanSpaces }, { l: "Elimina paragrafi vuoti", a: removeEmpty }, "-",
      { l: "Conteggio parole…", a: wordCount }, { l: "Salvataggio automatico e autore…", a: autosaveDialog } ] },
    { t: "Aiuto", k: "a", items: [{ l: "Scorciatoie da tastiera", a: shortcuts }, { l: "Informazioni su G77 Office", a: about }] },
  ];
  function dateLabel(f) { const d = new Date(); if (f === "long") return `${d.getDate()} ${ITA_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (f === "full") return d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); if (f === "short") return d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }); if (f === "iso") return d.toISOString().slice(0, 10); }
  function growFont(d) { const n = node(); if (!n) return; const cur = Math.round(parseFloat(getComputedStyle(n).fontSize) * 0.75 * 2) / 2; const i = SIZES.findIndex(s => s >= cur);
    const nx = d > 0 ? SIZES[Math.min(SIZES.length - 1, SIZES[i] === cur ? i + 1 : i)] : SIZES[Math.max(0, i - 1)]; X.setSize(nx); }

  bar.innerHTML = MENUS.map((m, i) => `<button class="mtop" data-m="${i}">${m.t.replace(new RegExp(m.k, "i"), x => `<u>${x}</u>`)}</button>`).join("") +
    `<span class="mfill"></span><button class="mquick" data-q="find" title="Trova (Ctrl+F)">🔍</button><button class="mquick" data-q="paint" title="Copia formato">🖌</button><button class="mquick" data-q="cmt" title="Nuovo commento">💬</button>`;
  bar.addEventListener("mousedown", e => { e.preventDefault(); const b = e.target.closest(".mtop"); if (b) { if (OPEN === b) closeMenus(); else { refreshRecent(); openTop(b); } return; }
    const q = e.target.closest(".mquick"); if (q) ({ find: () => openFind(false), paint: copyFormat, cmt: addComment })[q.dataset.q](); });
  bar.addEventListener("mouseover", e => { const b = e.target.closest(".mtop"); if (b && OPEN && OPEN !== b) openTop(b); });

  // ---------- menu contestuale
  pg.addEventListener("contextmenu", e => {
    if (e.ctrlKey || e.shiftKey) return; // Ctrl/Maiusc + clic destro = menu del browser (suggerimenti ortografici)
    const s = sel(); if (s.rangeCount) X.savedRange = s.getRangeAt(0).cloneRange();
    e.preventDefault(); closeMenus(); refreshRecent();
    const inCell = !!X.curCell(), hasSel = !!selText(), onLink = e.target.closest("a[href]"), onCmt = e.target.closest("span.cmt"), onTrk = e.target.closest("ins.trk,del.trk");
    const items = [{ l: "Taglia", k: "Ctrl+X", ic: "✂", a: () => clip("cut"), dis: () => !hasSel }, { l: "Copia", k: "Ctrl+C", a: () => clip("copy"), dis: () => !hasSel },
      { l: "Incolla", k: "Ctrl+V", a: () => clip("paste") }, { l: "Incolla solo testo", a: () => clip("plain") }, "-",
      { l: "Carattere…", ic: "A", a: fontDialog }, { l: "Paragrafo…", ic: "¶", a: paraDialog }, { l: "Stili", sub: MENUS[4].items.find(i => i.l === "Stili").sub },
      { l: "Elenchi", sub: [{ l: "Puntato", a: C("insertUnorderedList") }, { l: "Numerato", a: C("insertOrderedList") }] }, "-"];
    if (onLink) items.push({ l: "Apri collegamento", a: () => openLink(onLink) }, { l: "Modifica collegamento…", a: async () => { const u = await promptBox("Collegamento", "Indirizzo", onLink.getAttribute("href")); if (u) snap(() => onLink.setAttribute("href", u)); } },
      { l: "Rimuovi collegamento", a: () => snap(() => onLink.replaceWith(...onLink.childNodes)) }, "-");
    else items.push({ l: "Collegamento…", ic: "🔗", a: A("link") });
    if (onCmt) items.push({ l: "Elimina commento", a: () => snap(() => onCmt.replaceWith(...onCmt.childNodes)) }); else items.push({ l: "Nuovo commento", ic: "💬", a: addComment, dis: () => !hasSel });
    if (onTrk) items.push({ l: "Accetta questa revisione", a: () => snap(() => acceptEl(onTrk, true)) }, { l: "Rifiuta questa revisione", a: () => snap(() => acceptEl(onTrk, false)) });
    if (hasSel) items.push({ l: "Cerca «" + selText().trim().slice(0, 18) + "» nel documento", a: () => openFind(false) });
    if (inCell) items.push("-", { l: "Tabella", sub: MENUS[6].items.slice(2).filter(x => x !== "-") });
    if (OPT.spell) items.push("-", { l: "Suggerimenti ortografici: Maiusc + clic destro sulla parola", dis: () => true });
    openDrop(items, e.clientX, e.clientY);
  });
  function openLink(a) { const h = a.getAttribute("href") || ""; if (h.startsWith("#")) { const t = pg.querySelector(h.replace(/([^\w#-])/g, "\\$1")) || document.getElementById(h.slice(1)); if (t) jump(t); } else api("/api/link", { url: h }); }
  pg.addEventListener("click", e => { const a = e.target.closest("a[href]"); if (a && (e.ctrlKey || a.classList.contains("xref") && e.altKey)) { e.preventDefault(); openLink(a); } const f = e.target.closest("sup.fnref a"); if (f && e.ctrlKey) { e.preventDefault(); } });

  // ---------- Ctrl+Maiusc+V: incolla solo testo
  let PLAIN = false;
  document.addEventListener("keydown", e => { if (CURVIEW === "doc" && e.ctrlKey && e.shiftKey && !e.altKey && e.key.toLowerCase() === "v") { PLAIN = true; setTimeout(() => PLAIN = false, 400); } }, true);
  pg.addEventListener("paste", e => { if (!PLAIN) return; PLAIN = false; e.preventDefault(); e.stopImmediatePropagation();
    document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); X.setDirty(true); }, true);

  // ---------- tastiera
  document.addEventListener("keydown", e => {
    if (CURVIEW !== "doc") return;
    if (menuKeys(e)) return;
    if (!$("#modal").classList.contains("hidden") || document.querySelector(".pvw")) return;
    const k = e.key, K = k.toLowerCase(), ctrl = e.ctrlKey && !e.altKey, cs = ctrl && e.shiftKey;
    // Alt+lettera apre il menu (non con AltGr)
    if (e.altKey && !e.ctrlKey && !e.shiftKey && /^[a-z]$/.test(K)) { const i = MENUS.findIndex(m => m.k === K); if (i >= 0) { e.preventDefault(); refreshRecent(); openTop($$(".menubar .mtop")[i]); setTimeout(hotFirst, 0); return; } }
    if (k === "Escape" && PAINT) { PAINT = null; pg.classList.remove("painter"); return; }
    const inPg = pg.contains(document.activeElement) || document.activeElement === pg || document.activeElement === document.body;
    let f = null;
    if (ctrl && !e.shiftKey && K === "f") f = () => openFind(false);
    else if (ctrl && !e.shiftKey && K === "h") f = () => openFind(true);
    else if (ctrl && !e.shiftKey && K === "g") f = goTo;
    else if (ctrl && !e.shiftKey && K === "z" && inPg) f = undo;
    else if (ctrl && (K === "y" || (e.shiftKey && K === "z")) && inPg) f = redo;
    else if (k === "F7") f = () => { if (!OPT.spell) { OPT.spell = true; saveOpt(); refreshSpell(); } wordCount(); };
    else if (k === "F11") f = focusMode;
    else if (e.shiftKey && k === "F3" && inPg) f = () => { const t = selText(); changeCase(t === t.toUpperCase() ? "low" : t === t.toLowerCase() ? "cap" : "up"); };
    else if (!inPg || !ctrl) { /* niente */ }
    else if (cs && K === "c") f = copyFormat;
    else if (cs && K === "e") f = () => setTrack();
    else if (cs && K === "m") f = addComment;
    else if (cs && K === "f") f = () => footnote("foot");
    else if (cs && K === "a") f = () => changeCase("up");
    else if (cs && K === "p") f = paraDialog;
    else if (cs && K === "n") f = () => setStyleBlock("p");
    else if (cs && K === "l") f = C("insertUnorderedList");
    else if (cs && /^(digit[1-4])$/i.test(e.code)) f = () => setStyleBlock("h" + e.code.slice(-1));
    else if (cs && (K === "+" || e.code === "Equal" || e.code === "BracketRight")) f = C("superscript");
    else if (!e.shiftKey && (K === "=" || e.code === "Equal")) f = C("subscript");
    else if (!e.shiftKey && K === "d") f = fontDialog;
    else if (!e.shiftKey && K === "l") f = C("justifyLeft");
    else if (!e.shiftKey && K === "e") f = C("justifyCenter");
    else if (!e.shiftKey && K === "r") f = C("justifyRight");
    else if (!e.shiftKey && K === "j") f = C("justifyFull");
    else if (!e.shiftKey && K === "1") f = () => setLine("1.15");
    else if (!e.shiftKey && K === "2") f = () => setLine("2.3");
    else if (!e.shiftKey && K === "5") f = () => setLine("1.7");
    else if (!e.shiftKey && k === " ") f = C("removeFormat");
    else if (k === ">" || (e.shiftKey && e.code === "IntlBackslash")) f = () => growFont(1);
    else if (k === "<") f = () => growFont(-1);
    else if (k === "*" || (cs && e.code === "Digit8")) f = () => toggleMarks();
    if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); }
  }, true);

  // ---------- caricamento documento, impostazioni iniziali
  ED.onLoad = () => { HIST.length = 0; REDO.length = 0; LOCK.on = false; pg.contentEditable = VIEW.classList.contains("reading") ? "false" : "true"; VIEW.classList.remove("locked");
    const b = $(".biblio", pg); try { D.sources = b ? JSON.parse(b.dataset.sources || "[]") : []; } catch (_) { D.sources = []; }
    $$("span.cmt", pg).forEach(c => c.title = (c.dataset.a || "") + ": " + (c.dataset.c || "")); refreshPanes(); if (!fb.classList.contains("hidden")) doFind(); };
  pg.lang = OPT.lang; pg.spellcheck = OPT.spell; toggleMarks(OPT.marks); navP.classList.toggle("hidden", !OPT.nav); $(".tbar", VIEW).classList.toggle("hidden", !OPT.toolbar);
  const act0 = ED.activate; ED.activate = function () { act0.call(this); drawRuler(); refreshPanes(); };
  ED._menu = { MENUS, undo, redo, snap, openFind, doFind, replaceAll, setTrack, acceptAll, footnote, addComment, mergeCells, tableStyle, sortTable, compareDocs, lcs, stats, applySpan, OPT, isTracking: () => TRACK };
  refreshRecent();
})();
