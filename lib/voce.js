/* G77 Voce - by Simone Gamba
   Il browser del Meta Quest non ha voci di sintesi: qui le frasi sono già registrate (voce/<cartella>/<codice>.mp3).
   G77Voce.crea("sara") -> { c'è(testo), parla(testo,{vol,vel}) , ferma(), pausa(), riprendi() } */
(() => {
  const S = document.currentScript && document.currentScript.src, base = S ? S.replace(/voce\.js.*$/, "voce/") : "../lib/voce/";
  const cod = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return "p" + (h >>> 0).toString(36) };
  const MUTO = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
  let el = null, sbloccato = false;
  const elem = () => { if (!el) { el = new Audio(); el.preload = "auto"; el.preservesPitch = true; el.setAttribute("playsinline", "") } return el };
  // il primo tocco (anche il grilletto nel visore) dà il permesso di suonare
  const sblocca = () => { if (sbloccato || fine) return; const a = elem(); if (!a.paused) { sbloccato = true; return } a.src = MUTO; const p = a.play(); if (p) p.then(() => { sbloccato = true }).catch(() => { }) };
  ["pointerdown", "click", "keydown", "touchend"].forEach(t => addEventListener(t, sblocca, { capture: true, passive: true }));
  // motore audio della voce: lo stesso tipo che fa suonare le musiche, il più affidabile dentro il visore
  let cx = null; const motore = () => { try { if (!cx || cx.state === "closed") cx = new (window.AudioContext || window.webkitAudioContext)(); if (cx.state !== "running" && !V.inPausa) cx.resume().catch(() => { }) } catch (e) { cx = null } return cx };
  ["pointerdown", "click", "keydown", "touchend"].forEach(t => addEventListener(t, () => { if (!V.inPausa) motore() }, { capture: true, passive: true }));
  const pronto = async () => { const c = motore(); if (!c) return null; for (let i = 0; i < 12 && c.state !== "running"; i++) await new Promise(r => setTimeout(r, 80)); return c.state === "running" ? c : null };
  let idx = null; const indice = () => idx || (idx = fetch(base + "indice.json").then(r => { if (!r.ok) throw r.status; return r.json() }).then(j => { const o = {}; for (const k in j) o[k] = new Set(j[k].split(" ")); return o }).catch(() => { idx = null; return {} }));
  indice(); let turno = 0, fine = null; const cache = new Map(); let AC = null;
  const V = {
    cod, base, indice, sblocca, async ha(d, t) { const i = await indice(); return !!(i[d] && i[d].has(cod(t))) },
    url: (d, t) => base + d + "/" + cod(t) + ".mp3",
    /* dice una o più frasi; risponde true se le ha dette, false se manca la registrazione o l'audio è bloccato */
    async parla(d, testi, o = {}) {
      const n = ++turno; V.stop_(); testi = [].concat(testi); for (const t of testi) if (!await V.ha(d, t)) return false; if (n !== turno) return true;
      for (const t of testi) { if (n !== turno) return true;
        if (Math.abs((o.vel || 1) - 1) < .02) { const c = await pronto(); if (n !== turno) return true;
          if (c) try { const b = await c.decodeAudioData(await (await fetch(V.url(d, t))).arrayBuffer()); if (n !== turno) return true;
            const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; V.vol_ = o.vol ?? 1; V.g = g; g.gain.value = V.vol_ * 1.5; s.connect(g).connect(c.destination); V.come = "motore"; if (o.prima) o.prima(t);
            await new Promise(res => { const f = () => { if (fine !== f) return; fine = null; try { s.stop() } catch (e) { } res() }; fine = f; s.onended = f; s.start() }); continue } catch (e) { console.warn("voce", e) } }
        const a = elem(); V.come = "elemento"; V.vol_ = o.vol ?? 1; a.src = V.url(d, t); a.volume = Math.max(0, Math.min(1, V.vol_)); a.playbackRate = a.defaultPlaybackRate = o.vel || 1; if (o.prima) o.prima(t);
        const ok = await new Promise(res => { let fatto = false; const f = v => { if (fatto) return; fatto = true; a.onended = a.onerror = null; clearInterval(tm); if (fine === f) fine = null; res(v) }; fine = f; let fermo = 0, ult = -1; a.onended = () => f(true); a.onerror = () => f(false);
          const tm = setInterval(() => { if (V.inPausa) return; if (a.currentTime === ult) { if (++fermo > 16) f(ult > 0) } else { fermo = 0; ult = a.currentTime } }, 500); a.play().then(() => { sbloccato = true }).catch(() => f(false)) });
        if (!ok && n === turno) return false; }
      return true;
    },
    stop_() { if (el && !el.paused) el.pause(); if (V.inPausa && cx) cx.resume().catch(() => { }); V.inPausa = false; if (fine) fine(true) },
    ferma() { turno++; V.stop_() }, pausa() { V.inPausa = true; if (cx) cx.suspend(); if (el) el.pause() }, riprendi() { V.inPausa = false; if (cx) cx.resume().catch(() => { }); if (el && fine && V.come === "elemento") el.play().catch(() => { }) },
    volume(v) { V.vol_ = v; if (V.g) V.g.gain.value = v * 1.5; if (el) el.volume = Math.max(0, Math.min(1, v)) },
    /* frasi brevi e immediate (boxe): suonano dal motore audio senza attesa */
    async carica(ctx, d, testi) { AC = ctx; const i = await indice(), T = testi && new Set(testi.map(cod)); await Promise.all([...(i[d] || [])].filter(k => !T || T.has(k)).map(async k => { if (cache.has(k)) return; try { const r = await fetch(base + d + "/" + k + ".mp3"); cache.set(k, await ctx.decodeAudioData(await r.arrayBuffer())) } catch (e) { } })) },
    scarta(testi) { testi.forEach(t => cache.delete(cod(t))) },
    subito(testi, o = {}) { if (!AC) return false; const b = testi.map(t => cache.get(cod(t))); if (b.some(x => !x)) return false; if (V.att) V.att.forEach(s => { try { s.stop() } catch (e) { } }); let t = AC.currentTime + .01; V.att = b.map(x => { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = x; s.playbackRate.value = o.vel || 1; g.gain.value = o.vol ?? 1.4; s.connect(g).connect(o.uscita || AC.destination); s.start(t); t += x.duration / (o.vel || 1) - .06; return s }); V.finoA = t; return true },
    get parlando() { return AC ? AC.currentTime < (V.finoA || 0) : false }
  };
  window.G77Voce = V;
})();
