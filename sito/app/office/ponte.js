// G77 Office nel browser — by Simone Gamba. Sostituisce il server locale: i file restano su questo dispositivo.
"use strict";
(function () {
  const w = new Worker("motore/lavoro.mjs", { type: "module" }), att = new Map(); let n = 0, pronto = false;
  w.onmessage = e => { const d = e.data;
    if ("pronto" in d) { pronto = !!d.pronto; if (!pronto) { console.error(d.err); toast("Il motore dei file non si è avviato: ricarica la pagina", 6000); } return; }
    const p = att.get(d.id); if (!p) return; att.delete(d.id); d.err ? p[1](new Error(d.err)) : p[0](d.r); };
  const py = (f, ...a) => new Promise((ok, no) => { const id = ++n; att.set(id, [ok, no]); w.postMessage({ id, f, a }); if (!pronto) toast("Preparo il motore dei file, solo la prima volta…", 5000); });
  const motore = async (r, b) => JSON.parse(await py("chiama", r, JSON.stringify(b)));
  const H = new Map(), REC = [];                         // percorso -> file vero scelto dalla persona
  const nome = p => p.split("/").pop();
  const EXT = { doc: ".docx", sheet: ".xlsx", deck: ".pptx", draw: ".g77d", math: ".g77m", base: ".g77db", png: ".png", csv: ".csv", xlsx: ".xlsx" };
  const FMT = { doc: [".docx", ".odt", ".html", ".txt"], sheet: [".xlsx", ".ods", ".csv"], deck: [".pptx", ".odp"], draw: [".g77d", ".svg"], math: [".g77m", ".mml"] };
  const APRI = { doc: ".docx,.docm,.dotx,.odt,.ott,.txt,.html,.htm,.md,.rtf", sheet: ".xlsx,.xlsm,.ods,.ots,.csv,.tsv", deck: ".pptx,.odp,.otp", draw: ".g77d,.svg", math: ".g77m,.mml", base: ".g77db,.sqlite,.db", data: ".csv,.tsv,.txt,.xlsx,.xlsm", image: "image/*" };
  APRI.any = ["doc", "sheet", "deck", "draw", "math", "base"].map(k => APRI[k]).join(",");
  const tipo = f => { const e = "." + f.split(".").pop().toLowerCase(); return ["doc", "sheet", "deck", "draw", "math", "base"].find(k => APRI[k].split(",").includes(e)) || "other"; };
  function recente(p) { const i = REC.findIndex(x => x.path === p); if (i >= 0) REC.splice(i, 1); REC.unshift({ path: p, name: nome(p), dir: "Aperto in questa sessione", kind: tipo(p), t: Date.now() / 1000, size: 0 }); }
  function scegli(kind) {
    return new Promise(res => {
      const i = document.createElement("input"); i.type = "file"; i.accept = APRI[kind] || APRI.any; i.style.display = "none"; document.body.appendChild(i);
      const fine = v => { i.remove(); res(v); };
      i.onchange = () => fine(i.files[0] || null); i.oncancel = () => fine(null); i.click();
    });
  }
  async function scegliFile(kind) {
    if (window.showOpenFilePicker && !matchMedia("(pointer:coarse)").matches) {
      try { const [h] = await showOpenFilePicker({ types: [{ description: "Documenti", accept: { "application/octet-stream": (APRI[kind] || APRI.any).split(",") } }] }); return [await h.getFile(), h]; }
      catch (e) { if (e.name === "AbortError") return [null]; }
    }
    return [await scegli(kind)];
  }
  function scarica(dati, n) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([dati])); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  // chiede dove salvare: {h} file vero, {n} nome da scaricare, null annullato
  async function dove(n, kind) {
    const est = FMT[kind] || [EXT[kind]]; if (!/\.[a-z0-9]{2,5}$/i.test(n)) n += EXT[kind];
    if (window.showSaveFilePicker) {
      try { const h = await showSaveFilePicker({ suggestedName: n, types: est.map(x => ({ description: x.slice(1).toUpperCase(), accept: { "application/octet-stream": [x] } })) }); return { h, n: h.name }; }
      catch (e) { if (e.name === "AbortError") return null; }
    }
    const b = n.replace(/\.[^.]+$/, ""), ex = (n.match(/\.[^.]+$/) || [est[0]])[0].toLowerCase();
    const r = await modal("Salva sul dispositivo", `<label class="f">Nome del file</label><input type="text" id="sfN" value="${esc(b)}"><label class="f" style="margin-top:10px">Formato</label><select id="sfE">${est.map(x => `<option${x === ex ? " selected" : ""}>${x}</option>`).join("")}</select>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Salva", value: "ok", kind: "primary" }]);
    return r === "ok" ? { n: ($("#sfN").value.trim() || "Documento").replace(/[\\/:*?"<>|]/g, "-") + $("#sfE").value } : null;
  }
  async function consegna(p, h) { const d = await py("leggi", p);
    if (h) { const s = await h.createWritable(); await s.write(d); await s.close(); H.set(p, h); } else scarica(d, nome(p)); }
  async function stampa(html) { toast("Nella finestra di stampa scegli «Salva come PDF»", 6000); await printHtml(html); }
  const b64 = f => new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(f); });
  const CAMBIA = ["cell", "insert", "update", "delete", "table", "alter", "sql", "savequery", "delquery", "import"]; let dbSporco = null;
  const R = {
    "/api/info": async () => ({ version: "2.4 per browser", user: "", browser: true, moduli: ["doc", "sheet", "deck", "draw", "math", "base"], start: null }),
    "/api/poll": async () => ({}), "/api/recent": async () => REC, "/api/reveal": async () => ({ ok: true }),
    "/api/pdf": async () => { toast("G77 PDF è nella versione Windows", 4000); return { ok: true }; },
    "/api/recent/remove": async b => { const i = REC.findIndex(x => x.path === b.path); if (i >= 0) REC.splice(i, 1); return { ok: true }; },
    "/api/link": async b => { if (/^https?:\/\//.test(b.url || "")) window.open(b.url, "_blank", "noopener"); return { ok: true }; },
    "/api/pick": async b => { const [f, h] = await scegliFile(b.kind); if (!f) return { paths: [] }; const p = await py("metti", f.name, new Uint8Array(await f.arrayBuffer())); if (h) H.set(p, h); else H.delete(p); return { paths: [p] }; },
    "/api/image": async () => { const f = await scegli("image"); if (!f) return { ok: false }; if (f.size > 25e6) return { ok: false, msg: "Immagine troppo grande (max 25 MB)." }; return { ok: true, src: await b64(f) }; },
    "/api/load": async b => { const r = await motore("/api/load", b); if (r.ok) recente(b.path); return r; },
    "/api/upload": async b => { const bin = Uint8Array.from(atob(b.data), c => c.charCodeAt(0)); const p = await py("metti", b.name, bin); H.delete(p); return R["/api/load"]({ path: p }); },
    "/api/save": async b => {
      let d; if (!b.path || b.ask) { d = await dove(b.name || "Documento", b.kind); if (!d) return { ok: false, cancel: true }; } else d = { h: H.get(b.path), n: nome(b.path) };
      const p = "/Questo dispositivo/" + d.n, r = await motore("/api/save", { ...b, _dest: p }); if (!r.ok) return r;
      if (!d.h) H.delete(p); await consegna(p, d.h); recente(p); return { ok: true, path: p, name: d.n };
    },
    "/api/savebin": async b => { const d = await dove(b.name || "immagine.png", b.kind || "png"); if (!d) return { ok: false, cancel: true }; const x = Uint8Array.from(atob(b.data), c => c.charCodeAt(0));
      if (d.h) { const s = await d.h.createWritable(); await s.write(x); await s.close(); } else scarica(x, d.n); return { ok: true, path: d.n }; },
    "/api/export": async b => { let h = b.html; if (!h) { const r = await motore("/api/html", b); if (!r.ok) return r; h = r.html; } await stampa(h); return { ok: false, cancel: true }; },
    "/api/convert": async b => {
      if (b.to.startsWith("pdf")) { const l = await motore("/api/load", { path: b.path }); if (!l.ok) return l; const r = await motore("/api/html", { kind: l.kind, model: l.model, title: l.name.replace(/\.[^.]+$/, "") }); if (!r.ok) return r; await stampa(r.html); return { ok: true, path: "finestra di stampa" }; }
      const r = await motore("/api/convert", b); if (r.ok) { await consegna(r.path); recente(r.path); } return r; },
    "/api/shot": async b => {                              // formula -> PNG con il browser stesso
      const st = (b.html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || "", co = (b.html.match(/<body>([\s\S]*)<\/body>/) || [])[1] || "";
      const x = new XMLSerializer().serializeToString(new DOMParser().parseFromString(`<div xmlns="http://www.w3.org/1999/xhtml"><style>${st}</style>${co}</div>`, "text/html").body.firstChild);
      const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${b.w}" height="${b.h}"><foreignObject width="100%" height="100%">${x}</foreignObject></svg>`); await im.decode();
      const c = document.createElement("canvas"); c.width = b.w * 2; c.height = b.h * 2; const g = c.getContext("2d"); g.scale(2, 2); g.drawImage(im, 0, 0); return { ok: true, data: c.toDataURL("image/png").split(",")[1] }; },
    "/api/db": async b => {
      if (b.op === "new") { const d = await dove(b.name || "Database", "base"); if (!d) return { ok: false, cancel: true }; const r = await motore("/api/db", { ...b, saveTo: "/Questo dispositivo/" + d.n }); if (r.ok) { if (d.h) await consegna(r.path, d.h); else { H.delete(r.path); segna(r.path); } recente(r.path); } return r; }
      if (b.op === "import") { const [f] = await scegliFile("data"); if (!f) return { ok: false, cancel: true }; b.src = await py("metti", f.name, new Uint8Array(await f.arrayBuffer())); }
      if (b.op === "export") { const k = b.fmt === "csv" ? "csv" : "xlsx", d = await dove((b.name || "Dati") + "." + k, k); if (!d) return { ok: false, cancel: true }; const r = await motore("/api/db", { ...b, saveTo: "/Questo dispositivo/" + d.n }); if (r.ok) { await consegna(r.path, d.h); r.path = d.n; } return r; }
      const r = await motore("/api/db", b); if (r.ok && CAMBIA.includes(b.op)) { const h = H.get(b.path); if (h) await consegna(b.path, h); else segna(b.path); } return r; }
  };
  window.api = async (p, b) => { if (R[p]) return R[p](b || {}); return motore(p, b || {}); };
  window.exportDialog = async (kind, pay, title) => { busy(true, "Preparo le pagine…"); try { const r = await R["/api/export"]({ kind, title, ...pay() }); busy(false); if (r.msg) alertBox("PDF non creato", esc(r.msg)); } catch (e) { busy(false); alertBox("Errore", esc(e.message)); } };
  // database senza file collegato: pulsante per scaricarlo
  function segna(p) { dbSporco = p; if ($("#dbSalva")) return; const b = document.createElement("button"); b.id = "dbSalva"; b.className = "ib wide"; b.textContent = "⬇ Scarica il database"; b.onclick = async () => { await consegna(dbSporco); dbSporco = null; b.remove(); }; $("#bModes").parentElement.appendChild(b); }
  addEventListener("beforeunload", e => { if (dbSporco) { e.preventDefault(); e.returnValue = ""; } });
  $$('[data-to^="pdfa"]').forEach(x => x.remove());
  document.title = "G77 Office";
})();
