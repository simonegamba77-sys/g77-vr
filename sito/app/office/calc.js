// G77 Fogli — fogli di calcolo con formule in italiano — by Simone Gamba
"use strict";
const G77Calc = (function () {
  // =====================================================================================
  //  riferimenti
  // =====================================================================================
  function colName(c) { let s = ""; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
  function colNum(s) { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; }
  function refOf(r, c) { return colName(c) + r; }
  function parseRef(ref) { const m = /^\$?([A-Z]{1,3})\$?(\d+)$/i.exec(ref.trim()); return m ? { r: +m[2], c: colNum(m[1]) } : null; }

  // =====================================================================================
  //  valori, errori, formati
  // =====================================================================================
  class Err { constructor(c) { this.c = c; } toString() { return this.c; } }
  const E_DIV = () => new Err("#DIV/0!"), E_VAL = () => new Err("#VALORE!"), E_REF = () => new Err("#RIF!"),
    E_NA = () => new Err("#N/D"), E_NAME = () => new Err("#NOME?"), E_NUM = () => new Err("#NUM!"), E_CIRC = () => new Err("#CIRC!");
  const isErr = v => v instanceof Err;
  const EPOCH = Date.UTC(1899, 11, 30);
  const toDate = n => new Date(EPOCH + Math.round(n * 86400000));
  const fromDate = d => (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()) - EPOCH) / 86400000;
  const today = () => { const d = new Date(); return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 86400000; };

  function generalNum(v) {
    if (!isFinite(v)) return "#NUM!";
    let s = Math.abs(v) >= 1e11 || (Math.abs(v) < 1e-9 && v !== 0) ? v.toExponential(5) : String(+v.toPrecision(11));
    return s.replace(".", ",");
  }
  function groupInt(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function fmtNumber(v, dec, group) {
    const neg = v < 0; let s = Math.abs(v).toFixed(dec); let [i, d] = s.split(".");
    if (group) i = groupInt(i);
    return (neg ? "-" : "") + i + (d ? "," + d : "");
  }
  function isDateFmt(nf) { return /[dmyg]/i.test(nf.replace(/"[^"]*"/g, "")) && !/[0#]/.test(nf) || /^\[?h/i.test(nf); }
  function fmtDate(v, nf) {
    const d = toDate(v); const p = n => String(n).padStart(2, "0");
    const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
    const GG = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
    let f = nf.replace(/gg/gi, "dd").replace(/aaaa/gi, "yyyy").replace(/aa/gi, "yy").replace(/\[[^\]]*\]/g, "").replace(/;.*$/, "");
    return f.replace(/yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|AM\/PM/gi, (t, off, all) => {
      const L = t.toLowerCase();
      if (L === "yyyy") return d.getUTCFullYear(); if (L === "yy") return p(d.getUTCFullYear() % 100);
      if (L === "mmmm") return MESI[d.getUTCMonth()]; if (L === "mmm") return MESI[d.getUTCMonth()].slice(0, 3);
      if (L === "mm" || L === "m") { const prev = all.slice(0, off).replace(/[^a-z]/gi, "").slice(-1).toLowerCase();
        const isMin = prev === "h" || /^:?s/i.test(all.slice(off + t.length).replace(/[^a-z:]/gi, ""));
        return isMin ? p(d.getUTCMinutes()) : (L === "mm" ? p(d.getUTCMonth() + 1) : d.getUTCMonth() + 1); }
      if (L === "dddd") return GG[d.getUTCDay()]; if (L === "ddd") return GG[d.getUTCDay()].slice(0, 3);
      if (L === "dd") return p(d.getUTCDate()); if (L === "d") return d.getUTCDate();
      if (L === "hh") return p(d.getUTCHours()); if (L === "h") return d.getUTCHours(); if (L === "ss") return p(d.getUTCSeconds());
      return t;
    }).replace(/\\(.)/g, "$1").replace(/"/g, "");
  }
  function fmtVal(v, nf) {
    if (v === null || v === undefined) return "";
    if (isErr(v)) return v.c;
    if (typeof v === "boolean") return v ? "VERO" : "FALSO";
    if (typeof v === "string") return v;
    nf = nf || "";
    if (nf === "@" || !nf || /^general/i.test(nf)) return generalNum(v);
    const sec = nf.split(";"); let f = sec[0];
    if (v < 0 && sec[1]) { f = sec[1]; v = -v; }
    if (isDateFmt(f)) return fmtDate(v, f);
    const pct = f.includes("%"); const dm = /[.,](0+)/.exec(f.replace(/#,##/, "")); const dec = dm ? dm[1].length : 0;
    let s = fmtNumber(pct ? v * 100 : v, dec, /#,##|#\.##/.test(f));
    if (pct) s += "%";
    const cur = /€|\$|£/.exec(f.replace(/"/g, ""));
    if (cur) s = f.trim().indexOf(cur[0]) < f.search(/[0#]/) ? cur[0] + " " + s : s + " " + cur[0];
    return s;
  }
  function parseNumIt(s) {
    let t = String(s).trim().replace(/\s/g, "");
    if (/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^[-+]?\d*,\d+$/.test(t)) t = t.replace(",", ".");
    else if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) return null;
    const n = parseFloat(t); return isFinite(n) ? n : null;
  }
  function parseInput(str) {                         // testo scritto nella cella -> {v, nf}
    const s = String(str);
    if (s === "") return { v: null };
    if (s.startsWith("=") && s.length > 1) return { v: s };
    if (s.startsWith("'")) return { v: s.slice(1), nf: "@" };
    const u = s.trim().toUpperCase();
    if (u === "VERO" || u === "TRUE") return { v: true }; if (u === "FALSO" || u === "FALSE") return { v: false };
    let m;
    if ((m = /^(-?[\d.,]+)\s*%$/.exec(s.trim())) && parseNumIt(m[1]) !== null) return { v: parseNumIt(m[1]) / 100, nf: /,/.test(m[1]) ? "0.00%" : "0%" };
    if ((m = /^(?:€\s*(-?[\d.,]+)|(-?[\d.,]+)\s*€)$/.exec(s.trim()))) { const n = parseNumIt(m[1] || m[2]); if (n !== null) return { v: n, nf: "#,##0.00 €" }; }
    if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s.trim()))) {
      let y = +m[3]; if (y < 100) y += 2000; const d = Date.UTC(y, +m[2] - 1, +m[1]);
      if (+m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return { v: (d - EPOCH) / 86400000, nf: "dd/mm/yyyy" };
    }
    if ((m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s.trim()))) return { v: (+m[1] * 3600 + +m[2] * 60 + +(m[3] || 0)) / 86400, nf: "hh:mm" };
    const n = parseNumIt(s); if (n !== null) return { v: n };
    return { v: s };
  }

  // =====================================================================================
  //  analisi delle formule
  // =====================================================================================
  const TOK = /\s+|("(?:[^"]|"")*")|([A-Za-zÀ-ÿ_][\wÀ-ÿ.]*)(?=\s*\()|((?:'(?:[^']|'')+'|[A-Za-zÀ-ÿ_][\wÀ-ÿ.]*)!)?(\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?|\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3})(?![\w(])|(\d+(?:\.\d+)?(?:[eE][-+]?\d+)?|\.\d+)|([A-Za-zÀ-ÿ_][\wÀ-ÿ.]*)|(<=|>=|<>|[-+*/^&=<>%(),;:])/gy;
  function tokenize(src) {
    const out = []; TOK.lastIndex = 0; let m;
    while (TOK.lastIndex < src.length) {
      const at = TOK.lastIndex; m = TOK.exec(src);
      if (!m) throw new Error("Carattere non valido: «" + src[at] + "»");
      if (m[1] !== undefined) out.push({ t: "s", v: m[1].slice(1, -1).replace(/""/g, '"') });
      else if (m[2] !== undefined) out.push({ t: "fn", v: m[2].toUpperCase() });
      else if (m[4] !== undefined) out.push({ t: "ref", sheet: m[3] ? m[3].slice(0, -1).replace(/^'|'$/g, "").replace(/''/g, "'") : null, v: m[4].toUpperCase() });
      else if (m[5] !== undefined) out.push({ t: "n", v: parseFloat(m[5]) });
      else if (m[6] !== undefined) out.push({ t: "id", v: m[6].toUpperCase() });
      else if (m[7] !== undefined) out.push({ t: "op", v: m[7] });
    }
    return out;
  }
  const PREC = { "=": 1, "<>": 1, "<": 1, ">": 1, "<=": 1, ">=": 1, "&": 2, "+": 3, "-": 3, "*": 4, "/": 4, "^": 5 };
  function parse(src) {
    const toks = tokenize(src); let i = 0;
    const peek = () => toks[i], next = () => toks[i++];
    function primary() {
      const t = next(); if (!t) throw new Error("Formula incompleta");
      if (t.t === "n") return { t: "n", v: t.v };
      if (t.t === "s") return { t: "s", v: t.v };
      if (t.t === "id") { if (t.v === "VERO" || t.v === "TRUE") return { t: "b", v: true }; if (t.v === "FALSO" || t.v === "FALSE") return { t: "b", v: false }; return { t: "name", v: t.v }; }
      if (t.t === "ref") {
        const parts = t.v.replace(/\$/g, "").split(":");
        if (parts.length === 1) { const p = parseRef(parts[0]); return { t: "ref", sheet: t.sheet, r: p.r, c: p.c }; }
        let a = parseRef(parts[0]), b = parseRef(parts[1]);
        if (!a) { a = { r: 1, c: colNum(parts[0]) }; b = { r: 1048576, c: colNum(parts[1]) }; }
        return { t: "rng", sheet: t.sheet, r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) };
      }
      if (t.t === "fn") {
        next();                                     // (
        const args = [];
        if (!(peek() && peek().t === "op" && peek().v === ")")) {
          while (true) {
            if (peek() && peek().t === "op" && (peek().v === ";" || peek().v === ",")) args.push({ t: "empty" });
            else args.push(expr(0));
            const s = next(); if (!s) throw new Error("Manca una parentesi chiusa");
            if (s.v === ")") break; if (s.v !== ";" && s.v !== ",") throw new Error("Atteso ; o )");
          }
        } else next();
        return { t: "fn", name: t.v, args };
      }
      if (t.t === "op" && t.v === "(") { const e = expr(0); const c = next(); if (!c || c.v !== ")") throw new Error("Manca una parentesi chiusa"); return e; }
      if (t.t === "op" && (t.v === "-" || t.v === "+")) { const a = expr(6); return t.v === "-" ? { t: "neg", a } : a; }
      throw new Error("Elemento inatteso: «" + (t.v ?? "") + "»");
    }
    function expr(minP) {
      let left = primary();
      while (true) {
        const t = peek(); if (!t || t.t !== "op") break;
        if (t.v === "%") { next(); left = { t: "pct", a: left }; continue; }
        const p = PREC[t.v]; if (!p || p <= minP && !(t.v === "^" && p === minP && false)) { if (!p || p <= minP) break; }
        next(); const right = expr(t.v === "^" ? p - 0.5 : p); left = { t: "bin", op: t.v, a: left, b: right };
      }
      return left;
    }
    const e = expr(0); if (i < toks.length) throw new Error("Elemento inatteso: «" + (toks[i].v ?? "") + "»");
    return e;
  }

  // =====================================================================================
  //  calcolo
  // =====================================================================================
  let BOOK = null; let MEMO = new Map(); let VISIT = new Set(); const AST = new Map();
  function sheetIndex(name, cur) { if (!name) return cur; const i = BOOK.sheets.findIndex(s => s.name.toLowerCase() === name.toLowerCase()); return i; }
  function rawCell(si, r, c) { const sh = BOOK.sheets[si]; return sh ? sh.cells[refOf(r, c)] : undefined; }
  function getVal(si, r, c) {
    const cell = rawCell(si, r, c); if (!cell) return null;
    const v = cell.v;
    if (typeof v !== "string" || v[0] !== "=" || v.length < 2) return v ?? null;
    const key = si + "!" + r + "," + c;
    if (MEMO.has(key)) return MEMO.get(key);
    if (VISIT.has(key)) return E_CIRC();
    VISIT.add(key);
    let res;
    try {
      let ast = AST.get(v); if (!ast) { ast = parse(v.slice(1)); AST.set(v, ast); }
      res = scalar(ev(ast, si));
      if (res === null) res = 0;
      if (typeof res === "number" && !isFinite(res)) res = E_NUM();
    } catch (e) {
      res = (cell.c !== undefined && cell.c !== null) ? cell.c : new Err(e.isName ? "#NOME?" : "#ERRORE");
      if (e.isName && (cell.c === undefined || cell.c === null)) res = E_NAME();
    }
    VISIT.delete(key); MEMO.set(key, res);
    return res;
  }
  class Rng { constructor(si, r1, c1, r2, c2) { Object.assign(this, { si, r1, c1, r2, c2 }); } get rows() { return this.r2 - this.r1 + 1; } get cols() { return this.c2 - this.c1 + 1; }
    at(i, j) { return getVal(this.si, this.r1 + i, this.c1 + j); } *vals() { const sh = BOOK.sheets[this.si]; const lim = maxRC(sh);
      for (let r = this.r1; r <= Math.min(this.r2, lim.r); r++) for (let c = this.c1; c <= Math.min(this.c2, lim.c); c++) yield getVal(this.si, r, c); } }
  function maxRC(sh) { if (sh._lim && sh._limGen === GEN) return sh._lim; let r = 0, c = 0; for (const k in sh.cells) { const p = parseRef(k); if (p) { if (p.r > r) r = p.r; if (p.c > c) c = p.c; } } sh._lim = { r, c }; sh._limGen = GEN; return sh._lim; }
  let GEN = 0;
  function scalar(v) { if (v instanceof Rng) return v.rows === 1 && v.cols === 1 ? v.at(0, 0) : E_VAL(); return v; }
  function ev(n, si) {
    switch (n.t) {
      case "n": case "s": case "b": return n.v;
      case "empty": return null;
      case "name": { const e = new Error("nome"); e.isName = true; throw e; }
      case "ref": { const s = sheetIndex(n.sheet, si); if (s < 0) return E_REF(); return getVal(s, n.r, n.c); }
      case "rng": { const s = sheetIndex(n.sheet, si); if (s < 0) return E_REF(); return new Rng(s, n.r1, n.c1, n.r2, n.c2); }
      case "neg": { const a = num(scalar(ev(n.a, si))); return isErr(a) ? a : -a; }
      case "pct": { const a = num(scalar(ev(n.a, si))); return isErr(a) ? a : a / 100; }
      case "bin": {
        const a = scalar(ev(n.a, si)), b = scalar(ev(n.b, si));
        if (isErr(a)) return a; if (isErr(b)) return b;
        if (n.op === "&") return str(a) + str(b);
        if (["=", "<>", "<", ">", "<=", ">="].includes(n.op)) { const c = cmp(a, b);
          return { "=": c === 0, "<>": c !== 0, "<": c < 0, ">": c > 0, "<=": c <= 0, ">=": c >= 0 }[n.op]; }
        const x = num(a), y = num(b); if (isErr(x)) return x; if (isErr(y)) return y;
        if (n.op === "+") return x + y; if (n.op === "-") return x - y; if (n.op === "*") return x * y;
        if (n.op === "/") return y === 0 ? E_DIV() : x / y; if (n.op === "^") return Math.pow(x, y);
        return E_VAL();
      }
      case "fn": {
        const f = FN[n.name] || FN[ALIAS[n.name]] || USERFN[n.name];
        if (!f) { const e = new Error("nome"); e.isName = true; throw e; }
        if (f.lazy) return f(n.args, si);
        return f(...n.args.map(a => ev(a, si)));
      }
    }
    return E_VAL();
  }
  function num(v) {
    if (v instanceof Rng) v = scalar(v);
    if (isErr(v)) return v; if (v === null || v === undefined || v === "") return 0;
    if (typeof v === "number") return v; if (typeof v === "boolean") return v ? 1 : 0;
    const p = parseInput(v); return typeof p.v === "number" ? p.v : E_VAL();
  }
  function str(v) { if (v instanceof Rng) v = scalar(v); if (v === null || v === undefined) return ""; if (typeof v === "boolean") return v ? "VERO" : "FALSO"; if (typeof v === "number") return generalNum(v); return String(v); }
  function bool(v) { v = scalar(v); if (isErr(v)) return v; if (typeof v === "string") { const u = v.toUpperCase(); if (u === "VERO" || u === "TRUE") return true; if (u === "FALSO" || u === "FALSE") return false; return E_VAL(); } return !!num(v); }
  function cmp(a, b) {
    if (a === null) a = typeof b === "string" ? "" : 0; if (b === null) b = typeof a === "string" ? "" : 0;
    const ta = typeof a, tb = typeof b;
    if (ta === tb) { if (ta === "string") return a.localeCompare(b, "it", { sensitivity: "accent" }); return a < b ? -1 : a > b ? 1 : 0; }
    const ord = { number: 0, string: 1, boolean: 2 }; return ord[ta] - ord[tb];
  }
  function* flat(args, opts = {}) {             // valori numerici per le funzioni di aggregazione
    for (const a of args) {
      if (a instanceof Rng) { for (const v of a.vals()) { if (isErr(v)) { yield v; continue; } if (typeof v === "number") yield v; else if (opts.all && v !== null) yield typeof v === "boolean" ? +v : 0; } }
      else if (a === null) { if (opts.direct0) yield 0; }
      else { const n = num(a); yield n; }
    }
  }
  function nums(args, opts) { const out = []; for (const v of flat(args, opts)) { if (isErr(v)) throw v; out.push(v); } return out; }
  const safe = fn => (...a) => { try { return fn(...a); } catch (e) { if (isErr(e)) return e; throw e; } };
  function crit(c) {
    c = scalar(c);
    if (typeof c === "number" || typeof c === "boolean") return v => cmp(v, c) === 0;
    const s = str(c); const m = /^(<=|>=|<>|=|<|>)?(.*)$/.exec(s); const op = m[1] || "="; let val = m[2];
    const n = parseNumIt(val); const target = n !== null ? n : val;
    if (typeof target === "string" && /[*?]/.test(target) && (op === "=" || op === "<>")) {
      const re = new RegExp("^" + target.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
      return v => (op === "=") === re.test(str(v));
    }
    return v => { if (typeof target === "number" && typeof v !== "number") return op === "<>";
      if (target === "" && op === "=") return v === null || v === "";
      const c2 = typeof target === "string" ? String(str(v)).localeCompare(target, "it", { sensitivity: "accent" }) : cmp(v, target);
      return { "=": c2 === 0, "<>": c2 !== 0, "<": c2 < 0, ">": c2 > 0, "<=": c2 <= 0, ">=": c2 >= 0 }[op]; };
  }
  function cellsOf(r) { const out = []; if (!(r instanceof Rng)) return [[scalar(r)]]; for (let i = 0; i < r.rows; i++) { const row = []; for (let j = 0; j < r.cols; j++) row.push(r.at(i, j)); out.push(row); } return out; }
  function lim(r) { if (!(r instanceof Rng)) return r; const m = maxRC(BOOK.sheets[r.si]); return new Rng(r.si, r.r1, r.c1, Math.min(r.r2, Math.max(r.r1, m.r)), Math.min(r.c2, Math.max(r.c1, m.c))); }
  const D = n => toDate(num(n));
  function roundTo(x, d, mode) { const f = Math.pow(10, d); const y = x * f; const r = mode === "up" ? Math.sign(y) * Math.ceil(Math.abs(y) - 1e-9) : mode === "down" ? Math.trunc(y) : Math.sign(y) * Math.round(Math.abs(y) + 1e-9); return r / f; }
  function lookupExact(v, arr) { for (let i = 0; i < arr.length; i++) if (arr[i] !== null && cmp(arr[i], v) === 0) return i;
    if (typeof v === "string" && /[*?]/.test(v)) { const t = crit(v); for (let i = 0; i < arr.length; i++) if (t(arr[i])) return i; } return -1; }
  function lookupApprox(v, arr) { let best = -1; for (let i = 0; i < arr.length; i++) { if (arr[i] === null) continue; if (cmp(arr[i], v) <= 0) best = i; else break; } return best; }

  const FN = {
    SOMMA: safe((...a) => nums(a).reduce((x, y) => x + y, 0)),
    MEDIA: safe((...a) => { const v = nums(a); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : E_DIV(); }),
    MIN: safe((...a) => { const v = nums(a); return v.length ? Math.min(...v) : 0; }),
    MAX: safe((...a) => { const v = nums(a); return v.length ? Math.max(...v) : 0; }),
    "CONTA.NUMERI": (...a) => { let n = 0; for (const x of a) { if (x instanceof Rng) { for (const v of x.vals()) if (typeof v === "number") n++; } else if (typeof num(x) === "number" && x !== null && x !== "") n++; } return n; },
    "CONTA.VALORI": (...a) => { let n = 0; for (const x of a) { if (x instanceof Rng) { for (const v of x.vals()) if (v !== null && v !== "") n++; } else if (x !== null) n++; } return n; },
    "CONTA.VUOTE": r => { let n = 0; r = r instanceof Rng ? r : null; if (!r) return 0; for (let i = 0; i < r.rows; i++) for (let j = 0; j < r.cols; j++) { const v = r.at(i, j); if (v === null || v === "") n++; } return n; },
    "CONTA.SE": (r, c) => { const t = crit(c); let n = 0; for (const v of lim(r).vals ? lim(r).vals() : [r]) if (t(v)) n++; return n; },
    "CONTA.PIÙ.SE": (...a) => { const rs = []; for (let i = 0; i < a.length; i += 2) rs.push([lim(a[i]), crit(a[i + 1])]); const R = rs[0][0]; let n = 0;
      for (let i = 0; i < R.rows; i++) for (let j = 0; j < R.cols; j++) if (rs.every(([rg, t]) => t(rg.at(i, j)))) n++; return n; },
    "SOMMA.SE": (r, c, s) => { r = lim(r); const t = crit(c); const sr = s instanceof Rng ? s : r; let tot = 0;
      for (let i = 0; i < r.rows; i++) for (let j = 0; j < r.cols; j++) if (t(r.at(i, j))) { const v = sr.at(i, j); if (typeof v === "number") tot += v; } return tot; },
    "SOMMA.PIÙ.SE": (s, ...a) => { s = lim(s); let tot = 0; const rs = []; for (let i = 0; i < a.length; i += 2) rs.push([a[i], crit(a[i + 1])]);
      for (let i = 0; i < s.rows; i++) for (let j = 0; j < s.cols; j++) if (rs.every(([rg, t]) => t(rg.at(i, j)))) { const v = s.at(i, j); if (typeof v === "number") tot += v; } return tot; },
    "MEDIA.SE": (r, c, s) => { r = lim(r); const t = crit(c); const sr = s instanceof Rng ? s : r; let tot = 0, n = 0;
      for (let i = 0; i < r.rows; i++) for (let j = 0; j < r.cols; j++) if (t(r.at(i, j))) { const v = sr.at(i, j); if (typeof v === "number") { tot += v; n++; } } return n ? tot / n : E_DIV(); },
    SE: Object.assign((args, si) => { const c = bool(ev(args[0], si)); if (isErr(c)) return c; const k = c ? 1 : 2; if (!args[k]) return c ? true : false; return ev(args[k], si); }, { lazy: true }),
    "PIÙ.SE": Object.assign((args, si) => { for (let i = 0; i + 1 < args.length; i += 2) { const c = bool(ev(args[i], si)); if (isErr(c)) return c; if (c) return ev(args[i + 1], si); } return E_NA(); }, { lazy: true }),
    "SE.ERRORE": Object.assign((args, si) => { const v = scalar(ev(args[0], si)); return isErr(v) ? ev(args[1], si) : v; }, { lazy: true }),
    "SE.NON.DISP.": Object.assign((args, si) => { const v = scalar(ev(args[0], si)); return isErr(v) && v.c === "#N/D" ? ev(args[1], si) : v; }, { lazy: true }),
    E: (...a) => { for (const x of a) { if (x instanceof Rng) { for (const v of x.vals()) if (v !== null && !bool(v)) return false; } else { const b = bool(x); if (isErr(b)) return b; if (!b) return false; } } return true; },
    O: (...a) => { for (const x of a) { if (x instanceof Rng) { for (const v of x.vals()) if (v !== null && bool(v) === true) return true; } else if (bool(x) === true) return true; } return false; },
    NON: a => { const b = bool(a); return isErr(b) ? b : !b; },
    VERO: () => true, FALSO: () => false,
    ARROTONDA: (x, d) => { x = num(x); d = num(d); return isErr(x) ? x : roundTo(x, d || 0); },
    "ARROTONDA.PER.ECC": (x, d) => roundTo(num(x), num(d) || 0, "up"),
    "ARROTONDA.PER.DIF": (x, d) => roundTo(num(x), num(d) || 0, "down"),
    "ARROTONDA.MULTIPLO": (x, m) => { m = num(m); return m ? Math.round(num(x) / m) * m : 0; },
    TRONCA: (x, d) => roundTo(num(x), num(d) || 0, "down"),
    INT: x => Math.floor(num(x)), ASS: x => Math.abs(num(x)), SEGNO: x => Math.sign(num(x)),
    RADQ: x => { x = num(x); return x < 0 ? E_NUM() : Math.sqrt(x); }, POTENZA: (a, b) => Math.pow(num(a), num(b)),
    PRODOTTO: safe((...a) => nums(a).reduce((x, y) => x * y, 1)),
    "SOMMA.Q": safe((...a) => nums(a).reduce((x, y) => x + y * y, 0)),
    "SOMMA.PRODOTTO": (...a) => { const m = a.map(cellsOf); let t = 0; for (let i = 0; i < m[0].length; i++) for (let j = 0; j < m[0][0].length; j++) { let p = 1; for (const x of m) { const v = x[i] && x[i][j]; p *= typeof v === "number" ? v : 0; } t += p; } return t; },
    RESTO: (a, b) => { a = num(a); b = num(b); if (!b) return E_DIV(); return a - b * Math.floor(a / b); },
    PARI: x => { x = num(x); const s = Math.sign(x) || 1; return s * Math.ceil(Math.abs(x) / 2) * 2; },
    DISPARI: x => { x = num(x); const s = Math.sign(x) || 1; let v = Math.ceil(Math.abs(x)); if (v % 2 === 0) v++; return s * v; },
    MCD: safe((...a) => nums(a).map(Math.trunc).reduce((x, y) => { while (y) [x, y] = [y, x % y]; return Math.abs(x); })),
    MCM: safe((...a) => nums(a).map(Math.trunc).reduce((x, y) => { let g = x, h = y; while (h) [g, h] = [h, g % h]; return Math.abs(x * y) / g; })),
    "PI.GRECO": () => Math.PI, CASUALE: () => Math.random(),
    "CASUALE.TRA": (a, b) => { a = Math.ceil(num(a)); b = Math.floor(num(b)); return a + Math.floor(Math.random() * (b - a + 1)); },
    LN: x => Math.log(num(x)), LOG10: x => Math.log10(num(x)), LOG: (x, b) => Math.log(num(x)) / Math.log(b === undefined || b === null ? 10 : num(b)), EXP: x => Math.exp(num(x)),
    SEN: x => Math.sin(num(x)), COS: x => Math.cos(num(x)), TAN: x => Math.tan(num(x)), RADIANTI: x => num(x) * Math.PI / 180, GRADI: x => num(x) * 180 / Math.PI,
    MEDIANA: safe((...a) => { const v = nums(a).sort((x, y) => x - y); if (!v.length) return E_NUM(); const h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; }),
    "DEV.ST": safe((...a) => { const v = nums(a); if (v.length < 2) return E_DIV(); const m = v.reduce((x, y) => x + y, 0) / v.length; return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)); }),
    "DEV.ST.P": safe((...a) => { const v = nums(a); if (!v.length) return E_DIV(); const m = v.reduce((x, y) => x + y, 0) / v.length; return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length); }),
    VAR: safe((...a) => { const v = nums(a); if (v.length < 2) return E_DIV(); const m = v.reduce((x, y) => x + y, 0) / v.length; return v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1); }),
    MODA: safe((...a) => { const v = nums(a); const c = new Map(); let best = null, bn = 1; for (const x of v) { const n = (c.get(x) || 0) + 1; c.set(x, n); if (n > bn) { bn = n; best = x; } } return best === null ? E_NA() : best; }),
    GRANDE: safe((r, k) => { const v = nums([r]).sort((x, y) => y - x); k = num(k); return k >= 1 && k <= v.length ? v[k - 1] : E_NUM(); }),
    PICCOLO: safe((r, k) => { const v = nums([r]).sort((x, y) => x - y); k = num(k); return k >= 1 && k <= v.length ? v[k - 1] : E_NUM(); }),
    RANGO: safe((x, r, o) => { x = num(x); const v = nums([r]); const asc = num(o || 0) !== 0; return 1 + v.filter(y => asc ? y < x : y > x).length; }),
    OGGI: () => today(), ADESSO: () => fromDate(new Date(Date.now() - new Date().getTimezoneOffset() * 60000)),
    ANNO: d => D(d).getUTCFullYear(), MESE: d => D(d).getUTCMonth() + 1, GIORNO: d => D(d).getUTCDate(),
    ORA: d => D(d).getUTCHours(), MINUTO: d => D(d).getUTCMinutes(), SECONDO: d => D(d).getUTCSeconds(),
    DATA: (y, m, d) => (Date.UTC(num(y), num(m) - 1, num(d)) - EPOCH) / 86400000,
    "GIORNO.SETTIMANA": (d, t) => { const w = D(d).getUTCDay(); t = num(t || 1); if (t === 2) return w === 0 ? 7 : w; if (t === 3) return (w + 6) % 7; return w + 1; },
    GIORNI: (a, b) => Math.round(num(a) - num(b)),
    "FINE.MESE": (d, m) => { const x = D(d); return (Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + num(m) + 1, 0) - EPOCH) / 86400000; },
    "DATA.MESE": (d, m) => { const x = D(d); return (Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + num(m), x.getUTCDate()) - EPOCH) / 86400000; },
    "GIORNI.LAVORATIVI.TOT": (a, b) => { let s = Math.min(num(a), num(b)), e = Math.max(num(a), num(b)), n = 0; for (let x = Math.floor(s); x <= e; x++) { const w = toDate(x).getUTCDay(); if (w && w !== 6) n++; } return n; },
    CONCATENA: (...a) => a.map(x => x instanceof Rng ? [...x.vals()].map(str).join("") : str(x)).join(""),
    CONCAT: (...a) => a.map(x => x instanceof Rng ? cellsOf(x).flat().map(str).join("") : str(x)).join(""),
    "TESTO.UNISCI": (sep, ign, ...a) => { const out = []; for (const x of a) { const vs = x instanceof Rng ? cellsOf(x).flat() : [scalar(x)]; for (const v of vs) { if (bool(ign) === true && (v === null || v === "")) continue; out.push(str(v)); } } return out.join(str(sep)); },
    MAIUSC: s => str(s).toUpperCase(), MINUSC: s => str(s).toLowerCase(),
    "MAIUSC.INIZ": s => str(s).toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
    LUNGHEZZA: s => str(s).length, SINISTRA: (s, n) => str(s).slice(0, n === undefined || n === null ? 1 : num(n)),
    DESTRA: (s, n) => { const t = str(s); const k = n === undefined || n === null ? 1 : num(n); return k ? t.slice(-k) : ""; },
    "STRINGA.ESTRAI": (s, a, n) => str(s).substr(num(a) - 1, num(n)),
    "ANNULLA.SPAZI": s => str(s).trim().replace(/ +/g, " "),
    SOSTITUISCI: (s, a, b, k) => { s = str(s); a = str(a); b = str(b); if (!a) return s; if (k === undefined || k === null) return s.split(a).join(b);
      let i = -1; for (let n = 0; n < num(k); n++) { i = s.indexOf(a, i + 1); if (i < 0) return s; } return s.slice(0, i) + b + s.slice(i + a.length); },
    TROVA: (a, s, st) => { const i = str(s).indexOf(str(a), (st ? num(st) : 1) - 1); return i < 0 ? E_VAL() : i + 1; },
    RICERCA: (a, s, st) => { const i = str(s).toLowerCase().indexOf(str(a).toLowerCase(), (st ? num(st) : 1) - 1); return i < 0 ? E_VAL() : i + 1; },
    RIPETI: (s, n) => str(s).repeat(Math.max(0, num(n))), "CODICE.CARATT": n => String.fromCharCode(num(n)), CODICE: s => str(s).charCodeAt(0) || E_VAL(),
    TESTO: (v, f) => { v = scalar(v); let nf = str(f).replace(/gg/gi, "dd").replace(/aaaa/gi, "yyyy").replace(/aa/gi, "yy");
      if (!isDateFmt(nf)) nf = nf.replace(/\./g, "#").replace(/,/g, ".").replace(/#/g, ",").replace(/#,##/, "#,##"); return fmtVal(typeof v === "string" ? (parseNumIt(v) ?? v) : v, nf); },
    VALORE: s => { const p = parseInput(str(s)); return typeof p.v === "number" ? p.v : E_VAL(); },
    "DATA.VALORE": s => { const p = parseInput(str(s)); return typeof p.v === "number" ? p.v : E_VAL(); },
    "CERCA.VERT": (v, r, k, approx) => { v = scalar(v); r = lim(r); k = num(k); if (!(r instanceof Rng) || k < 1 || k > r.cols) return E_REF();
      const col = []; for (let i = 0; i < r.rows; i++) col.push(r.at(i, 0)); const ex = approx !== undefined && approx !== null && !bool(approx);
      const i = ex ? lookupExact(v, col) : lookupApprox(v, col); return i < 0 ? E_NA() : r.at(i, k - 1); },
    "CERCA.ORIZZ": (v, r, k, approx) => { v = scalar(v); r = lim(r); k = num(k); if (!(r instanceof Rng) || k < 1 || k > r.rows) return E_REF();
      const row = []; for (let j = 0; j < r.cols; j++) row.push(r.at(0, j)); const ex = approx !== undefined && approx !== null && !bool(approx);
      const j = ex ? lookupExact(v, row) : lookupApprox(v, row); return j < 0 ? E_NA() : r.at(k - 1, j); },
    "CERCA.X": (v, look, ret, nf) => { v = scalar(v); look = lim(look); const arr = cellsOf(look).flat(); const i = lookupExact(v, arr);
      if (i < 0) return nf === undefined ? E_NA() : scalar(nf); return look.rows === 1 ? ret.at(0, i) : ret.at(i, 0); },
    INDICE: (r, i, j) => { if (!(r instanceof Rng)) return scalar(r); i = num(i || 0); j = num(j || 0); if (r.cols === 1 && !j) j = 1; if (r.rows === 1 && !i) { i = 1; if (!j) j = 1; }
      if (i < 1 || j < 1 || i > r.rows || j > r.cols) return E_REF(); return r.at(i - 1, j - 1); },
    CONFRONTA: (v, r, t) => { v = scalar(v); r = lim(r); const arr = cellsOf(r).flat(); t = t === undefined || t === null ? 1 : num(t);
      if (t === 0) { const i = lookupExact(v, arr); return i < 0 ? E_NA() : i + 1; }
      if (t === 1) { const i = lookupApprox(v, arr); return i < 0 ? E_NA() : i + 1; }
      let best = -1; for (let i = 0; i < arr.length; i++) if (arr[i] !== null && cmp(arr[i], v) >= 0) best = i; return best < 0 ? E_NA() : best + 1; },
    SCEGLI: Object.assign((args, si) => { const k = num(scalar(ev(args[0], si))); return k >= 1 && k < args.length ? ev(args[k], si) : E_VAL(); }, { lazy: true }),
    RIGHE: r => r instanceof Rng ? r.rows : 1, COLONNE: r => r instanceof Rng ? r.cols : 1,
    "RIF.RIGA": Object.assign((args, si) => args[0] && args[0].t === "ref" ? args[0].r : args[0] && args[0].t === "rng" ? args[0].r1 : CUR_RC.r, { lazy: true }),
    "RIF.COLONNA": Object.assign((args, si) => args[0] && args[0].t === "ref" ? args[0].c : args[0] && args[0].t === "rng" ? args[0].c1 : CUR_RC.c, { lazy: true }),
    "VAL.VUOTO": v => { v = scalar(v); return v === null || v === ""; }, "VAL.NUMERO": v => typeof scalar(v) === "number",
    "VAL.TESTO": v => typeof scalar(v) === "string", "VAL.ERRORE": v => isErr(scalar(v)), "VAL.NON.DISP": v => isErr(scalar(v)) && scalar(v).c === "#N/D",
    "NON.DISP": () => E_NA(),
    RATA: (r, n, pv, fv, t) => { r = num(r); n = num(n); pv = num(pv); fv = num(fv || 0); t = num(t || 0); if (!r) return -(pv + fv) / n;
      const q = Math.pow(1 + r, n); return -(r * (pv * q + fv)) / ((1 + r * t) * (q - 1)); },
    "VAL.FUT": (r, n, p, pv, t) => { r = num(r); n = num(n); p = num(p); pv = num(pv || 0); t = num(t || 0); if (!r) return -(pv + p * n); const q = Math.pow(1 + r, n); return -(pv * q + p * (1 + r * t) * (q - 1) / r); },
    "VAL.ATT": (r, n, p, fv, t) => { r = num(r); n = num(n); p = num(p); fv = num(fv || 0); t = num(t || 0); if (!r) return -(fv + p * n); const q = Math.pow(1 + r, n); return -(fv + p * (1 + r * t) * (q - 1) / r) / q; },
    "MAX.VALORI": safe((...a) => { const v = nums(a, { all: true }); return v.length ? Math.max(...v) : 0; }),
    "MIN.VALORI": safe((...a) => { const v = nums(a, { all: true }); return v.length ? Math.min(...v) : 0; }),
  };
  FN.CONTA = FN["CONTA.NUMERI"];
  const ALIAS = { SUM: "SOMMA", AVERAGE: "MEDIA", COUNT: "CONTA.NUMERI", COUNTA: "CONTA.VALORI", COUNTBLANK: "CONTA.VUOTE", COUNTIF: "CONTA.SE",
    COUNTIFS: "CONTA.PIÙ.SE", SUMIF: "SOMMA.SE", SUMIFS: "SOMMA.PIÙ.SE", AVERAGEIF: "MEDIA.SE", IF: "SE", IFS: "PIÙ.SE", IFERROR: "SE.ERRORE",
    IFNA: "SE.NON.DISP.", AND: "E", OR: "O", NOT: "NON", TRUE: "VERO", FALSE: "FALSO", ROUND: "ARROTONDA", ROUNDUP: "ARROTONDA.PER.ECC",
    ROUNDDOWN: "ARROTONDA.PER.DIF", MROUND: "ARROTONDA.MULTIPLO", TRUNC: "TRONCA", ABS: "ASS", SIGN: "SEGNO", SQRT: "RADQ", POWER: "POTENZA",
    PRODUCT: "PRODOTTO", SUMSQ: "SOMMA.Q", SUMPRODUCT: "SOMMA.PRODOTTO", MOD: "RESTO", EVEN: "PARI", ODD: "DISPARI", GCD: "MCD", LCM: "MCM",
    PI: "PI.GRECO", RAND: "CASUALE", RANDBETWEEN: "CASUALE.TRA", SIN: "SEN", RADIANS: "RADIANTI", DEGREES: "GRADI", MEDIAN: "MEDIANA",
    STDEV: "DEV.ST", "STDEV.S": "DEV.ST", "STDEV.P": "DEV.ST.P", "VAR.S": "VAR", MODE: "MODA", LARGE: "GRANDE", SMALL: "PICCOLO", RANK: "RANGO",
    TODAY: "OGGI", NOW: "ADESSO", YEAR: "ANNO", MONTH: "MESE", DAY: "GIORNO", HOUR: "ORA", MINUTE: "MINUTO", SECOND: "SECONDO", DATE: "DATA",
    WEEKDAY: "GIORNO.SETTIMANA", DAYS: "GIORNI", EOMONTH: "FINE.MESE", EDATE: "DATA.MESE", NETWORKDAYS: "GIORNI.LAVORATIVI.TOT",
    CONCATENATE: "CONCATENA", TEXTJOIN: "TESTO.UNISCI", UPPER: "MAIUSC", LOWER: "MINUSC", PROPER: "MAIUSC.INIZ", LEN: "LUNGHEZZA", LEFT: "SINISTRA",
    RIGHT: "DESTRA", MID: "STRINGA.ESTRAI", TRIM: "ANNULLA.SPAZI", SUBSTITUTE: "SOSTITUISCI", FIND: "TROVA", SEARCH: "RICERCA", REPT: "RIPETI",
    CHAR: "CODICE.CARATT", CODE: "CODICE", TEXT: "TESTO", VALUE: "VALORE", DATEVALUE: "DATA.VALORE", VLOOKUP: "CERCA.VERT", HLOOKUP: "CERCA.ORIZZ",
    XLOOKUP: "CERCA.X", INDEX: "INDICE", MATCH: "CONFRONTA", CHOOSE: "SCEGLI", ROWS: "RIGHE", COLUMNS: "COLONNE", ROW: "RIF.RIGA", COLUMN: "RIF.COLONNA",
    ISBLANK: "VAL.VUOTO", ISNUMBER: "VAL.NUMERO", ISTEXT: "VAL.TESTO", ISERROR: "VAL.ERRORE", ISNA: "VAL.NON.DISP", NA: "NON.DISP",
    PMT: "RATA", FV: "VAL.FUT", PV: "VAL.ATT", MAXA: "MAX.VALORI", MINA: "MIN.VALORI", "RAD.Q": "RADQ" };
  let CUR_RC = { r: 1, c: 1 };
  let USERFN = {};

  // =====================================================================================
  //  spostamento dei riferimenti (copia, inserisci/elimina righe e colonne)
  // =====================================================================================
  const REFRE = /(?<![\w.$À-ÿ])((?:'(?:[^']|'')+'|[A-Za-zÀ-ÿ_][\wÀ-ÿ.]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?::(\$?)([A-Za-z]{1,3})(\$?)(\d+))?(?![\w(])/g;
  function mapRefs(f, fn) {                       // applica fn ai riferimenti fuori dalle stringhe
    return f.split(/("(?:[^"]|"")*")/).map((part, i) => i % 2 ? part : part.replace(REFRE, (m, sh, d1, c1, d2, r1, d3, c2, d4, r2) => {
      const a = { sheet: sh ? sh.slice(0, -1).replace(/^'|'$/g, "") : null, ac: !!d1, c: colNum(c1), ar: !!d2, r: +r1 };
      const b = c2 ? { ac: !!d3, c: colNum(c2), ar: !!d4, r: +r2 } : null;
      const res = fn(a, b); if (res === null) return "#RIF!";
      const w = x => (x.ac ? "$" : "") + colName(x.c) + (x.ar ? "$" : "") + x.r;
      return (sh || "") + w(res[0]) + (res[1] ? ":" + w(res[1]) : "");
    })).join("");
  }
  function shiftRelative(f, dr, dc) {
    return mapRefs(f, (a, b) => { const mv = x => ({ ...x, r: x.ar ? x.r : x.r + dr, c: x.ac ? x.c : x.c + dc });
      const A = mv(a), B = b ? mv(b) : null; if (A.r < 1 || A.c < 1 || (B && (B.r < 1 || B.c < 1))) return null; return [A, B]; });
  }
  function shiftStructure(f, ownSheet, targetSheet, axis, at, delta) {
    return mapRefs(f, (a, b) => {
      const sh = a.sheet || ownSheet; if (sh.toLowerCase() !== targetSheet.toLowerCase()) return [a, b];
      const k = axis === "r" ? "r" : "c";
      const adj = x => { const v = x[k]; if (delta > 0) return v >= at ? { ...x, [k]: v + delta } : x;
        const end = at - delta - 1; if (v >= at && v <= end) return null; return v > end ? { ...x, [k]: v + delta } : x; };
      if (!b) { const A = adj(a); return A ? [A, null] : null; }
      let A = adj(a), B = adj(b);
      if (delta < 0) { const end = at - delta - 1;
        if (!A && !B) return null; if (!A) A = { ...a, [k]: at }; if (!B) B = { ...b, [k]: at - 1 }; if (B[k] < A[k]) return null; void end; }
      return [A, B];
    });
  }

  // formula scritta all'italiana -> forma interna: separatore ';' e decimali con il punto
  function normalize(f) {
    const parts = f.split(/("(?:[^"]|"")*")/);
    const hasSemi = parts.some((p, i) => i % 2 === 0 && p.includes(";"));
    if (hasSemi) return parts.map((p, i) => i % 2 ? p : p.replace(/(\d),(\d)/g, "$1.$2")).join("");
    let depth = 0; const stack = [];
    return parts.map((p, i) => { if (i % 2) return p; let o = "";
      for (let k = 0; k < p.length; k++) { const ch = p[k];
        if (ch === "(") { stack.push(/[A-Za-zÀ-ÿ_.\d]$/.test(o)); depth++; }
        else if (ch === ")") { stack.pop(); depth--; }
        if (ch === ",") { const inFn = stack.length && stack[stack.length - 1];
          if (!inFn && /\d$/.test(o) && /\d/.test(p[k + 1] || "")) { o += "."; continue; }
          o += ";"; continue; }
        o += ch; }
      return o; }).join("");
  }

  function toJs(v) { if (v instanceof Rng) { const m = cellsOf(lim(v)); return m.length === 1 && m[0].length === 1 ? m[0][0] : m; } return isErr(v) ? null : v; }
  function setUserFns(obj) {
    USERFN = {};
    for (const [name, fn] of Object.entries(obj || {})) USERFN[name.toUpperCase()] = (...args) => {
      try { const r = fn(...args.map(toJs)); if (r === undefined || r === null) return ""; if (typeof r === "number" && !isFinite(r)) return E_NUM();
        return Array.isArray(r) ? (Array.isArray(r[0]) ? r[0][0] : r[0]) : r; } catch (e) { return new Err("#MACRO!"); } };
  }
  return { setUserFns, normalize, colName, colNum, refOf, parseRef, parseInput, fmtVal, parseNumIt, Err, isErr, getVal, shiftRelative, shiftStructure, FN, ALIAS, generalNum,
    setBook(b) { BOOK = b; }, recalc() { MEMO = new Map(); VISIT = new Set(); GEN++; }, setCur(r, c) { CUR_RC = { r, c }; }, maxRC: sh => { GEN++; return maxRC(sh); }, parse };
})();

// =====================================================================================
//  editor
// =====================================================================================
(function () {
  const C = G77Calc;
  const grid = $("#grid"), wrap = $("#gridWrap");
  const S = { path: null, name: "Foglio 1", dirty: false, n: 1, book: null, si: 0, act: { r: 1, c: 1 }, sel: { r1: 1, c1: 1, r2: 1, c2: 1 },
    NR: 100, NC: 26, shown: 200, edit: null, undo: [], redo: [], clip: null };
  fillSelect($("#xSize"), SIZES, "11");
  const DEFW = 90, DEFH = 22;
  const sh = () => S.book.sheets[S.si];
  const cell = (r, c) => sh().cells[C.refOf(r, c)];
  function newBook() { return { sheets: [{ name: "Foglio1", cells: {}, cols: {}, rows: {}, merges: [] }], active: 0 }; }

  function setDirty(v) { S.dirty = v; status(); }
  function status() { $("#xStatus").textContent = (S.dirty ? "● " : "") + S.name + (S.path ? "  —  " + S.path : ""); if (CURVIEW === "sheet") document.title = (S.dirty ? "• " : "") + S.name + " — G77 Fogli"; }
  function snapshot() { S.undo.push(JSON.stringify({ b: S.book, si: S.si })); if (S.undo.length > 60) S.undo.shift(); S.redo = []; }
  function restore(js) { const o = JSON.parse(js); S.book = o.b; S.si = Math.min(o.si, S.book.sheets.length - 1); C.setBook(S.book); changed(true); }
  function changed(full) { C.recalc(); setDirty(true); if (sh().filter && sh().filter.crit && Object.keys(sh().filter.crit).length) { const before = (sh().hidden || []).join(); applyFilter(); if (before !== sh().hidden.join()) full = true; } if (full) build(); else refreshAll(); }

  // ---------- disegno
  function sizeGrid() { const m = C.maxRC(sh()); S.NR = Math.max(100, m.r + 30, S.act.r + 5); S.NC = Math.max(26, m.c + 3, S.act.c + 2); }
  function mergeMap() {
    const skip = new Set(), span = new Map();
    for (const m of sh().merges || []) { const [a, b] = m.split(":").map(C.parseRef); if (!a || !b) continue;
      span.set(a.r + "," + a.c, { rs: b.r - a.r + 1, cs: b.c - a.c + 1 });
      for (let r = a.r; r <= b.r; r++) for (let c = a.c; c <= b.c; c++) if (r !== a.r || c !== a.c) skip.add(r + "," + c); }
    return { skip, span };
  }
  function build() {
    C.setBook(S.book); C.recalc(); sizeGrid();
    const s = sh(), rowsN = Math.min(S.NR, S.shown);
    let h = '<colgroup><col style="width:46px">';
    for (let c = 1; c <= S.NC; c++) h += `<col style="width:${(s.cols || {})[C.colName(c)] || DEFW}px">`;
    h += '</colgroup><thead><tr><th class="rh corner"></th>';
    for (let c = 1; c <= S.NC; c++) h += `<th data-c="${c}">${C.colName(c)}<span class="rz" data-rz="${c}"></span></th>`;
    h += "</tr></thead><tbody>";
    const mm = mergeMap(); const hid = new Set(s.hidden || []);
    for (let r = 1; r <= rowsN; r++) {
      const ht = (s.rows || {})[r];
      const st = (hid.has(r) ? "display:none;" : "") + (ht ? `height:${ht}px` : "");
      h += `<tr${s.freeze === "A2" && r === 1 ? ' class="frozen"' : ""}${st ? ` style="${st}"` : ""}><th class="rh${hid.has(r + 1) ? " hidnext" : ""}" data-r="${r}">${r}</th>`;
      for (let c = 1; c <= S.NC; c++) { const k = r + "," + c; if (mm.skip.has(k)) continue; const sp = mm.span.get(k);
        h += `<td data-r="${r}" data-c="${c}"${sp ? ` rowspan="${sp.rs}" colspan="${sp.cs}"` : ""}></td>`; }
      h += "</tr>";
    }
    grid.innerHTML = h + "</tbody>";
    grid.style.width = (46 + [...Array(S.NC)].reduce((t, _, i) => t + ((s.cols || {})[C.colName(i + 1)] || DEFW), 0)) + "px";
    refreshAll(); drawTabs(); paintSel();
  }
  function tdOf(r, c) { return grid.querySelector(`td[data-r="${r}"][data-c="${c}"]`); }
  function paintCell(td) {
    const r = +td.dataset.r, c = +td.dataset.c, d = cell(r, c);
    C.setCur(r, c);
    const v = d ? C.getVal(S.si, r, c) : null; const st = (d && d.s) || {};
    td.textContent = C.fmtVal(v, st.nf);
    let cls = "";
    if (C.isErr(v)) cls += " err"; else if (typeof v === "number" && !st.al) cls += " num";
    if (st.wrap) cls += " wrap";
    if (st.bd) for (const ch of st.bd) cls += " bd-" + ch;
    td.className = cls.trim();
    let css = "";
    if (st.b) css += "font-weight:bold;"; if (st.i) css += "font-style:italic;";
    if (st.u || st.st) css += `text-decoration:${st.u ? "underline " : ""}${st.st ? "line-through" : ""};`;
    if (st.color) css += `color:${st.color};`; if (st.bg) css += `background-color:${st.bg};`;
    if (st.al) css += `text-align:${st.al};`; if (st.size) css += `font-size:${st.size * 4 / 3}px;`;
    if (st.va) css += `vertical-align:${st.va === "center" ? "middle" : st.va};`;
    const cf = condFmt(r, c, v); if (cf) { if (cf.bg) css += `background-color:${cf.bg};`; if (cf.color) css += `color:${cf.color};`; if (cf.b) css += "font-weight:bold;"; }
    td.style.cssText = css;
    const F = sh().filter; if (F && r === F.r && c >= F.c1 && c <= F.c2) { td.classList.add("fh"); if (F.crit && F.crit[c]) td.classList.add("fon"); }
  }
  function refreshAll() { $$("td", grid).forEach(paintCell); paintSel(); }
  function paintSel() {
    $$("td.insel,td.act", grid).forEach(t => t.classList.remove("insel", "act"));
    $$("th.selh", grid).forEach(t => t.classList.remove("selh"));
    const { r1, c1, r2, c2 } = norm(S.sel);
    const multi = r1 !== r2 || c1 !== c2;
    if (multi) for (let r = r1; r <= Math.min(r2, S.shown); r++) for (let c = c1; c <= Math.min(c2, S.NC); c++) { const t = tdOf(r, c); if (t) t.classList.add("insel"); }
    const a = tdOf(S.act.r, S.act.c); if (a) a.classList.add("act");
    for (let c = c1; c <= Math.min(c2, S.NC); c++) { const t = grid.querySelector(`th[data-c="${c}"]`); if (t) t.classList.add("selh"); }
    for (let r = r1; r <= Math.min(r2, S.shown); r++) { const t = grid.querySelector(`th[data-r="${r}"]`); if (t) t.classList.add("selh"); }
    $("#xName").value = multi ? C.refOf(r1, c1) + ":" + C.refOf(r2, c2) : C.refOf(S.act.r, S.act.c);
    if (!S.edit || S.edit.where !== "bar") { const d = cell(S.act.r, S.act.c); $("#xFormula").value = rawText(d); }
    const d = cell(S.act.r, S.act.c), st = (d && d.s) || {};
    $$("#view-sheet [data-xs]").forEach(b => b.classList.toggle("on", !!st[b.dataset.xs]));
    $("#xFmt").value = [...$("#xFmt").options].some(o => o.value === (st.nf || "")) ? (st.nf || "") : "";
    $("#xSize").value = String(st.size || 11);
    stats();
  }
  function rawText(d) {
    if (!d || d.v === null || d.v === undefined) return "";
    const v = d.v; if (typeof v === "string") return v; if (typeof v === "boolean") return v ? "VERO" : "FALSO";
    const nf = (d.s && d.s.nf) || "";
    if (/^dd\/mm\/yyyy$/.test(nf) || /^hh:mm$/.test(nf)) return C.fmtVal(v, nf);
    if (nf.includes("%")) return C.generalNum(v * 100) + "%";
    return C.generalNum(v);
  }
  function stats() {
    const { r1, c1, r2, c2 } = norm(S.sel); if (r1 === r2 && c1 === c2) { $("#xCalc").textContent = ""; return; }
    let n = 0, cnt = 0, sum = 0;
    const R2 = Math.min(r2, C.maxRC(sh()).r), C2 = Math.min(c2, C.maxRC(sh()).c);
    for (let r = r1; r <= R2; r++) for (let c = c1; c <= C2; c++) { const v = cell(r, c) ? C.getVal(S.si, r, c) : null; if (v !== null && v !== "") cnt++; if (typeof v === "number") { n++; sum += v; } }
    $("#xCalc").textContent = n ? `Somma: ${C.generalNum(sum)}   Media: ${C.generalNum(sum / n)}   Conteggio: ${cnt}` : `Conteggio: ${cnt}`;
  }
  function drawTabs() {
    const t = $("#sheetTabs"); t.innerHTML = "";
    S.book.sheets.forEach((s, i) => { const b = document.createElement("button"); b.textContent = s.name; b.className = i === S.si ? "on" : "";
      b.onclick = () => { commitEdit(); S.si = i; S.act = { r: 1, c: 1 }; S.sel = { r1: 1, c1: 1, r2: 1, c2: 1 }; S.shown = 200; build(); };
      b.ondblclick = async () => { const n = await promptBox("Rinomina foglio", "Nome", s.name); if (n && n.trim()) { snapshot(); renameSheet(i, n.trim().slice(0, 31)); } };
      b.oncontextmenu = async e => { e.preventDefault(); if (S.book.sheets.length < 2) return toast("Deve restare almeno un foglio");
        if (await confirmBox("Elimina foglio", `Eliminare il foglio «${esc(s.name)}»?`, "Elimina")) { snapshot(); S.book.sheets.splice(i, 1); S.si = 0; changed(true); } };
      t.appendChild(b); });
    const add = document.createElement("button"); add.textContent = "＋"; add.title = "Nuovo foglio (doppio clic su un foglio per rinominarlo, clic destro per eliminarlo)";
    add.onclick = () => { snapshot(); let k = S.book.sheets.length + 1; while (S.book.sheets.some(s => s.name === "Foglio" + k)) k++;
      S.book.sheets.push({ name: "Foglio" + k, cells: {}, cols: {}, rows: {}, merges: [] }); S.si = S.book.sheets.length - 1; changed(true); };
    t.appendChild(add);
  }
  function renameSheet(i, n) {
    const old = S.book.sheets[i].name; S.book.sheets[i].name = n;
    const q = x => /^[A-Za-zÀ-ÿ_][\wÀ-ÿ.]*$/.test(x) ? x : "'" + x.replace(/'/g, "''") + "'";
    const re = new RegExp("(^|[^\\w.])(" + q(old).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")!", "g");
    for (const s of S.book.sheets) for (const k in s.cells) { const d = s.cells[k]; if (typeof d.v === "string" && d.v[0] === "=") d.v = d.v.replace(re, (m, a) => a + q(n) + "!"); }
    changed(true);
  }
  const norm = s => ({ r1: Math.min(s.r1, s.r2), c1: Math.min(s.c1, s.c2), r2: Math.max(s.r1, s.r2), c2: Math.max(s.c1, s.c2) });

  // ---------- modifica delle celle
  function setRaw(r, c, text, keepStyle = true) {
    const k = C.refOf(r, c); const old = sh().cells[k]; const p = C.parseInput(text);
    if (old && old.s && old.s.nf === "@" && !String(text).startsWith("=")) { p.v = String(text) === "" ? null : String(text); delete p.nf; }
    if (p.v === null) { if (old && old.s && keepStyle) { delete old.v; delete old.c; } else delete sh().cells[k]; return; }
    const d = { v: p.v }; if (old && old.s && keepStyle) d.s = { ...old.s };
    if (p.nf && !(d.s && d.s.nf)) d.s = { ...(d.s || {}), nf: p.nf };
    sh().cells[k] = d;
  }
  function startEdit(initial, where = "cell") {
    if (S.edit) return;
    const td = tdOf(S.act.r, S.act.c); if (!td && where === "cell") { ensureShown(S.act.r); return startEdit(initial, where); }
    const d = cell(S.act.r, S.act.c);
    S.edit = { r: S.act.r, c: S.act.c, where, orig: rawText(d) };
    if (where === "cell") {
      const inp = document.createElement("input"); inp.className = "cell-ed"; inp.spellcheck = false;
      inp.value = initial !== undefined ? initial : S.edit.orig;
      td.textContent = ""; td.appendChild(inp); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.oninput = () => { $("#xFormula").value = inp.value; S.edit.ref = null; };
      inp.onkeydown = editKeys; S.edit.inp = inp;
    } else S.edit.inp = $("#xFormula");
  }
  function editKeys(e) {
    if (["Enter", "Tab", "Escape"].includes(e.key) || e.key.startsWith("Arrow")) e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); commitEdit(); move(e.shiftKey ? -1 : 1, 0); }
    else if (e.key === "Tab") { e.preventDefault(); commitEdit(); move(0, e.shiftKey ? -1 : 1); }
    else if (e.key === "Escape") { e.preventDefault(); cancelEdit(); }
    else if (S.edit && S.edit.where === "cell" && !S.edit.inp.value.startsWith("=") && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) && S.edit.typed) {
      e.preventDefault(); commitEdit(); move(e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0, e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0); }
  }
  function commitEdit() {
    if (!S.edit) return;
    const { r, c, inp, orig } = S.edit; const val = inp.value; S.edit = null;
    if (val !== orig) {
      let v = val;
      if (v.startsWith("=")) { v = C.normalize(v); const open = (v.match(/\(/g) || []).length - (v.match(/\)/g) || []).length; if (open > 0) v += ")".repeat(open);
        try { C.parse(v.slice(1)); } catch (err) { toast("Formula: " + err.message, 4000); } }
      snapshot(); setRaw(r, c, v); changed(false); rec(`cella("${C.refOf(r, c)}").valore = ${JSON.stringify(v)};`);
    } else { const td = tdOf(r, c); if (td) paintCell(td); }
    wrap.focus({ preventScroll: true }); paintSel();
  }
  function cancelEdit() { if (!S.edit) return; const { r, c } = S.edit; S.edit = null; const td = tdOf(r, c); if (td) paintCell(td); paintSel(); wrap.focus({ preventScroll: true }); }

  // ---------- selezione e movimento
  function ensureShown(r) { if (r > S.shown) { S.shown = Math.ceil(r / 200) * 200 + 200; build(); } }
  function select(r, c, extend) {
    r = Math.max(1, r); c = Math.max(1, c);
    if (r > S.NR - 5 || c > S.NC - 1) { S.act = { r, c }; sizeGrid(); ensureShown(r); build(); }
    ensureShown(r);
    S.act = { r, c };
    if (extend) { S.sel.r2 = r; S.sel.c2 = c; } else S.sel = { r1: r, c1: c, r2: r, c2: c };
    paintSel(); scrollInto(r, c);
  }
  function move(dr, dc, extend) {
    if (extend) { const r = Math.max(1, S.sel.r2 + dr), c = Math.max(1, S.sel.c2 + dc); S.sel.r2 = r; S.sel.c2 = c; ensureShown(r); paintSel(); scrollInto(r, c); return; }
    select(S.act.r + dr, S.act.c + dc);
  }
  function jump(dr, dc, extend) {          // Ctrl+frecce: fino al bordo dei dati
    const from = extend ? { r: S.sel.r2, c: S.sel.c2 } : S.act; let r = from.r, c = from.c;
    const has = (r, c) => { const d = cell(r, c); return d && d.v !== null && d.v !== undefined && d.v !== ""; };
    const m = C.maxRC(sh()); const lim = { r: Math.max(m.r, 1), c: Math.max(m.c, 1) };
    const step = () => { r += dr; c += dc; return r >= 1 && c >= 1 && r <= lim.r + 1 && c <= lim.c + 1; };
    if (has(r, c) && has(r + dr, c + dc)) { while (step() && has(r + dr, c + dc)); }
    else { while (step() && !has(r, c)); }
    r = Math.min(Math.max(1, r), lim.r); c = Math.min(Math.max(1, c), lim.c);
    if (extend) { S.sel.r2 = r; S.sel.c2 = c; paintSel(); scrollInto(r, c); } else select(r, c);
  }
  function scrollInto(r, c) {
    const td = tdOf(r, c); if (!td) return; const wr = wrap.getBoundingClientRect(), tr = td.getBoundingClientRect();
    if (tr.top < wr.top + 24) wrap.scrollTop -= wr.top + 24 - tr.top + (sh().freeze === "A2" ? 24 : 0);
    else if (tr.bottom > wr.bottom - 14) wrap.scrollTop += tr.bottom - wr.bottom + 14;
    if (tr.left < wr.left + 46) wrap.scrollLeft -= wr.left + 46 - tr.left; else if (tr.right > wr.right - 14) wrap.scrollLeft += tr.right - wr.right + 14;
  }
  wrap.tabIndex = 0;
  wrap.addEventListener("scroll", () => { if (wrap.scrollTop + wrap.clientHeight > wrap.scrollHeight - 300 && S.shown < S.NR) { const st = wrap.scrollTop; S.shown += 200; build(); wrap.scrollTop = st; }
    else if (wrap.scrollTop + wrap.clientHeight > wrap.scrollHeight - 100 && S.shown >= S.NR) { S.NR += 100; S.shown = S.NR; const st = wrap.scrollTop; build(); wrap.scrollTop = st; } });

  let drag = null;
  grid.addEventListener("mousedown", e => {
    const rz = e.target.closest("[data-rz]");
    if (rz) { e.preventDefault(); const c = +rz.dataset.rz, col = grid.querySelectorAll("col")[c]; const x0 = e.clientX, w0 = parseFloat(col.style.width);
      const mv = ev => { col.style.width = Math.max(20, w0 + ev.clientX - x0) + "px"; };
      const up = ev => { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); snapshot();
        sh().cols = sh().cols || {}; sh().cols[C.colName(c)] = Math.round(Math.max(20, w0 + ev.clientX - x0)); setDirty(true); build(); };
      document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up); return; }
    const td = e.target.closest("td"), th = e.target.closest("th");
    if (S.edit && S.edit.inp.value.startsWith("=") && td && !(+td.dataset.r === S.edit.r && +td.dataset.c === S.edit.c)) {
      e.preventDefault(); insertRef(+td.dataset.r, +td.dataset.c, false); drag = { ref: true }; return; }
    if (S.edit && td && +td.dataset.r === S.edit.r && +td.dataset.c === S.edit.c) return;
    commitEdit();
    if (td) { e.preventDefault(); wrap.focus({ preventScroll: true }); const r = +td.dataset.r, c = +td.dataset.c;
      if (e.shiftKey) { S.sel.r2 = r; S.sel.c2 = c; paintSel(); } else { S.act = { r, c }; S.sel = { r1: r, c1: c, r2: r, c2: c }; paintSel(); } drag = { cells: true }; }
    else if (th && th.dataset.c) { e.preventDefault(); const c = +th.dataset.c; S.act = { r: 1, c }; S.sel = { r1: 1, c1: e.shiftKey ? S.sel.c1 : c, r2: 1048576, c2: c }; paintSel(); drag = { col: true }; }
    else if (th && th.dataset.r) { e.preventDefault(); const r = +th.dataset.r; S.act = { r, c: 1 }; S.sel = { r1: e.shiftKey ? S.sel.r1 : r, c1: 1, r2: r, c2: 16384 }; paintSel(); drag = { row: true }; }
    else if (th && th.classList.contains("corner")) { S.act = { r: 1, c: 1 }; S.sel = { r1: 1, c1: 1, r2: 1048576, c2: 16384 }; paintSel(); }
  });
  grid.addEventListener("mouseover", e => {
    if (!drag || !(e.buttons & 1)) { drag = null; return; }
    const td = e.target.closest("td"), th = e.target.closest("th");
    if (drag.ref && td) { insertRef(+td.dataset.r, +td.dataset.c, true); return; }
    if (drag.cells && td) { S.sel.r2 = +td.dataset.r; S.sel.c2 = +td.dataset.c; paintSel(); }
    if (drag.col && th && th.dataset.c) { S.sel.c2 = +th.dataset.c; paintSel(); }
    if (drag.row && th && th.dataset.r) { S.sel.r2 = +th.dataset.r; paintSel(); }
  });
  document.addEventListener("mouseup", () => { drag = null; });
  grid.addEventListener("dblclick", e => { const td = e.target.closest("td"); if (td && !S.edit) startEdit(); });
  function insertRef(r, c, extend) {
    const inp = S.edit.inp; const v = inp.value;
    if (!S.edit.ref) { const pos = inp.selectionStart ?? v.length; const prev = v.slice(0, pos).trimEnd().slice(-1);
      if (!"=(;,+-*/^&<>:".includes(prev)) return; S.edit.ref = { start: pos, end: pos, r, c }; }
    const R = S.edit.ref; const txt = extend && (R.r !== r || R.c !== c) ? C.refOf(Math.min(R.r, r), Math.min(R.c, c)) + ":" + C.refOf(Math.max(R.r, r), Math.max(R.c, c)) : C.refOf(r, c);
    if (!extend) { R.r = r; R.c = c; }
    inp.value = v.slice(0, R.start) + txt + v.slice(R.end); R.end = R.start + txt.length;
    $("#xFormula").value = inp.value; inp.focus(); inp.setSelectionRange(R.end, R.end);
  }

  // ---------- barra della formula e casella del nome
  $("#xFormula").addEventListener("focus", () => { if (!S.edit) { startEdit(undefined, "bar"); } });
  $("#xFormula").addEventListener("keydown", e => { if (!S.edit) startEdit(undefined, "bar"); editKeys(e); });
  $("#xFormula").addEventListener("input", () => { if (S.edit) S.edit.ref = null; const td = tdOf(S.act.r, S.act.c); if (td && S.edit && S.edit.where === "bar") td.textContent = $("#xFormula").value; });
  $("#xName").addEventListener("keydown", e => { if (e.key !== "Enter") return; e.preventDefault();
    const t = $("#xName").value.toUpperCase().split(":"); const a = C.parseRef(t[0]), b = t[1] ? C.parseRef(t[1]) : null;
    if (!a) return toast("Riferimento non valido"); select(a.r, a.c); if (b) { S.sel = { r1: a.r, c1: a.c, r2: b.r, c2: b.c }; paintSel(); } wrap.focus(); });

  // ---------- tastiera
  document.addEventListener("keydown", e => {
    if (CURVIEW !== "sheet" || !$("#modal").classList.contains("hidden")) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey && k === "s") { e.preventDefault(); return save(e.shiftKey); }
    if (e.ctrlKey && k === "o") { e.preventDefault(); return pickAndOpen("sheet"); }
    if (e.ctrlKey && k === "p") { e.preventDefault(); return action("print"); }
    if (S.edit || document.activeElement === $("#xName") || document.activeElement === $("#xFormula")) return;
    if (e.ctrlKey && k === "z") { e.preventDefault(); return action("undo"); }
    if (e.ctrlKey && k === "y") { e.preventDefault(); return action("redo"); }
    if (e.ctrlKey && k === "b") { e.preventDefault(); return toggleStyle("b"); }
    if (e.ctrlKey && k === "i") { e.preventDefault(); return toggleStyle("i"); }
    if (e.ctrlKey && k === "u") { e.preventDefault(); return toggleStyle("u"); }
    if (e.ctrlKey && k === "a") { e.preventDefault(); S.sel = { r1: 1, c1: 1, r2: 1048576, c2: 16384 }; return paintSel(); }
    if (e.ctrlKey && k === "d") { e.preventDefault(); return fill("down"); }
    if (e.ctrlKey && k === "r") { e.preventDefault(); return fill("right"); }
    if (e.ctrlKey && k === "f") { e.preventDefault(); return action("find"); }
    if (e.ctrlKey && k === "h") { e.preventDefault(); return action("replace"); }
    if (e.ctrlKey && k === "home") { e.preventDefault(); return select(1, 1); }
    const arrows = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] };
    if (arrows[k]) { e.preventDefault(); const [dr, dc] = arrows[k]; return e.ctrlKey ? jump(dr, dc, e.shiftKey) : move(dr, dc, e.shiftKey); }
    if (k === "enter") { e.preventDefault(); return move(e.shiftKey ? -1 : 1, 0); }
    if (k === "tab") { e.preventDefault(); return move(0, e.shiftKey ? -1 : 1); }
    if (k === "pagedown") { e.preventDefault(); return move(20, 0, e.shiftKey); }
    if (k === "pageup") { e.preventDefault(); return move(-20, 0, e.shiftKey); }
    if (k === "home") { e.preventDefault(); return select(S.act.r, 1); }
    if (k === "f2") { e.preventDefault(); return startEdit(); }
    if (k === "delete" || k === "backspace") { e.preventDefault(); return clearSel(); }
    if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); startEdit(e.key); if (S.edit) S.edit.typed = true; }
  });

  // ---------- appunti
  function selRect() { const n = norm(S.sel); const m = C.maxRC(sh()); return { r1: n.r1, c1: n.c1, r2: Math.min(n.r2, Math.max(m.r, n.r1)), c2: Math.min(n.c2, Math.max(m.c, n.c1)) }; }
  document.addEventListener("copy", e => { if (CURVIEW !== "sheet" || S.edit || document.activeElement.tagName === "INPUT") return; e.preventDefault(); copySel(e, false); });
  document.addEventListener("cut", e => { if (CURVIEW !== "sheet" || S.edit || document.activeElement.tagName === "INPUT") return; e.preventDefault(); copySel(e, true); });
  function copySel(e, cut) {
    const R = selRect(); const rows = [], cells = [];
    for (let r = R.r1; r <= R.r2; r++) { const row = [], crow = []; for (let c = R.c1; c <= R.c2; c++) { const d = cell(r, c); row.push(d ? C.fmtVal(C.getVal(S.si, r, c), d.s && d.s.nf) : ""); crow.push(d ? clone(d) : null); } rows.push(row.join("\t")); cells.push(crow); }
    const text = rows.join("\r\n"); e.clipboardData.setData("text/plain", text);
    S.clip = { text, cells, r: R.r1, c: R.c1, cut, si: S.si };
    toast(cut ? "Tagliato" : "Copiato");
  }
  document.addEventListener("paste", e => {
    if (CURVIEW !== "sheet" || S.edit || document.activeElement.tagName === "INPUT") return;
    e.preventDefault(); const text = e.clipboardData.getData("text/plain"); snapshot();
    const r0 = S.act.r, c0 = S.act.c;
    if (S.clip && S.clip.text === text) {
      const { cells, r, c, cut, si } = S.clip;
      if (cut) { for (let i = 0; i < cells.length; i++) for (let j = 0; j < cells[i].length; j++) delete S.book.sheets[si].cells[C.refOf(r + i, c + j)]; }
      cells.forEach((row, i) => row.forEach((d, j) => { const k = C.refOf(r0 + i, c0 + j);
        if (!d) { delete sh().cells[k]; return; } const n = clone(d);
        if (typeof n.v === "string" && n.v[0] === "=" && !cut) n.v = C.shiftRelative(n.v, r0 - r, c0 - c); delete n.c; sh().cells[k] = n; }));
      if (cut) S.clip = null;
      S.sel = { r1: r0, c1: c0, r2: r0 + cells.length - 1, c2: c0 + cells[0].length - 1 };
    } else {
      const rows = text.replace(/\r?\n$/, "").split(/\r?\n/).map(l => l.split("\t"));
      rows.forEach((row, i) => row.forEach((v, j) => setRaw(r0 + i, c0 + j, v)));
      S.sel = { r1: r0, c1: c0, r2: r0 + rows.length - 1, c2: c0 + Math.max(...rows.map(r => r.length)) - 1 };
    }
    changed(true);
  });

  // ---------- operazioni sulle celle selezionate
  function eachSel(fn, createMissing = true) {
    const n = norm(S.sel); const m = C.maxRC(sh());
    const R2 = n.r2 > 100000 ? Math.max(m.r, n.r1) : n.r2, C2 = n.c2 > 1000 ? Math.max(m.c, n.c1) : n.c2;
    for (let r = n.r1; r <= R2; r++) for (let c = n.c1; c <= C2; c++) { const k = C.refOf(r, c); let d = sh().cells[k]; if (!d && !createMissing) continue; if (!d) d = sh().cells[k] = {}; fn(d, r, c, k); }
  }
  function clearSel() { rec(`intervallo("${selRef()}").cancella();`); snapshot(); eachSel((d, r, c, k) => { if (d.s) { delete d.v; delete d.c; } else delete sh().cells[k]; }, false); changed(false); }
  function setStyle(key, val) { rec(`intervallo("${selRef()}").stile({ ${JSON.stringify(key)}: ${JSON.stringify(val ?? null)} });`); snapshot(); eachSel(d => { d.s = d.s || {}; if (val === null || val === undefined || val === false || val === "") delete d.s[key]; else d.s[key] = val; if (!Object.keys(d.s).length) delete d.s; }); changed(false); }
  function toggleStyle(key) { const d = cell(S.act.r, S.act.c); const on = !(d && d.s && d.s[key]); setStyle(key, on ? 1 : null); }
  function fill(dir) {
    const n = selRect(); snapshot();
    if (dir === "down") { for (let c = n.c1; c <= n.c2; c++) { const src = cell(n.r1, c); for (let r = n.r1 + 1; r <= n.r2; r++) { const k = C.refOf(r, c);
      if (!src) { delete sh().cells[k]; continue; } const d = clone(src); if (typeof d.v === "string" && d.v[0] === "=") d.v = C.shiftRelative(d.v, r - n.r1, 0); delete d.c; sh().cells[k] = d; } } }
    else { for (let r = n.r1; r <= n.r2; r++) { const src = cell(r, n.c1); for (let c = n.c1 + 1; c <= n.c2; c++) { const k = C.refOf(r, c);
      if (!src) { delete sh().cells[k]; continue; } const d = clone(src); if (typeof d.v === "string" && d.v[0] === "=") d.v = C.shiftRelative(d.v, 0, c - n.c1); delete d.c; sh().cells[k] = d; } } }
    changed(false);
  }
  function structural(axis, delta) {
    snapshot(); const at = axis === "r" ? norm(S.sel).r1 : norm(S.sel).c1; const name = sh().name;
    const old = sh().cells; const nu = {};
    for (const k in old) { const p = C.parseRef(k); let r = p.r, c = p.c; const v = axis === "r" ? r : c;
      if (delta < 0 && v >= at && v < at - delta) continue;
      if (v >= at) { if (axis === "r") r += delta; else c += delta; }
      nu[C.refOf(r, c)] = old[k]; }
    sh().cells = nu;
    for (const s of S.book.sheets) for (const k in s.cells) { const d = s.cells[k]; if (typeof d.v === "string" && d.v[0] === "=") { d.v = C.shiftStructure(d.v, s.name, name, axis, at, delta); delete d.c; } }
    if (axis === "c") { const cols = {}; for (const k in sh().cols || {}) { const n = C.colNum(k); if (delta < 0 && n >= at && n < at - delta) continue; cols[C.colName(n >= at ? n + delta : n)] = sh().cols[k]; } sh().cols = cols; }
    else { const rows = {}; for (const k in sh().rows || {}) { const n = +k; if (delta < 0 && n >= at && n < at - delta) continue; rows[n >= at ? n + delta : n] = sh().rows[k]; } sh().rows = rows; }
    sh().merges = [];
    changed(true);
  }
  function sortSel(desc) {
    let n = norm(S.sel); const m = C.maxRC(sh());
    if (n.r1 === n.r2 && n.c1 === n.c2 || n.r2 > 100000) {
      const first = []; for (let c = 1; c <= m.c; c++) first.push(cell(1, c));
      const hasHeader = first.some(d => d && typeof d.v === "string" && d.v[0] !== "=");
      n = { r1: hasHeader ? 2 : 1, c1: 1, r2: m.r, c2: m.c };
    }
    if (n.r2 <= n.r1) return toast("Niente da ordinare");
    snapshot(); const key = S.act.c;
    const rows = []; for (let r = n.r1; r <= n.r2; r++) { const row = []; for (let c = n.c1; c <= n.c2; c++) row.push(cell(r, c) ? clone(cell(r, c)) : null); rows.push({ r, row, k: cell(r, key) ? C.getVal(S.si, r, key) : null }); }
    rows.sort((a, b) => { if (a.k === null) return 1; if (b.k === null) return -1; const ta = typeof a.k, tb = typeof b.k;
      let x = ta === tb ? (ta === "string" ? a.k.localeCompare(b.k, "it") : a.k - b.k) : (ta === "number" ? -1 : 1); return desc ? -x : x; });
    rows.forEach((o, i) => { const r = n.r1 + i; o.row.forEach((d, j) => { const k = C.refOf(r, n.c1 + j);
      if (!d) delete sh().cells[k]; else { if (typeof d.v === "string" && d.v[0] === "=") d.v = C.shiftRelative(d.v, r - o.r, 0); delete d.c; sh().cells[k] = d; } }); });
    changed(false); toast("Ordinato in base alla colonna " + C.colName(key));
  }
  function autoSum() {
    const { r, c } = S.act; let r0 = r - 1; while (r0 >= 1 && typeof C.getVal(S.si, r0, c) === "number") r0--;
    let f;
    if (r0 < r - 1) f = `=SOMMA(${C.refOf(r0 + 1, c)}:${C.refOf(r - 1, c)})`;
    else { let c0 = c - 1; while (c0 >= 1 && typeof C.getVal(S.si, r, c0) === "number") c0--; f = c0 < c - 1 ? `=SOMMA(${C.refOf(r, c0 + 1)}:${C.refOf(r, c - 1)})` : "=SOMMA()"; }
    startEdit(f); if (f === "=SOMMA()") S.edit.inp.setSelectionRange(f.length - 1, f.length - 1);
  }
  const FX_HELP = [["SOMMA", "somma dei valori"], ["MEDIA", "media aritmetica"], ["MIN", "valore minimo"], ["MAX", "valore massimo"], ["CONTA.NUMERI", "conta le celle con numeri"],
    ["CONTA.VALORI", "conta le celle non vuote"], ["CONTA.SE", "conta le celle che rispettano un criterio, es. \">10\""], ["SOMMA.SE", "somma con criterio"], ["MEDIA.SE", "media con criterio"],
    ["SE", "SE(condizione; se vero; se falso)"], ["SE.ERRORE", "valore alternativo in caso di errore"], ["E", "tutte le condizioni vere"], ["O", "almeno una condizione vera"],
    ["CERCA.VERT", "CERCA.VERT(valore; tabella; colonna; FALSO)"], ["CERCA.X", "ricerca moderna"], ["INDICE", "valore in una posizione"], ["CONFRONTA", "posizione di un valore"],
    ["ARROTONDA", "arrotonda a n decimali"], ["ARROTONDA.PER.ECC", "arrotonda per eccesso"], ["ARROTONDA.PER.DIF", "arrotonda per difetto"], ["ASS", "valore assoluto"],
    ["RADQ", "radice quadrata"], ["POTENZA", "elevamento a potenza"], ["RESTO", "resto della divisione"], ["OGGI", "data di oggi"], ["ADESSO", "data e ora"],
    ["ANNO", "anno di una data"], ["MESE", "mese di una data"], ["GIORNO", "giorno di una data"], ["DATA", "DATA(anno; mese; giorno)"], ["GIORNI", "giorni tra due date"],
    ["CONCATENA", "unisce testi"], ["TESTO", "TESTO(valore; \"0,00\")"], ["MAIUSC", "in maiuscolo"], ["MINUSC", "in minuscolo"], ["SINISTRA", "primi caratteri"],
    ["DESTRA", "ultimi caratteri"], ["STRINGA.ESTRAI", "parte di un testo"], ["LUNGHEZZA", "numero di caratteri"], ["SOSTITUISCI", "sostituisce un testo"],
    ["RATA", "rata di un prestito"], ["MEDIANA", "valore centrale"], ["DEV.ST", "deviazione standard"], ["GRANDE", "k-esimo valore più grande"], ["PICCOLO", "k-esimo più piccolo"],
    ["RANGO", "posizione in classifica"], ["SOMMA.PRODOTTO", "somma dei prodotti"], ["VAL.VUOTO", "la cella è vuota?"], ["CASUALE.TRA", "numero casuale tra due valori"]];

  async function chart() {
    const n = selRect(); if (n.r2 === n.r1 && n.c2 === n.c1) return toast("Seleziona prima i dati (etichette nella prima colonna)");
    const val = (r, c) => cell(r, c) ? C.getVal(S.si, r, c) : null;
    let r1 = n.r1; const head = []; let hasHead = false;
    for (let c = n.c1; c <= n.c2; c++) { const v = val(n.r1, c); head.push(v); if (typeof v === "string") hasHead = true; }
    if (hasHead) r1++;
    const labCol = typeof val(r1, n.c1) === "string" ? n.c1 : null;
    const labels = [], series = [];
    for (let r = r1; r <= n.r2; r++) labels.push(labCol ? C.fmtVal(val(r, labCol)) : String(r - r1 + 1));
    for (let c = labCol ? n.c1 + 1 : n.c1; c <= n.c2; c++) { const d = []; for (let r = r1; r <= n.r2; r++) { const v = val(r, c); d.push(typeof v === "number" ? v : 0); }
      series.push({ name: hasHead ? C.fmtVal(head[c - n.c1]) : C.colName(c), data: d }); }
    if (!series.length) return toast("Nessun numero nella selezione");
    const draw = type => drawChart(type, labels, series);
    const v = modal("Grafico", `<select id="chT"><option value="bar">Colonne</option><option value="line">Linee</option><option value="pie">Torta (prima serie)</option></select>
      <div class="chart-box" id="chBox" style="margin-top:10px">${draw("bar")}</div>`,
      [{ label: "Chiudi", value: null, cancel: true }, { label: "Salva immagine PNG", value: "png", kind: "primary" }]);
    setTimeout(() => { $("#chT").onchange = e => { $("#chBox").innerHTML = draw(e.target.value); }; }, 30);
    if (await v === "png") {
      const svg = $("#chBox svg") ? $("#chBox svg").outerHTML : draw("bar");
      const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await new Promise(r => img.onload = r); const cv = document.createElement("canvas"); cv.width = 1200; cv.height = 700;
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1200, 700); g.drawImage(img, 0, 0, 1200, 700);
      const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = "grafico.png"; a.click(); toast("Salvato nella cartella Download");
    }
  }
  function drawChart(type, labels, series) {
    const W = 600, H = 350, P = { l: 56, r: 16, t: 20, b: 60 }; const COL = ["#0a84ff", "#ff9f0a", "#30d158", "#ff375f", "#bf5af2", "#64d2ff", "#d4af37", "#8e8e93"];
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" font-family="Arial" font-size="11">`;
    if (type === "pie") {
      const d = series[0].data.map(x => Math.max(0, x)); const tot = d.reduce((a, b) => a + b, 0) || 1; let a0 = -Math.PI / 2; const cx = 200, cy = 175, R = 140;
      d.forEach((x, i) => { const a1 = a0 + 2 * Math.PI * x / tot; const big = a1 - a0 > Math.PI ? 1 : 0;
        s += `<path d="M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 ${big} 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z" fill="${COL[i % COL.length]}" stroke="#fff"/>`;
        s += `<rect x="380" y="${30 + i * 20}" width="12" height="12" fill="${COL[i % COL.length]}"/><text x="398" y="${40 + i * 20}">${esc(labels[i])} (${Math.round(x / tot * 100)}%)</text>`; a0 = a1; });
      return s + "</svg>";
    }
    const all = series.flatMap(x => x.data); let mx = Math.max(0, ...all), mn = Math.min(0, ...all); if (mx === mn) mx = mn + 1;
    const pw = W - P.l - P.r, ph = H - P.t - P.b, y = v => P.t + ph - (v - mn) / (mx - mn) * ph;
    for (let k = 0; k <= 5; k++) { const v = mn + (mx - mn) * k / 5; s += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e5e5ea"/><text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end" fill="#555">${esc(C.generalNum(+v.toPrecision(4)))}</text>`; }
    const gw = pw / labels.length;
    labels.forEach((l, i) => { s += `<text x="${P.l + gw * i + gw / 2}" y="${H - P.b + 16}" text-anchor="middle" fill="#333">${esc(String(l).slice(0, 14))}</text>`; });
    series.forEach((se, k) => {
      if (type === "bar") { const bw = gw * 0.8 / series.length; se.data.forEach((v, i) => { const x = P.l + gw * i + gw * 0.1 + bw * k; s += `<rect x="${x}" y="${Math.min(y(v), y(0))}" width="${bw}" height="${Math.abs(y(v) - y(0))}" fill="${COL[k % COL.length]}"/>`; }); }
      else s += `<polyline fill="none" stroke="${COL[k % COL.length]}" stroke-width="2.5" points="${se.data.map((v, i) => `${P.l + gw * i + gw / 2},${y(v)}`).join(" ")}"/>`;
      s += `<rect x="${P.l + k * 120}" y="${H - 22}" width="12" height="12" fill="${COL[k % COL.length]}"/><text x="${P.l + k * 120 + 16}" y="${H - 12}">${esc(se.name)}</text>`;
    });
    return s + "</svg>";
  }

  // ---------- HTML per stampa e PDF (valori calcolati)
  function bookHtml() {
    let body = "";
    S.book.sheets.forEach((s, si) => {
      const m = C.maxRC(s); if (!m.r) return;
      let t = `<h2>${esc(s.name)}</h2><table><colgroup>`;
      for (let c = 1; c <= m.c; c++) t += `<col style="width:${((s.cols || {})[C.colName(c)] || DEFW) * 0.75}pt">`;
      t += "</colgroup>";
      for (let r = 1; r <= m.r; r++) { t += "<tr>"; for (let c = 1; c <= m.c; c++) { const d = s.cells[C.refOf(r, c)];
        const v = d ? C.getVal(si, r, c) : null; const st = (d && d.s) || {}; let css = "";
        if (st.b) css += "font-weight:bold;"; if (st.i) css += "font-style:italic;"; if (st.u) css += "text-decoration:underline;"; if (st.color) css += "color:" + st.color + ";";
        if (st.bg) css += "background:" + st.bg + ";"; const al = st.al || (typeof v === "number" ? "right" : ""); if (al) css += "text-align:" + al + ";";
        if (st.size) css += "font-size:" + st.size + "pt;"; if (st.wrap) css += "white-space:normal;";
        t += `<td style="${css}">${esc(C.fmtVal(v, st.nf))}</td>`; } t += "</tr>"; }
      body += t + "</table>";
    });
    return `<!DOCTYPE html><html lang="it-IT"><head><meta charset="utf-8"><title>${esc(S.name.replace(/\.[^.]+$/, ""))}</title><style>
      @page{size:A4 landscape;margin:12mm}body{font:10pt Calibri,Carlito,Arial,sans-serif}h2{font-size:12pt;margin:0 0 6pt}
      table{border-collapse:collapse;table-layout:fixed;margin-bottom:14pt}td{border:1px solid #bbb;padding:2pt 4pt;white-space:nowrap;overflow:hidden}
      h2:not(:first-of-type){break-before:page}</style></head><body>${body || "<p></p>"}</body></html>`;
  }
  function displayValues() { const out = {}; const s = sh(); for (const k in s.cells) { const p = C.parseRef(k); const d = s.cells[k]; out[k] = C.fmtVal(C.getVal(S.si, p.r, p.c), d.s && d.s.nf); } return out; }

  // ---------- azioni
  async function action(a) {
    commitEdit();
    if (a === "new") return newBookUI();
    if (a === "open") return pickAndOpen("sheet");
    if (a === "save") return save();
    if (a === "saveas") return save(true);
    if (a === "pdf") return exportDialog("sheet", () => ({ html: bookHtml() }), S.name.replace(/\.[^.]+$/, ""));
    if (a === "print") return printHtml(bookHtml());
    if (a === "undo") { if (!S.undo.length) return; S.redo.push(JSON.stringify({ b: S.book, si: S.si })); return restore(S.undo.pop()); }
    if (a === "redo") { if (!S.redo.length) return; S.undo.push(JSON.stringify({ b: S.book, si: S.si })); return restore(S.redo.pop()); }
    if (a === "nofill") return setStyle("bg", null);
    if (a === "border") return setStyle("bd", "lrtb");
    if (a === "noborder") return setStyle("bd", null);
    if (a === "wrap") return toggleStyle("wrap");
    if (a === "decm" || a === "decp") { const d = cell(S.act.r, S.act.c); let nf = (d && d.s && d.s.nf) || "";
      if (!nf || nf === "General") { const v = C.getVal(S.si, S.act.r, S.act.c); const dec = typeof v === "number" ? (String(v).split(".")[1] || "").length : 0; nf = dec ? "0." + "0".repeat(dec) : "0"; }
      const m = /\.(0+)/.exec(nf); let k = m ? m[1].length : 0; k = Math.max(0, k + (a === "decp" ? 1 : -1));
      const base = nf.replace(/\.0+/, "").replace(/(0|#)(?![\d#,])/, "$1" + (k ? "." + "0".repeat(k) : "")); return setStyle("nf", base); }
    if (a === "sum") return autoSum();
    if (a === "fx") {
      const v = await modal("Inserisci funzione", `<input type="text" id="fxQ" placeholder="Cerca una funzione…"><div class="fxlist" id="fxL">${FX_HELP.map(([n, d]) => `<div data-fx="${n}"><b>${n}</b><span>${esc(d)}</span></div>`).join("")}</div>
        <p class="small muted">Separatore degli argomenti: <b>;</b> (anche la virgola funziona). Decimali nelle formule con il punto, es. 1.5</p>`, [{ label: "Chiudi", value: null, cancel: true }]);
      void v; return;
    }
    if (a === "sortAsc" || a === "sortDesc") return sortSel(a === "sortDesc");
    if (a === "insRow") return structural("r", norm(S.sel).r2 > 100000 ? 1 : norm(S.sel).r2 - norm(S.sel).r1 + 1);
    if (a === "delRow") { const n = norm(S.sel); return structural("r", -(Math.min(n.r2, 100000) - n.r1 + 1)); }
    if (a === "insCol") return structural("c", norm(S.sel).c2 > 1000 ? 1 : norm(S.sel).c2 - norm(S.sel).c1 + 1);
    if (a === "delCol") { const n = norm(S.sel); return structural("c", -(Math.min(n.c2, 1000) - n.c1 + 1)); }
    if (a === "freeze") { snapshot(); sh().freeze = sh().freeze ? null : "A2"; changed(true); return toast(sh().freeze ? "Prima riga bloccata" : "Prima riga sbloccata"); }
    if (a === "find") { const q = await promptBox("Trova", "Testo o numero da cercare"); if (!q) return; const keys = Object.keys(sh().cells).map(C.parseRef).sort((a, b) => a.r - b.r || a.c - b.c);
      const ql = q.toLowerCase(); const hit = keys.find(p => (p.r > S.act.r || (p.r === S.act.r && p.c > S.act.c)) && (C.fmtVal(C.getVal(S.si, p.r, p.c)) + " " + rawText(cell(p.r, p.c))).toLowerCase().includes(ql))
        || keys.find(p => (C.fmtVal(C.getVal(S.si, p.r, p.c)) + " " + rawText(cell(p.r, p.c))).toLowerCase().includes(ql));
      return hit ? select(hit.r, hit.c) : toast("Nessun risultato"); }
    if (a === "chart") return chart();
    if (a === "macro") return macroDialog();
    if (a === "record") return toggleRecord();
    if (a === "filter") return toggleFilter();
    if (a === "cond") return condDialog();
    if (a === "merge") return toggleMerge();
    if (a === "replace") return replaceDialog();
  }
  $("#mBody").addEventListener("click", e => { const d = e.target.closest("[data-fx]"); if (!d || CURVIEW !== "sheet") return;
    $("#modal").classList.add("hidden"); $("#mBtns button").click(); const cur = cell(S.act.r, S.act.c);
    startEdit(cur && typeof cur.v === "string" && cur.v[0] === "=" ? cur.v + "" : "=" + d.dataset.fx + "("); });
  $("#mBody").addEventListener("input", e => { if (e.target.id !== "fxQ") return; const q = e.target.value.toLowerCase(); $$("#fxL [data-fx]").forEach(d => d.style.display = d.textContent.toLowerCase().includes(q) ? "" : "none"); });
  $$("#view-sheet [data-x]").forEach(b => b.onmousedown = e => { e.preventDefault(); action(b.dataset.x); });
  $$("#view-sheet [data-xs]").forEach(b => b.onmousedown = e => { e.preventDefault(); commitEdit(); toggleStyle(b.dataset.xs); });
  $$("#view-sheet [data-xa]").forEach(b => b.onmousedown = e => { e.preventDefault(); commitEdit(); const d = cell(S.act.r, S.act.c); setStyle("al", d && d.s && d.s.al === b.dataset.xa ? null : b.dataset.xa); });
  $("#xSize").onchange = e => setStyle("size", +e.target.value === 11 ? null : +e.target.value);
  $("#xColor").onchange = e => { setStyle("color", e.target.value); e.target.parentNode.style.borderBottomColor = e.target.value; };
  $("#xBg").onchange = e => { setStyle("bg", e.target.value); e.target.parentNode.style.borderBottomColor = e.target.value; };
  $("#xFmt").onchange = e => { commitEdit(); setStyle("nf", e.target.value || null); wrap.focus(); };


  // =====================================================================================
  //  MACRO (JavaScript con comandi in italiano), registratore, funzioni personalizzate
  // =====================================================================================
  S.rec = null; S.macroOn = true;
  function selRef() { const n = norm(S.sel); const m = C.maxRC(sh()); const r2 = n.r2 > 100000 ? Math.max(m.r, n.r1) : n.r2, c2 = n.c2 > 1000 ? Math.max(m.c, n.c1) : n.c2;
    return n.r1 === r2 && n.c1 === c2 ? C.refOf(n.r1, n.c1) : C.refOf(n.r1, n.c1) + ":" + C.refOf(r2, c2); }
  function rec(line) { if (S.rec) { S.rec.push(line); $("#xStatus").textContent = `⏺ Registrazione: ${S.rec.length} azioni`; } }
  function macros() { return S.book.macros = S.book.macros || []; }
  function toggleRecord() {
    if (!S.rec) { S.rec = [`// Macro registrata il ${new Date().toLocaleString("it-IT")}`]; $("[data-x=record]").classList.add("on"); toast("Registrazione avviata: le tue azioni diventano una macro"); return; }
    const code = S.rec.join("\n"); S.rec = null; $("[data-x=record]").classList.remove("on"); status();
    if (code.split("\n").length < 2) return toast("Nessuna azione registrata");
    let k = macros().length + 1; while (macros().some(m => m.name === "Macro" + k)) k++;
    macros().push({ name: "Macro" + k, code, key: "" }); setDirty(true); refreshMacroMenu(); macroDialog("Macro" + k);
  }
  function api_(ctx) {             // comandi a disposizione delle macro
    const shOf = name => { if (!name) return S.si; const i = S.book.sheets.findIndex(x => x.name.toLowerCase() === String(name).toLowerCase()); if (i < 0) throw new Error("Foglio inesistente: " + name); return i; };
    const parseR = (ref) => { const [f, sname] = String(ref).includes("!") ? [String(ref).split("!")[1], String(ref).split("!")[0].replace(/^'|'$/g, "")] : [String(ref), null];
      const [a, b] = f.toUpperCase().split(":"); const A = C.parseRef(a), B = b ? C.parseRef(b) : A; if (!A || !B) throw new Error("Riferimento non valido: " + ref);
      return { si: shOf(sname), r1: Math.min(A.r, B.r), c1: Math.min(A.c, B.c), r2: Math.max(A.r, B.r), c2: Math.max(A.c, B.c) }; };
    const raw = (si, r, c) => S.book.sheets[si].cells[C.refOf(r, c)];
    const setV = (si, r, c, v) => { const k = C.refOf(r, c), cells = S.book.sheets[si].cells; const old = cells[k];
      if (v === null || v === undefined || v === "") { if (old && old.s) { delete old.v; delete old.c; } else delete cells[k]; }
      else { const d = { v: typeof v === "string" && v.startsWith("=") ? C.normalize(v) : v }; if (old && old.s) d.s = old.s; cells[k] = d; } ctx.changed = true; C.recalc(); };
    const valOf = (si, r, c) => { C.recalc(); const v = raw(si, r, c) ? C.getVal(si, r, c) : null; return C.isErr(v) ? v.c : v; };
    function Cella(si, r, c) {
      return { get valore() { return valOf(si, r, c); }, set valore(v) { setV(si, r, c, v); },
        get formula() { const d = raw(si, r, c); return d && typeof d.v === "string" && d.v[0] === "=" ? d.v : ""; }, set formula(f) { setV(si, r, c, f); },
        get testo() { const d = raw(si, r, c); return d ? C.fmtVal(C.getVal(si, r, c), d.s && d.s.nf) : ""; },
        get riga() { return r; }, get colonna() { return c; }, get indirizzo() { return C.refOf(r, c); },
        stile(o) { const k = C.refOf(r, c), cells = S.book.sheets[si].cells; const d = cells[k] || (cells[k] = {}); d.s = { ...(d.s || {}), ...o };
          for (const x in d.s) if (d.s[x] === null || d.s[x] === false) delete d.s[x]; ctx.changed = true; return this; },
        grassetto(on = true) { return this.stile({ b: on ? 1 : null }); }, corsivo(on = true) { return this.stile({ i: on ? 1 : null }); },
        colore(col) { return this.stile({ color: col }); }, sfondo(col) { return this.stile({ bg: col }); }, formato(nf) { return this.stile({ nf }); },
        allinea(a) { return this.stile({ al: a }); }, cancella() { setV(si, r, c, null); return this; },
        sposta(dr, dc) { return Cella(si, r + dr, c + dc); } };
    }
    function Intervallo(R) {
      const each = fn => { for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) fn(Cella(R.si, r, c), r, c); };
      return { get valori() { C.recalc(); const out = []; for (let r = R.r1; r <= R.r2; r++) { const row = []; for (let c = R.c1; c <= R.c2; c++) row.push(valOf(R.si, r, c)); out.push(row); } return out; },
        set valori(m) { const M = Array.isArray(m[0]) ? m : [m]; M.forEach((row, i) => row.forEach((v, j) => setV(R.si, R.r1 + i, R.c1 + j, v))); },
        perOgni(fn) { each(fn); return this; }, stile(o) { each(x => x.stile(o)); return this; }, cancella() { each(x => x.cancella()); return this; },
        grassetto(on = true) { return this.stile({ b: on ? 1 : null }); }, colore(c) { return this.stile({ color: c }); }, sfondo(c) { return this.stile({ bg: c }); },
        formato(nf) { return this.stile({ nf }); }, bordi() { return this.stile({ bd: "lrtb" }); },
        get somma() { let t = 0; each(x => { const v = x.valore; if (typeof v === "number") t += v; }); return t; },
        get conta() { let n = 0; each(x => { const v = x.valore; if (v !== null && v !== "") n++; }); return n; },
        get righe() { return R.r2 - R.r1 + 1; }, get colonne() { return R.c2 - R.c1 + 1; },
        ordina(colonna = 1, decrescente = false) { const rows = []; for (let r = R.r1; r <= R.r2; r++) { const row = []; for (let c = R.c1; c <= R.c2; c++) row.push(raw(R.si, r, c) ? clone(raw(R.si, r, c)) : null); rows.push({ r, row, k: valOf(R.si, r, R.c1 + colonna - 1) }); }
          rows.sort((a, b) => { if (a.k === null) return 1; if (b.k === null) return -1; const x = typeof a.k === typeof b.k ? (typeof a.k === "string" ? a.k.localeCompare(b.k, "it") : a.k - b.k) : (typeof a.k === "number" ? -1 : 1); return decrescente ? -x : x; });
          rows.forEach((o, i) => o.row.forEach((d, j) => { const k = C.refOf(R.r1 + i, R.c1 + j), cells = S.book.sheets[R.si].cells; if (d) { if (typeof d.v === "string" && d.v[0] === "=") d.v = C.shiftRelative(d.v, R.r1 + i - o.r, 0); delete d.c; cells[k] = d; } else delete cells[k]; }));
          ctx.changed = true; return this; } };
    }
    const F = {
      cella: (ref, c) => typeof ref === "number" ? Cella(S.si, ref, c) : (() => { const R = parseR(ref); return Cella(R.si, R.r1, R.c1); })(),
      intervallo: ref => Intervallo(parseR(ref)),
      selezione: () => Intervallo({ si: S.si, ...norm(S.sel), r2: Math.min(norm(S.sel).r2, Math.max(C.maxRC(sh()).r, norm(S.sel).r1)), c2: Math.min(norm(S.sel).c2, Math.max(C.maxRC(sh()).c, norm(S.sel).c1)) }),
      cellaAttiva: () => Cella(S.si, S.act.r, S.act.c),
      foglio: nome => { const i = shOf(nome); return { nome: S.book.sheets[i].name, cella: (ref, c) => typeof ref === "number" ? Cella(i, ref, c) : Cella(i, C.parseRef(ref).r, C.parseRef(ref).c),
        intervallo: ref => Intervallo({ ...parseR(ref), si: i }), attiva: () => { S.si = i; ctx.full = true; }, ultimaRiga: () => C.maxRC(S.book.sheets[i]).r }; },
      fogli: () => S.book.sheets.map(x => x.name),
      aggiungiFoglio: nome => { nome = nome || "Foglio" + (S.book.sheets.length + 1); S.book.sheets.push({ name: nome, cells: {}, cols: {}, rows: {}, merges: [] }); ctx.full = true; ctx.changed = true; return F.foglio(nome); },
      ultimaRiga: (col) => { const s = sh(); if (!col) return C.maxRC(s).r; const c = typeof col === "number" ? col : C.colNum(col); let m = 0; for (const k in s.cells) { const p = C.parseRef(k); if (p.c === c && s.cells[k].v !== undefined && p.r > m) m = p.r; } return m; },
      ultimaColonna: () => C.maxRC(sh()).c,
      messaggio: async t => { await alertBox("Macro", esc(String(t))); },
      chiedi: async (t, d = "") => promptBox("Macro", String(t), String(d)),
      conferma: async t => confirmBox("Macro", esc(String(t)), "Sì", "No"),
      oggi: () => new Date().toLocaleDateString("it-IT"), attendi: ms => sleep(ms), log: (...a) => ctx.log.push(a.map(String).join(" ")),
      calcola: formula => { const tmp = "A1048576"; const cells = sh().cells; const old = cells[tmp]; cells[tmp] = { v: C.normalize(formula.startsWith("=") ? formula : "=" + formula) };
        C.recalc(); const v = C.getVal(S.si, 1048576, 1); if (old) cells[tmp] = old; else delete cells[tmp]; C.recalc(); return C.isErr(v) ? v.c : v; },
    };
    return F;
  }
  const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
  async function runMacro(m) {
    if (!S.macroOn) return toast("Le macro di questo file sono disattivate");
    if (m.kind === "funzioni") { registerFunctions(); return toast("Funzioni personalizzate aggiornate"); }
    commitEdit(); snapshot(); const ctx = { changed: false, full: false, log: [] }; const F = api_(ctx);
    const names = Object.keys(F);
    try { const fn = new AsyncFn(...names, m.code); await fn(...names.map(n => F[n])); }
    catch (e) { await alertBox("Errore nella macro «" + esc(m.name) + "»", esc(e.message)); }
    C.recalc(); if (ctx.changed || ctx.full) changed(true); else S.undo.pop();
    if (ctx.log.length) toast(ctx.log.slice(-3).join(" · "), 5000);
  }
  function registerFunctions() {
    const out = {};
    if (S.macroOn) for (const m of macros().filter(x => x.kind === "funzioni")) {
      const names = [...m.code.matchAll(/function\s+([A-Za-zÀ-ÿ_][\wÀ-ÿ.]*)\s*\(/g)].map(x => x[1]);
      try { const obj = new Function(m.code + "\nreturn {" + names.map(n => JSON.stringify(n) + ":" + n).join(",") + "};")(); Object.assign(out, obj); }
      catch (e) { toast("Errore nel modulo «" + m.name + "»: " + e.message, 5000); }
    }
    C.setUserFns(out); C.recalc(); refreshAll();
  }
  function refreshMacroMenu() {
    const sel = $("#xRun"); sel.innerHTML = `<option value="">▶ Esegui macro…</option>` + macros().filter(m => m.kind !== "funzioni").map(m => `<option>${esc(m.name)}</option>`).join("");
  }
  $("#xRun").onchange = e => { const m = macros().find(x => x.name === e.target.value); e.target.value = ""; if (m) runMacro(m); };
  document.addEventListener("keydown", e => {
    if (CURVIEW !== "sheet" || !e.ctrlKey || !e.shiftKey || S.edit) return;
    const m = macros().find(x => x.key && x.key.toUpperCase() === e.key.toUpperCase()); if (m) { e.preventDefault(); runMacro(m); }
  }, true);
  const MACRO_HELP = `<div class="small" style="line-height:1.65;max-height:330px;overflow:auto">
    Le macro sono scritte in <b>JavaScript</b> con comandi in italiano. Si possono usare <b>await</b>, cicli e variabili.<br>
    <b>cella("B2").valore = 10</b> · <b>cella("C1").formula = "=SOMMA(A1:A9)"</b> · <b>cella(3, 2)</b> = riga 3, colonna B<br>
    <b>cella("A1").grassetto().colore("#c00000").sfondo("#fff2a8").formato("#,##0.00 €")</b><br>
    <b>intervallo("A1:C10").valori</b> (tabella di valori, anche da assegnare) · <b>.perOgni((c, r, col) =&gt; …)</b> · <b>.somma</b> · <b>.conta</b> · <b>.ordina(1, true)</b> · <b>.bordi()</b> · <b>.cancella()</b><br>
    <b>selezione()</b> · <b>cellaAttiva()</b> · <b>ultimaRiga("A")</b> · <b>ultimaColonna()</b> · <b>calcola("MEDIA(B2:B9)")</b><br>
    <b>foglio("Dati").cella("A1")</b> · <b>fogli()</b> · <b>aggiungiFoglio("Riepilogo")</b><br>
    <b>await messaggio("Fatto!")</b> · <b>const n = await chiedi("Quante righe?", 10)</b> · <b>if (await conferma("Continuo?"))</b> · <b>log("testo")</b><br><br>
    <b>Funzioni personalizzate</b>: crea una macro di tipo «Funzioni» con, per esempio:<br>
    <code>function IVA(importo, aliquota) { return importo * (aliquota ?? 0.22); }</code><br>poi nel foglio scrivi <b>=IVA(B2)</b>.
    Gli intervalli arrivano come tabelle di valori: <code>function SOMMAPARI(t) { return t.flat().filter(x =&gt; x % 2 === 0).reduce((a, b) =&gt; a + b, 0); }</code></div>`;
  async function macroDialog(selName) {
    const L = macros(); let cur = selName || (L[0] && L[0].name) || null;
    const draw = () => {
      const m = L.find(x => x.name === cur);
      $("#mBody").innerHTML = `<div style="display:flex;gap:12px;min-width:760px">
        <div style="width:190px"><div class="fxlist" style="max-height:330px;margin:0">${L.map(x => `<div data-mac="${esc(x.name)}" style="${x.name === cur ? "background:var(--accent)" : ""}">${x.kind === "funzioni" ? "ƒ" : "▶"} ${esc(x.name)}${x.key ? `<span>Ctrl+Maiusc+${esc(x.key)}</span>` : ""}</div>`).join("") || '<p class="small muted">Nessuna macro</p>'}</div>
          <button class="chip" id="mcNew">＋ Macro</button><button class="chip" id="mcNewF">＋ Funzioni</button><button class="chip" id="mcHelp">Guida</button></div>
        <div style="flex:1">${m ? `<div style="display:flex;gap:8px;margin-bottom:6px"><input type="text" id="mcName" value="${esc(m.name)}" style="flex:1">
          ${m.kind === "funzioni" ? "" : `<select id="mcKey" title="Scorciatoia Ctrl+Maiusc+…"><option value="">nessuna scorciatoia</option>${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(k => `<option ${m.key === k ? "selected" : ""}>${k}</option>`).join("")}</select>`}</div>
          <textarea id="mcCode" spellcheck="false" style="height:300px;font:13px Consolas,monospace;white-space:pre;tab-size:2">${esc(m.code)}</textarea>
          <div style="display:flex;gap:8px;margin-top:8px"><button class="btn primary" id="mcRun">${m.kind === "funzioni" ? "Aggiorna funzioni" : "▶ Esegui"}</button><button class="btn" id="mcSave">Salva</button><button class="btn danger" id="mcDel">Elimina</button></div>`
          : `<div id="mcHelpBox">${MACRO_HELP}</div>`}</div></div>`;
      $$("[data-mac]").forEach(d => d.onclick = () => { store(); cur = d.dataset.mac; draw(); });
      $("#mcNew").onclick = () => { store(); let k = L.length + 1; while (L.some(x => x.name === "Macro" + k)) k++; cur = "Macro" + k;
        L.push({ name: cur, key: "", code: `// Esempio: scrive i numeri da 1 a 10 nella colonna A e li somma\nfor (let i = 1; i <= 10; i++) cella("A" + i).valore = i;\ncella("A11").formula = "=SOMMA(A1:A10)";\ncella("A11").grassetto().sfondo("#fff2a8");\nawait messaggio("Totale: " + cella("A11").valore);` }); setDirty(true); draw(); };
      $("#mcNewF").onclick = () => { store(); let k = 1; while (L.some(x => x.name === "Funzioni" + (k > 1 ? k : ""))) k++; cur = "Funzioni" + (k > 1 ? k : "");
        L.push({ name: cur, kind: "funzioni", code: `// Funzioni da usare nelle formule, es. =IVA(B2) oppure =SCONTO(B2; 10)\nfunction IVA(importo, aliquota) {\n  return importo * (aliquota ?? 0.22);\n}\nfunction SCONTO(prezzo, percentuale) {\n  return prezzo - prezzo * percentuale / 100;\n}` }); setDirty(true); draw(); };
      $("#mcHelp").onclick = () => { store(); cur = null; draw(); };
      if (!m) return;
      $("#mcRun").onclick = async () => { store(); $("#modal").classList.add("hidden"); await runMacro(L.find(x => x.name === cur)); };
      $("#mcSave").onclick = () => { store(); toast("Macro salvata nel foglio (ricordati di salvare il file)"); };
      $("#mcDel").onclick = () => { const i = L.findIndex(x => x.name === cur); if (i >= 0) L.splice(i, 1); cur = L[0] && L[0].name; setDirty(true); draw(); refreshMacroMenu(); registerFunctions(); };
      $("#mcCode").onkeydown = e => { if (e.key === "Tab") { e.preventDefault(); const t = e.target, a = t.selectionStart; t.value = t.value.slice(0, a) + "  " + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = a + 2; } };
    };
    const store = () => { const m = L.find(x => x.name === cur); if (!m || !$("#mcCode")) return; const nn = $("#mcName").value.trim() || m.name;
      if (nn !== m.name && L.some(x => x.name === nn)) toast("Esiste già una macro con questo nome"); else { m.name = nn; cur = nn; }
      if (m.code !== $("#mcCode").value) setDirty(true); m.code = $("#mcCode").value; if ($("#mcKey")) m.key = $("#mcKey").value; refreshMacroMenu(); if (m.kind === "funzioni") registerFunctions(); };
    const p = modal("Macro", "", [{ label: "Chiudi", value: null, cancel: true }]); draw(); await p; store(); S.macroOn = true;
  }

  // =====================================================================================
  //  FILTRO AUTOMATICO
  // =====================================================================================
  function region(r, c) {               // area di dati contigua attorno alla cella
    const has = (r, c) => { const d = cell(r, c); return d && d.v !== undefined && d.v !== null && d.v !== ""; };
    let r1 = r, r2 = r, c1 = c, c2 = c; let grow = true;
    while (grow) { grow = false;
      for (let cc = c1; cc <= c2; cc++) { if (r1 > 1 && has(r1 - 1, cc)) { r1--; grow = true; break; } }
      for (let cc = c1; cc <= c2; cc++) { if (has(r2 + 1, cc)) { r2++; grow = true; break; } }
      for (let rr = r1; rr <= r2; rr++) { if (c1 > 1 && has(rr, c1 - 1)) { c1--; grow = true; break; } }
      for (let rr = r1; rr <= r2; rr++) { if (has(rr, c2 + 1)) { c2++; grow = true; break; } } }
    return { r1, c1, r2, c2 };
  }
  function toggleFilter() {
    snapshot();
    if (sh().filter) { delete sh().filter; sh().hidden = []; changed(true); return toast("Filtro tolto"); }
    const n = norm(S.sel); const R = n.r1 === n.r2 ? region(S.act.r, S.act.c) : n;
    if (R.r2 <= R.r1) { S.undo.pop(); return toast("Metti il cursore in una tabella con intestazioni"); }
    sh().filter = { r: R.r1, c1: R.c1, c2: R.c2, r2: R.r2, crit: {} }; changed(true);
    toast("Filtro attivo: fai clic sul ▾ nelle intestazioni");
  }
  function applyFilter() {
    const F = sh().filter; if (!F) return; const hid = [];
    const last = Math.max(F.r2, C.maxRC(sh()).r);
    for (let r = F.r + 1; r <= last; r++) {
      let ok = true;
      for (const [c, crit] of Object.entries(F.crit || {})) { const d = cell(r, +c); const t = d ? C.fmtVal(C.getVal(S.si, r, +c), d.s && d.s.nf) : "";
        if (crit.vals && !crit.vals.includes(t)) ok = false;
        if (crit.text && !t.toLowerCase().includes(crit.text.toLowerCase())) ok = false;
        if (crit.op) { const v = d ? C.getVal(S.si, r, +c) : null; const x = typeof v === "number" ? v : NaN; const y = +crit.num;
          if (!({ ">": x > y, "<": x < y, ">=": x >= y, "<=": x <= y, "=": x === y })[crit.op]) ok = false; } }
      if (!ok) hid.push(r);
    }
    sh().hidden = hid;
  }
  grid.addEventListener("click", async e => {
    const td = e.target.closest("td.fh"); if (!td) return; const rc = td.getBoundingClientRect(); if (e.clientX < rc.right - 18) return;
    const F = sh().filter, c = +td.dataset.c; const last = Math.max(F.r2, C.maxRC(sh()).r); const vals = new Map();
    for (let r = F.r + 1; r <= last; r++) { const d = cell(r, c); const t = d ? C.fmtVal(C.getVal(S.si, r, c), d.s && d.s.nf) : ""; vals.set(t, (vals.get(t) || 0) + 1); }
    const cur = F.crit[c] || {}; const list = [...vals.keys()].sort((a, b) => a.localeCompare(b, "it", { numeric: true }));
    const v = await modal("Filtro: " + (C.fmtVal(C.getVal(S.si, F.r, c)) || C.colName(c)), `<input type="text" id="flQ" placeholder="Contiene…" value="${esc(cur.text || "")}">
      <div style="display:flex;gap:6px;margin:8px 0"><select id="flOp"><option value="">numeri: tutti</option>${[">", "<", ">=", "<=", "="].map(o => `<option ${cur.op === o ? "selected" : ""}>${o}</option>`).join("")}</select><input type="text" id="flN" value="${esc(cur.num ?? "")}" placeholder="valore"></div>
      <label style="display:flex;gap:8px"><input type="checkbox" id="flAll" ${!cur.vals ? "checked" : ""}> <b>(Seleziona tutto)</b></label>
      <div style="max-height:260px;overflow:auto;margin-top:4px">${list.map(t => `<label style="display:flex;gap:8px;padding:2px 0"><input type="checkbox" class="flV" value="${esc(t)}" ${!cur.vals || cur.vals.includes(t) ? "checked" : ""}> ${esc(t || "(vuote)")} <span class="muted small">${vals.get(t)}</span></label>`).join("")}</div>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Togli filtro colonna", value: "clear" }, { label: "Applica", value: "ok", kind: "primary" }]);
    if (!v) return; snapshot();
    if (v === "clear") delete F.crit[c];
    else { const checked = $$(".flV").filter(i => i.checked).map(i => i.value); const crit = {};
      if (checked.length < list.length) crit.vals = checked; if ($("#flQ").value.trim()) crit.text = $("#flQ").value.trim();
      if ($("#flOp").value && $("#flN").value.trim() !== "") { crit.op = $("#flOp").value; crit.num = C.parseNumIt($("#flN").value) ?? $("#flN").value; }
      if (Object.keys(crit).length) F.crit[c] = crit; else delete F.crit[c]; }
    applyFilter(); changed(true); toast(`${(sh().hidden || []).length} righe nascoste dal filtro`);
  });
  $("#mBody").addEventListener("change", e => { if (e.target.id === "flAll") $$(".flV").forEach(i => i.checked = e.target.checked); });

  // =====================================================================================
  //  FORMATTAZIONE CONDIZIONALE
  // =====================================================================================
  const CF_CACHE = { gen: -1 };
  function inRange(rng, r, c) { const [a, b] = rng.split(":").map(C.parseRef); const B = b || a; return a && r >= a.r && r <= B.r && c >= a.c && c <= B.c; }
  function condFmt(r, c, v) {
    const rules = sh().cf; if (!rules || !rules.length) return null;
    for (const R of rules) {
      if (!inRange(R.range, r, c)) continue;
      if (R.op === "scale") { if (typeof v !== "number") continue; const [a, b] = R.range.split(":").map(C.parseRef); let mn = Infinity, mx = -Infinity;
        for (let rr = a.r; rr <= (b || a).r; rr++) for (let cc = a.c; cc <= (b || a).c; cc++) { const x = cell(rr, cc) ? C.getVal(S.si, rr, cc) : null; if (typeof x === "number") { mn = Math.min(mn, x); mx = Math.max(mx, x); } }
        const k = mx > mn ? (v - mn) / (mx - mn) : 0.5; const lo = [248, 105, 107], mid = [255, 235, 132], hi = [99, 190, 123];
        const mixc = (p, q, t) => p.map((x, i) => Math.round(x + (q[i] - x) * t)); const col = k < 0.5 ? mixc(lo, mid, k * 2) : mixc(mid, hi, (k - 0.5) * 2);
        return { bg: `rgb(${col.join(",")})` }; }
      const num = typeof v === "number" ? v : null; const t = v === null || v === undefined ? "" : String(C.isErr(v) ? v.c : v);
      const a = C.parseNumIt(String(R.v1)) ?? R.v1, b = C.parseNumIt(String(R.v2 ?? "")) ?? R.v2;
      let ok = false;
      switch (R.op) { case ">": ok = num !== null && num > a; break; case "<": ok = num !== null && num < a; break; case ">=": ok = num !== null && num >= a; break;
        case "<=": ok = num !== null && num <= a; break; case "=": ok = num !== null ? num === a : t.toLowerCase() === String(a).toLowerCase(); break;
        case "<>": ok = num !== null ? num !== a : t.toLowerCase() !== String(a).toLowerCase(); break;
        case "between": ok = num !== null && num >= Math.min(a, b) && num <= Math.max(a, b); break;
        case "contains": ok = t.toLowerCase().includes(String(R.v1).toLowerCase()); break;
        case "empty": ok = t === ""; break; case "error": ok = C.isErr(v); break; }
      if (ok) return { bg: R.bg, color: R.color, b: R.b };
    }
    return null;
  }
  async function condDialog() {
    const range = selRef(); const rules = sh().cf = sh().cf || [];
    const OPS = [[">", "maggiore di"], ["<", "minore di"], [">=", "maggiore o uguale a"], ["<=", "minore o uguale a"], ["=", "uguale a"], ["<>", "diverso da"],
      ["between", "compreso tra"], ["contains", "il testo contiene"], ["empty", "è vuota"], ["error", "è un errore"], ["scale", "scala di colori (rosso → verde)"]];
    const PRE = [["#ffc7ce", "#9c0006", "Rosso chiaro"], ["#c6efce", "#006100", "Verde chiaro"], ["#ffeb9c", "#9c5700", "Giallo"], ["#cfe2ff", "#084298", "Azzurro"], ["", "#c00000", "Solo testo rosso"]];
    const v = await modal("Formattazione condizionale", `<p class="small muted">Celle: <b>${esc(range)}</b></p>
      <div style="display:flex;gap:6px"><select id="cfOp">${OPS.map(([o, l]) => `<option value="${o}">${l}</option>`).join("")}</select><input type="text" id="cfA" placeholder="valore" style="width:90px"><input type="text" id="cfB" placeholder="e" style="width:90px"></div>
      <label class="f">Formato</label><select id="cfP">${PRE.map((p, i) => `<option value="${i}">${p[2]}</option>`).join("")}</select>
      <label style="display:flex;gap:8px;margin-top:8px"><input type="checkbox" id="cfBold"> grassetto</label>
      ${rules.length ? `<label class="f">Regole del foglio</label>${rules.map((R, i) => `<div style="display:flex;gap:8px;align-items:center;padding:3px 0"><span style="flex:1">${esc(R.range)}: ${esc((OPS.find(o => o[0] === R.op) || [, R.op])[1])} ${esc(R.v1 ?? "")} ${R.op === "between" ? "e " + esc(R.v2) : ""}</span><button class="chip" data-cfdel="${i}">elimina</button></div>`).join("")}` : ""}`,
      [{ label: "Chiudi", value: null, cancel: true }, { label: "Aggiungi regola", value: "ok", kind: "primary" }]);
    if (v !== "ok") return; const p = PRE[+$("#cfP").value]; snapshot();
    rules.push({ range, op: $("#cfOp").value, v1: $("#cfA").value, v2: $("#cfB").value, bg: p[0] || null, color: p[1], b: $("#cfBold").checked ? 1 : 0 });
    changed(false); toast("Regola aggiunta");
  }
  $("#mBody").addEventListener("click", e => { const b = e.target.closest("[data-cfdel]"); if (!b) return; snapshot(); sh().cf.splice(+b.dataset.cfdel, 1); changed(false); b.parentNode.remove(); });

  // =====================================================================================
  //  UNISCI CELLE, TROVA E SOSTITUISCI
  // =====================================================================================
  async function toggleMerge() {
    const n = norm(S.sel); const ms = sh().merges = sh().merges || [];
    const hit = ms.findIndex(m => inRange(m, S.act.r, S.act.c));
    snapshot();
    if (hit >= 0) { ms.splice(hit, 1); changed(true); return toast("Celle separate"); }
    if (n.r1 === n.r2 && n.c1 === n.c2 || n.r2 > 100000 || n.c2 > 1000) { S.undo.pop(); return toast("Seleziona più celle da unire"); }
    let filled = false;
    for (let r = n.r1; r <= n.r2; r++) for (let c = n.c1; c <= n.c2; c++) if ((r !== n.r1 || c !== n.c1) && cell(r, c) && cell(r, c).v !== undefined) filled = true;
    if (filled && !(await confirmBox("Unisci celle", "Nelle celle unite resterà solo il valore in alto a sinistra. Continuare?", "Unisci"))) { S.undo.pop(); return; }
    for (let r = n.r1; r <= n.r2; r++) for (let c = n.c1; c <= n.c2; c++) if (r !== n.r1 || c !== n.c1) delete sh().cells[C.refOf(r, c)];
    ms.push(C.refOf(n.r1, n.c1) + ":" + C.refOf(n.r2, n.c2)); const k = C.refOf(n.r1, n.c1); const d = sh().cells[k] || (sh().cells[k] = {}); d.s = { ...(d.s || {}), al: "center", va: "center" };
    S.sel = { r1: n.r1, c1: n.c1, r2: n.r1, c2: n.c1 }; changed(true);
  }
  async function replaceDialog() {
    const v = await modal("Trova e sostituisci", `<label class="f">Trova</label><input type="text" id="rpF"><label class="f">Sostituisci con</label><input type="text" id="rpR">
      <label style="display:flex;gap:8px;margin-top:8px"><input type="checkbox" id="rpAll"> in tutti i fogli</label><label style="display:flex;gap:8px"><input type="checkbox" id="rpF2"> anche dentro le formule</label>`,
      [{ label: "Annulla", value: null, cancel: true }, { label: "Sostituisci tutto", value: "ok", kind: "primary" }]);
    if (v !== "ok" || !$("#rpF").value) return; const f = $("#rpF").value, to = $("#rpR").value, all = $("#rpAll").checked, inF = $("#rpF2").checked;
    snapshot(); let n = 0; const re = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    for (const s_ of all ? S.book.sheets : [sh()]) for (const k in s_.cells) { const d = s_.cells[k]; if (typeof d.v !== "string") continue; if (d.v[0] === "=" && !inF) continue;
      const nv = d.v.replace(re, () => { n++; return to; }); if (nv !== d.v) { const p = C.parseInput(nv); d.v = p.v; delete d.c; } }
    changed(true); toast(n ? `Sostituite ${n} occorrenze` : "Nessun risultato");
  }

  async function save(as) {
    commitEdit();
    const r = await api("/api/save", { kind: "sheet", model: S.book, path: as ? null : S.path, ask: as || !S.path, name: S.name.replace(/\.[^.]+$/, ""), values: displayValues() });
    if (r.cancel) return false; if (!r.ok) { alertBox("Salvataggio non riuscito", esc(r.msg)); return false; }
    S.path = r.path; S.name = r.name; setDirty(false); toast("Salvato: " + r.name);
    if (/\.csv$/i.test(r.path) && S.book.sheets.length > 1) toast("Nel CSV è stato salvato solo il foglio attivo", 4000);
    return true;
  }
  async function newBookUI(book, name) {
    if (S.dirty) { const a = await askSave(S.name); if (a === "cancel") return; if (a === "yes" && !(await save())) return; }
    S.path = null; S.name = name || "Foglio " + (++S.n); load(book || newBook()); setDirty(false); showView("sheet");
  }
  function load(b) {
    S.book = b; S.si = Math.min(b.active || 0, b.sheets.length - 1); S.act = { r: 1, c: 1 }; S.sel = { r1: 1, c1: 1, r2: 1, c2: 1 }; S.shown = 200; S.undo = []; S.redo = [];
    for (const s of b.sheets) { s.cells = s.cells || {}; s.cols = s.cols || {}; s.rows = s.rows || {}; s.merges = s.merges || []; }
    C.setBook(b); S.macroOn = !(b.macros && b.macros.length); C.setUserFns({}); build(); wrap.scrollTop = 0; wrap.scrollLeft = 0;
    refreshMacroMenu();
    if (b.trusted) { delete b.trusted; S.macroOn = true; registerFunctions(); }
    else if (b.macros && b.macros.length) setTimeout(async () => {
      const ok = await confirmBox("Macro nel file", `Questo foglio contiene ${b.macros.length} macro (${b.macros.map(m => esc(m.name)).join(", ")}).<br>Le macro possono modificare il foglio. Abilitale solo se il file viene da una fonte di cui ti fidi.`, "Abilita macro", "Non abilitare");
      S.macroOn = ok; if (ok) registerFunctions(); else toast("Macro disattivate per questo file"); }, 400);
    if (b.vba) setTimeout(() => toast("Il file conteneva macro VBA di Excel: G77 non le esegue e non le conserva salvando", 6000), 800);
  }
  load(newBook()); status();
  EDITORS.sheet = {
    open(path, m, name) { S.path = path; S.name = name; load(m); setDirty(false); },
    isDirty: () => S.dirty, name: () => S.name, save: () => save(), newDoc: newBookUI,
    activate() { status(); setTimeout(() => wrap.focus({ preventScroll: true }), 30); },
    _S: S, _html: bookHtml,
    htmlFor(book, name) {                         // PDF di un file non aperto (conversione dalla Home)
      const saved = { book: S.book, si: S.si, name: S.name };
      try { S.book = book; S.name = name; C.setBook(book); C.recalc(); return bookHtml(); }
      finally { S.book = saved.book; S.si = saved.si; S.name = saved.name; C.setBook(saved.book); C.recalc(); }
    },
  };
})();
