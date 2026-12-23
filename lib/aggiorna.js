/* G77 - se la pagina è rimasta aperta e online c'è una versione nuova, si ricarica da sola (mai durante la VR). by Simone Gamba */
(() => { const s = document.currentScript.src, u = s.replace(/lib\/aggiorna\.js.*$/, "versione.json"); let mia = null, vr = 0; const x = navigator.xr;
  if (x && x.requestSession) { const R = x.requestSession.bind(x), f = async (...a) => { const q = await R(...a); vr++; q.addEventListener("end", () => { vr-- }); return q }; try { x.requestSession = f } catch (e) { } if (x.requestSession !== f) try { Object.defineProperty(x, "requestSession", { value: f, configurable: true }) } catch (e) { } }
  const g = async () => { try { const v = (await (await fetch(u, { cache: "no-store" })).json()).v; if (!mia) mia = v; else if (v !== mia && !vr && !document.querySelector("#player.on,#busy.show")) location.reload() } catch (e) { } };
  g(); document.addEventListener("visibilitychange", () => { if (!document.hidden) g() }); setInterval(g, 300000) })();
