'use strict';
/* G77 Martial Art - by Simone Gamba
   Le otto discipline: dati, lezioni, combattimenti, prese e proiezioni. */
/* ---------------- Discipline ---------------- */
const TE = ['Sports_Male_01', 'Sports_Male_02', 'Sports_Male_03', 'Sports_Male_04', 'Male_Adult_02', 'Male_Adult_04', 'Male_Adult_08', 'Male_Adult_11', 'Male_Adult_14', 'Male_Adult_16', 'Male_Adult_20'];
/* attacchi: [peso, 'p'ugno o 'c'alcio, tipo, arto (0 avanti, 1 dietro, 2 uno dei due), zona] */
const DISC = {
  boxe: { n: 'Boxe', ic: '🥊', d: 'Solo pugni: gioco di gambe, combinazioni e difesa', via: 'Boxe!', abito: 'boxe', campo: 'ring', att: [[3, 'p', 'straight', 0, 'head'], [2, 'p', 'straight', 1, 'head'], [2, 'p', 'hook', 2, 'head'], [1, 'p', 'upper', 2, 'head'], [1.2, 'p', 'hook', 2, 'body'], [.6, 'p', 'straight', 1, 'body']] },
  kick: { n: 'Kick boxing', ic: '🦵', d: 'Pugni e calci: grilletto per calciare, guarda dove vuoi colpire', via: 'Combattete!', abito: 'kick', campo: 'ring', calci: 1, att: [[3, 'p', 'straight', 0, 'head'], [2, 'p', 'straight', 1, 'head'], [1.4, 'p', 'hook', 2, 'head'], [1.6, 'c', 'circolare', 1, 'body'], [1.5, 'c', 'basso', 1, 'low'], [1.1, 'c', 'frontale', 0, 'body'], [.7, 'c', 'circolare', 1, 'head']] },
  mma: { n: 'MMA', ic: '🤼', d: 'Arti marziali miste: colpi, gomiti, ginocchia, atterramenti e sottomissioni', via: 'Combattete!', abito: 'mma', campo: 'ottagono', calci: 1, gomiti: 1, prese: 1, att: [[2.4, 'p', 'straight', 0, 'head'], [2, 'p', 'straight', 1, 'head'], [1.5, 'p', 'hook', 2, 'head'], [.8, 'p', 'elbow', 1, 'head'], [1.4, 'c', 'basso', 1, 'low'], [1, 'c', 'circolare', 1, 'body'], [.8, 'c', 'ginocchio', 1, 'body'], [.5, 'c', 'circolare', 1, 'head']] },
  karate: { n: 'Karate', ic: '🥋', d: 'Kumite a punti: Yuko, Waza-ari e Ippon. Tecnica, distanza e controllo', via: 'Hajime!', abito: 'gi', campo: 'tatami', calci: 1, kumite: 1, att: [[2.6, 'p', 'straight', 0, 'head'], [2.6, 'p', 'straight', 1, 'body'], [1.3, 'c', 'frontale', 1, 'body'], [1.1, 'c', 'circolare', 1, 'body'], [.8, 'c', 'circolare', 1, 'head'], [.7, 'c', 'laterale', 0, 'body']] },
  judo: { n: 'Judo', ic: '🤝', d: 'Afferra il kimono con i tasti laterali, sbilancia e proietta', via: 'Hajime!', abito: 'gi', campo: 'tatami', lotta: 1, prese: 1 },
  aikido: { n: 'Aikido', ic: '☯️', d: 'Devia l\'attacco, afferra il polso e guida la caduta', via: 'Hajime!', abito: 'hakama', campo: 'tatami', lotta: 1, prese: 1 },
  krav: { n: 'Krav Maga', ic: '🛡️', d: 'Difesa personale: para, contrattacca subito, mettiti al sicuro', via: 'Via!', abito: 'tattico', campo: null, calci: 1, gomiti: 1, prese: 1, att: [[2.6, 'p', 'hook', 2, 'head'], [2, 'p', 'straight', 2, 'head'], [1, 'p', 'elbow', 1, 'head'], [1, 'c', 'ginocchio', 1, 'body'], [1.2, 'c', 'frontale', 1, 'body'], [.8, 'c', 'basso', 1, 'low']] },
  jkd: { n: 'Jeet Kune Do', ic: '🐉', d: 'Intercetta: colpisci mentre lui carica. Pugni a catena e trapping', via: 'Via!', abito: 'jkd', campo: 'ring', calci: 1, jkd: 1, att: [[3.4, 'p', 'straight', 0, 'head'], [1.4, 'p', 'straight', 1, 'head'], [1, 'p', 'hook', 0, 'head'], [1.6, 'c', 'laterale', 0, 'body'], [1.4, 'c', 'basso', 0, 'low'], [.8, 'c', 'circolare', 0, 'head']] }
};
const ORD = ['boxe', 'kick', 'mma', 'karate', 'judo', 'aikido', 'krav', 'jkd'];
const AVV = { // nome completo, breve, stile, testa, colori
  boxe: [["Bruno 'Il Toro' Rinaldi", 'BRUNO', 'Lento ma potente, guardia bassa', 0, { corti: '#b3121a', bordo: '#ffd60a', glove: 'black', nome: 'IL TORO', scarpe: '#b3121a' }], ["Marco 'La Volpe' De Santis", 'MARCO', 'Si muove tanto, combinazioni rapide', 3, { corti: '#127a3a', bordo: '#ffffff', glove: 'green', nome: 'LA VOLPE', scarpe: '#eeeeee' }], ["Viktor 'Martello' Kral", 'VIKTOR', 'Picchiatore, colpi al corpo', 8, { corti: '#111111', bordo: '#d8a10a', glove: 'gold', nome: 'MARTELLO' }], ["Kenji 'Ombra' Arai", 'KENJI', 'Velocissimo, contrattacca e schiva', 4, { corti: '#5b22b8', bordo: '#ffd60a', glove: 'purple', nome: 'OMBRA', scarpe: '#5b22b8' }]],
  kick: [["Dario 'Tibia' Conti", 'DARIO', 'Calci bassi e poca difesa', 7, { corti: '#0e4fa8', bordo: '#ffffff', glove: 'blue', nome: 'TIBIA' }], ["Samuel 'Frusta' Diallo", 'SAMUEL', 'Gambe lunghe, calci circolari', 5, { corti: '#e07a10', bordo: '#111111', glove: 'black', nome: 'FRUSTA' }], ["Pavel 'Ghiaccio' Novak", 'PAVEL', 'Pugni e calci in serie', 9, { corti: '#e8e8ea', bordo: '#0e4fa8', glove: 'white', nome: 'GHIACCIO', scritta: '#0e4fa8' }], ["Niran 'Tigre' Suwan", 'NIRAN', 'Velocissimo, calci alla testa', 2, { corti: '#b3121a', bordo: '#d8a10a', glove: 'red', nome: 'TIGRE' }]],
  mma: [["Nico 'Bulldog' Ferri", 'NICO', 'Va sempre avanti', 6, { corti: '#1b1b20', bordo: '#c4121a', nome: 'BULLDOG' }], ["Tiago 'Cobra' Lima", 'TIAGO', 'Ginocchia e gomiti', 5, { corti: '#0d6b3a', bordo: '#f2c81e', nome: 'COBRA' }], ["Ivan 'Orso' Petrov", 'IVAN', 'Forza e colpi pesanti', 8, { corti: '#16264a', bordo: '#c9ccd2', nome: 'ORSO' }], ["Malik 'Furia' Stone", 'MALIK', 'Completo e imprevedibile', 2, { corti: '#111114', bordo: '#8f1fd0', nome: 'FURIA', guantini: '#5b22b8' }]],
  karate: [['Luca Moretti', 'LUCA', 'Cintura gialla, attacchi semplici', 1, { cintura: 1 }], ['Sandro Greco', 'SANDRO', 'Cintura blu, ottimi calci', 10, { cintura: 4 }], ['Hiro Tanaka', 'HIRO', 'Cintura marrone, tempismo', 4, { cintura: 5 }], ['Maestro Oshiro', 'OSHIRO', 'Cintura nera, non sbaglia', 8, { cintura: 6 }]],
  judo: [['Pietro Sala', 'PIETRO', 'Presa debole, equilibrio basso', 7, { gi: '#2458b8', cintura: 2 }], ['Omar Ben Ali', 'OMAR', 'Forte sulle gambe', 5, { gi: '#2458b8', cintura: 4 }], ['Anton Weiss', 'ANTON', 'Presa di ferro', 9, { gi: '#2458b8', cintura: 5 }], ['Maestro Kuroda', 'KURODA', 'Sfrutta ogni tuo errore', 8, { gi: '#2458b8', cintura: 6 }]],
  aikido: [['Fabio Riva', 'FABIO', 'Attacchi lenti', 6, { cintura: 0, abito: 'gi' }], ['Elio Costa', 'ELIO', 'Attacchi decisi', 3, { cintura: 4, abito: 'gi' }], ['Ren Fujita', 'REN', 'Attacchi veloci e finte', 4, { cintura: 6 }], ['Maestro Amano', 'AMANO', 'Attacca senza preavviso', 8, { cintura: 6 }]],
  krav: [['Aggressore in felpa', 'AGGRESSORE', 'Impulsivo, colpi larghi', 6, { maglia: '#4a4d55', bordo: '#33353b', pantaloni: '#2b3448', nome: '' }], ['Il buttafuori', 'BUTTAFUORI', 'Grosso e potente', 8, { maglia: '#131316', bordo: '#131316', pantaloni: '#18181c', nome: 'STAFF' }], ['Il teppista', 'TEPPISTA', 'Veloce e scorretto', 2, { maglia: '#7a1f1f', bordo: '#141416', pantaloni: '#22232a', nome: '' }], ["L'istruttore Amit", 'AMIT', 'Conosce tutte le tue mosse', 10, { maglia: '#2f3a28', bordo: '#1b2217', pantaloni: '#26291f', nome: 'ISTRUTTORE' }]],
  jkd: [['Teo Valli', 'TEO', 'Guardia aperta', 7, { maglia: '#1c1c20', bordo: '#c4121a', nome: 'JKD' }], ['Andre Cole', 'ANDRE', 'Ottimo gioco di gambe', 5, { maglia: '#7a1218', bordo: '#111', nome: 'JKD' }], ['Leo Chen', 'LEO', 'Intercetta e contrattacca', 4, { maglia: '#14202e', bordo: '#d8a10a', nome: 'JKD' }], ['Sifu Wong', 'SIFU', 'Semplice, diretto, imprendibile', 10, { maglia: '#e8b400', bordo: '#111', nome: 'JKD', canotta: 1 }]]
};
const MAESTRO = { boxe: ['Coach Dante', 5], kick: ['Coach Milo', 3], mma: ['Coach Rocco', 8], karate: ['Sensei Okada', 4], judo: ['Sensei Mori', 1], aikido: ['Sensei Hayashi', 8], krav: ['Istruttore Noa', 10], jkd: ['Sifu Lao', 4] };
const LIV = [ // forza dei quattro livelli
  { hp: 170, dmg: 4, aggr: .42, wind: .60, strike: .2, rec: .45, combo: [1, 2], guard: .45, react: .12, slip: .04, speed: .7, glow: 1, range: .78, up: .45, track: 0 },
  { hp: 230, dmg: 6.5, aggr: .66, wind: .45, strike: .17, rec: .38, combo: [1, 3], guard: .65, react: .28, slip: .14, speed: 1, glow: .6, range: .78, up: .6, track: .2 },
  { hp: 290, dmg: 9, aggr: .92, wind: .33, strike: .15, rec: .32, combo: [2, 3], guard: .8, react: .42, slip: .18, speed: 1.1, glow: .3, range: .74, up: .7, track: .35 },
  { hp: 360, dmg: 13, aggr: 1.45, wind: .21, strike: .115, rec: .25, combo: [2, 5], guard: .92, react: .66, slip: .34, speed: 1.45, glow: 0, range: .76, up: .85, track: .5 }
];
const DK = { straight: 1, hook: 1.15, upper: 1.25, elbow: 1.5, gomito: 1.5, ginocchio: 1.6, circolare: 1.5, frontale: 1.15, laterale: 1.45, basso: .85 };
const Dn = () => DISC[ST.disc] || DISC.boxe;
function profilo(d, l) { const a = AVV[d][l], D = DISC[d]; return { ...LIV[l], full: a[0], short: a[1], style: a[2], cfg: { abito: D.abito, stile: d, testa: TE[a[3]], ...a[4] } }; }
function dArte(d = ST.disc) { DATA.arti = DATA.arti || {}; const a = DATA.arti[d] = DATA.arti[d] || { xp: 0, stage: 0, belt: false }; if (d === 'boxe') { a.stage = DATA.career.stage; a.belt = DATA.career.belt; } return a; }
const XPC = [0, 120, 300, 560, 900, 1350, 2000]; const livCint = xp => { let k = 0; XPC.forEach((v, i) => { if (xp >= v) k = i; }); return k; };
function chiave(m) { const k = m.id + '_' + (m.recDiff !== undefined ? m.recDiff : ST.diff); return ST.disc === 'boxe' || m.comune ? k : ST.disc + '_' + k; }
function dopoSessione(m, r) { // esperienza e cinture
  if (m.comune) return; const a = dArte(), p = livCint(a.xp), g = 20 + (r.stars || 0) * 35 + (r.won ? 50 : 0); a.xp += Math.round(g * [1, 1.25, 1.6, 2][m.recDiff !== undefined ? m.recDiff : ST.diff]); const q = livCint(a.xp); r.xp = Math.round(g);
  if (q > p) { r.cintura = q; r.lines.push(`NUOVO GRADO: cintura ${CINTURE[q][0].toLowerCase()} di ${Dn().n}!`); setTimeout(() => { VOICE.say('Nuova cintura ' + CINTURE[q][0].toLowerCase() + '!', true); AU.fanfare(); }, 900); }
}
function luogoDisc(gara) { const D = Dn(), d = ST.disc; if (d === 'krav') return ['garage', null]; if (d === 'karate' || d === 'judo' || d === 'aikido') return gara ? ['arena', 'tatami', null, d] : ['dojo', null]; if (gara) return ['arena', D.campo]; return ['gym', 'ring']; }
let _coachK = '';
function allenatore() { // il maestro della disciplina scelta
  const d = ST.disc, D = Dn(), M = MAESTRO[d]; if (COACH && _coachK === d) return COACH; if (COACH) { COACH.setVisible(false); }
  ALLEN[d] = ALLEN[d] || (() => { const lotta = D.lotta, cfg = lotta || d === 'karate' ? { abito: D.abito, stile: d, testa: TE[M[1]], cintura: 6, coach: true, nome: 'MAESTRO' } : { abito: 'jkd', stile: 'boxe', testa: TE[M[1]], maglia: '#1a1a1e', bordo: '#c4121a', pantaloni: '#202126', riga: '#c4121a', nome: 'COACH', coach: true }; const f = new Fighter(cfg); f.addTo(ACTORS); f.setVisible(false); return f; })();
  _coachK = d; return COACH = ALLEN[d];
}
const ALLEN = {};
function padVisibili(v) { if (COACH) for (const g of COACH.glove) g.visible = v; COACH.cfg.coach = v; }

/* ---------------- Mani e gambe del giocatore ---------------- */
const IO = { m: [], g: null, K: null, stile: '', fiato: 100, cool: 0, gomitoP: [null, null] };
function preparaIo() {
  const d = ST.disc, D = Dn(), gu = D.abito === 'boxe' || D.abito === 'kick', gi = D.abito === 'gi' || D.abito === 'hakama'; IO.stile = d; IO.guanti = gu;
  const k = gu ? 'gu' : gi ? 'gi' : D.abito === 'mma' ? 'mma' : d === 'krav' ? 'krav' : 'jkd'; IO.set = IO.set || {}; for (const q in IO.set) IO.set[q].forEach(c => c.nodi.forEach(n => n.visible = false));
  if (!IO.set[k]) {
    IO.set[k] = [0, 1].map(i => { const c = new Corpo(), T1 = [1, 1, 1], pelle = mat({ pelle: 1, rough: .52, spec: .26, wrap: .28, rim: .1, rimCol: [.5, .42, .38], nor: texFile('corpo_n.webp', { nor: 1 }), tex: texFile('corpo.webp'), color: T1 }), st = o => mat({ nor: normaliStoffa(), norS: [9, 6], rough: .82, spec: .1, wrap: .12, doubleSide: true, ...o });
      c.parte('p_avambracci', pelle); if (k !== 'gi') c.parte('p_braccia', pelle); if (k !== 'gu') c.parte('p_mani', pelle); if (k === 'gi') c.parte('giacca', st({ tex: texGi('#ecebe4', '#ecebe4', '') })); if (k === 'mma') c.parte('guantini', mat({ nor: normaliStoffa(), norS: [12, 8], color: C('#1746d0'), rough: .45, spec: .45 })); if (k === 'jkd' || k === 'krav') c.parte('fasce', st({ color: C(k === 'krav' ? '#1c1c20' : '#e9e6dc'), norS: [4, 50] })); for (const n of c.nodi) IO.nodo.add(n); return c; });
    const g = new Corpo(), pelle = IO.set[k][0].nodi[0].mat, st = o => mat({ nor: normaliStoffa(), norS: [9, 6], rough: .82, spec: .1, wrap: .12, doubleSide: true, ...o }); g.parte('p_piedi', pelle);
    if (gi) g.parte('pantaloni', st({ tex: texCalzoni(D.abito === 'hakama' ? '#15161c' : '#ecebe4', null) })); else if (k === 'krav' || k === 'jkd') { g.parte('pantaloni', st({ tex: texCalzoni('#202126', k === 'jkd' ? '#e8b400' : null, k === 'krav') })); g.nodi[0].visible = false; g.parte('scarpe', mat({ nor: normaliStoffa(), norS: [6, 6], color: C('#1a1a1c'), rough: .5, spec: .35 })); } else { g.parte('p_polpacci', pelle); g.parte('p_cosce', pelle); g.parte('pantaloncini', st({ tex: texCorti('#1746d0', '#ffffff', 'G77') })); }
    for (const n of g.nodi) { IO.nodo.add(n); n.tieni = n.visible; } IO.set[k].push(g);
  }
  IO.m = IO.set[k].slice(0, 2); IO.g = IO.set[k][2]; IO.g.nodi.forEach(n => n.visible = false);
}
const ZERO = [0, 0, 0, 1];
function aggiornaMani(dt) {
  if (!CO.ok) return; if (IO.stile !== ST.disc) preparaIo(); const s = fscale();
  for (let i = 0; i < 2; i++) {
    const h = P.hands[i], c = IO.m[i], g = GLOVES[i], A = RIP.arto[i], sx = i ? 1 : -1; const vis = h.active && !(menuOpen && !IN_XR); for (const n of c.nodi) n.visible = vis; g.node.visible = vis && IO.guanti; if (!vis) continue;
    const q = h.gq || h.q, d = qrot(q, [0, 0, -1]); const palmo = qrot(q, vnorm([-sx, -.35, 0])); c.s = s;
    const wr = vsub(h.center, vmul(d, .072 * s)), r = vnorm([P.fwd[2] * -1, 0, P.fwd[0]]), sp = vadd(vadd(P.head, [0, -.24 * s, 0]), vmul(r, .19 * s * sx)), pol = vnorm(vadd(vadd([0, -1, 0], vmul(r, .55 * sx)), vmul(vnorm([P.fwd[0], 0, P.fwd[2]]), -.3)));
    const e0 = ik2(sp, wr, RIP.uL * s, RIP.fL * s, pol)[0], f = vnorm(vsub(wr, e0)), el = vsub(wr, vmul(f, RIP.fL * s)), qH = qmul(qbase(d, palmo), A.bH), n = vnorm(vcross(pol, vnorm(vsub(wr, sp)))), qF = qmul(qbase(f, n), A.bF);
    { const u = vnorm(vsub(el, sp)), sl = vsub(el, vmul(u, RIP.uL * s)); for (let k = 0; k < BN; k++) c.osso(k, sl, ZERO, .0001); c.osso(A.iU, vsub(el, vmul(u, RIP.uL * s)), qmul(qbase(u, n), A.bU)); }
    c.osso(A.iF, vsub(wr, vmul(f, RIP.fL * s)), qmul(qF, qpart(qtwist(qmul(qinv(qF), qH), A.f), .5))); const pr = presaPremuta(i), D = Dn(); IO.cu = IO.cu || [1, 1]; const cu = IO.guanti || h.speed > 2.2 && !D.lotta ? 1 : pr ? .95 : D.lotta ? .22 : ST.disc === 'krav' ? .45 : .92; IO.cu[i] = lerp(IO.cu[i], cu, Math.min(1, dt * 18));
    c.mano(i, wr, qH, IO.cu[i]); c.invia(); h.gomito = el; h.polsoV = wr;
    if (IO.guanti) { const y = vmul(palmo, -1), z = vmul(d, -1), x = vnorm(vcross(y, z)); g.node.pos = h.center; g.node.q = qmat(x, vcross(z, x), z); g.node.s = [s * .95, s * .95, s * .95]; }
  }
  aggiornaCalcio(dt);
}
function presaPremuta(i) { const h = P.hands[i]; if (!IN_XR) return !!DESK.presa; if (h.pinza) return true; const b = h.gp && h.gp.buttons && h.gp.buttons[1]; return !!b && (b.pressed || b.value > .5); }
/* calcio del giocatore: grilletto = gamba dello stesso lato; l'altezza e' dove guardi */
function calcia(i) {
  const D = Dn(), m = SES.mode; if (!D.calci || !m || !m.onCalcio || SES.state !== 'round' || P.down || IO.K || IO.cool > 0) return false;
  const pit = Math.asin(clamp(P.fwd[1], -1, 1)), b = m.bersaglioCalcio ? m.bersaglioCalcio() : null; let zona = pit > -.17 ? 'head' : pit > -.56 ? 'body' : 'low'; if (b && b.zona) zona = b.zona;
  const dist = b ? Math.hypot(b.pos[0] - P.head[0], b.pos[2] - P.head[2]) : 1, lead = i === leadHand(); let kind = zona === 'low' ? 'basso' : zona === 'head' ? 'circolare' : lead ? (D.jkd ? 'laterale' : 'frontale') : 'circolare'; if (dist < .56 && zona !== 'low' && (D.gomiti || ST.disc === 'kick')) { kind = 'ginocchio'; zona = 'body'; }
  IO.K = { i, kind, zona, t: 0, D: CALCI[kind], fatto: false, forza: IO.fiato > 25 ? 1 : .55 }; IO.fiato = Math.max(0, IO.fiato - 16); AU.whoosh(); buzz(i, .3, 40); return true;
}
function aggiornaCalcio(dt) {
  IO.cool = Math.max(0, IO.cool - dt); IO.fiato = Math.min(100, IO.fiato + dt * 11); const K = IO.K, g = IO.g; if (!g) return; if (!K) { if (g.nodi[0].visible || g.nodi[1].visible) g.nodi.forEach(n => n.visible = false); return; }
  K.t += dt; const s = fscale(), T1 = .13, T2 = .27, T3 = .60, m = SES.mode, fw = vnorm([P.fwdS[0], 0, P.fwdS[2]]); const gz = vnorm([P.fwd[0], 0, P.fwd[2]]), rt = [-gz[2], 0, gz[0]], sx = K.i ? 1 : -1; const c = K.t < T1 ? smooth(K.t / T1) : K.t < T2 ? 1 : 1 - smooth((K.t - T2 - .06) / (T3 - T2 - .06)), x = K.t < T1 ? 0 : K.t < T2 ? smooth((K.t - T1) / (T2 - T1)) : Math.max(0, 1 - (K.t - T2 - .05) / .16);
  const at = (a, b, y) => vadd(vadd([P.head[0], y * s, P.head[2]], vmul(gz, a * s)), vmul(rt, b * s)); const hip = at(-.06, .10 * sx, .92 - (P.calH - P.head[1]) * .6), b = m && m.bersaglioCalcio ? m.bersaglioCalcio() : null; let mira = K.mira || (b ? (K.zona === 'head' ? b.testa : K.zona === 'low' ? b.gamba : b.pos) : at(.8, 0, K.zona === 'head' ? 1.55 : K.zona === 'low' ? .45 : 1.1)); K.mira = mira;
  const v = vsub(mira, hip), l = vlen(v), Rm = (RIP.tL + RIP.cL) * s * .985; const A = K.D.gin ? at(.18, .06 * sx, .80) : l > Rm ? vadd(hip, vmul(v, Rm / l)) : mira, R0 = at(-.05, .13 * sx, .1), cam = at(K.D.cam[2] + .1, K.D.cam[0], K.D.cam[1]); let p = vlerp(R0, cam, c); p = K.D.arco ? bez(p, at(.45, K.D.arco * sx * 1.1, lerp(A[1] / s, .7, .3)), A, x) : vlerp(p, A, x);
  const W = (a) => vnorm(vadd(vadd(vmul(rt, a[0] * sx), [0, a[1], 0]), vmul(gz, a[2]))), pol = W(K.D.polo), Ar = RIP.arto[K.i]; g.s = s;
  const [kn, an] = ik2(hip, p, RIP.tL * s, RIP.cL * s, pol), ld = vnorm(vsub(an, hip)), ln = vnorm(vcross(pol, ld)), base = qaxis([0, 1, 0], Math.atan2(gz[0], gz[2]));
  for (let k = 0; k < BN; k++) g.osso(k, hip, base, .0001); g.osso(Ar.iT, hip, qmul(qbase(vnorm(vsub(kn, hip)), ln), Ar.bT)); const qc = qmul(qbase(vnorm(vsub(an, kn)), ln), Ar.bC); g.osso(Ar.iK, kn, qc); const qp = qnlerp(base, qmul(qc, qaxis([1, 0, 0], K.D.ft)), c); g.osso(Ar.iA, an, qp); g.figlio(Ar.iO, Ar.iA, qp); g.invia(); g.nodi.forEach(n => n.visible = n.tieni);
  if (!K.fatto && K.t >= T2 - .02) { K.fatto = true; const punto = K.D.gin ? kn : an, r = K.D.gin ? .42 : .30; const colpito = m && SES.state === 'round' && b && vdist(punto, mira) < r * s; m.onCalcio && m.onCalcio(K.zona, colpito, K.kind, punto, K.forza, K.i); }
  if (K.t >= T3) { IO.K = null; IO.cool = .22; }
}

/* ---------------- Intelligenza degli avversari ---------------- */
class AI {
  constructor(f, prof, opt = {}) {
    this.f = f; this.p = prof; this.o = opt; this.maxHp = prof.hp; this.hp = prof.hp; this.stam = 100; this.D = DISC[opt.disc || ST.disc] || DISC.boxe; this.state = 'fight'; this.cool = 2; this.queue = []; this.circle = 1; this.circT = 2; this.stagger = 0; this.kd = 0; this.guardT = 0; this.slipT = 0; this.slipDir = 0; this.threat = [0, 0]; this.retreat = 0;
    this.landed = 0; this.thrown = 0; this.rDmgDealt = 0; this.rDmgTaken = 0; this.count = 0; this.gamba = 0; f.s = fscale(); f.fall = 0; f.limp = 0; f.guardLow = 0; f.highGuard = 0; f.teleport = true; f.rag = null; f.alzo = 0; f.crouch = 0; f.K = { ph: 'no', c: 0, x: 0, i: 1 }; f.affanno = 0; f.sguardo = null; f.extra = null;
    for (const a of f.arms) { a.ph = 'guard'; a.cur = f.guardPos(a.i); a.glow = 0; a.apri = undefined; } f.onWhoosh = () => AU.whoosh(); f.onUrto = v => { AU.bag(clamp(v / 3, .5, 1.5)); };
  }
  get active() { return this.state === 'fight' || this.state === 'stagger'; }
  muovi(dt, want) { // passi attorno al giocatore
    const f = this.f, p = this.p, toP = [P.head[0] - f.pos[0], 0, P.head[2] - f.pos[2]], d = Math.hypot(toP[0], toP[2]) || 1, dir = [toP[0] / d, 0, toP[2] / d]; this.d = d; this.dir = dir; faceAt(f, P.head, dt, 7);
    const radial = clamp((d - want) * 2.6, -1, 1) * p.speed * .75; this.circT -= dt; if (this.circT < 0) { this.circT = rnd(1.2, 3.2); this.circle = Math.random() < .5 ? -1 : 1; if (Math.random() < .3) this.circle = 0; }
    const perp = [dir[2], 0, -dir[0]], fw = vnorm([P.fwd[0], 0, P.fwd[2]]), side = -vdot(dir, [-fw[2], 0, fw[0]]), front = -vdot(dir, fw), off = front < .85; if (off) this.circle = side > 0 ? -1 : 1; const lat = this.circle * .28 * p.speed * (off ? 2.2 : 1) * (this.fermo ? .2 : 1);
    this.vm = vlerp(this.vm || [0, 0, 0], vadd(vmul(dir, radial), vmul(perp, lat)), Math.min(1, dt * 6)); f.pos = vadd(f.pos, vmul(this.vm, dt)); if (d < .46) f.pos = vsub(f.pos, vmul(dir, .46 - d)); clampRing(f.pos);
  }
  update(dt, allowAttack) {
    const f = this.f, p = this.p; f.bob += dt * 6.5; f.affanno = clamp(1.2 - this.stam / 100 + (1 - this.hp / this.maxHp) * .5, 0, 1.5);
    if (this.state === 'down' || this.state === 'ko') return this.updateDown(dt); if (this.state === 'getup') { if (!f.aTerra) { this.state = 'fight'; this.cool = 1.4; f.limp = 0; f.fall = 0; } return; }
    if (this.state === 'celebrate') { f.arms.forEach((a, i) => { a.ph = 'hold'; a.pal = [i ? 1 : -1, 0, .3]; a.hold = m4pt(f.root.world, [i ? -.32 : .32, 1.98 + Math.sin(f.bob * 1.5) * .05, .08]); }); faceAt(f, P.head, dt); return; }
    const s = f.s, nq = this.queue[0]; let want = (p.range + (this.retreat > 0 ? .45 : 0) + (this.D.kumite ? -.02 : this.D.calci ? .1 : 0)) * s; if (nq || f.busy()) want = (nq && nq.t === 'c' ? (nq.kind === 'ginocchio' ? .5 : .86) : nq && nq.kind === 'elbow' ? .48 : .64) * s; if (P.down) want = 1.7; this.retreat -= dt; this.muovi(dt, want); const d = this.d;
    this.stam = Math.min(100, this.stam + dt * 9);
    if (this.state === 'stagger') { this.stagger -= dt; f.guardLow = lerp(f.guardLow, .9, dt * 8); f.lean = lerp(f.lean, -.2, dt * 6); if (this.stagger <= 0) this.state = 'fight'; return; }
    f.lean = lerp(f.lean, 0, dt * 4); const baseLow = (1 - p.guard) * .55 + (this.stam < 30 ? .3 : 0); f.guardLow = lerp(f.guardLow, f.busy() ? baseLow * .5 : baseLow, dt * 5);
    if (!this.o.noDefense) for (const h of P.hands) { const hd = vdist(h.pos, f.headWorld()), appr = h.speed > 1.4 && hd < .55 && vdot(h.vel, vsub(f.headWorld(), h.pos)) > 0; if (appr && !this.threat[h.i]) { this.threat[h.i] = 1; const r = Math.random(); if (r < p.react) this.guardT = .55; else if (r < p.react + p.slip && this.slipT <= 0) { this.slipT = .42; this.slipDir = Math.random() < .5 ? -1 : 1; } } if (h.speed < .6) this.threat[h.i] = 0; }
    this.guardT -= dt; f.highGuard = lerp(f.highGuard, this.guardT > 0 ? 1 : 0, dt * 14); this.slipT -= dt; const sl = this.slipT > 0 ? Math.sin(clamp(this.slipT / .42, 0, 1) * PI) : 0; f.roll = lerp(f.roll, this.slipDir * .38 * sl, dt * 18); f.crouch = lerp(f.crouch, .02 + .11 * sl + this.gamba * .05, dt * 12); this.gamba = Math.max(0, this.gamba - dt * .25);
    if (!allowAttack || P.down) { this.queue = []; return; } this.cool -= dt * (this.stam < 25 ? .45 : 1);
    if (this.cool <= 0 && !this.queue.length && !f.busy() && d < (p.range + .6) * s) {
      const n = Math.round(rnd(p.combo[0], p.combo[1] + .49)), L = this.D.att, tot = L.reduce((a, b) => a + b[0], 0); let ul = -1, nc = 0;
      for (let k = 0; k < n; k++) { let r = Math.random() * tot, a = L[0]; for (const q of L) { r -= q[0]; if (r <= 0) { a = q; break; } } if (a[1] === 'c' && nc) a = L[0]; let arto = a[3] === 0 ? f.lead : a[3] === 1 ? 1 - f.lead : Math.random() < .5 ? 0 : 1; if (a[1] === 'p') { if (arto === ul && a[3] === 2) arto = 1 - arto; ul = arto; } else nc++; this.queue.push({ t: a[1], kind: a[2], hand: arto, zone: a[4] }); }
      this.cool = rnd(.7, 1.8) / p.aggr; this.comboFirst = true; if (p.sparring || this.D.kumite) this.retreatAfter = true;
    }
    if (!this.queue.length && this.retreatAfter && !f.busy()) { this.retreatAfter = false; this.retreat = rnd(.8, 1.4); }
    if (this.queue.length) {
      const nx = this.queue[0], a = f.arms[nx.hand], other = f.arms[1 - nx.hand], ready = nx.t === 'c' ? !f.busy() && d < 1.05 * s : f.K.ph === 'no' && a.ph === 'guard' && (nx.kind !== 'elbow' || d < .62 * s) && (other.ph === 'guard' || other.ph === 'rec' || (other.ph === 'strike' && other.t > .5));
      this.att = (this.att || 0) + dt; if (!ready && this.att > 1.6) { this.queue.shift(); this.att = 0; }
      if (ready) {
        this.att = 0; this.queue.shift(); const wind = this.comboFirst ? p.wind : p.wind * .45; this.comboFirst = false; const mira = miraSu(nx.zone); this.thrown++; this.stam -= nx.t === 'c' ? 11 : 6;
        const fatto = (arm) => { if (!this.active) return; const res = subisci(this.f, arm.aimW, nx.zone, nx.t === 'c' ? .20 : .15, arm.wind && nx.t !== 'c' ? m4pt(f.root.world, arm.wind) : null); if (res === 'hit') this.landed++; if (this.o.onIncoming) this.o.onIncoming(res, nx, arm); };
        if (nx.t === 'c') f.throwKick(nx.hand, nx.kind, mira, { wind: Math.max(.17, wind * 1.15), strike: p.strike * 1.15, rec: p.rec * 1.25, glow: p.glow, track: p.track }, fatto); else f.throwPunch(nx.hand, nx.kind, mira, { wind, strike: p.strike, rec: p.rec, glow: p.glow, track: p.track }, fatto);
      }
    }
  }
  takeHit(zone, power, kind, at) {
    const f = this.f, dir = vnorm(vsub(f.pos, [P.head[0], 0, P.head[2]])), k = clamp(power / 5, .3, 1.5); let dmg = clamp((power - 1) * 3 + 3, 2, 14) * (zone === 'head' ? 1.2 : zone === 'low' ? .75 : .9) * (DK[kind] || 1); if (this.o.damageMul) dmg *= this.o.damageMul;
    if (zone === 'head') { f.headVel[0] += -7 * k * (kind === 'upper' ? 1.4 : 1); f.headVel[1] += (kind === 'hook' || kind === 'circolare' || kind === 'gomito' ? 7 : 1.5) * k * (at && vdot(vsub(at, f.pos), [dir[2], 0, -dir[0]]) > 0 ? -1 : 1); f.spinta(dir, 2.4 * k); } else if (zone === 'low') { this.gamba = Math.min(1, this.gamba + .5); f.spinta(dir, 1.2 * k); f.crouch += .08; } else { f.spinta(dir, -5 * k); f.crouch = Math.min(.2, f.crouch + .06 * k); } f.pos = vadd(f.pos, vmul(dir, .05 * k));
    this.rDmgTaken += dmg; this.ultimo = [dir, k, zone]; if (this.o.noDamage) { if (power > 5.5 && Math.random() < .4) this.toStagger(.5); return dmg; } this.hp -= dmg; if (this.hp <= 0) { this.knockdown(); return dmg; } if ((dmg > 12 && Math.random() < .45) || (zone === 'head' && kind === 'upper' && dmg > 9)) this.toStagger(.65); if (Math.random() < .25) this.retreat = .8; return dmg;
  }
  toStagger(t) { if (!this.active) return; this.state = 'stagger'; this.stagger = t; this.queue = []; for (const a of this.f.arms) if (a.ph === 'wind') { a.ph = 'rec'; a.t = 0; a.recFrom = a.cur.slice(); a.glow = 0; } if (this.f.K.ph === 'wind') { this.f.K.ph = 'rec'; this.f.K.t = .4; } }
  knockdown(v, giro) {
    this.kd++; this.state = 'down'; this.count = 0; this.cntT = 1.4; this.queue = []; const p = this.p, u = this.ultimo || [[0, 0, -1], 1, 'head']; this.willUp = this.kd < 3 && Math.random() < p.up - (this.kd - 1) * .2; this.upAt = Math.round(rnd(4, 8));
    const lat = rnd(-.7, .7); this.f.cade(v || vadd(vmul(u[0], (u[2] === 'low' ? .5 : 1.2) * u[1] + .3), [u[0][2] * lat, 0, -u[0][0] * lat]), giro || (u[2] === 'low' ? [rnd(-1, 1), 0, rnd(-1, 1)] : 0)); this.f.limp = 1; AU.cheer(1.3); AU.crowd(1); VOICE.say(this.o.noConta ? 'A terra!' : 'Atterrato!', true); if (this.o.onKnockdown) this.o.onKnockdown(this);
  }
  updateDown(dt) {
    const f = this.f; f.highGuard = 0; f.roll *= .9; if (this.state === 'ko') return; this.cntT -= dt;
    if (this.cntT <= 0) {
      this.count++; this.cntT = 1; if (!this.o.noConta) { VOICE.say(NUM_WORD[this.count] || String(this.count), true, 1); AU.beep(500, .08, .15); }
      if (this.o.noConta ? this.count >= (this.o.terra || 3) : this.willUp && this.count >= this.upAt) { this.state = 'getup'; if (this.hp <= 0) this.hp = this.maxHp * Math.max(.2, .5 - .12 * this.kd); f.limp = 0; f.alzati(); if (!this.o.noConta) VOICE.say('Si rialza!'); AU.crowd(.5); }
      else if (this.count >= 10) { this.state = 'ko'; if (this.o.onKO) this.o.onKO(this); }
    }
  }
}
function miraSu(z) { return z === 'head' ? () => vadd(P.head, [rnd(-.03, .03), -.03, 0]) : z === 'low' ? () => [P.head[0], .48 * fscale(), P.head[2]] : () => vadd(P.head, [0, -.48 * fscale(), 0]); }
/* esito di un colpo contro il giocatore: 'hit' | 'block' | 'dodge' */
function subisci(f, aim, zone, rb = .15, da = null) {
  const cen = zone === 'head' ? P.head : zone === 'low' ? [P.head[0], aim[1], P.head[2]] : vadd(P.head, [0, -.48 * fscale(), 0]); if (vdist(cen, aim) > (zone === 'head' ? .21 : zone === 'low' ? .24 : .30)) return 'dodge';
  const from = da || [f.pos[0], aim[1], f.pos[2]], ap = vnorm(vsub(aim, from)), front = vsub(aim, vmul(ap, .13));
  for (const h of P.hands) if (h.active) { if (vdist(h.center, front) < rb + .03 || vdist(h.center, aim) < rb || segSphere(from, aim, h.center, rb * .72)) return 'block'; if (h.gomito && zone !== 'head' && (vdist(h.gomito, front) < rb || segSphere(h.gomito, h.center, front, rb * .6))) return 'block'; if (zone === 'low' && h.center[1] < aim[1] + .42 && Math.hypot(h.center[0] - aim[0], h.center[2] - aim[2]) < .45) return 'block'; }
  if (IO.K && zone === 'low' && IO.K.D.cam) return 'block'; return 'hit';
}
/* colpi delle mani del giocatore contro un avversario */
function playerVsFighter(ai, onHit, mul = .9, anche = false) {
  const f = ai.f, s = f.s; if (!ai.active && !anche) return; const minS = DP[ST.diff].minSpd * mul, D = Dn(), head = f.headWorld(), chest = f.chestWorld(), belly = f.bellyWorld(), g0 = f.gloveWorld(0), g1 = f.gloveWorld(1);
  for (const h of P.hands) {
    if (!h.active || h.cool > 0 || h.speed < minS || h.tiene) continue; if (h.inBody) { if (vdist(h.pos, head) > .3 * s && vdist(h.pos, chest) > .36 * s) h.inBody = false; else continue; }
    const a = h.prev, b = vadd(h.pos, vmul(vnorm(h.vel), .03)); let zone = null; if (segSphere(a, b, head, .14 * s) || segSphere(h.center, b, head, .13 * s)) zone = 'head'; else if (segSphere(a, b, chest, .20 * s) || segSphere(a, b, belly, .19 * s)) zone = 'body';
    let k = classify(h); const el = h.gomito, corto = D.gomiti && el && vdist(h.center, P.head) < .44; if (!zone && corto && (segSphere(el, h.center, head, .15 * s))) zone = 'head'; if (corto && zone && k !== 'straight') k = 'gomito';
    const bg = f.aTerra ? null : [g0, g1].find(g => segSphere(a, b, g, .08 * s)); if (bg && (!zone || vdist(a, bg) < vdist(a, zone === 'head' ? head : chest) - .04)) { h.cool = .3; h.inBody = true; onHit('block', h.speed, k, bg, h, bg === g0 ? 0 : 1); continue; }
    if (zone) { h.cool = .25; h.inBody = true; onHit(zone, h.speed, k, b, h); }
  }
}

/* ---------------- Prese: afferrare, sbilanciare, proiettare ---------------- */
class Prese {
  constructor(f, o = {}) { this.f = f; this.o = o; this.m = [null, null]; this.sq = 0; this.dir = [0, 0, 1]; this.att = 0; f.extra = (O, dt) => this.piega(O, dt); this.tira = [0, 0, 0]; this.pr = [false, false]; }
  punti() {
    const f = this.f, ch = f.chest.world, L = [['polso', 0, f.polso(0), 7], ['polso', 1, f.polso(1), 8]]; if (this.o.soloPolsi) return L; const g = f.corpo.gom || []; if (g[0]) L.push(['manica', 0, g[0], 5], ['manica', 1, g[1], 6]);
    L.push(['bavero', 0, m4pt(ch, [.09, .17, .12]), 2], ['bavero', 1, m4pt(ch, [-.09, .17, .12]), 3], ['collo', 0, m4pt(ch, [0, .33, -.02]), 4], ['fianco', 0, m4pt(ch, [.15, -.2, .04]), 0], ['fianco', 1, m4pt(ch, [-.15, -.2, .04]), 1]); return L;
  }
  get n() { return (this.m[0] ? 1 : 0) + (this.m[1] ? 1 : 0); }
  molla(i) { const t = this.m[i]; if (!t) return; this.m[i] = null; P.hands[i].tiene = false; if (t.id === 'polso') { const a = this.f.arms[t.k]; if (a.ph === 'hold') a.ph = 'guard'; } }
  mollaTutto() { this.molla(0); this.molla(1); this.sq = 0; this.tira = [0, 0, 0]; }
  update(dt) {
    const f = this.f; if (f.aTerra) { return; } let td = [0, 0, 0], n = 0;
    for (let i = 0; i < 2; i++) {
      const h = P.hands[i], p = h.active && presaPremuta(i); if (p && !this.pr[i] && !this.m[i]) { let b = null, bd = (this.o.raggio || .19); for (const q of this.punti()) { const d = vdist(h.center, q[2]); if (d < bd && !this.m.some(t => t && t.id === q[0] && t.k === q[1])) { bd = d; b = q; } } if (!b && !IN_XR && DESK.presa) { const q = this.punti(); b = q.find(z => z[0] === (this.o.soloPolsi ? 'polso' : 'bavero') && z[1] === (this.o.soloPolsi && f.arms[1].ph === 'hold' ? 1 : i)) || q[i]; } if (b) { this.m[i] = { id: b[0], k: b[1], rag: b[3], off: vsub(b[2], h.center), da: h.center.slice(), loc: f.toLocal(b[2]), t: 0 }; h.tiene = true; buzz(i, .7, 60); AU.block(); if (this.o.onPresa) this.o.onPresa(i, b[0], b[1]); } }
      if (!p && this.m[i]) this.molla(i); this.pr[i] = p; const t = this.m[i]; if (!t) continue; t.t += dt; const tg = vadd(h.center, t.off); if (t.id === 'polso') { const a = f.arms[t.k]; a.ph = 'hold'; a.hold = vadd(tg, vmul(vsub(f.pMano[t.k], f.polso(t.k)), 1)); a.holdSpeed = 22; a.pal = [t.k ? 1 : -1, -.3, .2]; }
      const na = m4pt(f.root.world, t.loc), dd = vsub(tg, na); td = vadd(td, dd); n++; if (vdist(h.center, t.id === 'polso' ? f.polso(t.k) : na) > .75) this.molla(i);
    }
    this.vis = n ? vmul(td, 1 / n) : [0, 0, 0]; const l = Math.hypot(this.vis[0], this.vis[2]); this.tira = vlerp(this.tira, n ? vmul(this.vis, Math.min(1, .42 / (l || 1))) : [0, 0, 0], Math.min(1, dt * 11)); const sq = clamp(Math.hypot(...this.tira) / .26, 0, 1.4) * (n === 2 || this.o.una ? 1 : .55); this.sq = lerp(this.sq, sq, Math.min(1, dt * 9)); if (l > .03) this.dir = vnorm([this.tira[0], 0, this.tira[2]]);
    if (n && l > .12) { const v = vmul(this.dir, (l - .10) * 1.6 * dt); f.pos = vadd(f.pos, v); for (const t of this.m) if (t) t.loc = vadd(t.loc, [0, 0, 0]); clampRing(f.pos); }
    if (n >= (this.o.una ? 1 : 2)) { // scatto delle mani = proiezione
      let v = [0, 0, 0], c = 0; for (let i = 0; i < 2; i++) if (this.m[i]) { v = vadd(v, P.hands[i].vel); c++; } v = vmul(v, 1 / c); this.vm = vlerp(this.vm || v, v, Math.min(1, dt * 20)); const sp = vlen(this.vm), so = this.o.soglia || .8, sv = this.o.veloce || 1.25; if (this.sq > so && sp > sv && (vdot(vnorm([this.vm[0], 0, this.vm[2]]), this.dir) > .1 || this.vm[1] < -.8)) return this.lancia(this.vm);
    } else this.vm = null; return null;
  }
  piega(O, dt) { const t = this.tira, l = Math.hypot(t[0], t[2]); if (l < .005 || this.f.aTerra) return; const d = [t[0] / l, 0, t[2] / l], a = clamp(l * 1.35, 0, .55), q = qaxis(vcross([0, 1, 0], d), a), q2 = qaxis(vcross([0, 1, 0], d), a * .4); O.chQ = qmul(q, O.chQ); O.pelQ = qmul(q2, O.pelQ); O.pelP = vadd(O.pelP, [t[0] * .30, -l * .12, t[2] * .30]); O.hdQ = qmul(q2, O.hdQ); }
  lancia(v) {
    const f = this.f, h = [v[0], 0, v[2]]; let d = vlen(h) > .35 ? vnorm(h) : this.dir; const via = vdot(d, vnorm([f.pos[0] - P.head[0], 0, f.pos[2] - P.head[2]])), sp = clamp(vlen(v), .8, 3.5), giu = v[1] < -.6; const r = f.cade(vadd(vmul(d, .55 + sp * .28), [0, via > .45 ? .35 : 1.15, 0]), vmul(vcross([0, 1, 0], d), via > .45 ? 2.4 : 4.6 + sp * .5)); f.limp = 1; f.fall = 1;
    for (let i = 0; i < 2; i++) { const t = this.m[i]; if (t) { const H = P.hands[i], off = vmul(t.off, .6), k = t.rag; r.pin[k] = () => vadd(H.center, off); setTimeout(() => { if (f.rag === r) delete r.pin[k]; }, 420); } P.hands[i].tiene = false; } this.m = [null, null]; this.sq = 0; this.tira = [0, 0, 0]; AU.whoosh(); buzz(0, .9, 120); buzz(1, .9, 120);
    const dr = vdot(d, P.right), av = vdot(d, vnorm([P.fwd[0], 0, P.fwd[2]])), tipo = av > .55 ? 'indietro' : av < -.45 ? 'avanti' : dr > 0 ? 'destra' : 'sinistra'; const ev = { tipo, v: sp, giu, d }; this.ultima = ev; if (this.o.onLancio) this.o.onLancio(ev); return ev;
  }
  static esito(f) { if (!f.rag) return 'waza'; const p = f.rag.p, x = vnorm(vsub(p[2], p[3])), up = vnorm(vsub(vlerp(p[2], p[3], .5), vlerp(p[0], p[1], .5))), fr = vcross(x, up); return fr[1] > .35 ? 'ippon' : fr[1] > -.45 ? 'waza' : 'yuko'; }
}
const NOMI_JUDO = { indietro: 'O SOTO GARI', avanti: 'SEOI NAGE', destra: 'O GOSHI', sinistra: 'TAI OTOSHI' }, NOMI_AIKI = { indietro: 'IRIMI NAGE', avanti: 'SHIHO NAGE', destra: 'KOTE GAESHI', sinistra: 'KAITEN NAGE' };
let FRECCIA = null;
function freccia(on, pos, dir, col) { // freccia luminosa: dove muovere le mani
  if (!FRECCIA) { const c = cnv(256, 128), x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(10, 44); x.lineTo(150, 44); x.lineTo(150, 8); x.lineTo(248, 64); x.lineTo(150, 120); x.lineTo(150, 84); x.lineTo(10, 84); x.fill(); FRECCIA = new Node(MESH.plane, mat({ unlit: true, transparent: true, tex: mkTex(c), doubleSide: true, depthTest: false, depthWrite: false })); FRECCIA.order = 8; SCENE.add(FRECCIA); }
  FRECCIA.visible = !!on; if (!on) return; const d = vnorm(dir), v = vnorm(vsub(P.head, pos)); let y = vcross(v, d); y = vlen(y) < .1 ? [0, 1, 0] : vnorm(y); const z = vnorm(vcross(d, y)); FRECCIA.q = qmat(d, y, z); const k = 1 + .12 * Math.sin(T * 9); FRECCIA.pos = vadd(pos, vmul(d, .04 * Math.sin(T * 9))); FRECCIA.s = [.34 * k, .17 * k, 1]; FRECCIA.mat.color = col || [.4, 2.4, .9];
}
