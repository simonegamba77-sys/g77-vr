/* G77 Foto 360 per il visore - by Simone Gamba
   Leggera apposta: in memoria c'e' solo la foto che guardi e la prossima. Si vedono solo foto gia' complete tutto intorno. */
import * as THREE from "../../lib/three.js";
const $=s=>document.querySelector(s),dorme=ms=>new Promise(r=>setTimeout(r,ms));
let L=[],i=0,sess=null,vrOk=false,vista=false;

/* ---------- elenco ---------- */
const turno=n=>/mozzo|crocette|dorotina|masnada/i.test(n)?0:/bergamo|atalanta|balzer|porta nuova|san ?marco|ospedale maggiore|alpini/i.test(n)?1:2;
const pulito=n=>{let t=n.replace(/\.[a-z0-9]+$/i,"").replace(/[ .(_-]*colou?r[ie]?\b\)?/ig," ").replace(/\s+/g," ").replace(/[ .]+$/,"").trim();if(!t||/^[\d_ n-]+$/.test(t))t="Foto";return t[0].toUpperCase()+t.slice(1)};
async function elenco(){const r=await fetch("/lista.json",{cache:"no-store"});if(!r.ok)throw new Error("elenco "+r.status);const j=await r.json(),ora=L[i]&&L[i].p;
 const n=j.foto.filter(f=>f.p&&f.r).map(f=>({...f,t:pulito(f.n),o:turno(f.n)})).sort((a,b)=>a.o-b.o||a.t.localeCompare(b.t,"it",{numeric:true}));
 const firma=n.map(f=>f.p+f.w).join();if(firma===elenco.f)return false;elenco.f=firma;L=n;if(ora)i=Math.max(0,L.findIndex(f=>f.p===ora));return true}

/* ---------- foto: si scaricano e si aprono una alla volta ---------- */
const url=f=>f.m?"/migliorata/"+f.m:"/foto/"+f.i;
async function immagine(u,opz){const r=await fetch(u);if(!r.ok)throw new Error(u+" "+r.status);return createImageBitmap(await r.blob(),{premultiplyAlpha:"none",...opz})}
const pronte=new Map();/* chiave -> promessa di {a,s}: al massimo due */
function prendi(f){const k=f.p+f.w;if(!pronte.has(k)){const p=Promise.all([immagine(url(f)),immagine("/scena/"+f.p)]).then(([a,s])=>({a,s}));p.catch(()=>pronte.delete(k));pronte.set(k,p)}return pronte.get(k)}
function sgombra(tieni){for(const[k,p]of pronte)if(!tieni.includes(k)){pronte.delete(k);p.then(o=>{o.a.close();o.s.close()},()=>{})}}

/* ---------- scena ---------- */
const cv=$("#cv"),R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});R.xr.enabled=true;R.xr.setReferenceSpaceType("local");R.setClearColor(0);
const scena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.05,200);
const nera=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);nera.needsUpdate=true;
const U={foto:{value:nera},giro:{value:nera},rit:{value:new THREE.Vector4(0,0,1,1)},t:{value:new THREE.Vector2(1,1)},luce:{value:0}};
/* una sfera lontana centrata sugli occhi: nessuna deformazione. La foto vera sta davanti, alla sua grandezza naturale */
const geo=(()=>{const NX=96,NY=64,p=[],u=[],x=[];for(let b=0;b<=NY;b++)for(let a=0;a<=NX;a++){const lo=(a/NX-.5)*2*Math.PI,la=(.5-b/NY)*Math.PI;p.push(Math.sin(lo)*Math.cos(la),Math.sin(la),-Math.cos(lo)*Math.cos(la));u.push(a/NX,b/NY)}for(let b=0;b<NY;b++)for(let a=0;a<NX;a++){const q=b*(NX+1)+a;x.push(q,q+1,q+NX+1,q+1,q+NX+2,q+NX+1)}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(u,2));g.setIndex(x);return g})();
const sfera=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:"varying vec2 q;varying vec3 d;void main(){q=uv;d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*60.,1.);}",
 fragmentShader:`uniform sampler2D foto,giro;uniform vec4 rit;uniform vec2 t;uniform float luce;varying vec2 q;varying vec3 d;
void main(){vec3 c=texture2D(giro,q).rgb;float z=max(-d.z,.02);vec2 m=vec2(d.x,d.y)/z/t;
 vec3 o=texture2D(foto,mix(rit.xy,rit.zw,clamp(vec2(.5+.5*m.x,.5-.5*m.y),0.,1.))).rgb;
 float k=d.z>-.02?1.:smoothstep(.76,.98,max(abs(m.x),abs(m.y)));gl_FragColor=vec4(mix(o,c,k)*luce,1.);}`}));
sfera.frustumCulled=false;sfera.renderOrder=0;const mondo=new THREE.Group();mondo.add(sfera);scena.add(mondo);
const tex=(b,giro)=>{const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());if(giro)t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t};
let luceM=0,giroN=0,carico=false,centra=false,mostrata=null,errore="";
async function mostra(){const f=L[i];if(!f)return;const n=++giroN,k=f.p+f.w;carico=true;errore="";disegna();titolo();
 try{sgombra([k,mostrata]);const o=await prendi(f);if(n!==giroN)return;
  luceM=0;for(let a=0;a<40&&U.luce.value>.02;a++)await dorme(12);if(n!==giroN)return;
  const a=tex(o.a),s=tex(o.s,true);R.initTexture(a);R.initTexture(s);for(const x of["foto","giro"])if(U[x].value!==nera)U[x].value.dispose();
  U.foto.value=a;U.giro.value=s;U.rit.value.set(...f.r.slice(0,4));U.t.value.set(f.r[4],f.r[5]);mostrata=k;centra=true;luceM=1;
  if(L.length>1){const p=L[(i+1)%L.length];await dorme(400);if(n!==giroN)return;sgombra([k,p.p+p.w]);prendi(p).catch(()=>{})}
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
 T("pr","◀",40,140,490,120);T("ne","▶",570,140,490,120);T("tutte",gal?"Torna alla foto":"Tutte le foto",40,280,490,110,"#0a6be0");T("esci","Esci",570,280,490,110,"#8c2f2f");pt.needsUpdate=true}
const AZ={pr:()=>modo==="tutte"?sfoglia(-1):vai(-1),ne:()=>modo==="tutte"?sfoglia(1):vai(1),tutte:()=>modo==="tutte"?chiudiTutte():apriTutte(),esci:()=>esci()};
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
const mani=[],rc=new THREE.Raycaster(),vp=new THREE.Vector3(),vq=new THREE.Quaternion(),vd=new THREE.Vector3();
for(let k=0;k<2;k++){const c=R.xr.getController(k),l=new THREE.Mesh(new THREE.CylinderGeometry(.0018,.0035,1,8).rotateX(-Math.PI/2).translate(0,0,-.5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthTest:false,toneMapped:false})),p=new THREE.Mesh(new THREE.SphereGeometry(.012,12,8),new THREE.MeshBasicMaterial({color:0x0a84ff,depthTest:false,toneMapped:false}));l.renderOrder=22;p.renderOrder=23;l.visible=p.visible=false;c.add(l);scena.add(c,p);const m={c,l,p,src:null,col:null,b:{}};mani.push(m);
 c.addEventListener("connected",e=>{m.src=e.data;m.b={}});c.addEventListener("disconnected",()=>{m.src=null;l.visible=p.visible=false});
 c.addEventListener("select",()=>{const h=m.col;if(h&&h.id){AZ[h.id]();return}if(h&&h.foto!==undefined){i=h.foto;chiudiTutte();mostra();return}if(h)return;if(modo==="foto"){menu=!menu;posto=true;disegna()}})}
async function entra(){if(!L.length||sess)return;$("#vr").disabled=true;try{const s=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor","hand-tracking"]});sess=s;
  s.addEventListener("end",()=>{sess=null;menu=false;modo="foto";muro.visible=pan.visible=false;giroM++;giroN++;for(const m of mani)m.l.visible=m.p.visible=false;mondo.position.set(0,0,0);mondo.rotation.set(0,0,0);R.setAnimationLoop(null);sgombra([]);pagina();stato("Sei uscito dalla VR. Per chiudere del tutto premi il tasto Meta sul controller destro e scegli Esci.")});
  R.xr.setFramebufferScaleFactor(1.15);await R.xr.setSession(s);R.xr.setFoveation(.2);R.setAnimationLoop(ciclo);U.luce.value=0;mostrata=null;menu=true;posto=true;mostra()}
 catch(e){sess=null;stato("Non riesco ad avviare la VR: "+e.message)}finally{$("#vr").disabled=false}}
let tieniB=0;
function cicloVR(t){const x=R.xr.getCamera();vp.setFromMatrixPosition(x.matrixWorld);if(!vp.lengthSq())return;vq.setFromRotationMatrix(x.matrixWorld);vd.set(0,0,-1).applyQuaternion(vq);const a=Math.atan2(-vd.x,-vd.z);
 mondo.position.copy(vp);if(centra){centra=false;mondo.rotation.y=a}
 if(muro.userData.metti){muro.userData.metti=false;muro.position.copy(vp);muro.rotation.y=a}
 sfera.visible=modo==="foto";if(posto){posto=false;const d=1.15,g2=modo==="tutte"?.78:.4;pan.position.set(vp.x-Math.sin(a)*d,vp.y-g2,vp.z-Math.cos(a)*d);pan.lookAt(vp)}pan.visible=menu;
 let id=null,car=null,bb=false;for(const m of mani){m.col=null;const on=m.src&&(menu||modo==="tutte");m.l.visible=!!on;m.p.visible=false;
  if(on){rc.ray.origin.setFromMatrixPosition(m.c.matrixWorld);rc.ray.direction.set(0,0,-1).transformDirection(m.c.matrixWorld);let h=menu?rc.intersectObject(pan,false)[0]:null;
   if(h){const X=h.uv.x*PW,Y=(1-h.uv.y)*PH,k=tasti.find(k=>X>=k.x&&X<=k.x+k.w&&Y>=k.y&&Y<=k.y+k.h);m.col=k?{id:k.id}:{};if(k)id=k.id}else if(modo==="tutte"){h=rc.intersectObjects(quadri,false)[0];if(h){m.col={foto:h.object.userData.i};car=h.object}}
   m.l.scale.z=h?h.distance:1.6;if(h){m.p.visible=true;m.p.position.copy(h.point)}}
  const gp=m.src&&m.src.gamepad;if(gp){const B=k=>!!(gp.buttons[k]&&gp.buttons[k].pressed),P=k=>B(k)&&!m.b[k],ax=gp.axes.length>3?gp.axes[2]:0;if(P(1))modo==="tutte"?chiudiTutte():apriTutte();if(P(3)||P(4)){centra=true;posto=true}if(P(5)&&modo==="foto"){menu=!menu;posto=true;disegna()}if(Math.abs(ax)>.7&&!m.b.ax)modo==="tutte"?sfoglia(ax>0?1:-1):vai(ax>0?1:-1);m.b.ax=Math.abs(ax)>(m.b.ax?.4:.7);bb=bb||B(5);for(let k=0;k<6;k++)m.b[k]=B(k)}}
 if(!bb)tieniB=0;else if(!tieniB)tieniB=t;else if(t-tieniB>1000){tieniB=0;esci();return}
 if(id!==sopra){sopra=id;disegna()}for(const m of quadri)m.scale.setScalar(m===car?1.1:1)}
let yaw=0,pit=0,mos=null,prima=0;
function ciclo(t){const dt=Math.min(.05,(t-prima)/1000||.016);prima=t;U.luce.value+=(luceM-U.luce.value)*(1-Math.exp(-dt*(luceM?8:22)));if(!luceM&&U.luce.value<.03)U.luce.value=0;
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

window.G77={U,R,cam,ciclo,mostra,vai,apriTutte,chiudiTutte,disegna,muro,pan,mini,pronte,get L(){return L},get i(){return i},get carico(){return carico},gira:(y,p)=>{yaw=y;pit=p}};
(async()=>{setTimeout(()=>{const s=$("#splash");s.style.opacity=0;setTimeout(()=>s.remove(),700)},1800);
 /* le versioni vecchie tenevano qui dentro tutte le copie delle foto, anche quelle in bianco e nero: via */
 try{indexedDB.deleteDatabase("g77-foto360")}catch(e){}
 try{vrOk=!!(navigator.xr&&await navigator.xr.isSessionSupported("immersive-vr"))}catch(e){}
 for(;;){try{if(!sess&&!vista&&await elenco())pagina();if(!sess)stato(L.length?`${L.length} foto pronte. Le altre arrivano dal PC man mano che sono complete.`:"Nessuna foto ancora pronta: collega il visore al PC con il cavo e apri G77 Foto 360 sul PC.")}catch(e){console.warn(e);if(!L.length)stato("Aspetto le foto…")}await dorme(L.length?60000:3000)}})();
