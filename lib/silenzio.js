/* G77 - quando esci dalla VR, chiudi la pagina o passi a un'altra app si ferma tutto: musica, suoni e voce. by Simone Gamba
   Va caricato prima degli altri script. Riparte da solo quando rientri in VR o tocchi la pagina. */
(()=>{if(window.G77Silenzio)return;const cx=new Set(),el=new Set(),fermi=new Set();let zitto=false,xs=null;
const P=HTMLMediaElement.prototype,play=P.play,pausa=P.pause;
for(const n of["AudioContext","webkitAudioContext"]){const O=window[n];if(!O||O.g77)continue;const C=class extends O{constructor(...a){super(...a);cx.add(this);if(zitto)super.suspend().catch(()=>{})}resume(){return zitto?Promise.resolve():super.resume()}};C.g77=true;try{window[n]=C}catch(e){}}
P.play=function(...a){el.add(this);if(zitto){fermi.add(this);return Promise.resolve()}return play.apply(this,a)};
P.pause=function(){fermi.delete(this);return pausa.call(this)};
const taci=()=>{if(!zitto){zitto=true;for(const e of el)if(!e.paused){fermi.add(e);pausa.call(e)}else if(e.ended||!e.src)el.delete(e)}for(const c of cx)if(c.state==="running")c.suspend().catch(()=>{});try{speechSynthesis.cancel()}catch(e){}};
const parla=()=>{if(!zitto||document.hidden&&!xs)return;zitto=false;for(const c of cx)if(c.state!=="closed"&&c.state!=="running")c.resume().catch(()=>{});for(const e of fermi)if(e.src)play.call(e).catch(()=>{});fermi.clear()};
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(!xs||xs.visibilityState==="hidden")taci()}else if(!uscito)parla()});
let uscito=false;for(const n of["pagehide","freeze"])addEventListener(n,taci,true);document.addEventListener("freeze",taci);
addEventListener("pageshow",()=>{if(!uscito)parla()});
/* un tocco sulla pagina vuol dire che la stai usando di nuovo */for(const n of["pointerdown","keydown","touchend"])addEventListener(n,()=>{uscito=false;parla()},true);
if(navigator.xr&&navigator.xr.requestSession){const X=navigator.xr,r=X.requestSession.bind(X);const nuovo=(m,o)=>r(m,o).then(s=>{if(m==="inline")return s;xs=s;uscito=false;parla();s.addEventListener("visibilitychange",()=>{s.visibilityState==="hidden"?taci():parla()});s.addEventListener("end",()=>{if(xs===s){xs=null;uscito=true;taci()}});return s});try{X.requestSession=nuovo}catch(e){try{Object.defineProperty(X,"requestSession",{value:nuovo,configurable:true})}catch(q){}}}
window.G77Silenzio={taci,parla,get zitto(){return zitto}}})();
