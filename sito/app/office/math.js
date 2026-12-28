// G77 Math — editor di formule con sintassi in stile LibreOffice Math — by Simone Gamba
"use strict";
const G77Math = (function () {
  const GREEK = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ϵ", zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι",
    kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", omicron: "ο", pi: "π", varpi: "ϖ", rho: "ρ", varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ",
    upsilon: "υ", phi: "φ", varphi: "ϕ", chi: "χ", psi: "ψ", omega: "ω", Alpha: "Α", Beta: "Β", Gamma: "Γ", Delta: "Δ", Epsilon: "Ε", Zeta: "Ζ", Eta: "Η",
    Theta: "Θ", Iota: "Ι", Kappa: "Κ", Lambda: "Λ", Mu: "Μ", Nu: "Ν", Xi: "Ξ", Omicron: "Ο", Pi: "Π", Rho: "Ρ", Sigma: "Σ", Tau: "Τ", Upsilon: "Υ",
    Phi: "Φ", Chi: "Χ", Psi: "Ψ", Omega: "Ω" };
  const OPS = { "+": "+", "-": "−", "*": "·", "/": "/", "=": "=", "<": "<", ">": ">", "<=": "≤", ">=": "≥", "<>": "≠", "+-": "±", "-+": "∓", "->": "→",
    "<-": "←", "<->": "↔", "=>": "⇒", "<=>": "⇔", ",": ",", ";": ";", "!": "!", "'": "′", "|": "|", ":": ":" };
  const WORDS = { cdot: "·", times: "×", div: "÷", pm: "±", mp: "∓", plusminus: "±", minusplus: "∓", approx: "≈", sim: "∼", simeq: "≃", equiv: "≡",
    neq: "≠", leslant: "≤", geslant: "≥", le: "≤", ge: "≥", ll: "≪", gg: "≫", prop: "∝", in: "∈", notin: "∉", owns: "∋", subset: "⊂", subseteq: "⊆",
    supset: "⊃", supseteq: "⊇", nsubset: "⊄", union: "∪", intersection: "∩", setminus: "∖", and: "∧", or: "∨", neg: "¬", forall: "∀", exists: "∃",
    notexists: "∄", infinity: "∞", infty: "∞", partial: "∂", nabla: "∇", emptyset: "∅", aleph: "ℵ", hbar: "ℏ", lambdabar: "ƛ", dots: "…",
    dotsaxis: "⋯", dotsvert: "⋮", dotsup: "⋰", dotsdown: "⋱", toward: "→", rightarrow: "→", leftarrow: "←", drarrow: "⇒", dlarrow: "⇐",
    dlrarrow: "⇔", uparrow: "↑", downarrow: "↓", perp: "⊥", parallel: "∥", angle: "∠", degree: "°", circ: "∘", setN: "ℕ", setZ: "ℤ", setQ: "ℚ",
    setR: "ℝ", setC: "ℂ", Re: "ℜ", Im: "ℑ", wp: "℘", def: "≝", transl: "⊷", transr: "⊶", divides: "∣", ndivides: "∤", tilde: "~" };
  const BIGOPS = { sum: "∑", prod: "∏", coprod: "∐", int: "∫", iint: "∬", iiint: "∭", lint: "∮", llint: "∯", lllint: "∰", bigcup: "⋃", bigcap: "⋂" };
  const FUNCS = ["sin", "cos", "tan", "cot", "sec", "csc", "arcsin", "arccos", "arctan", "arccot", "sinh", "cosh", "tanh", "coth", "arsinh", "arcosh",
    "artanh", "ln", "log", "exp", "lim", "liminf", "limsup", "max", "min", "sup", "inf", "det", "dim", "ker", "deg", "gcd", "arg", "mod", "sen", "tg"];
  const ACCENTS = { vec: "→", hat: "^", widehat: "^", bar: "¯", overline: "¯", tilde: "~", widetilde: "~", dot: "˙", ddot: "¨", dddot: "⃛", acute: "´",
    grave: "`", breve: "˘", check: "ˇ", circle: "˚" };
  const COLORS = { black: "#000", blue: "#0047ab", green: "#1a7f37", red: "#c00000", cyan: "#008b8b", magenta: "#c000c0", yellow: "#b8a000",
    gray: "#777", lime: "#5a9e00", maroon: "#800000", navy: "#000080", olive: "#808000", purple: "#800080", silver: "#999", teal: "#008080",
    white: "#fff", orange: "#e07000", blu: "#0047ab", verde: "#1a7f37", rosso: "#c00000", arancione: "#e07000", viola: "#800080", grigio: "#777" };
  const BRACKETS = { "(": ")", "[": "]", lbrace: "rbrace", langle: "rangle", lceil: "rceil", lfloor: "rfloor", lline: "rline", ldline: "rdline", "\\(": "\\)" };
  const BR_CH = { lbrace: "{", rbrace: "}", langle: "⟨", rangle: "⟩", lceil: "⌈", rceil: "⌉", lfloor: "⌊", rfloor: "⌋", lline: "|", rline: "|", ldline: "‖", rdline: "‖", none: "" };
  const E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function tokenize(src) {
    const T = []; const re = /\s+|"((?:[^"\\]|\\.)*)"|%(i?)([A-Za-z]+)|(\d+(?:[.,]\d+)?)|(<=>|<->|->|<-|=>|<=|>=|<>|\+-|-\+|##|#|[-+*/=<>!,;:|'()[\]{}^_])|([A-Za-z]+)|(\S)/gy;
    let m; re.lastIndex = 0;
    while (re.lastIndex < src.length) { const at = re.lastIndex; m = re.exec(src); if (!m) break;
      if (m[0].trim() === "") continue;
      if (m[1] !== undefined) T.push({ t: "str", v: m[1].replace(/\\"/g, '"'), at });
      else if (m[3] !== undefined) T.push({ t: "greek", v: m[3], it: !!m[2], at });
      else if (m[4] !== undefined) T.push({ t: "num", v: m[4], at });
      else if (m[5] !== undefined) T.push({ t: "op", v: m[5], at });
      else if (m[6] !== undefined) T.push({ t: "w", v: m[6], at });
      else T.push({ t: "ch", v: m[7], at }); }
    return T;
  }
  function parse(src) {
    const T = tokenize(src); let i = 0;
    const peek = (o = 0) => T[i + o], next = () => T[i++];
    const isW = (t, ...v) => t && t.t === "w" && v.includes(t.v);
    const isOp = (t, ...v) => t && t.t === "op" && v.includes(t.v);
    const row = a => a.length === 1 ? a[0] : `<mrow>${a.join("")}</mrow>`;
    function group() {                                   // { ... } oppure un singolo elemento
      if (isOp(peek(), "{")) { next(); const a = seq(t => isOp(t, "}")); if (isOp(peek(), "}")) next(); else throw new Error("Manca una parentesi graffa }"); return row(a); }
      return postfix();
    }
    function seq(stop) { const a = []; while (peek() && !stop(peek())) { const p = peek(); if (isW(p, "newline") || isOp(p, "#", "##")) break; a.push(binExpr()); } return a; }
    function binExpr() {                                 // gli operatori "over", "wideslash" legano più dei + e -
      let left = postfix();
      while (isW(peek(), "over", "wideslash", "widebslash")) { const op = next().v; const right = postfix();
        left = op === "over" ? `<mfrac>${left}${right}</mfrac>` : `<mrow>${left}<mo stretchy="true">${op === "wideslash" ? "/" : "∖"}</mo>${right}</mrow>`; }
      return left;
    }
    function postfix() {
      let base = prim(); let sub = null, sup = null;
      while (true) {
        if (isOp(peek(), "^") || isW(peek(), "sup", "rsup")) { next(); sup = group(); }
        else if (isOp(peek(), "_") || isW(peek(), "sub", "rsub")) { next(); sub = group(); }
        else if (isW(peek(), "csup")) { next(); base = `<mover>${base}${group()}</mover>`; }
        else if (isW(peek(), "csub")) { next(); base = `<munder>${base}${group()}</munder>`; }
        else break;
      }
      if (sub && sup) return `<msubsup>${base}${sub}${sup}</msubsup>`;
      if (sub) return `<msub>${base}${sub}</msub>`; if (sup) return `<msup>${base}${sup}</msup>`;
      return base;
    }
    function bigop(sym) {
      let from = null, to = null;
      while (isW(peek(), "from", "to")) { const k = next().v; const g = group(); if (k === "from") from = g; else to = g; }
      const big = `<mo largeop="true" movablelimits="false">${sym}</mo>`;
      const body = peek() && !isOp(peek(), "}", ")", "]") && !isW(peek(), "right", "newline") ? postfix() : "";
      const isInt = "∫∬∭∮∯∰".includes(sym);
      const op = from && to ? (isInt ? `<msubsup>${big}${from}${to}</msubsup>` : `<munderover>${big}${from}${to}</munderover>`)
        : from ? (isInt ? `<msub>${big}${from}</msub>` : `<munder>${big}${from}</munder>`) : to ? (isInt ? `<msup>${big}${to}</msup>` : `<mover>${big}${to}</mover>`) : big;
      return `<mrow>${op}${body}</mrow>`;
    }
    function matrix(kind) {
      if (!isOp(peek(), "{")) throw new Error(kind + " richiede { … }");
      next(); const rows = [[]]; let cur = [];
      while (peek() && !isOp(peek(), "}")) {
        if (isOp(peek(), "##")) { next(); rows[rows.length - 1].push(row(cur)); cur = []; rows.push([]); continue; }
        if (isOp(peek(), "#")) { next(); if (kind === "stack") { rows[rows.length - 1].push(row(cur)); cur = []; rows.push([]); } else { rows[rows.length - 1].push(row(cur)); cur = []; } continue; }
        cur.push(binExpr());
      }
      next(); rows[rows.length - 1].push(row(cur));
      return `<mtable>${rows.map(r => `<mtr>${r.map(c => `<mtd>${c || "<mi></mi>"}</mtd>`).join("")}</mtr>`).join("")}</mtable>`;
    }
    function prim() {
      const t = next(); if (!t) throw new Error("Formula incompleta");
      if (t.t === "num") return `<mn>${E(t.v)}</mn>`;
      if (t.t === "str") return `<mtext>${E(t.v)}</mtext>`;
      if (t.t === "greek") { const g = GREEK[t.v]; if (!g) throw new Error("Lettera greca sconosciuta: %" + t.v); return t.it || /^[a-z]/.test(t.v) ? `<mi>${g}</mi>` : `<mi mathvariant="normal">${g}</mi>`; }
      if (t.t === "ch") return `<mi>${E(t.v)}</mi>`;
      if (t.t === "op") {
        if (t.v === "{") { i--; return group(); }
        if (t.v === "(" || t.v === "[") { const a = seq(x => isOp(x, BRACKETS[t.v])); if (isOp(peek(), BRACKETS[t.v])) next(); else throw new Error("Manca " + BRACKETS[t.v]);
          return `<mrow><mo>${t.v}</mo>${a.join("")}<mo>${BRACKETS[t.v]}</mo></mrow>`; }
        if (t.v === "-" || t.v === "+") return `<mo>${OPS[t.v]}</mo>`;
        if (OPS[t.v] !== undefined) return `<mo>${E(OPS[t.v])}</mo>`;
        throw new Error("Simbolo inatteso: " + t.v);
      }
      const w = t.v;
      if (w === "over") throw new Error("«over» deve stare tra due elementi: a over b");
      if (w === "frac") { const a = group(), b = group(); return `<mfrac>${a}${b}</mfrac>`; }
      if (w === "sqrt") return `<msqrt>${group()}</msqrt>`;
      if (w === "nroot") { const n = group(), x = group(); return `<mroot>${x}${n}</mroot>`; }
      if (w === "abs") return `<mrow><mo>|</mo>${group()}<mo>|</mo></mrow>`;
      if (w === "fact") return `<mrow>${group()}<mo>!</mo></mrow>`;
      if (w === "binom") { const a = group(), b = group(); return `<mrow><mo>(</mo><mfrac linethickness="0">${a}${b}</mfrac><mo>)</mo></mrow>`; }
      if (w === "matrix") return `<mrow><mo>(</mo>${matrix("matrix")}<mo>)</mo></mrow>`;
      if (w === "stack") return matrix("stack");
      if (w === "underline") return `<munder>${group()}<mo>_</mo></munder>`;
      if (w === "overbrace") { const a = group(); let b = ""; if (isW(peek(), "to") || isOp(peek(), "{")) { if (isW(peek(), "to")) next(); b = group(); }
        return b ? `<mover><mover>${a}<mo>⏞</mo></mover>${b}</mover>` : `<mover>${a}<mo>⏞</mo></mover>`; }
      if (w === "underbrace") { const a = group(); let b = ""; if (isW(peek(), "to") || isOp(peek(), "{")) { if (isW(peek(), "to")) next(); b = group(); }
        return b ? `<munder><munder>${a}<mo>⏟</mo></munder>${b}</munder>` : `<munder>${a}<mo>⏟</mo></munder>`; }
      if (ACCENTS[w]) return `<mover accent="true">${group()}<mo>${ACCENTS[w]}</mo></mover>`;
      if (BIGOPS[w]) return bigop(BIGOPS[w]);
      if (w === "lim" || w === "liminf" || w === "limsup" || w === "max" || w === "min") {
        let from = null; if (isW(peek(), "from")) { next(); from = group(); }
        const op = `<mo movablelimits="false">${w === "liminf" ? "lim inf" : w === "limsup" ? "lim sup" : w}</mo>`;
        return from ? `<munder>${op}${from}</munder>` : op; }
      if (FUNCS.includes(w)) return `<mi>${w}</mi><mo>&#x2061;</mo>`;
      if (w === "left") { const l = next(); const open = l.t === "w" ? (BR_CH[l.v] ?? l.v) : l.v;
        const a = seq(x => isW(x, "right")); if (!isW(peek(), "right")) throw new Error("Manca «right» per chiudere «left»"); next();
        const r = next(); const close = r.t === "w" ? (BR_CH[r.v] ?? r.v) : r.v;
        return `<mrow><mo stretchy="true">${E(open)}</mo>${a.join("")}<mo stretchy="true">${E(close)}</mo></mrow>`; }
      if (BR_CH[w] !== undefined && BRACKETS[w]) { const cl = BRACKETS[w]; const a = seq(x => isW(x, cl)); if (isW(peek(), cl)) next();
        return `<mrow><mo>${BR_CH[w]}</mo>${a.join("")}<mo>${BR_CH[cl]}</mo></mrow>`; }
      if (w === "color") { const c = next(); const col = c.t === "w" ? (COLORS[c.v] || c.v) : c.v; return `<mstyle mathcolor="${E(col)}">${group()}</mstyle>`; }
      if (w === "bold") return `<mstyle mathvariant="bold">${group()}</mstyle>`;
      if (w === "ital" || w === "italic") return `<mstyle mathvariant="italic">${group()}</mstyle>`;
      if (w === "nbold" || w === "nitalic") return `<mstyle mathvariant="normal">${group()}</mstyle>`;
      if (w === "size") { const s = next(); return `<mstyle mathsize="${E(s.v)}pt">${group()}</mstyle>`; }
      if (w === "func") { const f = next(); return `<mi>${E(f.v)}</mi><mo>&#x2061;</mo>`; }
      if (w === "text") { const s = next(); return `<mtext>${E(s.v)}</mtext>`; }
      if (WORDS[w]) { const ch = WORDS[w]; return /[∞∂∇∅ℵℏℕℤℚℝℂℜℑ℘…⋯⋮]/.test(ch) ? `<mi>${ch}</mi>` : `<mo>${ch}</mo>`; }
      return `<mi>${E(w)}</mi>`;
    }
    const lines = [];
    while (true) { const a = seq(() => false); lines.push(row(a.length ? a : ["<mi></mi>"]));
      if (isW(peek(), "newline")) { next(); continue; }
      if (peek()) { const t = next(); if (isOp(t, "}")) throw new Error("Parentesi graffa } in più"); throw new Error("Elemento inatteso: " + t.v); }
      break; }
    const inner = lines.length > 1 ? `<mtable columnalign="left">${lines.map(l => `<mtr><mtd>${l}</mtd></mtr>`).join("")}</mtable>` : lines[0];
    return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">${inner}</math>`;
  }
  return { parse };
})();

(function () {
  const M = { path: null, name: "Formula 1", n: 1, dirty: false, size: 32, color: "#000000" };
  const PAL = {
    "Operatori": [["+", "<?> + <?>"], ["−", "<?> - <?>"], ["·", "<?> cdot <?>"], ["×", "<?> times <?>"], ["÷", "<?> div <?>"], ["a/b", "{<?>} over {<?>}"],
      ["±", "<?> +- <?>"], ["√", "sqrt{<?>}"], ["ⁿ√", "nroot{<?>}{<?>}"], ["xⁿ", "<?>^{<?>}"], ["xₙ", "<?>_{<?>}"], ["|x|", "abs{<?>}"], ["n!", "fact{<?>}"]],
    "Relazioni": [["=", "<?> = <?>"], ["≠", "<?> <> <?>"], ["≈", "<?> approx <?>"], ["≤", "<?> <= <?>"], ["≥", "<?> >= <?>"], ["≡", "<?> equiv <?>"],
      ["∝", "<?> prop <?>"], ["→", "<?> -> <?>"], ["⇒", "<?> drarrow <?>"], ["⇔", "<?> dlrarrow <?>"]],
    "Insiemi": [["∈", "<?> in <?>"], ["∉", "<?> notin <?>"], ["⊂", "<?> subset <?>"], ["⊆", "<?> subseteq <?>"], ["∪", "<?> union <?>"], ["∩", "<?> intersection <?>"],
      ["∅", "emptyset"], ["ℕ", "setN"], ["ℤ", "setZ"], ["ℝ", "setR"], ["ℂ", "setC"], ["∀", "forall"], ["∃", "exists"]],
    "Funzioni": [["sin", "sin(<?>)"], ["cos", "cos(<?>)"], ["tan", "tan(<?>)"], ["ln", "ln(<?>)"], ["log", "log_{<?>}(<?>)"], ["eˣ", "e^{<?>}"], ["lim", "lim from{<?> -> <?>} <?>"]],
    "Grandi operatori": [["∑", "sum from{<?>} to{<?>} <?>"], ["∏", "prod from{<?>} to{<?>} <?>"], ["∫", "int from{<?>} to{<?>} <?> d<?>"], ["∬", "iint <?>"], ["∮", "lint <?>"]],
    "Parentesi e strutture": [["( )", "left( <?> right)"], ["[ ]", "left[ <?> right]"], ["{ }", "left lbrace <?> right rbrace"], ["⟨ ⟩", "langle <?> rangle"],
      ["( n k )", "binom{<?>}{<?>}"], ["matrice", "matrix{<?> # <?> ## <?> # <?>}"], ["pila", "stack{<?> # <?>}"], ["a⃗", "vec{<?>}"], ["â", "hat{<?>}"], ["ā", "overline{<?>}"], ["ȧ", "dot{<?>}"]],
    "Greco": [["α", "%alpha"], ["β", "%beta"], ["γ", "%gamma"], ["δ", "%delta"], ["ε", "%epsilon"], ["θ", "%theta"], ["λ", "%lambda"], ["μ", "%mu"], ["π", "%pi"],
      ["ρ", "%rho"], ["σ", "%sigma"], ["φ", "%phi"], ["ω", "%omega"], ["Δ", "%Delta"], ["Σ", "%Sigma"], ["Ω", "%Omega"]],
    "Altro": [["∞", "infinity"], ["∂", "partial"], ["∇", "nabla"], ["…", "dotsaxis"], ["°", "degree"], ["testo", "\"<?>\""], ["a capo", "newline "], ["colore", "color red {<?>}"], ["grassetto", "bold{<?>}"]],
  };
  const EXAMPLES = [["Formula risolutiva", "x = {-b +- sqrt{b^2 - 4ac}} over {2a}"], ["Teorema di Pitagora", "a^2 + b^2 = c^2"],
    ["Somma di Gauss", "sum from{i=1} to{n} i = {n(n+1)} over 2"], ["Integrale gaussiano", "int from{-infinity} to{+infinity} e^{-x^2} dx = sqrt{%pi}"],
    ["Eulero", "e^{i %pi} + 1 = 0"], ["Limite notevole", "lim from{x -> 0} {sin x} over x = 1"], ["Einstein", "E = m c^2"],
    ["Matrice", "A = matrix{a # b ## c # d}"], ["Derivata", "{d f} over {d x} = lim from{h -> 0} {f(x+h) - f(x)} over h"],
    ["Sistema", "left lbrace stack{x + y = 5 # x - y = 1} right none"]];

  const view = document.createElement("section"); view.id = "view-math"; view.className = "view editor";
  view.innerHTML = `<div class="tbar"><div class="tg">
      <button class="tb" data-m="new" title="Nuova formula">＋<span>Nuovo</span></button>
      <button class="tb" data-m="open" title="Apri">📂<span>Apri</span></button>
      <button class="tb" data-m="save" title="Salva (Ctrl+S)">💾<span>Salva</span></button>
      <button class="tb" data-m="saveas" title="Salva con nome">⧉<span>Salva come</span></button>
      <button class="tb" data-m="png" title="Esporta come immagine PNG">🖼<span>PNG</span></button>
      <button class="tb" data-m="pdf" title="Esporta in PDF / PDF-A">🏛<span>PDF / PDF-A</span></button>
      <button class="tb" data-m="todoc" title="Inserisci nel documento">W<span>In documento</span></button>
      <button class="tb" data-m="todeck" title="Inserisci nella diapositiva">P<span>In diapositiva</span></button></div>
    <div class="tg"><select id="mEx"><option value="">Esempi…</option>${EXAMPLES.map((e, i) => `<option value="${i}">${e[0]}</option>`).join("")}</select>
      <select id="mSize" title="Dimensione">${[16, 20, 24, 28, 32, 40, 48, 64, 80].map(s => `<option ${s === 32 ? "selected" : ""}>${s}</option>`).join("")}</select>
      <label class="ib col" title="Colore">A<input type="color" id="mColor" value="#000000"></label>
      <button class="ib" data-m="help" title="Guida alla sintassi">?</button></div></div>
    <div class="math-body"><div class="math-pal" id="mPal">${Object.entries(PAL).map(([k, v]) => `<select class="mcat" title="${k}"><option value="">${k}</option>${v.map(([l, s]) => `<option value="${esc(s)}">${esc(l)}</option>`).join("")}</select>`).join("")}
      ${PAL["Operatori"].slice(0, 13).concat(PAL["Greco"].slice(0, 9)).map(([l, s]) => `<button data-ins="${esc(s)}" title="${esc(s)}">${esc(l)}</button>`).join("")}</div>
    <div class="math-prev" id="mPrev"></div><div class="math-err" id="mErr"></div>
    <textarea id="mSrc" spellcheck="false" placeholder="Scrivi la formula, es.  x = {-b +- sqrt{b^2 - 4ac}} over {2a}"></textarea></div>
    <div class="statusbar"><span id="mStatus"></span><span class="muted">Sintassi come LibreOffice Math · &lt;?&gt; = segnaposto (F4 per il successivo)</span></div>`;
  $("main").appendChild(view);
  const src = $("#mSrc");
  let mathml = "";
  function setDirty(v) { M.dirty = v; $("#mStatus").textContent = (M.dirty ? "● " : "") + M.name + (M.path ? "  —  " + M.path : ""); if (CURVIEW === "math") document.title = (M.dirty ? "• " : "") + M.name + " — G77 Math"; }
  function update() {
    try { mathml = G77Math.parse(src.value.replace(/<\?>/g, "□")); $("#mErr").textContent = ""; }
    catch (e) { $("#mErr").textContent = "⚠ " + e.message; return; }
    $("#mPrev").innerHTML = `<div style="font-size:${M.size}px;color:${M.color}">${mathml}</div>`;
  }
  src.addEventListener("input", () => { setDirty(true); update(); });
  function insert(s) {
    const a = src.selectionStart, b = src.selectionEnd, sel = src.value.slice(a, b);
    let t = s; if (sel && t.includes("<?>")) t = t.replace("<?>", sel);
    const pre = src.value.slice(0, a), need = pre && !/\s$/.test(pre) ? " " : "";
    src.value = pre + need + t + src.value.slice(b);
    const p = src.value.indexOf("<?>", a); src.focus();
    if (p >= 0) src.setSelectionRange(p, p + 3); else src.setSelectionRange(a + need.length + t.length, a + need.length + t.length);
    setDirty(true); update();
  }
  $("#mPal").addEventListener("click", e => { const b = e.target.closest("[data-ins]"); if (b) insert(b.dataset.ins); });
  $$(".mcat").forEach(s => s.onchange = () => { if (s.value) insert(s.value); s.value = ""; });
  src.addEventListener("keydown", e => { if (e.key === "F4") { e.preventDefault(); const p = src.value.indexOf("<?>", src.selectionEnd); const q = p >= 0 ? p : src.value.indexOf("<?>");
    if (q >= 0) src.setSelectionRange(q, q + 3); } });
  $("#mEx").onchange = e => { if (e.target.value === "") return; src.value = EXAMPLES[+e.target.value][1]; e.target.value = ""; setDirty(true); update(); };
  $("#mSize").onchange = e => { M.size = +e.target.value; setDirty(true); update(); };
  $("#mColor").oninput = e => { M.color = e.target.value; setDirty(true); update(); };

  function pageHtml(forPdf = true) {
    return `<!DOCTYPE html><html lang="it-IT"><head><meta charset="utf-8"><title>${esc(M.name.replace(/\.[^.]+$/, ""))}</title><style>
      @page{size:A4;margin:25mm}body{margin:0;font-family:"Cambria Math","STIX Two Math","Latin Modern Math",serif}
      .f{font-size:${M.size}px;color:${M.color};${forPdf ? "margin-top:40px" : "display:inline-block;padding:10px 14px"}}</style></head><body><div class="f">${mathml}</div></body></html>`;
  }
  async function toPng() {                       // immagine nitida della formula, fatta dal motore di Edge
    const el = $("#mPrev math"); if (!el) throw new Error("La formula contiene errori");
    const r = el.getBoundingClientRect();
    const res = await api("/api/shot", { html: pageHtml(false), w: Math.ceil(r.width) + 30, h: Math.ceil(r.height) + 22 });
    if (!res.ok) throw new Error(res.msg || "immagine non creata");
    return { url: "data:image/png;base64," + res.data, w: Math.ceil(r.width) + 30, h: Math.ceil(r.height) + 22 };
  }
  function model() { return { src: src.value, size: M.size, color: M.color, mathml }; }
  async function save(as) {
    const r = await api("/api/save", { kind: "math", model: model(), path: as ? null : M.path, ask: as || !M.path, name: M.name.replace(/\.[^.]+$/, "") });
    if (r.cancel) return false; if (!r.ok) { alertBox("Salvataggio non riuscito", esc(r.msg)); return false; }
    M.path = r.path; M.name = r.name; setDirty(false); toast("Salvato: " + r.name); return true;
  }
  async function action(a) {
    if (a === "new") return newFormula();
    if (a === "open") return pickAndOpen("math");
    if (a === "save") return save();
    if (a === "saveas") return save(true);
    if (a === "pdf") return exportDialog("math", () => ({ html: pageHtml(true) }), M.name.replace(/\.[^.]+$/, ""));
    if (a === "help") return modal("Sintassi di G77 Math", `<div class="small" style="line-height:1.7">
      <b>a over b</b> frazione · <b>a^2</b> potenza · <b>a_n</b> pedice · <b>sqrt{x}</b> radice · <b>nroot{3}{x}</b> radice n-esima<br>
      <b>sum from{i=1} to{n} i</b> sommatoria · <b>int from{a} to{b} f(x) dx</b> integrale · <b>lim from{x->0} f(x)</b> limite<br>
      <b>{ … }</b> raggruppa · <b>left( … right)</b> parentesi grandi · <b>matrix{a # b ## c # d}</b> matrice · <b>binom{n}{k}</b><br>
      <b>%alpha %beta %pi %Omega</b> lettere greche · <b>infinity partial nabla</b> · <b>+- &lt;= &gt;= &lt;&gt; approx -&gt; drarrow</b><br>
      <b>in notin subset union intersection forall exists setR</b> insiemi · <b>vec{v} hat{x} overline{z}</b> accenti<br>
      <b>"testo"</b> testo normale · <b>color red {x}</b> · <b>bold{x}</b> · <b>newline</b> nuova riga</div>`, [{ label: "OK", kind: "primary", cancel: true, value: 1 }]);
    try {
      const p = await toPng();
      if (a === "png") { const r = await api("/api/savebin", { name: M.name.replace(/\.[^.]+$/, "") + ".png", kind: "png", data: p.url.split(",")[1] }); if (r.ok) toast("Immagine salvata: " + r.path); return; }
      if (a === "todoc") { showView("doc"); EDITORS.doc.insertHTML(`<img src="${p.url}" style="width:${Math.round(p.w * 0.5)}px">`); return toast("Formula inserita nel documento"); }
      if (a === "todeck") { showView("deck"); EDITORS.deck.insertImage(p.url, p.w * 0.75, p.h * 0.75); return toast("Formula inserita nella diapositiva"); }
    } catch (e) { alertBox("Formula", esc(e.message)); }
  }
  $$("#view-math [data-m]").forEach(b => b.onclick = () => action(b.dataset.m));
  document.addEventListener("keydown", e => { if (CURVIEW !== "math" || !e.ctrlKey) return; const k = e.key.toLowerCase();
    if (k === "s") { e.preventDefault(); save(e.shiftKey); } if (k === "o") { e.preventDefault(); action("open"); } });
  function load(m) { src.value = (m && m.src) || ""; M.size = (m && m.size) || 32; M.color = (m && m.color) || "#000000"; $("#mSize").value = String(M.size); $("#mColor").value = M.color;
    if (m && !m.src && m.mathml) { $("#mPrev").innerHTML = m.mathml; $("#mErr").textContent = "Formula MathML importata: si può esportare ma non modificare come testo"; mathml = m.mathml; return; }
    update(); }
  async function newFormula(m, name) {
    if (M.dirty) { const a = await askSave(M.name); if (a === "cancel") return; if (a === "yes" && !(await save())) return; }
    M.path = null; M.name = name || "Formula " + (++M.n); showView("math"); load(m || { src: "x = {-b +- sqrt{b^2 - 4ac}} over {2a}" }); setDirty(false); src.focus();
  }
  load({ src: "x = {-b +- sqrt{b^2 - 4ac}} over {2a}" }); setDirty(false);
  EDITORS.math = { open(path, m, name) { M.path = path; M.name = name; showView("math"); load(m); setDirty(false); },
    isDirty: () => M.dirty, name: () => M.name, save: () => save(), newDoc: newFormula, activate() { setDirty(M.dirty); } };
})();
