// G77 Office — Home — by Simone Gamba
"use strict";
(function () {
  const KIND_IC = { doc: ["W", "ic-w"], sheet: ["X", "ic-x"], deck: ["P", "ic-p"], draw: ["D", "ic-d"], math: ["∑", "ic-m"], base: ["B", "ic-b"], pdf: ["PDF", "ic-pdf"], other: ["…", ""] };
  const oggi = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

  $$("[data-new]").forEach(b => b.onclick = () => EDITORS[b.dataset.new].newDoc());
  $("#btnOpen").onclick = () => pickAndOpen("any");

  // ---------- modelli
  const cell = (v, s) => s ? { v, s } : { v };
  const TPL = {
    lettera: () => ["doc", { html: `<p style="text-align:right">Nome Cognome<br>Via, numero<br>CAP Città<br>Telefono · email</p><p><br></p>
      <p>Spett.le<br>Destinatario<br>Indirizzo</p><p><br></p><p style="text-align:right">Città, ${esc(oggi)}</p><p><br></p>
      <p><b>Oggetto: </b>scrivi qui l'oggetto</p><p><br></p><p>Gentile …,</p><p>scrivi qui il testo della lettera.</p><p><br></p><p>Cordiali saluti,</p><p><br></p><p>Nome Cognome</p>` }, "Lettera"],
    relazione: () => ["doc", { html: `<h1 style="text-align:center">Titolo della relazione</h1><p style="text-align:center"><i>Autore · ${esc(oggi)}</i></p>
      <h2>1. Introduzione</h2><p>Scopo e contesto del documento.</p><h2>2. Analisi</h2><p>Descrizione dei dati e dei risultati.</p>
      <table><tr><th>Voce</th><th>Valore</th><th>Note</th></tr><tr><td>…</td><td>…</td><td>…</td></tr><tr><td>…</td><td>…</td><td>…</td></tr></table>
      <h2>3. Conclusioni</h2><ul><li>Primo punto</li><li>Secondo punto</li></ul>` }, "Relazione"],
    cv: () => ["doc", { html: `<h1>Nome Cognome</h1><p>Città · telefono · email</p><h2>Profilo</h2><p>Breve presentazione: competenze principali e obiettivo professionale.</p>
      <h2>Esperienze di lavoro</h2><p><b>Ruolo</b> — Azienda, città<br><i>mese anno – mese anno</i></p><ul><li>Attività svolta</li><li>Risultato ottenuto</li></ul>
      <h2>Formazione e corsi</h2><ul><li>Titolo di studio — Istituto, anno</li><li>Corso — ente, anno</li></ul>
      <h2>Patenti e abilitazioni</h2><ul><li>Patente B</li></ul><h2>Lingue e competenze</h2><ul><li>Italiano: madrelingua</li><li>Inglese: livello</li></ul>
      <p style="font-size:8pt"><i>Autorizzo il trattamento dei dati personali ai sensi del Regolamento UE 2016/679 (GDPR).</i></p>`, page: { size: "A4", orient: "portrait", margin: 18 } }, "Curriculum"],
    budget: () => {
      const H = { b: 1, bg: "#1f9d55", color: "#ffffff", al: "center" }, E = { nf: "#,##0.00 €" };
      const c = { A1: cell("Budget mensile", { b: 1, size: 16 }), A3: cell("Voce", H), B3: cell("Previsto", H), C3: cell("Effettivo", H), D3: cell("Differenza", H) };
      const voci = [["Stipendio", 1800, 1800], ["Affitto / mutuo", -650, -650], ["Bollette", -150, -172], ["Spesa", -400, -385], ["Trasporti", -120, -98], ["Svago", -100, -140], ["Risparmio", -200, -200]];
      voci.forEach(([n, p, e], i) => { const r = 4 + i; c["A" + r] = cell(n); c["B" + r] = cell(p, E); c["C" + r] = cell(e, E); c["D" + r] = cell(`=C${r}-B${r}`, E); });
      const t = 4 + voci.length; c["A" + t] = cell("Totale", { b: 1 }); for (const L of "BCD") c[L + t] = cell(`=SOMMA(${L}4:${L}${t - 1})`, { ...E, b: 1, bd: "t" });
      c["A" + (t + 2)] = cell("Spese sul previsto"); c["B" + (t + 2)] = cell(`=SE(B${t}=0;0;-SOMMA.SE(B4:B${t - 1};"<0")/SOMMA.SE(B4:B${t - 1};">0"))`, { nf: "0%" });
      return ["sheet", { sheets: [{ name: "Budget", cells: c, cols: { A: 170, B: 110, C: 110, D: 110 }, rows: {}, merges: [], freeze: null }], active: 0 }, "Budget mensile"];
    },
    fattura: () => {
      const H = { b: 1, bg: "#2b6cd8", color: "#ffffff" }, E = { nf: "#,##0.00 €" };
      const c = { A1: cell("FATTURA", { b: 1, size: 20 }), D1: cell("N."), E1: cell(1), D2: cell("Data"), E2: cell("=OGGI()", { nf: "dd/mm/yyyy" }),
        A3: cell("Cliente:", { b: 1 }), A4: cell("Nome / Ragione sociale"), A5: cell("Indirizzo · P.IVA / C.F."),
        A7: cell("Descrizione", H), B7: cell("Quantità", H), C7: cell("Prezzo", H), D7: cell("IVA %", H), E7: cell("Totale", H) };
      for (let r = 8; r <= 12; r++) { c["E" + r] = cell(`=SE(B${r}="";"";B${r}*C${r})`, E); c["C" + r] = cell(null, E); c["D" + r] = cell(0.22, { nf: "0%" }); }
      c.A8 = cell("Prodotto o servizio"); c.B8 = cell(1); c.C8 = cell(100, E);
      c.D14 = cell("Imponibile", { b: 1 }); c.E14 = cell("=SOMMA(E8:E12)", E);
      c.D15 = cell("IVA", { b: 1 }); c.E15 = cell("=SOMMA.PRODOTTO(E8:E12;D8:D12)", E);
      c.D16 = cell("TOTALE", { b: 1, size: 13 }); c.E16 = cell("=E14+E15", { ...E, b: 1, size: 13, bd: "t" });
      for (const k in c) if (c[k].v === null) delete c[k].v;
      return ["sheet", { sheets: [{ name: "Fattura", cells: c, cols: { A: 250, B: 80, C: 100, D: 90, E: 120 }, rows: {}, merges: [] }], active: 0 }, "Fattura"];
    },
    macro: () => {
      const H = { b: 1, bg: "#1f9d55", color: "#ffffff", al: "center" }, E = { nf: "#,##0.00 €" };
      const c = { A1: cell("Prodotto", H), B1: cell("Prezzo", H), C1: cell("IVA (funzione =IVA)", H), D1: cell("Totale", H) };
      [["Monitor", 189.5], ["Tastiera", 59], ["Mouse", 29.9], ["SSD 1 TB", 79], ["Stampante 3D", 249], ["Cuffie", 45]].forEach(([n, p], i) => {
        const r = i + 2; c["A" + r] = cell(n); c["B" + r] = cell(p, E); c["C" + r] = cell(`=IVA(B${r})`, E); c["D" + r] = cell(`=B${r}+C${r}`, E); });
      c.A9 = cell("Totale", { b: 1 }); c.D9 = cell("=SOMMA(D2:D7)", { ...E, b: 1, bd: "t" });
      const macros = [
        { name: "Evidenzia sopra la media", key: "E", code: `// Colora di verde i prezzi sopra la media e di rosso quelli sotto
const ultima = ultimaRiga("A") - 1;
const media = calcola("MEDIA(B2:B" + ultima + ")");
for (let r = 2; r <= ultima; r++) {
  const c = cella("B" + r);
  c.sfondo(c.valore > media ? "#c6efce" : "#ffc7ce");
}
await messaggio("Media dei prezzi: " + media.toFixed(2).replace(".", ",") + " €");` },
        { name: "Aggiungi prodotto", key: "N", code: `// Chiede nome e prezzo e aggiunge una riga prima del totale
const nome = await chiedi("Nome del prodotto");
if (!nome) return;
const prezzo = parseFloat(String(await chiedi("Prezzo", "10")).replace(",", "."));
const r = ultimaRiga("A");          // riga del Totale
const tot = cella("D" + r).formula;
intervallo("A" + r + ":D" + r).cancella().stile({ b: null, bd: null });
cella("A" + r).valore = nome;
cella("B" + r).valore = prezzo; cella("B" + r).formato("#,##0.00 €");
cella("C" + r).formula = "=IVA(B" + r + ")"; cella("C" + r).formato("#,##0.00 €");
cella("D" + r).formula = "=B" + r + "+C" + r; cella("D" + r).formato("#,##0.00 €");
cella("A" + (r + 1)).valore = "Totale"; cella("A" + (r + 1)).grassetto();
cella("D" + (r + 1)).formula = "=SOMMA(D2:D" + r + ")";
cella("D" + (r + 1)).formato("#,##0.00 €").grassetto();` },
        { name: "Funzioni", kind: "funzioni", key: "", code: `// Funzioni personalizzate usabili nelle formule
function IVA(importo, aliquota) {
  return importo * (aliquota ?? 0.22);
}
function SCONTO(prezzo, percentuale) {
  return prezzo - prezzo * percentuale / 100;
}` }];
      return ["sheet", { sheets: [{ name: "Listino", cells: c, cols: { A: 160, B: 110, C: 150, D: 120 }, rows: {}, merges: [], freeze: "A2" }], active: 0, macros, trusted: true }, "Listino con macro"];
    },
    "pres-g77": () => ["deck", EDITORS.deck.themed("g77"), "Presentazione G77"],
    schema: () => { const box = (id, x, y, t, c) => [{ id: id, t: "rect", rx: 14, x, y, w: 220, h: 90, fill: c, stroke: "none", sw: 0 },
        { id: id + "t", t: "text", text: t, x: x + 20, y: y + 28, w: 180, h: 34, size: 26, font: "Calibri", color: "#ffffff", al: "center", bold: true }];
      const ar = (x, y, w, h) => ({ id: "a" + x + y, t: "line", x, y, w, h: h || 0.01, pts: [[0, 0], [1, h ? 1 : 0]], arrow: 1, stroke: "#5b5b63", sw: 3 });
      return ["draw", { w: 1123, h: 794, bg: "#ffffff", items: [
        { id: "tt", t: "text", text: "Schema a blocchi", x: 380, y: 50, w: 360, h: 48, size: 40, font: "Calibri", color: "#1d1d1f", bold: true, al: "center" },
        ...box("b1", 80, 330, "Inizio", "#0a84ff"), ar(300, 375, 150), ...box("b2", 450, 330, "Elaborazione", "#5856d6"), ar(670, 375, 150), ...box("b3", 820, 330, "Fine", "#34c759"),
        ar(560, 420, 0.01, 150), ...box("b4", 450, 570, "Controllo", "#ff9500")] }, "Schema"]; },
  };
  $$("[data-tpl]").forEach(b => b.onclick = () => { const [k, m, n] = TPL[b.dataset.tpl](); EDITORS[k].newDoc(m, n); });

  // ---------- recenti
  let REC = [];
  async function loadRecent() { try { REC = await api("/api/recent"); } catch (_) { REC = []; } drawRecent(); }
  window.loadRecent = loadRecent;
  function ago(t) { const d = (Date.now() / 1000 - t); if (d < 3600) return Math.max(1, Math.round(d / 60)) + " min fa"; if (d < 86400) return Math.round(d / 3600) + " ore fa";
    return new Date(t * 1000).toLocaleDateString("it-IT"); }
  function drawRecent() {
    const q = $("#recentQ").value.toLowerCase(); const list = REC.filter(r => !q || r.name.toLowerCase().includes(q));
    $("#recent").innerHTML = list.length ? list.map(r => { const [t, c] = KIND_IC[r.kind] || KIND_IC.other;
      return `<div class="ritem" data-p="${esc(r.path)}"><i class="${c}" style="background:var(--line)">${t}</i><div class="rn"><b>${esc(r.name)}</b><span>${esc(r.dir)}</span></div>
        <span class="small muted">${ago(r.t)}</span><button class="rx" title="Togli dall'elenco" data-x="${esc(r.path)}">✕</button></div>`; }).join("")
      : `<p class="muted">${q ? "Nessun risultato" : "I file che apri e salvi compariranno qui."}</p>`;
  }
  $("#recentQ").oninput = drawRecent;
  $("#recent").addEventListener("click", async e => {
    const x = e.target.closest("[data-x]"); if (x) { e.stopPropagation(); await api("/api/recent/remove", { path: x.dataset.x }); return loadRecent(); }
    const it = e.target.closest(".ritem"); if (it) openPath(it.dataset.p);
  });
  $("#recent").addEventListener("contextmenu", e => { const it = e.target.closest(".ritem"); if (it) { e.preventDefault(); api("/api/reveal", { path: it.dataset.p }); } });

  // ---------- conversione
  let CONV = null;
  $("#convPick").onclick = async () => { const r = await api("/api/pick", { kind: "any", title: "File da convertire" }); if (r.paths && r.paths[0]) { CONV = r.paths[0]; $("#convName").textContent = CONV.split(/[\\/]/).pop(); $("#convMsg").textContent = ""; } };
  $$("#convTo [data-to]").forEach(b => b.onclick = async () => {
    if (!CONV) return toast("Scegli prima il file");
    busy(true, "Conversione in corso…");
    try {
      let r;
      if (/\.(xlsx|xlsm|ods|csv|tsv)$/i.test(CONV) && b.dataset.to.startsWith("pdf")) {     // i fogli li calcola il motore delle formule
        const L = await api("/api/load", { path: CONV });
        if (!L.ok) { busy(false); return alertBox("Conversione non riuscita", esc(L.msg)); }
        const lvl = b.dataset.to === "pdf" ? null : b.dataset.to.slice(4);
        r = await api("/api/export", { kind: "sheet", html: EDITORS.sheet.htmlFor(L.model, L.name), level: lvl, title: L.name.replace(/\.[^.]+$/, ""), nextTo: CONV });
      } else r = await api("/api/convert", { path: CONV, to: b.dataset.to });
      busy(false);
      if (!r.ok) return alertBox("Conversione non riuscita", esc(r.msg) + findingsHtml(r.findings));
      const lv = b.dataset.to.startsWith("pdfa") ? b.dataset.to.slice(4) : null;
      $("#convMsg").innerHTML = `✓ Creato${lv ? " e verificato (PDF/A-" + lv + " conforme)" : ""}: <a href="#" id="convOut">${esc(r.path.split(/[\\/]/).pop())}</a>`;
      $("#convOut").onclick = e => { e.preventDefault(); openPath(r.path); };
      loadRecent();
    } catch (e) { busy(false); alertBox("Errore", esc(e.message)); }
  });

  // ---------- trascinamento dei file nella finestra
  const drop = $("#drop");
  document.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) { e.preventDefault(); drop.classList.add("over"); } });
  document.addEventListener("dragleave", () => drop.classList.remove("over"));
  document.addEventListener("drop", async e => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); drop.classList.remove("over");
    const f = e.dataTransfer.files[0]; if (f.size > 200 * 1024 * 1024) return toast("File troppo grande");
    busy(true, "Apertura…");
    const b64 = await new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.readAsDataURL(f); });
    const r = await api("/api/upload", { name: f.name, data: b64 }); busy(false);
    if (!r.ok) return alertBox("Impossibile aprire", esc(r.msg));
    if (r.kind === "pdf") return toast("Apertura in G77 PDF…");
    const ed = EDITORS[r.kind]; if (ed.isDirty()) { const a = await askSave(ed.name()); if (a === "cancel") return; if (a === "yes" && !(await ed.save())) return; }
    showView(r.kind); ed.open(null, r.model, r.name);
    toast("Aperto «" + r.name + "»: con Salva scegli dove salvarlo", 4000);
  });

  // ---------- avvio
  (async function init() {
    const INFO = await api("/api/info");
    const h = new Date().getHours();
    $("#hello").textContent = (h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera") + (INFO.user ? ", " + INFO.user : "");
    $("#sideFoot").innerHTML = esc(G77_APP ? APP_NAMES[G77_APP] : "G77 Office") + " " + esc(INFO.version) + "<br>Autonomo: nessun programma esterno";
    applyModules(INFO.moduli);
    const warn = [];
    if (!INFO.browser) warn.push("Per esportare in PDF serve Microsoft Edge (incluso in Windows 10/11) o Google Chrome.");
    if (INFO.pdfaErr) warn.push("La parte PDF/A non è disponibile: " + esc(INFO.pdfaErr));
    if (warn.length) { $("#banner").innerHTML = warn.join("<br>"); $("#banner").classList.remove("hidden"); }
    loadRecent();
    if (INFO.start) openPath(INFO.start);
    else if (G77_APP) showView(G77_APP);      // G77 Fogli si apre direttamente sul foglio, ecc.
  })();
})();
