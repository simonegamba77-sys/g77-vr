// G77 Base — database (tabelle, query, maschere, report) — by Simone Gamba
"use strict";
(function () {
  const B = { path: null, name: "", info: null, obj: null, mode: "data", page: 0, order: null, desc: false, search: "", data: null, sel: new Set(), rec: 0, lastSql: "" };
  const PAGE = 200;
  const view = document.createElement("section"); view.id = "view-base"; view.className = "view editor";
  view.innerHTML = `<div class="tbar"><div class="tg">
      <button class="tb" data-b="new" title="Nuovo database">＋<span>Nuovo</span></button>
      <button class="tb" data-b="example" title="Database d'esempio (clienti e ordini)">★<span>Esempio</span></button>
      <button class="tb" data-b="open" title="Apri database">📂<span>Apri</span></button>
      <button class="tb" data-b="newtable" title="Crea una tabella">▦<span>Nuova tabella</span></button>
      <button class="tb" data-b="import" title="Importa una tabella da CSV o Excel">⇩<span>Importa</span></button>
      <button class="tb" data-b="newquery" title="Nuova query SQL">?<span>Nuova query</span></button>
      <button class="tb" data-b="wizard" title="Query guidata, senza scrivere SQL">✨<span>Query guidata</span></button></div>
    <div class="tg" id="bModes">
      <button class="ib wide" data-mode="data" title="Foglio dati">Dati</button>
      <button class="ib wide" data-mode="form" title="Maschera: una scheda alla volta">Maschera</button>
      <button class="ib wide" data-mode="struct" title="Struttura della tabella">Struttura</button>
      <button class="ib wide" data-mode="report" title="Report da stampare o esportare in PDF">Report</button></div>
    <div class="tg"><button class="ib wide" data-b="xlsx" title="Esporta in Excel">→ Excel</button><button class="ib wide" data-b="csv" title="Esporta in CSV">→ CSV</button></div></div>
    <div class="base-body"><div class="base-side" id="bSide"></div><div class="base-main" id="bMain"></div></div>
    <div class="statusbar"><span id="bStatus"></span><span id="bInfo"></span></div>`;
  $("main").appendChild(view);
  const side = $("#bSide"), main = $("#bMain");
  const db = (op, x) => api("/api/db", { op, path: B.path, ...x });
  const fmt = v => v === null || v === undefined ? "" : typeof v === "number" ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(6)).replace(".", ",")) : String(v);
  const show = (v, col) => { if (v === null || v === undefined) return "";
    if (col && col.label === "Sì/No") return v ? "☑" : "☐";
    if (col && col.label === "Valuta" && typeof v === "number") return v.toLocaleString("it-IT", { style: "currency", currency: "EUR" });
    if (col && col.label === "Data" && /^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y, m, d] = v.split("-"); return `${d}/${m}/${y}`; }
    return fmt(v); };
  function status(msg) { $("#bStatus").textContent = B.path ? B.name + "  —  " + B.path : "Nessun database aperto"; if (msg !== undefined) $("#bInfo").textContent = msg; }

  async function refreshInfo() { if (!B.path) return; const r = await db("info"); if (!r.ok) return alertBox("Database", esc(r.msg)); B.info = r; drawSide(); }
  function drawSide() {
    if (!B.path) { side.innerHTML = ""; return; }
    const I = B.info || { tables: [], queries: [] };
    const ico = t => t.view ? "👁" : "▦";
    side.innerHTML = `<h4>Tabelle</h4>${I.tables.filter(t => !t.view).map(t => `<div class="bit${B.obj && B.obj.type === "table" && B.obj.name === t.name ? " on" : ""}" data-t="${esc(t.name)}">${ico(t)} <span style="flex:1">${esc(t.name)}</span><span class="small muted">${t.rows ?? ""}</span></div>`).join("") || '<p class="small muted" style="margin:4px 8px">Nessuna tabella</p>'}
      ${I.tables.some(t => t.view) ? `<h4>Viste</h4>${I.tables.filter(t => t.view).map(t => `<div class="bit${B.obj && B.obj.name === t.name ? " on" : ""}" data-t="${esc(t.name)}">${ico(t)} ${esc(t.name)}</div>`).join("")}` : ""}
      <h4>Query salvate</h4>${I.queries.map(q => `<div class="bit${B.obj && B.obj.type === "query" && B.obj.name === q.name ? " on" : ""}" data-q="${esc(q.name)}">? ${esc(q.name)}</div>`).join("") || '<p class="small muted" style="margin:4px 8px">Nessuna query</p>'}
      <p class="small muted" style="margin:16px 8px">Clic destro su una tabella o query per rinominarla o eliminarla.</p>`;
  }
  side.addEventListener("click", e => { const t = e.target.closest("[data-t]"), q = e.target.closest("[data-q]");
    if (t) openObj({ type: "table", name: t.dataset.t }); if (q) openObj({ type: "query", name: q.dataset.q }); });
  side.addEventListener("contextmenu", async e => {
    const t = e.target.closest("[data-t]"), q = e.target.closest("[data-q]"); if (!t && !q) return; e.preventDefault();
    const name = (t || q).dataset.t || (q && q.dataset.q);
    const a = await modal(name, "<p>Cosa vuoi fare?</p>", [{ label: "Annulla", value: null, cancel: true }, { label: "Rinomina", value: "ren" }, { label: "Elimina", value: "del", kind: "danger" }]);
    if (a === "ren") { const n = await promptBox("Rinomina", "Nuovo nome", name); if (!n || n === name) return;
      const r = t ? await db("alter", { table: name, what: "rename", args: { new: n } }) : await db("savequery", { name: n, old: name, sql: B.info.queries.find(x => x.name === name).sql });
      if (!r.ok) return alertBox("Errore", esc(r.msg)); if (B.obj && B.obj.name === name) B.obj.name = n; refreshInfo(); }
    if (a === "del") { if (!(await confirmBox("Elimina", `Eliminare definitivamente «${esc(name)}»${t ? " con tutti i suoi dati" : ""}?`, "Elimina"))) return;
      const r = t ? await db("alter", { table: name, what: "drop" }) : await db("delquery", { name }); if (!r.ok) return alertBox("Errore", esc(r.msg));
      if (B.obj && B.obj.name === name) { B.obj = null; main.innerHTML = ""; } refreshInfo(); }
  });

  // ------------------------------------------------------------------ apertura di tabelle e query
  function openObj(o) { B.obj = o; B.page = 0; B.order = null; B.desc = false; B.search = ""; B.sel.clear(); B.rec = 0;
    if (o.type === "query" && B.mode === "struct") B.mode = "data"; drawSide(); render(); }
  function setMode(m) { B.mode = m; $$("#bModes [data-mode]").forEach(b => b.classList.toggle("on", b.dataset.mode === m)); render(); }
  $$("#bModes [data-mode]").forEach(b => b.onclick = () => { if (!B.obj) return toast("Scegli prima una tabella o una query"); setMode(b.dataset.mode); });
  const tableInfo = () => B.info && B.obj && B.info.tables.find(t => t.name === B.obj.name);
  const querySql = () => B.obj.type === "query" ? (B.info.queries.find(q => q.name === B.obj.name) || {}).sql || "" : `SELECT * FROM "${B.obj.name.replace(/"/g, '""')}"`;

  async function render() {
    $$("#bModes [data-mode]").forEach(b => b.classList.toggle("on", b.dataset.mode === B.mode));
    if (!B.path) { main.innerHTML = `<div class="form-view"><div class="form-card"><h2 style="margin-top:0">G77 Base</h2>
      <p class="muted">Database come LibreOffice Base o Access: tabelle, query, maschere e report, in un unico file .g77db (formato SQLite standard).</p>
      <div class="form-nav"><button class="btn primary" data-b2="new">Nuovo database</button><button class="btn" data-b2="example">Database d'esempio</button><button class="btn" data-b2="open">Apri…</button></div></div></div>`;
      $$("[data-b2]", main).forEach(b => b.onclick = () => action(b.dataset.b2)); status(); return; }
    if (!B.obj) { main.innerHTML = `<div class="form-view"><p class="muted">Scegli una tabella o una query a sinistra, oppure creane una nuova.</p></div>`; status(""); return; }
    if (B.obj.type === "query" && B.obj.edit) return renderQuery();
    if (B.mode === "struct") return renderStruct();
    if (B.mode === "report") return renderReport();
    if (B.obj.type === "query") return renderQuery();
    if (B.mode === "form") return renderForm();
    return renderData();
  }

  // ------------------------------------------------------------------ foglio dati
  async function loadRows() {
    const r = await db("rows", { table: B.obj.name, limit: PAGE, offset: B.page * PAGE, order: B.order, desc: B.desc, search: B.search });
    if (!r.ok) { alertBox("Database", esc(r.msg)); return null; } B.data = r; return r;
  }
  async function renderData() {
    const r = await loadRows(); if (!r) return;
    const cols = r.cols, ro = r.view;
    main.innerHTML = `<div class="base-tools"><input id="bSearch" placeholder="Cerca in tutti i campi…" value="${esc(B.search)}" style="width:240px">
      ${ro ? '<span class="muted">Vista: sola lettura</span>' : `<button class="btn primary" id="bAdd">＋ Nuovo record</button><button class="btn" id="bDel">Elimina selezionati</button>`}
      <span style="flex:1"></span><button class="chip" id="bPrev">◀</button><span class="small muted">${r.total ? B.page * PAGE + 1 : 0}–${Math.min(r.total, (B.page + 1) * PAGE)} di ${r.total}</span><button class="chip" id="bNext">▶</button></div>
      <div class="dgrid-wrap"><table class="dgrid"><thead><tr><th class="rn">#</th>${cols.map(c => `<th data-o="${esc(c.name)}" title="${esc(c.label)}${c.pk ? " · chiave" : ""}${c.notnull ? " · obbligatorio" : ""}">${esc(c.name)}${B.order === c.name ? (B.desc ? " ▼" : " ▲") : ""}</th>`).join("")}</tr></thead>
      <tbody>${r.rows.map((row, i) => `<tr data-rid="${row[0]}"${B.sel.has(row[0]) ? ' class="selr"' : ""}><td class="rn">${B.page * PAGE + i + 1}</td>${cols.map((c, j) => {
        const v = row[j + 1]; const ed = !ro && !(c.pk && c.label === "Automatico (ID)");
        return c.label === "Sì/No" && ed ? `<td data-c="${esc(c.name)}" data-bool="${v ? 1 : 0}" style="cursor:pointer;text-align:center">${show(v, c)}</td>`
          : `<td data-c="${esc(c.name)}"${ed ? ' contenteditable="plaintext-only"' : ""}${typeof v === "number" ? ' style="text-align:right"' : ""}>${esc(c.label === "Valuta" ? fmt(v) : show(v, c))}</td>`; }).join("")}</tr>`).join("")}
      ${ro ? "" : `<tr class="new"><td class="rn">＊</td>${cols.map(c => `<td data-new="${esc(c.name)}" contenteditable="plaintext-only"></td>`).join("")}</tr>`}</tbody></table></div>`;
    status(`${r.total} record · clic sull'intestazione per ordinare · scrivi nell'ultima riga per aggiungere`);
    const se = $("#bSearch"); se.oninput = () => { clearTimeout(se.t); se.t = setTimeout(() => { B.search = se.value; B.page = 0; renderData().then(() => { const s = $("#bSearch"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }); }, 300); };
    $("#bPrev").onclick = () => { if (B.page > 0) { B.page--; renderData(); } };
    $("#bNext").onclick = () => { if ((B.page + 1) * PAGE < r.total) { B.page++; renderData(); } };
    $$("th[data-o]", main).forEach(th => th.onclick = () => { if (B.order === th.dataset.o) B.desc = !B.desc; else { B.order = th.dataset.o; B.desc = false; } renderData(); });
    if (ro) return;
    $("#bAdd").onclick = () => { const f = $("tr.new td[data-new]", main); f.focus(); };
    $("#bDel").onclick = async () => { if (!B.sel.size) return toast("Seleziona le righe facendo clic sul numero a sinistra");
      if (!(await confirmBox("Elimina", `Eliminare ${B.sel.size} record?`, "Elimina"))) return; const d = await db("delete", { table: B.obj.name, rids: [...B.sel] });
      if (!d.ok) return alertBox("Errore", esc(d.msg)); B.sel.clear(); renderData(); refreshInfo(); };
    $$("td.rn", main).forEach(td => td.onclick = () => { const tr = td.parentNode; const rid = +tr.dataset.rid; if (!rid) return;
      B.sel.has(rid) ? B.sel.delete(rid) : B.sel.add(rid); tr.classList.toggle("selr"); });
    $$("td[data-bool]", main).forEach(td => td.onclick = async () => { const v = td.dataset.bool === "1" ? "0" : "1";
      const x = await db("cell", { table: B.obj.name, rid: +td.parentNode.dataset.rid, col: td.dataset.c, value: v }); if (!x.ok) return alertBox("Errore", esc(x.msg));
      td.dataset.bool = x.value ? "1" : "0"; td.textContent = x.value ? "☑" : "☐"; });
    $$("td[data-c][contenteditable]", main).forEach(td => {
      td.onfocus = () => { td.dataset.orig = td.textContent; };
      td.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); td.blur(); const tr = td.parentNode.nextElementSibling; const n = tr && tr.children[td.cellIndex]; if (n && n.isContentEditable) n.focus(); }
        if (e.key === "Escape") { td.textContent = td.dataset.orig; td.blur(); } };
      td.onblur = async () => { if (td.textContent === td.dataset.orig) return;
        const x = await db("cell", { table: B.obj.name, rid: +td.parentNode.dataset.rid, col: td.dataset.c, value: td.textContent });
        if (!x.ok) { td.textContent = td.dataset.orig; return alertBox("Valore non salvato", esc(x.msg)); }
        const c = r.cols.find(c => c.name === td.dataset.c); td.textContent = c.label === "Valuta" ? fmt(x.value) : show(x.value, c); toast("Salvato"); };
    });
    const nr = $("tr.new", main);
    nr.addEventListener("focusout", () => setTimeout(async () => { if (nr.contains(document.activeElement)) return;
      const vals = {}; $$("td[data-new]", nr).forEach(td => { if (td.textContent.trim()) vals[td.dataset.new] = td.textContent; });
      if (!Object.keys(vals).length) return; const x = await db("insert", { table: B.obj.name, values: vals });
      if (!x.ok) return alertBox("Record non aggiunto", esc(x.msg)); toast("Record aggiunto"); await renderData(); refreshInfo();
      const f = $("tr.new td[data-new]", main); if (f) f.focus(); }, 30));
    $$("td[data-new]", nr).forEach(td => td.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); document.activeElement.blur(); } });
  }

  // ------------------------------------------------------------------ maschera (una scheda alla volta)
  async function renderForm() {
    const r = await db("rows", { table: B.obj.name, limit: 1, offset: B.rec, order: B.order, desc: B.desc, search: B.search }); if (!r.ok) return alertBox("Database", esc(r.msg));
    const tot = r.total, row = r.rows[0], isNew = B.rec >= tot;
    main.innerHTML = `<div class="form-view"><div class="form-card"><h2 style="margin-top:0">${esc(B.obj.name)} <span class="small muted">${isNew ? "nuovo record" : `record ${B.rec + 1} di ${tot}`}</span></h2>
      ${r.cols.map((c, j) => { const v = isNew ? "" : row[j + 1]; const ro = r.view || (c.pk && c.label === "Automatico (ID)");
        const inp = c.label === "Testo lungo" ? `<textarea data-f="${esc(c.name)}" rows="3" ${ro ? "disabled" : ""}>${esc(fmt(v))}</textarea>`
          : c.label === "Sì/No" ? `<input type="checkbox" data-f="${esc(c.name)}" ${v ? "checked" : ""} ${ro ? "disabled" : ""} style="flex:none;width:20px;height:20px">`
          : `<input data-f="${esc(c.name)}" value="${esc(c.label === "Data" ? show(v, c) : fmt(v))}" ${ro ? "disabled" : ""} placeholder="${esc(c.label)}">`;
        return `<div class="fr"><label>${esc(c.name)}${c.notnull ? " *" : ""}</label>${inp}</div>`; }).join("")}
      <div class="form-nav"><button class="chip" data-n="first">⏮</button><button class="chip" data-n="prev">◀</button><button class="chip" data-n="next">▶</button><button class="chip" data-n="last">⏭</button>
        <span style="flex:1"></span>${r.view ? "" : `<button class="btn" data-n="new">Nuovo</button>${isNew ? "" : '<button class="btn danger" data-n="del">Elimina</button>'}<button class="btn primary" data-n="save">Salva</button>`}</div></div></div>`;
    status(isNew ? "Compila i campi e premi Salva" : "Modifica i campi e premi Salva (Invio)");
    const values = () => { const o = {}; $$("[data-f]", main).forEach(el => { if (el.disabled) return; o[el.dataset.f] = el.type === "checkbox" ? (el.checked ? "1" : "0") : el.value; }); return o; };
    const go = async n => {
      if (n === "save") { const x = isNew ? await db("insert", { table: B.obj.name, values: values() }) : await db("update", { table: B.obj.name, rid: row[0], values: values() });
        if (!x.ok) return alertBox("Non salvato", esc(x.msg)); toast("Salvato"); refreshInfo(); if (isNew) B.rec = tot; return renderForm(); }
      if (n === "del") { if (!(await confirmBox("Elimina", "Eliminare questo record?", "Elimina"))) return; const x = await db("delete", { table: B.obj.name, rids: [row[0]] });
        if (!x.ok) return alertBox("Errore", esc(x.msg)); B.rec = Math.max(0, B.rec - 1); refreshInfo(); return renderForm(); }
      B.rec = { first: 0, prev: Math.max(0, B.rec - 1), next: Math.min(tot, B.rec + 1), last: Math.max(0, tot - 1), new: tot }[n]; renderForm();
    };
    $$("[data-n]", main).forEach(b => b.onclick = () => go(b.dataset.n));
    $$("input[data-f]", main).forEach(i => i.onkeydown = e => { if (e.key === "Enter") go("save"); });
  }

  // ------------------------------------------------------------------ struttura
  async function renderStruct() {
    const t = tableInfo(); if (!t) return;
    main.innerHTML = `<div class="base-tools"><b>Struttura di ${esc(t.name)}</b><span style="flex:1"></span>${t.view ? "" : '<button class="btn primary" id="bAddCol">＋ Aggiungi campo</button>'}</div>
      <div class="dgrid-wrap"><table class="dgrid"><thead><tr><th>Campo</th><th>Tipo</th><th>Obbligatorio</th><th>Chiave</th><th>Predefinito</th><th></th></tr></thead><tbody>
      ${t.cols.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.label)}</td><td>${c.notnull ? "sì" : ""}</td><td>${c.pk ? "🔑" : ""}</td><td>${esc(c.default ?? "")}</td>
        <td>${t.view ? "" : `<button class="chip" data-rc="${esc(c.name)}">rinomina</button>${c.pk ? "" : `<button class="chip" data-dc="${esc(c.name)}">elimina</button>`}`}</td></tr>`).join("")}</tbody></table></div>`;
    status(`${t.cols.length} campi`);
    if (t.view) return;
    $("#bAddCol").onclick = async () => { const v = await modal("Aggiungi campo", `<label class="f">Nome</label><input type="text" id="ncN"><label class="f">Tipo</label>
      <select id="ncT">${["Testo", "Testo lungo", "Intero", "Decimale", "Valuta", "Data", "Data e ora", "Sì/No"].map(x => `<option>${x}</option>`).join("")}</select>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Aggiungi", value: "ok", kind: "primary", check: () => !!$("#ncN").value.trim() }]);
      if (v !== "ok") return; const x = await db("alter", { table: t.name, what: "addcol", args: { name: $("#ncN").value.trim(), label: $("#ncT").value } });
      if (!x.ok) return alertBox("Errore", esc(x.msg)); await refreshInfo(); renderStruct(); };
    $$("[data-rc]", main).forEach(b => b.onclick = async () => { const n = await promptBox("Rinomina campo", "Nuovo nome", b.dataset.rc); if (!n) return;
      const x = await db("alter", { table: t.name, what: "renamecol", args: { name: b.dataset.rc, new: n } }); if (!x.ok) return alertBox("Errore", esc(x.msg)); await refreshInfo(); renderStruct(); });
    $$("[data-dc]", main).forEach(b => b.onclick = async () => { if (!(await confirmBox("Elimina campo", `Eliminare il campo «${esc(b.dataset.dc)}» e i suoi dati?`, "Elimina"))) return;
      const x = await db("alter", { table: t.name, what: "dropcol", args: { name: b.dataset.dc } }); if (!x.ok) return alertBox("Errore", esc(x.msg)); await refreshInfo(); renderStruct(); });
  }

  // ------------------------------------------------------------------ query
  function resultTable(r) {
    return `<table class="dgrid"><thead><tr>${r.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${r.rows.map(row => `<tr>${row.map(v => `<td${typeof v === "number" ? ' style="text-align:right"' : ""}>${esc(fmt(v))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  async function renderQuery() {
    const sql = B.obj.sql ?? querySql();
    main.innerHTML = `<textarea id="bSql" spellcheck="false">${esc(sql)}</textarea>
      <div class="base-tools"><button class="btn primary" id="bRun">▶ Esegui (F5)</button><button class="btn" id="bSaveQ">Salva query</button>
      <span class="small muted">SQL standard (SQLite). Esempio: SELECT * FROM "Clienti" WHERE "Città" = 'Milano' ORDER BY "Cognome"</span></div>
      <div class="dgrid-wrap" id="bRes"></div>`;
    const run = async () => { const s = $("#bSql").value; B.lastSql = s; B.obj.sql = s; const r = await db("sql", { sql: s });
      if (!r.ok) { $("#bRes").innerHTML = `<p style="color:#c00;padding:12px">⚠ ${esc(r.msg)}</p>`; return status("Errore"); }
      if (!r.cols.length) { $("#bRes").innerHTML = `<p style="color:#000;padding:12px">Comando eseguito: ${r.changed} righe modificate.</p>`; refreshInfo(); return status(""); }
      $("#bRes").innerHTML = resultTable(r); status(`${r.rows.length}${r.more ? "+" : ""} righe`); };
    $("#bRun").onclick = run; $("#bSql").onkeydown = e => { if (e.key === "F5" || (e.ctrlKey && e.key === "Enter")) { e.preventDefault(); run(); } };
    $("#bSaveQ").onclick = async () => { const n = await promptBox("Salva query", "Nome della query", B.obj.type === "query" && B.obj.name !== "(nuova)" ? B.obj.name : "Query " + ((B.info.queries.length || 0) + 1));
      if (!n) return; const x = await db("savequery", { name: n, sql: $("#bSql").value, old: B.obj.type === "query" && B.obj.name !== "(nuova)" ? B.obj.name : null });
      if (!x.ok) return alertBox("Errore", esc(x.msg)); B.obj = { type: "query", name: n }; await refreshInfo(); toast("Query salvata"); };
    run();
  }

  // ------------------------------------------------------------------ report
  async function renderReport() {
    const sql = B.obj.sql ?? querySql();
    const r = await db("sql", { sql }); if (!r.ok) return alertBox("Report", esc(r.msg));
    const nums = r.cols.filter((c, j) => r.rows.some(x => typeof x[j] === "number"));
    main.innerHTML = `<div class="base-tools"><label>Titolo <input id="rT" value="${esc(B.obj.name)}"></label>
      <label>Raggruppa per <select id="rG"><option value="">—</option>${r.cols.map(c => `<option>${esc(c)}</option>`).join("")}</select></label>
      <label>Totali di <select id="rS"><option value="">—</option>${nums.map(c => `<option>${esc(c)}</option>`).join("")}</select></label>
      <button class="btn primary" id="rPdf">PDF / PDF-A</button><button class="btn" id="rPrint">Stampa</button></div><div class="dgrid-wrap" id="rPrev" style="padding:20px"></div>`;
    const build = () => reportHtml(r, $("#rT").value, $("#rG").value, $("#rS").value);
    const prev = () => { $("#rPrev").innerHTML = `<iframe style="width:100%;height:100%;min-height:600px;border:0;background:#fff" srcdoc="${esc(build())}"></iframe>`; };
    ["#rT", "#rG", "#rS"].forEach(s => $(s).oninput = $(s).onchange = prev); prev();
    $("#rPdf").onclick = () => exportDialog("base", () => ({ html: build() }), $("#rT").value || "Report");
    $("#rPrint").onclick = () => printHtml(build());
    status(`${r.rows.length} righe nel report`);
  }
  function reportHtml(r, title, groupBy, sumCol) {
    const gi = r.cols.indexOf(groupBy), si = r.cols.indexOf(sumCol);
    const money = v => typeof v === "number" ? v.toLocaleString("it-IT", { maximumFractionDigits: 2 }) : esc(fmt(v));
    const head = `<tr>${r.cols.map((c, j) => j === gi ? "" : `<th>${esc(c)}</th>`).join("")}</tr>`;
    const line = row => `<tr>${row.map((v, j) => j === gi ? "" : `<td${typeof v === "number" ? ' class="n"' : ""}>${money(v)}</td>`).join("")}</tr>`;
    const total = rows => si < 0 ? "" : `<tr class="tot">${r.cols.map((c, j) => j === gi ? "" : `<td class="n">${j === si ? money(rows.reduce((t, x) => t + (+x[si] || 0), 0)) : j === (gi === 0 ? 1 : 0) ? "Totale" : ""}</td>`).join("")}</tr>`;
    let body = "";
    if (gi >= 0) { const groups = new Map(); for (const row of r.rows) { const k = fmt(row[gi]); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(row); }
      for (const [k, rows] of groups) body += `<h2>${esc(groupBy)}: ${esc(k || "(vuoto)")} <small>${rows.length}</small></h2><table>${head}${rows.map(line).join("")}${total(rows)}</table>`; }
    else body = `<table>${head}${r.rows.map(line).join("")}${total(r.rows)}</table>`;
    return `<!DOCTYPE html><html lang="it-IT"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      @page{size:A4;margin:16mm}body{font:10pt Calibri,Carlito,Arial,sans-serif;color:#111}h1{font-size:20pt;margin:0 0 2pt;color:#b5651d}
      .sub{color:#777;margin-bottom:14pt}h2{font-size:12pt;margin:14pt 0 4pt;border-bottom:1px solid #b5651d}h2 small{color:#888;font-weight:normal}
      table{border-collapse:collapse;width:100%;margin-bottom:8pt}th{background:#f3e8dc;text-align:left;padding:4pt 6pt;border-bottom:1.5px solid #b5651d}
      td{padding:3pt 6pt;border-bottom:1px solid #e6e6e6}td.n{text-align:right}tr.tot td{font-weight:bold;border-top:1.5px solid #555}</style></head>
      <body><h1>${esc(title)}</h1><div class="sub">${esc(B.name)} · ${new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })} · ${r.rows.length} righe</div>${body}</body></html>`;
  }

  // ------------------------------------------------------------------ query guidata e nuova tabella
  async function runWizard() {
    const T = B.info.tables; if (!T.length) return toast("Crea prima una tabella");
    const p = modal("Query guidata", `<label class="f">Tabella</label><select id="wT">${T.map(t => `<option>${esc(t.name)}</option>`).join("")}</select>
      <label class="f">Campi da mostrare</label><div id="wC" style="max-height:150px;overflow:auto"></div>
      <label class="f">Filtro</label><div style="display:flex;gap:6px"><select id="wF"></select><select id="wOp"><option value="=">uguale a</option><option value="<>">diverso da</option>
        <option value="LIKE">contiene</option><option value=">">maggiore di</option><option value="<">minore di</option><option value="IS NULL">è vuoto</option></select><input type="text" id="wV" placeholder="valore"></div>
      <label class="f">Ordina per</label><div style="display:flex;gap:6px"><select id="wO"></select><select id="wD"><option value="">crescente</option><option value=" DESC">decrescente</option></select></div>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Crea query", value: "ok", kind: "primary" }]);
    fillWizard();
    if (await p !== "ok") return;
    const qn = n => `"${n.replace(/"/g, '""')}"`; const t = $("#wT").value; const cols = $$("#wC input:checked").map(i => qn(i.value));
    let s = `SELECT ${cols.length ? cols.join(", ") : "*"} FROM ${qn(t)}`; const f = $("#wF").value, op = $("#wOp").value, val = $("#wV").value;
    if (f) { if (op === "IS NULL") s += ` WHERE ${qn(f)} IS NULL`; else if (op === "LIKE") s += ` WHERE ${qn(f)} LIKE '%${val.replace(/'/g, "''")}%'`;
      else s += ` WHERE ${qn(f)} ${op} ${/^-?\d+([.,]\d+)?$/.test(val) ? val.replace(",", ".") : "'" + val.replace(/'/g, "''") + "'"}`; }
    if ($("#wO").value) s += ` ORDER BY ${qn($("#wO").value)}${$("#wD").value}`;
    B.obj = { type: "query", name: "(nuova)", sql: s, edit: true }; drawSide(); renderQuery();
  }
  $("#mBody").addEventListener("change", e => { if (e.target.id === "wT") fillWizard(); });
  function fillWizard() { const t = B.info.tables.find(x => x.name === $("#wT").value); if (!t) return;
    $("#wC").innerHTML = t.cols.map(c => `<label style="display:flex;gap:8px;padding:2px 0"><input type="checkbox" value="${esc(c.name)}" checked> ${esc(c.name)}</label>`).join("");
    const o = `<option value="">—</option>` + t.cols.map(c => `<option>${esc(c.name)}</option>`).join(""); $("#wF").innerHTML = o; $("#wO").innerHTML = o; }
  async function newTable() {
    const types = ["Testo", "Testo lungo", "Intero", "Decimale", "Valuta", "Data", "Data e ora", "Sì/No"];
    const rowH = i => `<div style="display:flex;gap:6px;margin:4px 0"><input type="text" class="ntN" placeholder="Nome campo ${i}" style="flex:1"><select class="ntT">${types.map(x => `<option>${x}</option>`).join("")}</select>
      <label style="display:flex;gap:4px;align-items:center" class="small"><input type="checkbox" class="ntR"> obbl.</label></div>`;
    const p = modal("Nuova tabella", `<label class="f">Nome della tabella</label><input type="text" id="ntName" placeholder="es. Clienti">
      <p class="small muted">Il campo «ID» (numero automatico, chiave) viene creato da solo.</p><div id="ntRows">${[1, 2, 3, 4].map(rowH).join("")}</div>
      <button class="chip" id="ntMore">＋ altro campo</button>`, [{ label: "Annulla", value: null, cancel: true }, { label: "Crea tabella", value: "ok", kind: "primary", check: () => !!$("#ntName").value.trim() }]);
    await sleep(30); let k = 5; $("#ntMore").onclick = () => $("#ntRows").insertAdjacentHTML("beforeend", rowH(k++));
    if (await p !== "ok") return;
    const fields = [{ name: "ID", label: "Automatico (ID)" }];
    $$("#ntRows > div").forEach(d => { const n = $(".ntN", d).value.trim(); if (n && n !== "ID") fields.push({ name: n, label: $(".ntT", d).value, notnull: $(".ntR", d).checked }); });
    if (fields.length < 2) return toast("Aggiungi almeno un campo");
    const name = $("#ntName").value.trim(); const x = await db("table", { name, fields }); if (!x.ok) return alertBox("Tabella non creata", esc(x.msg));
    await refreshInfo(); openObj({ type: "table", name }); setMode("data");
  }

  // ------------------------------------------------------------------ azioni
  async function action(a) {
    if (a === "new" || a === "example") { const r = await api("/api/db", { op: "new", example: a === "example", name: a === "example" ? "Clienti e ordini" : "Database" });
      if (r.cancel) return; if (!r.ok) return alertBox("Errore", esc(r.msg)); return openDb(r.path, r.name); }
    if (a === "open") return pickAndOpen("base");
    if (!B.path) return toast("Apri o crea prima un database");
    if (a === "newtable") return newTable();
    if (a === "import") { const r = await db("import", {}); if (r.cancel) return; if (!r.ok) return alertBox("Importazione non riuscita", esc(r.msg));
      await refreshInfo(); toast(`Importati ${r.count} record nella tabella «${r.table}»`); return openObj({ type: "table", name: r.table }); }
    if (a === "newquery") { B.obj = { type: "query", name: "(nuova)", sql: B.info.tables[0] ? `SELECT * FROM "${B.info.tables[0].name}"` : "SELECT 1", edit: true }; drawSide(); return renderQuery(); }
    if (a === "wizard") return runWizard();
    if (a === "xlsx" || a === "csv") { if (!B.obj) return toast("Scegli prima una tabella o una query");
      const source = B.obj.type === "table" ? B.obj.name : (B.obj.sql ?? querySql());
      const r = await db("export", { source, fmt: a, name: B.obj.name }); if (r.cancel) return; if (!r.ok) return alertBox("Errore", esc(r.msg));
      return toast(`Esportati ${r.count} record: ${r.path}`, 4000); }
  }
  $$("#view-base [data-b]").forEach(b => b.onclick = () => action(b.dataset.b));
  async function openDb(path, name) { B.path = path; B.name = name; B.obj = null; showView("base"); await refreshInfo();
    const first = B.info && B.info.tables.find(t => !t.view); if (first) openObj({ type: "table", name: first.name }); else render(); status(); }
  render();
  EDITORS.base = { open(path, m, name) { openDb(path, name); }, isDirty: () => false, name: () => B.name, save: async () => true,
    newDoc: () => { showView("base"); action("new"); }, activate() { status(); if (!B.path) render(); } };
})();
