/* G77 Foto 360 - by Simone Gamba
   Ogni foto diventa un luogo intorno a te. La foto originale non viene toccata: il rilievo sposta solo la distanza, mai i colori. */
import * as THREE from "../lib/three.js";
import {abbina} from "./abbina.js";
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!/classica=1/.test(location.search)){location.replace("/foto360/visore/");await new Promise(()=>{})}
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),LOCALE=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),PC=LOCALE?location.origin+"/":"http://127.0.0.1:8777/";
const store={get(k,d){try{const v=localStorage.getItem("g77foto."+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("g77foto."+k,JSON.stringify(v))}catch(e){}}};
const dorme=ms=>new Promise(r=>setTimeout(r,ms)),toBlob=(c,q)=>new Promise(r=>c.toBlob(r,"image/jpeg",q));

/* ---------------- archivio sul dispositivo ---------------- */
let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open("g77-foto360",1);r.onupgradeneeded=()=>r.result.createObjectStore("foto",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
const fai=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction("foto",m),q=f(t.objectStore("foto"));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error("memoria piena"))})};
const F=new Map();/* id -> foto */let G=[];/* gruppi {titolo,versioni} */

/* ---------------- lettura di una foto ---------------- */
async function leggi(blob,name,src){
 const b=await createImageBitmap(blob),w=b.width,h=b.height;
 const k=Math.min(1,420/Math.max(w,h*1.4)),t=document.createElement("canvas");t.width=Math.max(1,w*k|0);t.height=Math.max(1,h*k|0);const tg=t.getContext("2d");tg.imageSmoothingQuality="high";tg.fillStyle="#fff";tg.fillRect(0,0,t.width,t.height);tg.drawImage(b,0,0,t.width,t.height);
 const N=24,c=document.createElement("canvas");c.width=c.height=N;const g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(t,0,0,N,N);const p=g.getImageData(0,0,N,N).data,sig=new Float32Array(N*N);let ma=0,mb=0;const A=[];
 for(let i=0;i<N*N;i++){const r=p[i*4],v=p[i*4+1],z=p[i*4+2];sig[i]=.3*r+.59*v+.11*z;A.push([r-v,z-v]);ma+=r-v;mb+=z-v}ma/=N*N;mb/=N*N;/* seppia = una tinta sola: non e' colore */let sat=0;for(const[a,q]of A)sat+=Math.hypot(a-ma,q-mb);sat/=N*N;
 const margine=trovaMargine(t);b.close();
 let pano=false;if(w/h>1.9&&w/h<2.1){const testa=await blob.slice(0,262144).text();pano=/GPano:ProjectionType|equirectangular/i.test(testa)||w>=3000}
 return{id:name+"|"+blob.size,name,size:blob.size,w,h,blob,thumb:await toBlob(t,.86),sig,sat,margine,pano,src}}
/* bordo di carta bianca della stampa: solo se c'e' su tutti e quattro i lati */
function trovaMargine(t){const W=t.width,H=t.height,d=t.getContext("2d",{willReadFrequently:true}).getImageData(0,0,W,H).data;
 const chiaro=(x,y)=>{const i=(y*W+x)*4;return d[i]>222&&d[i+1]>218&&d[i+2]>205};
 const riga=(y,a,b)=>{let n=0;for(let x=a;x<b;x++)n+=chiaro(x,y);return n/(b-a)},col=(x,a,b)=>{let n=0;for(let y=a;y<b;y++)n+=chiaro(x,y);return n/(b-a)};
 let l=0,r=W,u=0,o=H;const y1=H*.06|0,y2=H*.75|0;while(l<W*.2&&col(l,y1,y2)>.9)l++;while(r>W*.8&&col(r-1,y1,y2)>.9)r--;if(l<2||r>W-2)return null;
 while(u<H*.2&&riga(u,l+2,r-2)>.88)u++;while(o>H*.8&&riga(o-1,l+2,r-2)>.72)o--;
 /* sotto puo' esserci una didascalia stampata: si sale fino alla striscia bianca che la separa dalla foto */
 const sc=y=>{let n=0;for(let x=l+2;x<r-2;x++){const i=(y*W+x)*4;n+=d[i]>165}return n/(r-l-4)};let y=o,no=0,sep=o;while(y>H*.6&&no<4){y--;if(sc(y)<.55)no++;else{no=0;if(riga(y,l+2,r-2)>.9)sep=y}}if(sep<o)o=sep;
 if(u<2||o>H-2||l>=W*.19||r<=W*.81||u>=H*.19)return null;
 /* stampe un po' storte: ancora un filo piu' dentro */
 for(let k=0;k<W*.02&&col(l,y1,y2)>.12;k++)l++;for(let k=0;k<W*.02&&col(r-1,y1,y2)>.12;k++)r--;for(let k=0;k<H*.02&&riga(u,l+2,r-2)>.12;k++)u++;for(let k=0;k<H*.02&&riga(o-1,l+2,r-2)>.12;k++)o--;
 return[(l+1.5)/W,(u+1.5)/H,(r-1.5)/W,(o-1.5)/H]}

/* ---------------- profondita' (in un altro processo, la pagina resta fluida) ---------------- */
let lav=null;const attese=new Map();
const profScena=f=>f.profS?Promise.resolve(f.profS):calcola(f,'S|'+f.id,f.scena,'profS'),prof=f=>f.prof?Promise.resolve(f.prof):calcola(f,f.id,f.blob,'prof');
const calcola=(f,id,blob,campo)=>{if(attese.has(id))return attese.get(id).p;
 if(!lav){lav=new Worker("profondita.js");lav.onmessage=e=>{const{id,prof,errore}=e.data,a=attese.get(id);attese.delete(id);if(!a)return;if(prof){if(F.has(a.f.id)){a.f[a.campo]=prof;const f=a.f;fai("readwrite",s=>s.put(f)).catch(()=>{})}a.ok(prof)}else{console.warn("profondita",errore);a.ok(null)}};lav.onerror=e=>{console.warn("profondita",e.message);for(const a of attese.values())a.ok(null);attese.clear();lav=null}}
 const a={f,campo};a.p=new Promise(r=>a.ok=r);attese.set(id,a);lav.postMessage({id,blob});return a.p};
let inFondo=false;async function calcolaTutte(){if(inFondo)return;inFondo=true;let n=0;try{for(const f of[...F.values()]){n++;if(f.prof||f.pano||!F.has(f.id))continue;while(S.carico)await dorme(120);const m=[...F.values()].filter(x=>!x.prof&&!x.pano).length;if(!S.vista&&!busyImp)busy(`Preparo la profondità: ne mancano ${m}`,1-m/F.size);if(!await prof(f)&&!f.prof)break}}finally{inFondo=false;if(!busyImp)busy()}}

/* ---------------- pagina ---------------- */
let busyImp=false;function busy(t,f){const b=$("#busy");b.classList.toggle("show",!!t);if(t){b.firstChild.textContent=t;$("#busy u i").style.width=Math.round((f||0)*100)+"%"}}
const urlT=new Map(),miniatura=f=>{if(!urlT.has(f.id))urlT.set(f.id,URL.createObjectURL(f.thumb));return urlT.get(f.id)};
function rifai(){G=abbina([...F.values()]);const q=$("#cerca").value.trim().toLowerCase(),g=$("#g");g.textContent="";
 G.forEach((x,i)=>{if(q&&!x.titolo.toLowerCase().includes(q))return;const c=document.createElement("button");c.className="c";const im=document.createElement("i");im.style.backgroundImage=`url("${miniatura(x.versioni[0])}")`;const b=document.createElement("b");b.textContent=x.titolo;c.append(im,b);if(x.versioni.length>1){const e=document.createElement("em");e.textContent="+ colori";c.append(e)}c.onclick=()=>apri(i);g.append(c)});
 const v=!G.length;$("#vuoto").hidden=!v;$("#cerca").hidden=G.length<9;$("#svuota").hidden=v;$("#pc").hidden=$("#agg").hidden=v;$("#vr").hidden=!(vrOk&&!v);galleria.vecchia=true}
$("#cerca").oninput=rifai;
async function aggiungi(lista,src,leggiBlob){if(busyImp)return;busyImp=true;let n=0,nuove=0,ko=0;if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
 try{for(const x of lista){n++;busy(`Carico le foto: ${n} di ${lista.length}`,n/lista.length);if(F.has(x.name+"|"+x.size))continue;
  try{const f=await leggi(await leggiBlob(x),x.name,src);await fai("readwrite",s=>s.put(f));F.set(f.id,f);nuove++;if(nuove%12===0)rifai()}catch(e){console.warn(x.name,e);ko++;if(/quota|piena/i.test(e.name+e.message)){busy("Memoria del dispositivo piena: alcune foto non sono state caricate",1);await dorme(4000);break}}}}
 finally{busyImp=false;rifai();if(ko){busy(`${nuove} foto caricate, ${ko} non leggibili`,1);await dorme(3500)}busy();calcolaTutte()}return nuove}
const daFile=l=>aggiungi([...l].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|bmp|gif|avif)$/i.test(f.name)),"file",async f=>f);
async function daPC(zitto){let j;try{const o={cache:"no-store"};if(!LOCALE&&"LocalNetworkAccessPermission"in window)o.targetAddressSpace="loopback";const r=await fetch(PC+"lista.json",o);if(!r.ok)throw 0;j=await r.json()}catch(e){
   if(!zitto){busy('Sul PC apri "G77 Foto 360" e premi "Metti le foto nel visore" (con il cavo USB)',0);await dorme(6000);busy()}return false}
 await aggiungi(j.foto.map(f=>({name:f.n,size:f.s,i:f.i})),"pc",async x=>{const r=await fetch(PC+"foto/"+x.i,{cache:"no-store"});if(!r.ok)throw new Error("foto "+r.status);return r.blob()});
 /* le foto tolte dalla cartella del PC spariscono anche da qui */const vive=new Set(j.foto.map(f=>f.n+"|"+f.s));let tolte=0;if(j.foto.length)for(const f of[...F.values()])if(f.src==="pc"&&!vive.has(f.id)){F.delete(f.id);await fai("readwrite",s=>s.delete(f.id));tolte++}if(tolte)rifai();
 fetch(PC+"fatto?n="+F.size,{cache:"no-store"}).catch(()=>{});migliorate(j);return true}
/* foto migliorate dal programma sul PC: arrivano man mano che sono pronte; l'originale resta sempre a parte */
let mig=false;async function migliorate(j){if(mig)return;mig=true;let vuoti=0;try{while(vuoti<60){const per=new Map(j.foto.map(f=>[f.n+"|"+f.s,f]));const da=[...F.values()].filter(f=>{const p=per.get(f.id);return p&&(p.m&&f.migK!==p.m||p.p&&f.scenaK!==p.p+"-"+(p.w||0))});
   for(const f of da){const p=per.get(f.id);try{let nuovo=false;if(p.m&&f.migK!==p.m){const r=await fetch(PC+"migliorata/"+p.m,{cache:"no-store"});if(r.ok){f.mig=await r.blob();f.migK=p.m;nuovo=true}}
     const sk=p.p+"-"+(p.w||0);if(p.p&&f.scenaK!==sk){const r=await fetch(PC+"scena/"+p.p,{cache:"no-store"});if(r.ok){f.scena=await r.blob();f.scenaR=p.r;f.scenaK=sk;f.profS=null;nuovo=true}}if(!nuovo)continue;await fai("readwrite",s=>s.put(f));const n=[...F.values()].filter(x=>x.scena).length;if(!busyImp&&!S.vista)busy(`Scenari ricostruiti: ${n} di ${F.size}`,n/F.size);if(cur&&cur.f===f&&(S.vista||R.xr.isPresenting)&&S.modo==="foto"&&!S.carico)mostra(false);if(!f.pano&&cur&&cur.f===f)barra()}catch(e){console.warn("migliorata",f.name,e)}}
   if(da.length)fetch(PC+"fatto?n="+F.size,{cache:"no-store"}).catch(()=>{});
   if([...per.values()].every(p=>p.m&&p.p))break;vuoti=j.lavora||da.length?0:vuoti+1;await dorme(6000);j=await(await fetch(PC+"lista.json",{cache:"no-store"})).json()}}catch(e){}finally{mig=false;if(!busyImp&&!inFondo)busy()}}
$("#agg").onclick=$("#agg2").onclick=()=>$("#file").click();$("#file").onchange=e=>{daFile(e.target.files);e.target.value=""};$("#pc").onclick=$("#pc2").onclick=()=>daPC();
$("#usb").onclick=()=>{location.href=PC+"foto360/?pc=1&vr=1"};$("#svuota").onclick=async()=>{if(!confirm("Tolgo tutte le foto dall'app? Gli originali sul PC restano dove sono."))return;await fai("readwrite",s=>s.clear());F.clear();rifai()};
let tr=0;addEventListener("dragenter",e=>{e.preventDefault();tr++;$("#zona").classList.add("on")});addEventListener("dragleave",()=>{if(--tr<=0){tr=0;$("#zona").classList.remove("on")}});addEventListener("dragover",e=>e.preventDefault());addEventListener("drop",e=>{e.preventDefault();tr=0;$("#zona").classList.remove("on");daFile(e.dataTransfer.files)});

/* ---------------- scena ---------------- */
const S={vista:false,i:0,v:0,colori:store.get("colori",false),qual:store.get("qual",true),gran:store.get("gran",1),ril:store.get("ril",1),intorno:store.get("intorno2",2),pres:false,presT:0,carico:0,menu:false,modo:"foto"};
const cv=$("#cv"),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});R.xr.enabled=true;R.xr.setReferenceSpaceType("local");R.xr.setFramebufferScaleFactor(1.25);R.setClearColor(0);
const scena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.05,200);scena.add(cam);
const A=.7,NX=360,NY=240;
const geo=(()=>{const g=new THREE.BufferGeometry(),p=new Float32Array((NX+1)*(NY+1)*3),ix=new Uint32Array(NX*NY*6);let k=0;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){p[k++]=i/NX*2-1;p[k++]=j/NY*2-1;p[k++]=0}k=0;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;ix[k++]=a;ix[k++]=c;ix[k++]=b;ix[k++]=b;ix[k++]=c;ix[k++]=d}g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(ix,1));return g})();
const vuota=new THREE.DataTexture(new Uint8Array([110]),1,1,THREE.RedFormat);vuota.needsUpdate=true;const nera=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);nera.needsUpdate=true;
const U={foto:{value:nera},poco:{value:nera},tanto:{value:nera},prof:{value:vuota},hw:{value:1},hh:{value:.8},rit:{value:new THREE.Vector4(0,0,1,1)},ril:{value:0},pano:{value:0},luce:{value:0},intorno:{value:2},giri:{value:1},scena:{value:nera},profS:{value:vuota},tw:{value:1},th:{value:1},ris:{value:0},su:{value:new THREE.Color()},giu:{value:new THREE.Color()}};
/* (s,t) della griglia -> direzione: il 70% dei punti sta sulla foto, il resto tutto intorno */
const mat=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,toneMapped:false,vertexShader:`
uniform sampler2D prof,profS;uniform float hw,hh,ril,pano,giri,tw,th,ris;uniform vec4 rit;varying vec2 ang;
const float PI=3.14159265;
vec2 tessera(vec2 a){/* fuori dalla foto il luogo continua specchiato: dal bordo destro, dietro di te, fino al bordo sinistro, senza giunture */
 float x=abs(a.x)<=hw?.5+.5*a.x/hw:1.+(a.x>0.?a.x-hw:a.x+2.*PI-hw)/(2.*PI-2.*hw)*giri;
 float y=abs(a.y)<=hh?.5-.5*tan(a.y)/tan(hh):.5-sign(a.y)*.485;/* sopra e sotto continua il bordo della foto, mai la foto capovolta */return 1.-abs(mod(vec2(x,y),2.)-1.);}
float giro(float s,float h,float m){float a=abs(s);return sign(s)*(a<${A}?a/${A}*h:h+(a-${A})/${(1-A).toFixed(2)}*(m-h));}
float d0(vec2 q){return texture2D(prof,mix(rit.xy,rit.zw,clamp(q,0.,1.))).r;}
float liscia(vec2 q,float r){return(d0(q)*2.+d0(q+vec2(r,0.))+d0(q-vec2(r,0.))+d0(q+vec2(0.,r))+d0(q-vec2(0.,r))+d0(q+r*.7)+d0(q-r*.7)+d0(q+vec2(r,-r)*.7)+d0(q+vec2(-r,r)*.7))/10.;}
void main(){float lon=giro(position.x,hw,PI),lat=giro(position.y,hh,PI*.5);ang=vec2(lon,lat);
 float ex=max(0.,abs(lon)-hw),ey=max(0.,abs(lat)-hh),e=length(vec2(ex,ey));
 vec2 q=tessera(vec2(lon,clamp(lat,-hh,hh)));float d=e<=.0001?d0(q):liscia(q,clamp(.01+ey*.3+ex*.03,0.,.3));
 /* sotto continua il terreno, sopra il cielo */
 d=mix(d,lat<0.?.62:.14,smoothstep(.15,1.,ey));
 float inv=mix(1./3.6,mix(1./34.,1./1.55,d),ril);
 if(ris>.5){/* scenario ricostruito: la foto al centro come la vedeva la macchina fotografica, intorno il luogo completo */
  vec3 v=vec3(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat));float w=1.,df=0.;if(v.z>.02){vec2 m=v.xy/v.z/vec2(tw,th);w=smoothstep(0.,.3,max(abs(m.x),abs(m.y))-1.);df=d0(vec2(.5+.5*m.x,.5-.5*m.y));}
  float dd=mix(df,texture2D(profS,vec2(lon/(2.*PI)+.5,.5-lat/PI)).r,w);inv=mix(1./34.,1./1.55,dd);
  inv=mix(inv,sin(max(0.,-lat))/1.6,w*smoothstep(.45,1.05,-lat));inv=mix(inv,1./34.,w*smoothstep(.75,1.2,lat));inv=mix(1./9.,inv,min(ril,1.));}if(pano>.5)inv=1./25.;
 float r=1./max(inv,.02);vec3 p=vec3(sin(lon)*cos(lat),sin(lat),-cos(lon)*cos(lat))*r;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`
uniform sampler2D foto,poco,tanto,scena;uniform float hw,hh,pano,luce,intorno,giri,tw,th,ris;uniform vec4 rit;uniform vec3 su,giu;varying vec2 ang;
const float PI=3.14159265;
vec2 tessera(vec2 a){/* fuori dalla foto il luogo continua specchiato: dal bordo destro, dietro di te, fino al bordo sinistro, senza giunture */
 float x=abs(a.x)<=hw?.5+.5*a.x/hw:1.+(a.x>0.?a.x-hw:a.x+2.*PI-hw)/(2.*PI-2.*hw)*giri;
 float y=abs(a.y)<=hh?.5-.5*tan(a.y)/tan(hh):.5-sign(a.y)*.485;/* sopra e sotto continua il bordo della foto, mai la foto capovolta */return 1.-abs(mod(vec2(x,y),2.)-1.);}
vec2 rita(vec2 q){return mix(rit.xy,rit.zw,q);}
vec3 dir(vec2 a){return vec3(sin(a.x)*cos(a.y),sin(a.y),cos(a.x)*cos(a.y));}
vec2 piano(vec2 a){vec3 v=dir(a);vec2 m=v.xy/max(v.z,.02)/vec2(tw,th);return clamp(vec2(.5+.5*m.x,.5-.5*m.y),0.,1.);}
void main(){vec2 a=ang;vec3 c;vec2 t=tessera(a);vec3 giroT=texture2D(scena,vec2(a.x/(2.*PI)+.5,.5-a.y/PI)).rgb;
 /* una sola lettura per foto e continuazione: nessuna riga sul bordo */
 vec3 o=texture2D(foto,pano>.5?vec2(a.x/(2.*PI)+.5,.5-a.y/PI):ris>.5?rita(piano(a)):rita(t)).rgb,c1=texture2D(poco,t).rgb,c2=texture2D(tanto,t).rgb;c=o;
 if(ris>.5){vec3 v=dir(a);vec2 m=abs(v.xy/max(v.z,.02)/vec2(tw,th));float k=v.z<.02?1.:smoothstep(.76,.98,max(m.x,m.y));c=mix(o,giroT,k);}
 else if(pano<.5){float ex=max(0.,abs(a.x)-hw),ey=max(0.,abs(a.y)-hh),e=length(vec2(ex,ey)),s=intorno>1.5?0.:ex;
  if(e>0.){if(intorno<.5)c=vec3(0.);else{c=mix(o,c1,max(smoothstep(0.,.14,s),smoothstep(0.,.05,ey)));c=mix(c,c2,max(smoothstep(.1,.75,s),smoothstep(.02,.3,ey)));
   float z=smoothstep(max(hh+.12,.7),1.4,abs(a.y));c=mix(c,a.y>0.?su:giu,z);c*=mix(1.,intorno>1.5?.9:.74,smoothstep(.02,1.,e));}}}
 gl_FragColor=vec4(c*luce,1.);}`});
const mondo=new THREE.Group(),sfera=new THREE.Mesh(geo,mat);sfera.frustumCulled=false;mondo.add(sfera);scena.add(mondo);

const testura=(s,mip)=>{const t=new THREE.Texture(s);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=!!mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.anisotropy=mip?Math.min(8,R.capabilities.getMaxAnisotropy()):1;t.needsUpdate=true;return t};
/* copia sfocata (specchiata ai bordi) per quello che sta fuori dalla foto */
function sfoca(b,r,W,raggio){const sx=r[0]*b.width,sy=r[1]*b.height,sw=(r[2]-r[0])*b.width,sh=(r[3]-r[1])*b.height,H=Math.max(16,Math.min(W*2,Math.round(W*sh/sw))),c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(b,sx,sy,sw,sh,0,0,W,H);
 const m=document.createElement("canvas");m.width=W*2;m.height=H*2;const q=m.getContext("2d");for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){q.setTransform(i?-1:1,0,0,j?-1:1,W/2+i*W+(i?W:0),H/2+j*H+(j?H:0));q.drawImage(c,0,0)}
 g.filter=`blur(${raggio}px)`;g.clearRect(0,0,W,H);g.drawImage(m,-W/2,-H/2);g.filter="none";return c}
const mediaRiga=(c,y,h)=>{const d=c.getContext("2d").getImageData(0,Math.max(0,y),c.width,h).data;let r=0,g=0,b=0,n=d.length/4;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}return[r/n/255,g/n/255,b/n/255]};
let cur=null,ril0=0,luceM=1;const RIL=[0,.72,1],RILN=["no","naturale","forte"],INTN=["buio","sfumato","ricostruito"];const nomeInt=()=>S.intorno===2&&!(fotoOra()&&fotoOra().scena)?"specchiato":INTN[S.intorno];
const conScena=f=>!!(f&&f.scena&&f.scenaR&&!f.pano&&S.intorno===2);
function misura(){if(!cur)return;const f=cur.f;U.ris.value=cur.sc?1:0;if(cur.sc){const[,,,,tw,th]=f.scenaR;U.tw.value=tw;U.th.value=th;U.hw.value=Math.atan(tw)*1.04;U.hh.value=Math.atan(th)*1.04;U.giri.value=1;return}const r=cur.r,as=(r[2]-r[0])*f.w/((r[3]-r[1])*f.h);let hw=Math.min(1.12,Math.tan(.86)*as)*S.gran;hw=Math.min(hw,2.7);let hh=Math.atan(hw/as);if(hh>1.3){hh=1.3;hw=Math.min(hw,Math.tan(hh)*as)}U.hw.value=f.pano?Math.PI*.7:hw;U.hh.value=f.pano?Math.PI*.35:hh;const k=(Math.PI-hw)/hw;U.giri.value=Math.max(1,2*Math.round((k-1)/2)+1)}
const fotoOra=()=>{const g=G[S.i];return g&&g.versioni[Math.min(S.v,g.versioni.length-1)]};
let giro=0;async function mostra(rientra){const f=fotoOra();if(!f)return;const n=++giro;S.carico++;luceM=0;barra();try{
  const max=Math.min(8192,R.capabilities.maxTextureSize),k=Math.min(1,max/Math.max(f.w,f.h));const o={premultiplyAlpha:"none"};if(k<1){o.resizeWidth=f.w*k|0;o.resizeHeight=f.h*k|0;o.resizeQuality="high"}
  let b;if(S.qual&&f.mig&&!f.pano)try{b=await createImageBitmap(f.mig,{premultiplyAlpha:"none"})}catch(e){}if(!b)b=await createImageBitmap(f.blob,o);const sc=conScena(f)?await createImageBitmap(f.scena,{premultiplyAlpha:"none"}).catch(()=>null):null,r=sc?f.scenaR.slice(0,4):f.margine||[0,0,1,1];const p=f.pano?null:f.prof;while(U.luce.value>.02&&n===giro)await dorme(16);if(n!==giro){b.close();if(sc)sc.close();return}
  for(const u of["foto","poco","tanto","prof","scena","profS"]){const t=U[u].value;if(t!==nera&&t!==vuota)t.dispose()}if(cur){cur.b.close();if(cur.sc)cur.sc.close()}
  cur={f,b,r,sc};U.profS.value=vuota;U.scena.value=nera;if(sc){const t=testura(sc,true);t.wrapS=THREE.RepeatWrapping;U.scena.value=t}U.foto.value=testura(b,true);if(!f.pano){const c1=sfoca(b,r,512,7),c2=sfoca(b,r,160,9);U.poco.value=testura(c1);U.tanto.value=testura(c2);U.su.value.setRGB(...mediaRiga(c2,0,6),THREE.LinearSRGBColorSpace);U.giu.value.setRGB(...mediaRiga(c2,c2.height-6,6),THREE.LinearSRGBColorSpace)}else{U.poco.value=U.tanto.value=nera}
  U.rit.value.set(...r);U.pano.value=f.pano?1:0;U.prof.value=vuota;U.ril.value=ril0=0;const pronto=(d,e)=>{if(!cur||cur.f!==f||cur.sc!==sc||!d)return;if(sc){if(!e)return;const t=dato(accorda(d,e,f));t.wrapS=THREE.RepeatWrapping;U.profS.value=t}metti(d)};if(!f.pano)Promise.all([p||prof(f),sc?profScena(f):null]).then(([d,e])=>pronto(d,e));
  misura();if(rientra!==false)centra=true;luceM=1;S.presT=performance.now()+9000;barra()}catch(e){console.error(e);luceM=1}finally{S.carico--}}
const dato=d=>{const t=new THREE.DataTexture(d,256,256,THREE.RedFormat);t.flipY=false;t.unpackAlignment=1;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
function metti(d){U.prof.value=dato(d);ril0=0}
/* le distanze dello scenario vanno d'accordo con quelle della foto: stessa scala dove si sovrappongono */
function accorda(d,e,f){const[u0,v0,u1,v1,tw,th]=f.scenaR;let n=0,sx=0,sy=0,xx=0,xy=0;for(let j=1;j<24;j++)for(let i=1;i<24;i++){const a=i/12-1,b=j/12-1,x=a*tw,y=-b*th,lon=Math.atan(x),lat=Math.atan2(y,Math.hypot(1,x)),q=d[Math.min(255,(v0+(b+1)/2*(v1-v0))*256|0)*256+Math.min(255,(u0+(a+1)/2*(u1-u0))*256|0)],p=e[Math.min(255,(.5-lat/Math.PI)*256|0)*256+Math.min(255,(lon/2/Math.PI+.5)*256|0)];n++;sx+=p;sy+=q;xx+=p*p;xy+=p*q}
 let k=(xy-sx*sy/n)/Math.max(1,xx-sx*sx/n);k=Math.max(.35,Math.min(1.6,k||1));const z=sy/n-k*sx/n,o=new Uint8Array(65536);for(let i=0;i<65536;i++)o[i]=Math.max(0,Math.min(255,e[i]*k+z));return o}
let centra=false;
/* ---------------- comandi ---------------- */
const scegliV=()=>{const g=G[S.i];S.v=S.colori&&g.versioni.length>1?1:0};
function apri(i){S.i=(i+G.length)%G.length;scegliV();store.set("ultima",S.i);S.modo="foto";if(!S.vista&&!R.xr.isPresenting){S.vista=true;$("#vista").classList.add("on");yaw=pit=0;cam.fov=75;R.setAnimationLoop(ciclo)}mostra()}
const vai=d=>{if(!G.length)return;yaw=pit=0;apri(S.i+d)};
const versione=()=>{const g=G[S.i];if(g.versioni.length<2)return;S.v=(S.v+1)%g.versioni.length;S.colori=S.v>0;store.set("colori",S.colori);mostra(false)};
const grandezza=d=>{if(cur&&cur.sc)return;S.gran=Math.max(.45,Math.min(2.2,S.gran*d));store.set("gran",S.gran);misura()};
const rilievo=()=>{S.ril=(S.ril+1)%3;store.set("ril",S.ril);barra()},intorno=()=>{S.intorno=(S.intorno+2)%3;store.set("intorno2",S.intorno);if(fotoOra()&&fotoOra().scena)mostra(false);barra()};
const qualita=()=>{if(!fotoOra().mig)return;S.qual=!S.qual;store.set("qual",S.qual);mostra(false)};const tipo=()=>{const f=fotoOra();f.pano=!f.pano;fai("readwrite",s=>s.put(f)).catch(()=>{});mostra()};const presenta=()=>{S.pres=!S.pres;S.presT=performance.now()+9000;barra()};
const nomeV=()=>{const g=G[S.i];return g.versioni.length<2?"Originale":S.v===0?"Originale":g.versioni.length>2?"Colori "+S.v:"Colori"};
function barra(){if(!G[S.i])return;const g=G[S.i],f=fotoOra();$("#titolo").textContent=`${g.titolo} · ${S.i+1} di ${G.length}`;$("#ver").textContent=nomeV();$("#ver").hidden=g.versioni.length<2;$("#qua").hidden=!f.mig;$("#men").hidden=$("#piu").hidden=conScena(f);$("#qua").textContent="Qualità: "+(S.qual?"migliorata":"originale");$("#ril").textContent="Rilievo: "+RILN[S.ril];$("#con").textContent="Intorno: "+nomeInt();$("#pan").textContent="Tipo: "+(f.pano?"foto a 360°":"foto normale");$("#pre").textContent=S.pres?"Ferma":"Presentazione";disegnaPannello()}
$("#pr").onclick=()=>vai(-1);$("#ne").onclick=()=>vai(1);$("#ver").onclick=versione;$("#men").onclick=()=>grandezza(1/1.12);$("#piu").onclick=()=>grandezza(1.12);$("#ril").onclick=rilievo;$("#qua").onclick=qualita;$("#con").onclick=intorno;$("#pan").onclick=tipo;$("#pre").onclick=presenta;
const chiudi=()=>{S.vista=false;S.pres=false;$("#vista").classList.remove("on");if(!R.xr.isPresenting)R.setAnimationLoop(null);calcolaTutte()};$("#x").onclick=chiudi;
addEventListener("keydown",e=>{if(!S.vista)return;const k={ArrowLeft:()=>vai(-1),ArrowRight:()=>vai(1),Escape:chiudi,c:versione,"+":()=>grandezza(1.12),"-":()=>grandezza(1/1.12),r:rilievo}[e.key];if(k){e.preventDefault();k()}});
let yaw=0,pit=0,mos=null,ozio=0;const sveglia=()=>{ozio=performance.now()+4500;$("#vista").classList.remove("via")};$("#vista").addEventListener("pointermove",sveglia);$("#vista").addEventListener("pointerdown",sveglia);
const dita=new Map();cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);dita.set(e.pointerId,[e.clientX,e.clientY]);mos=[e.clientX,e.clientY]});cv.addEventListener("pointerup",e=>{dita.delete(e.pointerId);mos=null});cv.addEventListener("pointercancel",e=>{dita.delete(e.pointerId);mos=null});
cv.addEventListener("pointermove",e=>{if(!dita.has(e.pointerId))return;if(dita.size===2){const a=[...dita.values()],p=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);dita.set(e.pointerId,[e.clientX,e.clientY]);const b=[...dita.values()],q=Math.hypot(b[0][0]-b[1][0],b[0][1]-b[1][1]);if(p&&q)cam.fov=Math.max(25,Math.min(100,cam.fov*p/q));mos=null;return}dita.set(e.pointerId,[e.clientX,e.clientY]);if(!mos)mos=[e.clientX,e.clientY];const k=cam.fov/cv.clientHeight*Math.PI/180;yaw+=(e.clientX-mos[0])*k;pit=Math.max(-1.5,Math.min(1.5,pit+(e.clientY-mos[1])*k));mos=[e.clientX,e.clientY]});
cv.addEventListener("wheel",e=>{e.preventDefault();cam.fov=Math.max(25,Math.min(100,cam.fov*(1+Math.sign(e.deltaY)*.07)))},{passive:false});

/* ---------------- pannello nel visore ---------------- */
const PW=1200,PH=470,pc=document.createElement("canvas");pc.width=PW;pc.height=PH;const pg=pc.getContext("2d"),pt=new THREE.CanvasTexture(pc);pt.colorSpace=THREE.SRGBColorSpace;pt.anisotropy=4;
const pannello=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.47),new THREE.MeshBasicMaterial({map:pt,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));pannello.renderOrder=20;pannello.visible=false;scena.add(pannello);let tasti=[],sopra=null;
function disegnaPannello(){const g=G[S.i];if(!g||!R.xr.isPresenting&&!S.prova)return;tasti=[];pg.clearRect(0,0,PW,PH);pg.fillStyle="rgba(28,28,30,.94)";pg.beginPath();pg.roundRect(0,0,PW,PH,46);pg.fill();pg.textAlign="center";pg.textBaseline="middle";pg.fillStyle="#fff";
 const gal=S.modo==="galleria";let t=gal?`Le tue foto · pagina ${galleria.pag+1} di ${galleria.pagine()}`:g.titolo;let z=44;do{pg.font=`700 ${z}px "Segoe UI",Roboto,Arial`;z-=2}while(z>24&&pg.measureText(t).width>PW-90);pg.fillText(t,PW/2,58);pg.font='400 28px "Segoe UI",Roboto,Arial';pg.fillStyle="#b0b0b6";pg.fillText(gal?"Punta una foto e premi il grilletto per entrarci":`${S.i+1} di ${G.length} · ${nomeV()}`,PW/2,108);
 const T=(id,s,x,y,w,h,c)=>{pg.fillStyle=sopra===id?"#5a5a60":c||"#3a3a3d";pg.beginPath();pg.roundRect(x,y,w,h,26);pg.fill();if(sopra===id){pg.strokeStyle="#fff";pg.lineWidth=4;pg.stroke()}pg.fillStyle="#fff";pg.font=`600 ${s.length<3?52:id==="ver"||id==="torna"||id==="esci"&&gal?34:id==="qua"||id==="ril"||id==="int"?24:25}px "Segoe UI",Roboto,Arial`;pg.fillText(s,x+w/2,y+h/2+2);tasti.push({id,x,y,w,h})};
 if(gal){T("gpr","◀",40,170,300,120);T("gne","▶",860,170,300,120);T("torna","Torna alla foto",370,170,460,120,"#0a6be0");T("esci","Esci dalla VR",370,320,460,100)}
 else{T("pr","◀",40,150,230,130);T("ver",g.versioni.length>1?(S.v?"Vedi originale":"Vedi a colori"):"Solo originale",290,150,620,130,g.versioni.length>1?"#0a6be0":"#242426");T("ne","▶",930,150,230,130);const mq=fotoOra().mig;const w=[["men","−",90],["piu","+",90],["ril","Rilievo "+RILN[S.ril],215],["int","Intorno "+nomeInt(),215],["qua",mq?(S.qual?"Migliorata":"Non migliorata"):"Qualità base",190],["pre",S.pres?"Ferma":"Presenta",125],["gal","Tutte",95],["esci","Esci",85]];let x=40;const sp=(PW-80-w.reduce((a,b)=>a+b[2],0))/(w.length-1);for(const[id,s,l]of w){T(id,s,x,310,l,120);x+=l+sp}}
 pt.needsUpdate=true}
const AZ={pr:()=>vai(-1),ne:()=>vai(1),ver:versione,men:()=>grandezza(1/1.15),piu:()=>grandezza(1.15),ril:rilievo,int:intorno,qua:qualita,pre:presenta,gal:()=>galleria.apri(),torna:()=>galleria.chiudi(),gpr:()=>galleria.sfoglia(-1),gne:()=>galleria.sfoglia(1),esci:()=>R.xr.getSession()&&R.xr.getSession().end()};

/* ---------------- galleria: tutte le foto appese intorno a te ---------------- */
const galleria={g:new THREE.Group(),pag:0,vecchia:true,q:[],COL:14,RIG:3,pagine(){return Math.max(1,Math.ceil(G.length/(this.COL*this.RIG)))},
 async riempi(){for(const m of this.q){this.g.remove(m);m.geometry.dispose();if(m.material.map)m.material.map.dispose();m.material.dispose()}this.q=[];this.vecchia=false;const n=this.COL*this.RIG,da=this.pag*n,giro=this.tg=(this.tg||0)+1;
  for(let k=0;k<n&&da+k<G.length;k++){const x=G[da+k],f=x.versioni[0],col=k/this.RIG|0,riga=k%this.RIG,a=-(col-2)*Math.PI*2/this.COL,as=f.w/f.h,H=Math.min(.78,1.22/as),W=H*as,m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({color:0x2a2a2d,toneMapped:false}));
   m.position.set(-Math.sin(a)*3.15,(1-riga)*.9+.1,-Math.cos(a)*3.15);m.rotation.y=a;m.lookAt(0,m.position.y*.6,0);m.userData.i=da+k;this.g.add(m);this.q.push(m);
   createImageBitmap(f.thumb).then(b=>{if(giro!==this.tg){b.close();return}const c=document.createElement("canvas");c.width=b.width;c.height=b.height;c.getContext("2d").drawImage(b,0,0);b.close();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;m.material.map=t;m.material.color.set(0xffffff);m.material.needsUpdate=true})}},
 apri(){S.modo="galleria";S.pres=false;this.pag=S.i/(this.COL*this.RIG)|0;this.riempi();this.metti=true;S.menu=true;postoP=true;barra()},chiudi(){S.modo="foto";S.menu=false;barra()},sfoglia(d){this.pag=(this.pag+d+this.pagine())%this.pagine();this.riempi();disegnaPannello()}};
scena.add(galleria.g);galleria.g.visible=false;
const cartello=(()=>{const c=document.createElement("canvas");c.width=900;c.height=110;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.165),new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,toneMapped:false}));m.renderOrder=18;m.visible=false;scena.add(m);let u="";return{m,scrivi(s){if(s===u)return;u=s;const g=c.getContext("2d");g.clearRect(0,0,900,110);g.fillStyle="rgba(0,0,0,.85)";g.beginPath();g.roundRect(0,0,900,110,30);g.fill();g.fillStyle="#fff";g.textAlign="center";g.textBaseline="middle";let z=46;do{g.font=`600 ${z}px "Segoe UI",Roboto,Arial`;z-=2}while(z>22&&g.measureText(s).width>850);g.fillText(s,450,57);t.needsUpdate=true}}})();

/* ---------------- VR ---------------- */
let vrOk=false,postoP=false,bT=0;const raggi=[],rc=new THREE.Raycaster(),mano=[];
for(let i=0;i<2;i++){const c=R.xr.getController(i),l=new THREE.Mesh(new THREE.CylinderGeometry(.0018,.0035,1,8).rotateX(-Math.PI/2).translate(0,0,-.5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthTest:false,toneMapped:false}));l.renderOrder=22;const p=new THREE.Mesh(new THREE.SphereGeometry(.011,12,8),new THREE.MeshBasicMaterial({color:0x0a84ff,depthTest:false,toneMapped:false}));p.renderOrder=23;p.visible=false;l.visible=false;c.add(l);scena.add(c,p);raggi.push({c,l,p,col:null});mano.push({});
 c.addEventListener("connected",e=>{raggi[i].src=e.data;mano[i]={}});c.addEventListener("disconnected",()=>{raggi[i].src=null;l.visible=p.visible=false});
 c.addEventListener("select",()=>{const h=raggi[i].col;if(h&&h.tasto){AZ[h.tasto]();return}if(h&&h.foto!==undefined){S.menu=false;apri(h.foto);return}if(S.modo==="foto"){S.menu=!S.menu;postoP=true;barra()}})}
const vp=new THREE.Vector3(),vq=new THREE.Quaternion(),vd=new THREE.Vector3(),fuoco=new THREE.Vector3();
async function entra(){if(!G.length)return;try{const s=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor","hand-tracking"]});
  s.addEventListener("end",()=>{S.menu=S.pres=false;S.modo="foto";galleria.g.visible=pannello.visible=cartello.m.visible=false;mondo.position.set(0,0,0);mondo.rotation.set(0,0,0);for(const r of raggi)r.l.visible=r.p.visible=false;cam.position.set(0,0,0);if(!S.vista)R.setAnimationLoop(null);calcolaTutte()});
  await R.xr.setSession(s);R.xr.setFoveation(0);R.setAnimationLoop(ciclo);S.i=Math.min(S.i,G.length-1);U.luce.value=0;apri(S.i);S.menu=true;postoP=true;barra()}catch(e){busy("Non riesco ad avviare la VR: "+e.message,0);setTimeout(()=>busy(),5000)}}
$("#vr").onclick=entra;
function cicloVR(t){const x=R.xr.getCamera();vp.setFromMatrixPosition(x.matrixWorld);vq.setFromRotationMatrix(x.matrixWorld);vd.set(0,0,-1).applyQuaternion(vq);const a=Math.atan2(-vd.x,-vd.z);
 if(!vp.lengthSq())return;
 if(centra){centra=false;mondo.position.copy(vp);mondo.rotation.y=a}else{/* la foto segue la testa se ti sposti tanto, cosi' resti sempre dentro */fuoco.copy(vp).sub(mondo.position);const l=fuoco.length();if(l>.3)mondo.position.addScaledVector(fuoco,(l-.3)/l)}
 if(galleria.metti){galleria.metti=false;galleria.g.position.copy(vp);galleria.g.rotation.y=a}
 const gal=S.modo==="galleria";galleria.g.visible=gal;sfera.visible=!gal;
 if(postoP){postoP=false;const d=gal?1.25:1.15;pannello.position.set(vp.x-Math.sin(a)*d,vp.y-(gal?.78:.42),vp.z-Math.cos(a)*d);pannello.lookAt(vp)}pannello.visible=S.menu;
 let nuovo=null,car=null,b=false;
 raggi.forEach((r,i)=>{r.col=null;const attivo=r.src&&(S.menu||gal);r.l.visible=!!attivo;r.p.visible=false;
  if(attivo){rc.ray.origin.setFromMatrixPosition(r.c.matrixWorld);rc.ray.direction.set(0,0,-1).transformDirection(r.c.matrixWorld);let h=S.menu?rc.intersectObject(pannello)[0]:null;
   if(h){const X=h.uv.x*PW,Y=(1-h.uv.y)*PH,k=tasti.find(k=>X>=k.x&&X<=k.x+k.w&&Y>=k.y&&Y<=k.y+k.h);r.col=k?{tasto:k.id}:{};if(k)nuovo=k.id}
   else if(gal){h=rc.intersectObjects(galleria.q)[0];if(h){r.col={foto:h.object.userData.i};car=h.object}}
   r.l.scale.z=h?h.distance:1.6;if(h){r.p.visible=true;r.p.position.copy(h.point);r.p.scale.setScalar(Math.max(.6,h.distance*.55))}}
  const gp=r.src&&r.src.gamepad,m=mano[i];if(gp){const B=k=>!!(gp.buttons[k]&&gp.buttons[k].pressed),P=k=>B(k)&&!m[k];const ax=gp.axes.length>3?gp.axes[2]:0,ay=gp.axes.length>3?gp.axes[3]:0;
   if(P(4)&&!gal)versione();if(P(5)&&!gal){S.menu=!S.menu;postoP=true;barra()}if(P(1))gal?galleria.chiudi():galleria.apri();if(P(3)){centra=true;postoP=true}
   if(Math.abs(ax)>.7&&!m.ax){gal?galleria.sfoglia(ax>0?1:-1):vai(ax>0?1:-1)}m.ax=Math.abs(ax)>(m.ax?.4:.7);
   if(Math.abs(ay)>.35&&!(cur&&cur.sc)&&Math.abs(ax)<.5&&!gal)grandezza(1-ay*.012);b=b||B(5);for(let k=0;k<6;k++)m[k]=B(k)}});
 if(!b)bT=0;else if(!bT)bT=t;else if(t-bT>1000){bT=0;R.xr.getSession().end();return}
 if(nuovo!==sopra){sopra=nuovo;disegnaPannello()}for(const m of galleria.q)m.scale.setScalar(m===car?1.12:1);
 cartello.m.visible=!!car;if(car){cartello.scrivi(G[car.userData.i].titolo);car.getWorldPosition(cartello.m.position);cartello.m.position.y-=car.geometry.parameters.height*.56+.1;cartello.m.position.lerp(vp,.08);cartello.m.lookAt(vp)}}
let prima=0;function ciclo(t){const dt=Math.min(.05,(t-prima)/1000||.016);prima=t;const k=1-Math.exp(-dt*9);
 U.luce.value+=(luceM-U.luce.value)*(luceM?k*.7:k*1.6);if(luceM===0&&U.luce.value<.03)U.luce.value=0;if(U.prof.value!==vuota)ril0=Math.min(1,ril0+dt*.9);U.ril.value=RIL[S.ril]*ril0*ril0*(3-2*ril0);U.intorno.value=S.intorno;
 if(S.pres&&t>S.presT&&!S.carico&&S.modo==="foto"){S.presT=t+9000;vai(1)}
 if(R.xr.isPresenting)cicloVR(t);else{const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(R.getPixelRatio()!==d)R.setPixelRatio(d);if(cv.width!==(w*d|0)||cv.height!==(h*d|0))R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.rotation.set(pit,yaw,0,"YXZ");/* un filo di movimento fa vedere il rilievo anche sullo schermo */cam.position.set(Math.sin(t*.0005)*.05,Math.cos(t*.0004)*.02,0);sfera.visible=true;centra=false;if(t>ozio)$("#vista").classList.add("via")}
 R.render(scena,cam)}

/* ---------------- avvio ---------------- */
window.G77Foto={S,F,R,U,cam,scena,galleria,pannello,get G(){return G},get cur(){return cur},apri,vai,versione,ciclo,barra,vista:(y,p)=>{yaw=y;pit=p},calcolaTutte,disegnaPannello};
(async()=>{setTimeout(()=>{const s=$("#splash");s.style.opacity=0;setTimeout(()=>s.remove(),900)},2300);
 try{vrOk=!!(navigator.xr&&await navigator.xr.isSessionSupported("immersive-vr"))}catch(e){}
 try{for(const f of await fai("readonly",s=>s.getAll()))F.set(f.id,f)}catch(e){console.warn(e)}
 rifai();S.i=Math.min(store.get("ultima",0),Math.max(0,G.length-1));
 if("serviceWorker"in navigator&&!LOCALE)navigator.serviceWorker.register("sw.js").catch(()=>{});
 const quest=/OculusBrowser|Quest/i.test(navigator.userAgent);let ok=false;/* nel visore, se non ci sono ancora foto, le chiede da solo al PC collegato col cavo */if(LOCALE||Q.has("pc")||quest&&!F.size)for(let i=0;i<400&&!(ok=await daPC(true));i++){if(!S.vista&&!R.xr.isPresenting)busy("Aspetto le foto dal PC… Se il visore lo chiede, premi Consenti",(i%10)/10);if(i>=5&&!LOCALE&&quest)$("#usb").hidden=false;if(F.size&&!Q.has("pc")&&!LOCALE)break;await dorme(2500)}$("#usb").hidden=true;if(!ok){busy();calcolaTutte()}})();
