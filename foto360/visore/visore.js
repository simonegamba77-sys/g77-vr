/* G77 Foto 360 per il visore - by Simone Gamba
   Come i video a 180 gradi: la foto ti avvolge da sinistra a destra, vicina e in rilievo, UNA VOLTA SOLA, senza copie.
   Sopra, sotto e dietro ci sono cielo e terreno. Nessuna foto viene rielaborata.
   In memoria c'e' solo quella che guardi e la prossima. */
import * as THREE from "../../lib/three.js";
const $=s=>document.querySelector(s),dorme=ms=>new Promise(r=>setTimeout(r,ms));
let L=[],i=0,sess=null,vrOk=false,vista=false;

/* ---------- elenco ---------- */
const turno=n=>/mozzo|crocette|dorotina|masnada/i.test(n)?0:/bergamo|atalanta|balzer|porta nuova|san ?marco|ospedale maggiore|alpini/i.test(n)?1:2;
const pulito=n=>{let t=n.replace(/\.[a-z0-9]+$/i,"").replace(/[ .(_-]*colou?r[ie]?\b\)?/ig," ").replace(/\s+/g," ").replace(/[ .]+$/,"").trim();if(!t||/^[\d_ n-]+$/.test(t))t="Foto";return t[0].toUpperCase()+t.slice(1)};
let OR={};/* orizzonte di ogni foto, segnato guardandole una per una */
async function elenco(){if(!elenco.o){elenco.o=1;try{OR=await(await fetch("orizzonti.json")).json()}catch(e){}}const r=await fetch("/lista.json",{cache:"no-store"});if(!r.ok)throw new Error("elenco "+r.status);const j=await r.json(),ora=L[i]&&L[i].p;
 const n=j.foto.map(f=>({...f,p:String(f.i),w:f.s+(f.m||""),r:f.r||[0,0,1,1],t:pulito(f.n),o:turno(f.n)})).sort((a,b)=>a.o-b.o||a.t.localeCompare(b.t,"it",{numeric:true}));
 const firma=n.map(f=>f.p+f.w).join();if(firma===elenco.f)return false;elenco.f=firma;L=n;if(ora)i=Math.max(0,L.findIndex(f=>f.p===ora));return true}

/* ---------- foto: si scaricano e si aprono una alla volta ---------- */
const chiave=f=>f.k||f.i;
const url=f=>f.m?"/migliorata/"+f.m:"/foto/"+f.i;
async function immagine(u,opz){const r=await fetch(u);if(!r.ok)throw new Error(u+" "+r.status);return createImageBitmap(await r.blob(),{premultiplyAlpha:"none",...opz})}
const pronte=new Map();/* chiave -> promessa di {a,s}: al massimo due */
function prendi(f){const k=f.p+f.w;if(!pronte.has(k)){const p=immagine(url(f)).then(a=>({a,b:bordi(a,f.r,/neve|nevica/i.test(f.n),Array.isArray(OR[chiave(f)]))}));p.catch(()=>pronte.delete(k));pronte.set(k,p)}return pronte.get(k)}
function sgombra(tieni){for(const[k,p]of pronte)if(!tieni.includes(k)){pronte.delete(k);p.then(o=>o.a.close(),()=>{})}}

/* ---------- scena ---------- */
const cv=$("#cv"),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});R.xr.enabled=true;R.xr.setReferenceSpaceType("local");R.setClearColor(0);
const scena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.05,200);
const nera=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);nera.needsUpdate=true;
const U={foto:{value:nera},bordo:{value:nera},cielo:{value:nera},suolo:{value:nera},rit:{value:new THREE.Vector4(0,0,1,1)},hw:{value:1},hh:{value:.8},g:{value:new THREE.Vector2(1,.7)},oriz:{value:.5},prof:{value:nera},ril:{value:0},ciel:{value:new THREE.Color()},oriz:{value:.5},alto:{value:new THREE.Color()},basso:{value:new THREE.Color()},nuv:{value:1},met:{value:1},luce:{value:0}};
/* colori ai bordi della foto: servono a far continuare il cielo e il terreno con la stessa luce. La foto non si tocca */
function bordi(b,r,neve,chiuso){const W=64,H=48,c=document.createElement("canvas");c.width=W;c.height=H;const h=c.getContext("2d",{willReadFrequently:true});h.imageSmoothingQuality="high";h.drawImage(b,r[0]*b.width,r[1]*b.height,(r[2]-r[0])*b.width,(r[3]-r[1])*b.height,0,0,W,H);
 const p=h.getImageData(0,0,W,H).data,at=(x,y)=>{const k=(y*W+x)*4;return[p[k]/255,p[k+1]/255,p[k+2]/255]},lum=q=>.3*q[0]+.59*q[1]+.11*q[2];
 /* cielo: chiaro, liscio e non piu' giallo che azzurro */
 const ciel=(x,y)=>{if(chiuso)return y<4;const q=at(x,y),l=lum(q),v=lum(at(Math.min(W-1,x+1),y))-l,o=lum(at(x,y+1))-l;return l>.52&&q[2]>=q[0]-.07&&q[2]>=q[1]-.06&&Math.abs(v)<.05&&Math.abs(o)<.05};
 const med=a=>a.length?[0,1,2].map(k=>{const z=a.map(q=>q[k]).sort((m,n)=>m-n);return z[z.length>>1]}):null;
 const cs=[];for(let y=0;y<14;y++)for(let x=0;x<W;x++)if(ciel(x,y))cs.push(at(x,y));let tot=0;for(let k=0;k<p.length;k+=4)tot+=.3*p[k]+.59*p[k+1]+.11*p[k+2];tot/=W*H*255;
 const cielo=cs.length>50?med(cs):[.60,.72,.86].map(q=>q*Math.min(1.1,.62+tot*.8));
 const gs=[];for(let y=H-7;y<H;y++)for(let x=0;x<W;x++)gs.push(at(x,y));const m=med(gs),sat=Math.max(...m)-Math.min(...m),lm=lum(m);
 const tipo=neve||lm>.68&&sat<.13&&m[2]>=m[0]?"neve":m[1]>m[0]*1.03&&m[1]>m[2]*1.08?"erba":m[0]>m[2]*1.22?"terra":"asfalto";
 const d=new Float32Array(W*2*4),liscia=(f,R0)=>{for(let x=0;x<W;x++){const t=[0,0,0,0];let n=0;for(let k=-R0;k<=R0;k++){let j=x+k;if(j<0)j=-1-j;if(j>=W)j=2*W-1-j;const w=1-Math.abs(k)/(R0+1),q=f(j);for(let z=0;z<4;z++)t[z]+=q[z]*w;n+=w}f.o(x,t.map(z=>z/n))}};
 const su=x=>{let n=0;const t=[0,0,0];for(let y=0;y<3;y++)if(ciel(x,y)){n++;const q=at(x,y);for(let k=0;k<3;k++)t[k]+=q[k]}return n>1?[...t.map(q=>q/n),1]:[...cielo,0]};su.o=(x,q)=>d.set(q,(W+x)*4);liscia(su,4);
 const giu=x=>{const t=[0,0,0];for(let y=H-4;y<H;y++){const q=at(x,y);for(let k=0;k<3;k++)t[k]+=q[k]/4}return[...t,1]};giu.o=(x,q)=>d.set(q,x*4);liscia(giu,7);
 if(neve)for(let k=0;k<3;k++)m[k]=Math.max(m[k],.78+.02*k);return{d,cielo,terra:m,tipo,chiuso,grigio:Math.max(...cielo)-Math.min(...cielo)<.07}}
const ALT=1.6,A=.7,NX=240,NY=180;
/* il 70% dei punti sta sulla foto, il resto tutto intorno */
const geo=(()=>{const g=new THREE.BufferGeometry(),p=new Float32Array((NX+1)*(NY+1)*3),x=[];let k=0;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){p[k++]=i/NX*2-1;p[k++]=j/NY*2-1;p[k++]=0}for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const q=j*(NX+1)+i;x.push(q,q+NX+1,q+1,q+1,q+NX+1,q+NX+2)}g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setIndex(x);return g})();
const comune=`const float PI=3.14159265;uniform vec4 rit;uniform vec2 g;uniform float oriz;
/* come i video a 180 gradi: la foto ti avvolge da sinistra a destra, una volta sola. Proiezione Pannini: case e pali restano dritti */
vec2 dove(vec3 e){float o=max(length(e.xz),1e-4),c=-e.z/o,S=2./(1.+max(c,-.8));return vec2(.5+S*e.x/o*.5/g.x,oriz-S*e.y/o*.5/g.y);}
float avanti(vec3 e){return -e.z/max(length(e.xz),1e-4);}`;
const sfera=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`${comune}uniform sampler2D prof;uniform float ril,hw,hh;varying vec3 e;
float giro(float s,float h,float m){float a=abs(s);return sign(s)*(a<${A}?a/${A}*h:h+(a-${A})/${(1-A).toFixed(2)}*(m-h));}
void main(){float lon=giro(position.x,hw,PI),lat=giro(position.y,hh,PI*.5);e=vec3(sin(lon)*cos(lat),sin(lat),-cos(lon)*cos(lat));
 vec2 q=dove(e),k=clamp(q,.004,.996);float f=avanti(e)>-.75?length((q-k)*vec2(1.,.8)):9.;
 float r=1./mix(1./2.4,mix(1./6.,1./1.25,texture2D(prof,mix(rit.xy,rit.zw,k)).r),ril),l=e.y<0.?min(${ALT}/max(-e.y,.03),34.):34.;
 r=mix(r,l,smoothstep(0.,.25,f));if(e.y<0.)r=min(r,l*1.6);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(e*r,1.);}`,
 fragmentShader:`${comune}uniform sampler2D foto,bordo,cielo,suolo;uniform vec3 alto,basso,ciel;uniform float nuv,met,luce;varying vec3 e;
void main(){vec3 d=normalize(e);float o=max(length(d.xz),1e-4);vec2 q=dove(d);float x=q.x,v=q.y,col=avanti(d)>-.75?smoothstep(-1.6,.05,x)*smoothstep(2.6,.95,x):0.;
 vec3 aria=mix(ciel,vec3(max(ciel.r,max(ciel.g,ciel.b))),.35);float xc=clamp(x,.02,.98);vec3 c;
 if(d.y>0.){float el=acos(clamp(d.y,-1.,1.))/1.5707963,t=1.-el;vec4 b=texture2D(bordo,vec2(xc,.75));
  c=mix(aria,ciel,smoothstep(0.,.25,t));c=mix(c,b.rgb,b.a*col*(1.-smoothstep(0.,.6,-v))*step(v,1.));c=mix(c,alto,smoothstep(.35,.95,t));
  float n=texture2D(cielo,d.xz/o*el*.5+.5).r*nuv;c=mix(c,mix(vec3(1.),c,.12)*max(max(ciel.r,ciel.g),max(ciel.b,.8)),n*smoothstep(.05,.3,t)*.9);}
 else{float m=o/max(-d.y,1e-4)*${ALT};vec2 w=d.xz/max(-d.y,1e-3)*${ALT}/met;float n=texture2D(suolo,w).r;
  vec3 b=texture2D(bordo,vec2(xc,.25)).rgb;c=mix(basso,b,.45*col*(1.-smoothstep(1.,1.5,v))*step(0.,v))*mix(1.,n*2.,.6);c=mix(c,aria,1.-exp(-m/90.));}
 if(avanti(d)>-.75&&x>0.&&x<1.&&v>0.&&v<1.){float s=texture2D(bordo,vec2(xc,.75)).a;
  vec3 f=texture2D(foto,mix(rit.xy,rit.zw,clamp(q,.004,.996))).rgb;c=mix(c,f,smoothstep(0.,.07,x)*smoothstep(1.,.93,x)*smoothstep(0.,mix(.09,.05,s),v)*smoothstep(1.,.88,v));}
 gl_FragColor=vec4(c*luce,1.);}`}));
sfera.frustumCulled=false;sfera.renderOrder=0;const mondo=new THREE.Group();mondo.add(sfera);scena.add(mondo);
/* cielo e terreni: una sola volta, in scala di grigi (poca memoria), con tutta la nitidezza */
const mater={};function materia(n){return mater[n]=mater[n]||fetch(n+".jpg").then(r=>{if(!r.ok)throw new Error(n);return r.blob()}).then(b=>createImageBitmap(b)).then(b=>{const t=new THREE.Texture(b);t.format=THREE.RedFormat;t.colorSpace=THREE.NoColorSpace;t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;if(n!=="cielo")t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;R.initTexture(t);b.close();return t}).catch(e=>{delete mater[n];throw e})}
const METRI={erba:3,terra:3.6,asfalto:3.2,neve:4.5};
/* quanto sono vicine le foto: levetta avanti/indietro, resta ricordato */
let vic=1;try{vic=Math.max(.45,Math.min(2.4,+localStorage.getItem("g77-vicino")||1))}catch(e){}
function vicino(k){vic=Math.max(.45,Math.min(2.4,vic*k));if(attuale)misura(attuale.f,attuale.a)}
function ricorda(){try{localStorage.setItem("g77-vicino",vic.toFixed(3))}catch(e){}}
/* quattro lati come una piazza: davanti la foto, dietro la stessa, ai fianchi il suo proseguimento. Piu' piccola (o foto alta e stretta): sei lati, a misura d'uomo */
const oriz=f=>{const o=OR[chiave(f)];return Math.max(.36,Math.min(.68,(Array.isArray(o)?o[0]:o||52)/100))};/* orizzonte della foto ad altezza d'occhi */
function misura(f,b){const w=(f.r[2]-f.r[0])*b.width,h=(f.r[3]-f.r[1])*b.height,t=Math.min(2,2.1*w/h)*vic,y=t*h/w,o=oriz(f);U.g.value.set(t,y);U.oriz.value=o;U.hw.value=Math.min(2.6,2*Math.atan(t/2));U.hh.value=Math.min(1.42,Math.atan(2*Math.max(o,1-o)*y))}
/* vicino e lontano: si calcola nel visore, una foto alla volta, senza fermare la pagina. Sposta solo la distanza, mai i colori */
let lav=null,occ=null,attesa=[];const fondi=new Map();
/* un calcolo alla volta: scorrendo in fretta si tengono solo le ultime due richieste */
function rilievo(f){const k=f.p+f.w;if(!fondi.has(k))fondi.set(k,new Promise(ok=>{attesa.push({f,k,ok});while(attesa.length>2){const v=attesa.shift();fondi.delete(v.k);v.ok(null)}giraLav()}));return fondi.get(k)}
function giraLav(){if(occ||!attesa.length)return;const a=occ=attesa.shift(),fine=d=>{if(occ!==a)return;occ=null;if(!d)fondi.delete(a.k);a.ok(d);giraLav()};
 if(!lav){lav=new Worker("../profondita.js");lav.onmessage=e=>lav.fine(e.data.prof||null);lav.onerror=()=>lav.fine(null)}lav.fine=fine;
 fetch(url(a.f)).then(r=>r.blob()).then(blob=>lav.postMessage({id:1,blob}),()=>fine(null))}
function metti(d){const t=new THREE.DataTexture(d,256,256,THREE.RedFormat);t.unpackAlignment=1;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;if(U.prof.value!==nera)U.prof.value.dispose();U.prof.value=t;U.ril.value=0;rilM=.72}
let rilM=0;
const tex=(b,giro)=>{const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(giro)t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t};
let attuale=null,luceM=0,giroN=0,carico=false,centra=false,mostrata=null,errore="";
async function mostra(){const f=L[i];if(!f)return;const n=++giroN,k=f.p+f.w;carico=true;errore="";disegna();titolo();
 try{sgombra([k,mostrata]);const o=await prendi(f);if(n!==giroN)return;
  luceM=0;for(let a=0;a<40&&U.luce.value>.02;a++)await dorme(12);if(n!==giroN)return;
  const[ci,su]=await Promise.all([materia("cielo"),materia(o.b.tipo)]);if(n!==giroN)return;const a=tex(o.a),s=new THREE.DataTexture(o.b.d,64,2,THREE.RGBAFormat,THREE.FloatType);s.type=THREE.HalfFloatType;s.image.data=Uint16Array.from(o.b.d,q=>THREE.DataUtils.toHalfFloat(q));s.minFilter=s.magFilter=THREE.LinearFilter;s.needsUpdate=true;R.initTexture(a);for(const x of["foto","bordo"])if(U[x].value!==nera)U[x].value.dispose();
  U.foto.value=a;U.bordo.value=s;U.cielo.value=ci;U.suolo.value=su;U.met.value=METRI[o.b.tipo];U.rit.value.set(...f.r.slice(0,4));misura(f,o.a);attuale={f,a:{width:o.a.width,height:o.a.height}};
  const q=o.b.cielo;U.alto.value.setRGB(...(o.b.chiuso?q:o.b.grigio?q.map(z=>z*.9):[q[0]*.66,q[1]*.8,Math.min(1,q[2]*.97)]),THREE.LinearSRGBColorSpace);U.nuv.value=o.b.chiuso?0:o.b.grigio?.6:.9;U.basso.value.setRGB(...o.b.terra,THREE.LinearSRGBColorSpace);U.ciel.value.setRGB(...q,THREE.LinearSRGBColorSpace);U.ril.value=0;rilM=0;mostrata=k;centra=true;luceM=1;rilievo(f).then(d=>{if(d&&n===giroN)metti(d)});
  if(L.length>1){const p=L[(i+1)%L.length];await dorme(400);if(n!==giroN)return;sgombra([k,p.p+p.w]);prendi(p).catch(()=>{});rilievo(p)}
 }catch(e){console.error(e);if(n===giroN){errore="Questa foto non si apre: passa alla prossima";luceM=1}}
 finally{if(n===giroN){carico=false;disegna()}}}
const vai=d=>{if(!L.length)return;i=(i+d+L.length)%L.length;mostra()};

/* ---------- pannello nel visore ---------- */
const PW=1100,PH=420,pc=document.createElement("canvas");pc.width=PW;pc.height=PH;const g=pc.getContext("2d"),pt=new THREE.CanvasTexture(pc);pt.colorSpace=THREE.SRGBColorSpace;
const pan=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.42),new THREE.MeshBasicMaterial({map:pt,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));pan.renderOrder=20;pan.visible=false;scena.add(pan);
let tasti=[],sopra=null,menu=false,posto=false,modo="foto",pag=0;const COL=5,RIG=3,PP=COL*RIG,pagine=()=>Math.max(1,Math.ceil(L.length/PP));
function disegna(){const f=L[i];if(!sess&&!disegna.prova||!f)return;tasti=[];const gal=modo==="tutte";g.clearRect(0,0,PW,PH);g.fillStyle="rgba(28,28,30,.96)";g.beginPath();g.roundRect(0,0,PW,PH,44);g.fill();g.textAlign="center";g.textBaseline="middle";
 let z=42,t=gal?"Scegli una foto":f.t;do{g.font=`700 ${z}px "Segoe UI",Roboto,Arial`;z-=2}while(z>22&&g.measureText(t).width>PW-90);g.fillStyle="#fff";g.fillText(t,PW/2,54);
 g.font='400 27px "Segoe UI",Roboto,Arial';g.fillStyle=errore?"#ffb340":"#b5b5bb";g.fillText(errore||(carico?"Apro la foto…":gal?`Pagina ${pag+1} di ${pagine()}`:`${i+1} di ${L.length}`),PW/2,102);
 const T=(id,s,x,y,w,h,c)=>{g.fillStyle=sopra===id?"#66666c":c||"#3a3a3d";g.beginPath();g.roundRect(x,y,w,h,26);g.fill();if(sopra===id){g.strokeStyle="#fff";g.lineWidth=4;g.stroke()}g.fillStyle="#fff";g.font=`600 ${s.length<3?54:32}px "Segoe UI",Roboto,Arial`;g.fillText(s,x+w/2,y+h/2+2);tasti.push({id,x,y,w,h})};
 T("pr","◀",40,140,490,120);T("ne","▶",570,140,490,120);T("tutte",gal?"Torna alla foto":"Tutte le foto",40,280,320,110,"#0a6be0");if(!gal)T("gran","Più vicina",390,280,320,110);T("esci","Esci",740,280,320,110,"#8c2f2f");pt.needsUpdate=true}
const AZ={pr:()=>modo==="tutte"?sfoglia(-1):vai(-1),ne:()=>modo==="tutte"?sfoglia(1):vai(1),tutte:()=>modo==="tutte"?chiudiTutte():apriTutte(),esci:()=>esci(),gran:()=>{if(vic>=2.3)vic=.6;vicino(1.2);ricorda()}};
function esci(){const s=sess;if(s)s.end().catch(()=>{});return}

/* ---------- tutte le foto: 15 alla volta, miniature piccole ---------- */
const mini=new Map();let coda=Promise.resolve();
function miniatura(f,serve){const k=f.p;if(mini.has(k))return Promise.resolve(mini.get(k));return coda=coda.catch(()=>{}).then(async()=>{if(mini.has(k))return mini.get(k);if(!serve())return null;const b=await immagine(url(f),{resizeWidth:360,resizeQuality:"medium"}),c=document.createElement("canvas");c.width=360;c.height=235;const h=c.getContext("2d"),q=Math.max(360/b.width,235/b.height);h.drawImage(b,(360-b.width*q)/2,(235-b.height*q)/2,b.width*q,b.height*q);b.close();mini.set(k,c);await dorme(sess?60:0);return c}).catch(()=>null)}
const muro=new THREE.Group();muro.visible=false;scena.add(muro);let quadri=[],giroM=0;
const piano=new THREE.PlaneGeometry(.62,.405),scritta=(s)=>{const c=document.createElement("canvas");c.width=512;c.height=64;const h=c.getContext("2d");h.fillStyle="#fff";h.textAlign="center";h.textBaseline="middle";let z=34;do{h.font=`600 ${z}px "Segoe UI",Roboto,Arial`;z-=2}while(z>18&&h.measureText(s).width>500);h.fillText(s,256,32);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t},pianoS=new THREE.PlaneGeometry(.62,.0775);
function riempi(){const n=++giroM;for(const m of quadri){for(const o of[m,m.children[0]]){if(o.material.map)o.material.map.dispose();o.material.dispose()}muro.remove(m)}quadri=[];
 for(let k=0;k<PP&&pag*PP+k<L.length;k++){const f=L[pag*PP+k],c=k%COL,r=k/COL|0,a=(c-(COL-1)/2)*.36,m=new THREE.Mesh(piano,new THREE.MeshBasicMaterial({color:0x2c2c2e,depthTest:false,toneMapped:false}));m.renderOrder=10;m.position.set(Math.sin(a)*1.95,.62-r*.53,-Math.cos(a)*1.95);m.rotation.y=-a;m.userData.i=pag*PP+k;
  const s=new THREE.Mesh(pianoS,new THREE.MeshBasicMaterial({map:scritta(f.t),transparent:true,depthTest:false,toneMapped:false}));s.renderOrder=11;s.position.y=-.245;m.add(s);muro.add(m);quadri.push(m);
  miniatura(f,()=>n===giroM&&muro.visible).then(q=>{if(!q||n!==giroM)return;const t=new THREE.CanvasTexture(q);t.colorSpace=THREE.SRGBColorSpace;m.material.map=t;m.material.color.set(0xffffff);m.material.needsUpdate=true})}}
function apriTutte(){modo="tutte";pag=i/PP|0;muro.visible=true;muro.userData.metti=true;menu=true;posto=true;riempi();disegna()}
function chiudiTutte(){modo="foto";muro.visible=false;giroM++;menu=false;disegna()}
function sfoglia(d){pag=(pag+d+pagine())%pagine();riempi();disegna()}

/* ---------- VR ---------- */
const mani=[],rc=new THREE.Raycaster(),vp=new THREE.Vector3(),vq=new THREE.Quaternion(),vd=new THREE.Vector3(),vs=new THREE.Vector3();
for(let k=0;k<2;k++){const c=R.xr.getController(k),l=new THREE.Mesh(new THREE.CylinderGeometry(.0018,.0035,1,8).rotateX(-Math.PI/2).translate(0,0,-.5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthTest:false,toneMapped:false})),p=new THREE.Mesh(new THREE.SphereGeometry(.012,12,8),new THREE.MeshBasicMaterial({color:0x0a84ff,depthTest:false,toneMapped:false}));l.renderOrder=22;p.renderOrder=23;l.visible=p.visible=false;c.add(l);scena.add(c,p);const m={c,l,p,src:null,col:null,b:{}};mani.push(m);
 c.addEventListener("connected",e=>{m.src=e.data;m.b={}});c.addEventListener("disconnected",()=>{m.src=null;l.visible=p.visible=false});
 c.addEventListener("select",()=>{const h=m.col;if(h&&h.id){AZ[h.id]();return}if(h&&h.foto!==undefined){i=h.foto;chiudiTutte();mostra();return}if(h)return;if(modo==="foto"){menu=!menu;posto=true;disegna()}})}
async function entra(){if(!L.length||sess)return;$("#vr").disabled=true;try{const s=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor","hand-tracking"]});sess=s;
  s.addEventListener("end",()=>{sess=null;menu=false;modo="foto";muro.visible=pan.visible=false;giroM++;giroN++;for(const m of mani)m.l.visible=m.p.visible=false;mondo.position.set(0,0,0);mondo.rotation.set(0,0,0);R.setAnimationLoop(null);sgombra([]);pagina();stato("Sei uscito dalla VR. Per chiudere del tutto premi il tasto Meta sul controller destro e scegli Esci.")});
  R.xr.setFramebufferScaleFactor(1.15);await R.xr.setSession(s);R.xr.setFoveation(.2);R.setAnimationLoop(ciclo);U.luce.value=0;mostrata=null;menu=true;posto=true;mostra()}
 catch(e){sess=null;stato("Non riesco ad avviare la VR: "+e.message)}finally{$("#vr").disabled=false}}
let tieniB=0;
function cicloVR(t){const x=R.xr.getCamera();vp.setFromMatrixPosition(x.matrixWorld);if(!vp.lengthSq())return;vq.setFromRotationMatrix(x.matrixWorld);vd.set(0,0,-1).applyQuaternion(vq);const a=Math.atan2(-vd.x,-vd.z);
 if(centra){centra=false;mondo.position.copy(vp);mondo.rotation.y=a}else{vs.copy(vp).sub(mondo.position);const l=vs.length();if(l>.3)mondo.position.addScaledVector(vs,(l-.3)/l)}
 if(muro.userData.metti){muro.userData.metti=false;muro.position.copy(vp);muro.rotation.y=a}
 sfera.visible=modo==="foto";if(posto){posto=false;const d=1.15,g2=modo==="tutte"?.78:.4;pan.position.set(vp.x-Math.sin(a)*d,vp.y-g2,vp.z-Math.cos(a)*d);pan.lookAt(vp)}pan.visible=menu;
 let id=null,car=null,bb=false;for(const m of mani){m.col=null;const on=m.src&&(menu||modo==="tutte");m.l.visible=!!on;m.p.visible=false;
  if(on){rc.ray.origin.setFromMatrixPosition(m.c.matrixWorld);rc.ray.direction.set(0,0,-1).transformDirection(m.c.matrixWorld);let h=menu?rc.intersectObject(pan,false)[0]:null;
   if(h){const X=h.uv.x*PW,Y=(1-h.uv.y)*PH,k=tasti.find(k=>X>=k.x&&X<=k.x+k.w&&Y>=k.y&&Y<=k.y+k.h);m.col=k?{id:k.id}:{};if(k)id=k.id}else if(modo==="tutte"){h=rc.intersectObjects(quadri,false)[0];if(h){m.col={foto:h.object.userData.i};car=h.object}}
   m.l.scale.z=h?h.distance:1.6;if(h){m.p.visible=true;m.p.position.copy(h.point)}}
  const gp=m.src&&m.src.gamepad;if(gp){const B=k=>!!(gp.buttons[k]&&gp.buttons[k].pressed),P=k=>B(k)&&!m.b[k],ax=gp.axes.length>3?gp.axes[2]:0;if(P(1))modo==="tutte"?chiudiTutte():apriTutte();if(P(3)||P(4)){centra=true;posto=true}if(P(5)&&modo==="foto"){menu=!menu;posto=true;disegna()}if(Math.abs(ax)>.7&&!m.b.ax)modo==="tutte"?sfoglia(ax>0?1:-1):vai(ax>0?1:-1);m.b.ax=Math.abs(ax)>(m.b.ax?.4:.7);const ay=gp.axes.length>3?gp.axes[3]:0;if(modo==='foto'&&Math.abs(ay)>.5&&Math.abs(ax)<.5){vicino(Math.exp(-ay*.011));m.b.ay=true}else if(m.b.ay){m.b.ay=false;ricorda()}bb=bb||B(5);for(let k=0;k<6;k++)m.b[k]=B(k)}}
 if(!bb)tieniB=0;else if(!tieniB)tieniB=t;else if(t-tieniB>1000){tieniB=0;esci();return}
 if(id!==sopra){sopra=id;disegna()}for(const m of quadri)m.scale.setScalar(m===car?1.1:1)}
let yaw=0,pit=0,mos=null,prima=0;
function ciclo(t){const dt=Math.min(.05,(t-prima)/1000||.016);prima=t;U.luce.value+=(luceM-U.luce.value)*(1-Math.exp(-dt*(luceM?8:22)));if(!luceM&&U.luce.value<.03)U.luce.value=0;U.ril.value+=(rilM-U.ril.value)*(1-Math.exp(-dt*3));
 if(R.xr.isPresenting)cicloVR(t);else{const w=cv.clientWidth||2,h=cv.clientHeight||2,d=Math.min(2,devicePixelRatio||1);if(R.getPixelRatio()!==d)R.setPixelRatio(d);if(cv.width!==(w*d|0)||cv.height!==(h*d|0))R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.rotation.set(pit,yaw,0,"YXZ");if(centra){centra=false;yaw=pit=0}sfera.visible=true}
 R.render(scena,cam)}

/* ---------- pagina ---------- */
const stato=s=>{$("#stato").textContent=s},titolo=()=>{if(L[i])$("#titolo").textContent=`${L[i].t} · ${i+1} di ${L.length}`};
const guarda=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){guarda.unobserve(e.target);const c=e.target,f=c.f;miniatura(f,()=>!sess&&c.isConnected).then(q=>{if(q)c.querySelector("canvas").getContext("2d").drawImage(q,0,0);else if(c.isConnected)setTimeout(()=>guarda.observe(c),1500)})}},{rootMargin:"200px"});
function pagina(){const q=$("#g");q.textContent="";guarda.disconnect();L.forEach((f,k)=>{const c=document.createElement("button");c.className="c";c.f=f;const m=document.createElement("canvas");m.width=360;m.height=235;const b=document.createElement("b");b.textContent=f.t;c.append(m,b);c.onclick=()=>{i=k;if(vrOk)entra();else apriQui()};q.append(c);guarda.observe(c)});
 $("#vr").disabled=!L.length;$("#vr").textContent=L.length?vrOk?"Entra nelle foto a 360°":"Guarda le foto a 360°":"Un momento…"}
function apriQui(){vista=true;$("#vista").classList.add("on");R.setAnimationLoop(ciclo);mostra()}
$("#vr").onclick=()=>vrOk?entra():apriQui();$("#pr").onclick=()=>vai(-1);$("#ne").onclick=()=>vai(1);$("#x").onclick=()=>{vista=false;giroN++;$("#vista").classList.remove("on");R.setAnimationLoop(null)};
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);mos=[e.clientX,e.clientY]});cv.addEventListener("pointerup",()=>mos=null);cv.addEventListener("pointercancel",()=>mos=null);cv.addEventListener("pointermove",e=>{if(!mos)return;const k=cam.fov/cv.clientHeight*Math.PI/180;yaw+=(e.clientX-mos[0])*k;pit=Math.max(-1.5,Math.min(1.5,pit+(e.clientY-mos[1])*k));mos=[e.clientX,e.clientY]});cv.addEventListener("wheel",e=>{e.preventDefault();cam.fov=Math.max(30,Math.min(95,cam.fov*(1+Math.sign(e.deltaY)*.07)))},{passive:false});
addEventListener("keydown",e=>{if(!vista)return;if(e.key==="ArrowLeft")vai(-1);if(e.key==="ArrowRight")vai(1);if(e.key==="Escape")$("#x").click()});

window.G77={U,misura,vicino,get vic(){return vic},R,cam,ciclo,mostra,vai,apriTutte,chiudiTutte,disegna,muro,pan,mini,pronte,get L(){return L},get i(){return i},get carico(){return carico},gira:(y,p)=>{yaw=y;pit=p}};
/* una finestra sola: se l'app viene riaperta, la pagina vecchia si chiude da se' */
const nata=performance.timeOrigin+Math.random();let vecchia=false;
try{const ch=new BroadcastChannel("g77-foto360");ch.onmessage=e=>{if(vecchia||typeof e.data!=="number")return;if(e.data<nata){ch.postMessage(nata);return}if(sess||e.data===nata)return;
  vecchia=true;R.setAnimationLoop(null);sgombra([]);window.close();setTimeout(()=>{document.body.textContent="G77 Foto 360 è già aperta nell'altra finestra: questa la puoi chiudere.";document.body.style.cssText="background:#000;color:#fff;font:22px sans-serif;padding:40px"},400)};ch.postMessage(nata)}catch(e){}
(async()=>{setTimeout(()=>{const s=$("#splash");s.style.opacity=0;setTimeout(()=>s.remove(),700)},1800);
 /* le versioni vecchie tenevano qui dentro tutte le copie delle foto, anche quelle in bianco e nero: via */
 try{indexedDB.deleteDatabase("g77-foto360")}catch(e){}
 try{vrOk=!!(navigator.xr&&await navigator.xr.isSessionSupported("immersive-vr"))}catch(e){}
 for(;!vecchia;){try{if(!sess&&!vista&&await elenco())pagina();if(!sess)stato(L.length?`${L.length} foto a colori.`:"Nessuna foto: collega il visore al PC con il cavo e apri G77 Foto 360 sul PC.")}catch(e){console.warn(e);if(!L.length)stato("Aspetto le foto…")}await dorme(L.length?60000:3000)}})();
