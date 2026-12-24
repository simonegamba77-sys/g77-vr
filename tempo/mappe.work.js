/* G77 Volo - by Simone Gamba. Lavora in disparte: scarica foto, rilievo ed edifici e prepara i pezzi di mondo, cosi' il visore non scatta. */
import {antico} from "./antico.js?v=a23";
import {Earcut} from "./earcut.js?v=a23";
const PI=Math.PI,N=24,V1=N+1;
const cv=new OffscreenCanvas(256,256),cx=cv.getContext("2d",{willReadFrequently:true});
const merc=y=>Math.atan(Math.sinh(PI*(1-2*y)));
const vivi=new Map();
async function prendi(u,ms,ab){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);const f=()=>c.abort();ab&&ab.addEventListener("abort",f);try{const r=await fetch(u,{signal:c.signal,mode:"cors"});if(!r.ok)throw r.status;return r}finally{clearTimeout(t);ab&&ab.removeEventListener("abort",f)}}
async function foto(u,ab,ms=9000){const b=await (await prendi(u,ms,ab)).blob();if(!/image/.test(b.type))throw"noimg";return createImageBitmap(b)}
/* un server che non risponde viene saltato, senza far aspettare */
const guasti=new Map();const casa=u=>u.split("/")[2];
const buono=u=>{const g=guasti.get(casa(u));return!g||g.n<4||Date.now()>g.t};
const esito=(u,ok,e)=>{const h=casa(u);if(ok)guasti.delete(h);else if(!(e>=400&&e<500)&&e!=="vuota"){const g=guasti.get(h)||{n:0,t:0};g.n++;g.t=Date.now()+45000;guasti.set(h,g)}};
/* --- rilievo --- */
/* toglie le "punte" sbagliate dei dati: pochi punti isolati molto piu' alti di tutto cio' che hanno intorno */
function spunta(a,m){const r=4,th=r*m*1.5+70,q=[-r*257,-r*256,-r*255,-r,r,r*255,r*256,r*257],f=[];for(let y=r;y<256-r;y++)for(let x=r;x<256-r;x++){const k=y*256+x,h=a[k];if(h<th||h-a[k-r]<th||h-a[k+r]<th&&h-a[k-r*256]<th)continue;const n=q.map(d=>a[k+d]).sort((p,c)=>p-c);if(h-n[5]>th)f.push(k,(n[2]+n[3]+n[4])/3)}for(let i=0;i<f.length;i+=2)a[f[i]]=f[i+1];if(f.length)/* e il bordo della punta */for(let i=0;i<f.length;i+=2)for(let b=-3;b<=3;b++)for(let c=-3;c<=3;c++){const k=f[i]+b*256+c;if(k>=0&&k<65536&&a[k]-f[i+1]>th*.35)a[k]=f[i+1]}return f.length/2}
const HC=new Map();
function alt(B,z,x,y){const k=B.id+z+"/"+x+"/"+y;let p=HC.get(k);if(p){HC.delete(k);HC.set(k,p);return p}
 p=(async()=>{let a=null;for(let i=0;i<2&&!a;i++)try{const u=B.h.replace("{z}",z).replace("{x}",x).replace("{y}",y),b=await foto(u,null,12000);cx.globalCompositeOperation="copy";cx.drawImage(b,0,0,256,256);b.close();const d=cx.getImageData(0,0,256,256).data;a=new Float32Array(65536);
   if(B.hk==="t")for(let i=0;i<65536;i++){const j=i*4,h=d[j]*256+d[j+1]+d[j+2]/256-32768;a[i]=h<0?(h>-440&&B.sotto?h:0):h>8900?0:h}
   if(B.hk==="t")spunta(a,40075017*Math.cos(merc((y+.5)/2**z))/2**z/256);
   else{const o=new Float32Array(65536);for(let i=0;i<65536;i++)o[i]=B.h0+d[i*4]/255*(B.h1-B.h0);const r=2;/* toglie i gradini */for(let q=0;q<2;q++){for(let y=0;y<256;y++)for(let x=0;x<256;x++){let s=0,n=0;for(let e=-r;e<=r;e++){const X=x+e;if(X<0||X>255)continue;s+=o[y*256+X];n++}a[y*256+x]=s/n}for(let y=0;y<256;y++)for(let x=0;x<256;x++){let s=0,n=0;for(let e=-r;e<=r;e++){const Y=y+e;if(Y<0||Y>255)continue;s+=a[Y*256+x];n++}o[y*256+x]=s/n}}a=o}}catch(e){}
  if(!a){HC.delete(k)}return a})();HC.set(k,p);if(HC.size>70){const f=HC.keys().next().value;HC.delete(f)}return p}
const camp=(a,u,v)=>{u=Math.min(254.999,Math.max(0,u*256-.5));v=Math.min(254.999,Math.max(0,v*256-.5));const i=u|0,j=v|0,f=u-i,g=v-j,k=j*256+i;return(a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+256]*(1-f)+a[k+257]*f)*g};
async function quota(B,z,x,y){const hz=Math.max(0,Math.min(z-B.hd,B.hmax)),f=2**(z-hz),hx=Math.floor(x/f),hy=Math.floor(y/f),a=await alt(B,hz,hx,hy);if(a)return{a,s:(u,v)=>camp(a,(x+u)/f-hx,(y+v)/f-hy)};return null}
const geo=(B,z,X,Y)=>B.eq?[PI/2-Y/2**z*PI,X/2**z*PI-PI]:[merc(Y/2**z),X/2**z*2*PI-PI];
const ecef=(la,lo,r,o,i)=>{const c=Math.cos(la);o[i]=r*c*Math.cos(lo);o[i+1]=r*Math.sin(la);o[i+2]=-r*c*Math.sin(lo)};
/* --- un tassello --- */
async function tassello(m){const{B,z,x,y}=m,ab=new AbortController();vivi.set(m.id,ab);try{
 const q=quota(B,z,x,y);let bm=null,src=-1;
 if(m.antico){bm=await antico(z,x,y);src=0}else if(m.dis){bm=await dipinto(m);src=0}
 for(let i=0;i<m.u.length&&!bm;i++){const u=m.u[i];if(!u||!buono(u)&&i<m.u.length-1)continue;try{const b=await foto(u,ab.signal,i<m.u.length-1?7000:14000);
   if(m.ctrl&&i<m.u.length-1){cx.globalCompositeOperation="copy";cx.drawImage(b,0,0,16,16);const d=cx.getImageData(0,0,16,16).data;let w=0;for(let k=0;k<1024;k+=4){const s=d[k]+d[k+1]+d[k+2];if(s>756||s<6||d[k+3]<200)w++}if(w>20){b.close();throw"vuota"}}
   esito(u,1);bm=b;src=i}catch(e){if(ab.signal.aborted)throw"via";esito(u,0,e)}}
 if(!bm)throw"nofoto";
 /* il satellite colora il mare aperto con una tinta piatta piu' chiara: la porto al colore del mare vero sotto costa */
 if(m.mare&&src===0&&!m.dis){const c=new OffscreenCanvas(256,256),g=c.getContext("2d",{willReadFrequently:true});g.drawImage(bm,0,0);const I=g.getImageData(0,0,256,256),d=I.data;let n=0;for(let i=0;i<d.length;i+=4){const a=Math.abs(d[i]-17.5),b=Math.abs(d[i+1]-33),c=Math.abs(d[i+2]-57.5);const k=Math.min(1,Math.max(0,1.6-Math.max(a/4,b/4,c/5)*.8));if(k>0){d[i]-=9*k;d[i+1]-=10*k;d[i+2]-=12*k;n++}}if(n>200){g.putImageData(I,0,0);bm.close();bm=c.transferToImageBitmap()}}
 if(m.ombra){try{const o=await foto(m.ombra,ab.signal);const c=new OffscreenCanvas(256,256),g=c.getContext("2d");g.drawImage(bm,0,0,256,256);g.globalCompositeOperation=m.om||"overlay";g.globalAlpha=m.of;g.drawImage(o,0,0,256,256);o.close();bm.close();bm=c.transferToImageBitmap()}catch(e){if(ab.signal.aborted)throw"via"}}
 const H=await q;if(ab.signal.aborted)throw"via";
 const h=new Float32Array(V1*V1);let mi=1e9,ma=-1e9;for(let j=0;j<V1;j++)for(let i=0;i<V1;i++){const e=H?H.s(i/N,j/N):0;h[j*V1+i]=e;if(e<mi)mi=e;if(e>ma)ma=e}
 const[la,lo]=geo(B,z,x+.5,y+.5),C=[0,0,0];ecef(la,lo,B.R+(mi+ma)/2,C,0);const P=new Float32Array((V1*V1+4*V1)*3),t=[0,0,0];
 const giu=B.R*2*PI/2**z*(B.eq?.5:Math.cos(la))*.03+20;let R2=0;const met=(i,j,d,k)=>{const[a,b]=geo(B,z,x+i/N,y+j/N);ecef(a,b,B.R+h[j*V1+i]-d,t,0);for(let q=0;q<3;q++)P[k*3+q]=t[q]-C[q];const r=P[k*3]**2+P[k*3+1]**2+P[k*3+2]**2;if(r>R2)R2=r};
 for(let j=0;j<V1;j++)for(let i=0;i<V1;i++)met(i,j,0,j*V1+i);let k=V1*V1;for(let i=0;i<V1;i++)met(i,0,giu,k++);for(let i=0;i<V1;i++)met(i,N,giu,k++);for(let j=0;j<V1;j++)met(0,j,giu,k++);for(let j=0;j<V1;j++)met(N,j,giu,k++);
 postMessage({id:m.id,ok:1,bm,P,C,h,r:Math.sqrt(R2),src,nh:!H},[bm,P.buffer,h.buffer])
 }catch(e){postMessage({id:m.id,ok:0,via:e==="via"})}finally{vivi.delete(m.id)}}
/* --- edifici: legge le mappe OpenStreetMap a pezzi (formato MVT) --- */
function leggi(buf){const b=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder();const vi=s=>{let r=0,m=1,c;do{c=b[s.p++];r+=(c&127)*m;m*=128}while(c>127);return r};
 const campi=(s,e,f)=>{const S={p:s};while(S.p<e){const t=vi(S),n=t>>>3,w=t&7;if(w===2){const l=vi(S);f(n,S.p,S.p+l,2);S.p+=l}else if(w===0)f(n,vi(S),0,0);else if(w===5){f(n,S.p,0,5);S.p+=4}else{f(n,S.p,0,1);S.p+=8}}};
 const O={};campi(0,b.length,(n,s,e)=>{if(n!==3)return;let nome="";campi(s,e,(n,s,e,w)=>{if(n===1&&w===2)nome=td.decode(b.subarray(s,e))});if(!STRATI.has(nome))return;
 const K=[],V=[],F=[];let ext=4096;campi(s,e,(n,s,e,w)=>{if(n===3)K.push(td.decode(b.subarray(s,e)));else if(n===5)ext=s;else if(n===4){let v=null;campi(s,e,(n,s,e,w)=>{v=n===1?td.decode(b.subarray(s,e)):n===2?dv.getFloat32(s,true):n===3?dv.getFloat64(s,true):n===6?(s%2?-(s+1)/2:s/2):s});V.push(v)}else if(n===2)F.push([s,e])});
 const f=[];for(const[s,e]of F){let tg=[],g=null,ty=0;campi(s,e,(n,s,e,w)=>{if(n===2){const S={p:s};while(S.p<e)tg.push(vi(S))}else if(n===3)ty=s;else if(n===4){const S={p:s},R=[];let r=null,X=0,Y=0;const zz=()=>{const v=vi(S);return v%2?-(v+1)/2:v/2};while(S.p<e){const c=vi(S),op=c&7,k=c>>>3;if(op===7)continue;for(let i=0;i<k;i++){X+=zz();Y+=zz();if(op===1){r=[];R.push(r)}r.push(X,Y)}}g=R}});
  if(!g)continue;const o={};for(let i=0;i<tg.length;i+=2)o[K[tg[i]]]=V[tg[i+1]];f.push({g,ty,o})}O[nome]={f,ext}});return O}
const STRATI=new Set(["building","transportation","water","waterway","landcover","park","landuse"]);
const VC=new Map();function vett(u){let p=VC.get(u);if(p){VC.delete(u);VC.set(u,p);return p}p=prendi(u,15000).then(r=>r.arrayBuffer()).then(leggi);p.catch(()=>VC.delete(u));VC.set(u,p);if(VC.size>14)VC.delete(VC.keys().next().value);return p}
/* da vicino, dove manca la foto aerea nitida: foto satellitare ingrandita con strade, acqua e verde veri disegnati sopra */
const FC=new Map();function base14(u){let p=FC.get(u);if(!p){p=foto(u,null,14000);p.catch(()=>FC.delete(u));FC.set(u,p);if(FC.size>14){const k=FC.keys().next().value;FC.get(k).then(b=>b.close()).catch(()=>{});FC.delete(k)}}return p}
let GR=null;const grana=()=>{if(GR)return GR;GR=new OffscreenCanvas(256,256);const g=GR.getContext("2d"),d=g.createImageData(256,256);for(let i=0;i<65536;i++){const v=128+(Math.random()-.5)*70;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=255}g.putImageData(d,0,0);return GR};
let CH=null;const chiome=()=>{if(CH)return CH;CH=new OffscreenCanvas(256,256);const g=CH.getContext("2d");g.fillStyle="rgb(9,20,9)";g.fillRect(0,0,256,256);let s=7;const R=()=>{s=(s*16807)%2147483647;return s/2147483647};const A=[];for(let i=0;i<620;i++)A.push([R()*256,R()*256,5+R()*7.5,R()]);A.sort((a,b)=>a[2]-b[2]);for(const[a,b,r,q]of A)for(const dx of[-256,0,256])for(const dy of[-256,0,256]){const X=a+dx,Y=b+dy;if(X<-20||Y<-20||X>276||Y>276)continue;g.fillStyle="rgba(0,6,2,.5)";g.beginPath();g.arc(X-r*.35,Y+r*.35,r,0,7);g.fill();const d=g.createRadialGradient(X+r*.35,Y-r*.35,0,X,Y,r),v=26+q*22;d.addColorStop(0,`rgb(${v*1.5|0},${v*1.75|0},${v*.75|0})`);d.addColorStop(1,`rgb(${v*.45|0},${v*.75|0},${v*.35|0})`);g.fillStyle=d;g.beginPath();g.arc(X,Y,r,0,7);g.fill()}return CH};
const LAR={motorway:22,trunk:18,primary:14,secondary:12,tertiary:9.5,minor:7,service:4,track:3,path:2,rail:5,transit:4,pier:5};
async function dipinto(m){const{z,x,y}=m,f=2**(z-14),X=Math.floor(x/f),Y=Math.floor(y/f),n=512,c=new OffscreenCanvas(n,n),g=c.getContext("2d");const[b,V]=await Promise.all([base14(m.dis.f),vett(m.dis.v).catch(()=>({}))]);const q=256/f,sx=(x-X*f)*q,sy=(y-Y*f)*q;g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(b,sx,sy,q,q,0,0,n,n);
 const la=merc((y+.5)/2**z),mpx=2*PI*6378137*Math.cos(la)/2**z/n;const via=(r,k)=>{for(let i=0;i<r.length;i+=2){const a=r[i]*k-(x-X*f)*n,b=r[i+1]*k-(y-Y*f)*n;i?g.lineTo(a,b):g.moveTo(a,b)}};
 const pieno=(L,fl,st)=>{const S=V[L];if(!S)return;const k=n*f/S.ext;for(const e of S.f)if(e.ty===3&&fl(e.o)){g.beginPath();for(const r of e.g){via(r,k);g.closePath()}g.fillStyle=typeof st==="function"?st(e.o):st;g.fill("evenodd")}};
 pieno("landcover",o=>o.class==="wood","rgba(18,38,14,.42)");
 /* chiome degli alberi, continue da un pezzo all'altro */{const S=V.landcover;if(S){const k=n*f/S.ext,sc=140/256/mpx,ox=-((x*n*mpx)%140)/mpx,oy=-((y*n*mpx)%140)/mpx;const pt=g.createPattern(chiome(),"repeat");pt.setTransform(new DOMMatrix([sc,0,0,sc,ox,oy]));g.save();g.globalAlpha=.72;g.fillStyle=pt;g.beginPath();let c=0;for(const e of S.f)if(e.ty===3&&e.o.class==="wood"){for(const r of e.g){via(r,k);g.closePath()}c=1}if(c)g.fill("evenodd");g.restore()}}pieno("landcover",o=>o.class==="grass","rgba(48,72,26,.4)");pieno("water",()=>1,"rgba(20,44,52,.82)");
 pieno("building",()=>1,"rgba(30,24,20,.5)");const S=V.transportation;if(S){const k=n*f/S.ext;g.lineCap="round";g.lineJoin="round";for(const pass of[0,1])for(const e of S.f){const w=LAR[e.o.class];if(e.ty!==2||!w||e.o.brunnel==="tunnel")continue;g.beginPath();for(const r of e.g)via(r,k);const l=Math.max(.8,w/mpx);if(!pass){g.lineWidth=l+Math.max(1,3/mpx);g.strokeStyle="rgba(120,112,100,.4)"}else{g.lineWidth=l;g.strokeStyle=e.o.class==="path"||e.o.class==="track"?"rgba(150,132,104,.75)":e.o.class==="rail"||e.o.class==="transit"?"rgba(60,54,50,.75)":"rgba(74,73,74,.86)"}g.stroke()}}
 g.globalCompositeOperation="overlay";g.globalAlpha=.55;g.imageSmoothingEnabled=false;const p=g.createPattern(grana(),"repeat");g.fillStyle=p;g.fillRect(0,0,n,n);return c.transferToImageBitmap()}
const area=r=>{let a=0;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)a+=(r[j]-r[i])*(r[i+1]+r[j+1]);return a/2};
const TINTE=[[232,216,186],[222,190,140],[236,226,206],[214,170,128],[204,196,184],[226,204,170],[210,186,160],[240,232,220]],GRIGI=[[196,194,190],[176,170,162],[210,204,196],[150,128,112],[168,158,150],[188,182,178]];
async function edifici(m){const{B,x,y}=m,z=14;try{const V=await vett(m.u),{f:f0,ext}=V.building||{f:[],ext:4096},f=[];for(const e of f0){if(e.ty!==3||e.o.hide_3d)continue;let p=null,s=0;for(const r of e.g){const a=area(r);if(!s)s=Math.sign(a);if(a*s>0){p={g:[r],h:e.o.render_height||0,b:e.o.render_min_height||0};f.push(p)}else if(p)p.g.push(r)}}const H=await quota(B,z,x,y);if(!H)throw"noh";
 let bm=null;if(m.foto){const n=m.nf,c=new OffscreenCanvas(256*n,256*n),g=c.getContext("2d");const r=await Promise.all(m.foto.map((u,i)=>foto(u,null,12000).then(b=>{g.drawImage(b,(i%n)*256,(i/n|0)*256,256,256);b.close();return 1}).catch(()=>0)));if(r.reduce((a,b)=>a+b,0)>=r.length*.8)bm=c.transferToImageBitmap()}
 const[la,lo]=geo(B,z,x+.5,y+.5),C=[0,0,0],gc=H.s(.5,.5);ecef(la,lo,B.R+gc,C,0);const mu=2*PI*B.R/2**z*Math.cos(la)/ext;
 for(const e of f)e.a=Math.abs(area(e.g[0]))*mu*mu;f.sort((a,b)=>b.a*(1+b.h/12)-a.a*(1+a.h/12));
 const bu=m.buchi.map(([a,b,r])=>{const n=2**z;return[((b+180)/360*n-x)*ext,((1-Math.asinh(Math.tan(a*PI/180))/PI)/2*n-y)*ext,r/mu]});
 const M=[{p:[],c:[],u:[]},{p:[],c:[],u:[]},{p:[],c:[],u:[]}],t=[0,0,0];let tri=0;const pt=(X,Y,h)=>{const[a,b]=geo(B,z,x+X/ext,y+Y/ext);ecef(a,b,B.R+h,t,0);return[t[0]-C[0],t[1]-C[1],t[2]-C[2]]};
 for(const e of f){if(tri>m.max)break;let h=e.h||6;if(e.a<18)continue;const r0=e.g[0];let sx=0,sy=0;for(let i=0;i<r0.length;i+=2){sx+=r0[i];sy+=r0[i+1]}sx/=r0.length/2;sy/=r0.length/2;if(sx<0||sy<0||sx>=ext||sy>=ext||bu.some(b=>Math.hypot(b[0]-sx,b[1]-sy)<b[2]))continue;
  const s=((sx*73856093)^(sy*19349663))>>>0,g=H.s(sx/ext,sy/ext);if(!e.h||e.h<=5)h=e.a>90?7+(s%5)*1.8:5;const T=m.caldo?TINTE:GRIGI,b=T[s%T.length],base=e.b?g+e.b:g-6,top=g+h,alto=h>58||(!m.caldo&&h>34),W=M[alto?1:0],pass=alto?40:18;
  /* anelli: il primo fuori, i buchi col verso opposto */let poli=[];for(const r of e.g){if(area(r)*area(r0)>0)poli.push([r]);else if(poli.length)poli[poli.length-1].push(r)}
  for(const po of poli){for(const r of po){let d=0;const n=r.length/2;const vs=area(r0)>0;for(let i=0;i<n;i++){const j=(i+1)%n,X0=r[i*2],Y0=r[i*2+1],X1=r[j*2],Y1=r[j*2+1],l=Math.hypot(X1-X0,Y1-Y0)*mu;if(l<.6)continue;
     /* sul bordo del pezzo non si vede */const nx=(Y1-Y0),ny=-(X1-X0),nl=Math.hypot(nx,ny)||1,sg=vs?1:-1,lu=.66+.34*Math.max(0,(nx*.55+ny*.6)/nl*-sg)+.1*((nx/nl*sg)>0?0:1),c=[b[0]*lu,b[1]*lu,b[2]*lu];
     const a=pt(X0,Y0,base),e2=pt(X1,Y1,base),c2=pt(X1,Y1,top),f2=pt(X0,Y0,top),u0=d/pass,u1=(d+l)/pass,v1=(top-base)/pass;W.p.push(...a,...e2,...c2,...a,...c2,...f2);for(let k=0;k<6;k++){const w=(k===0||k===1||k===3)?.8:1;W.c.push(c[0]*w,c[1]*w,c[2]*w)}W.u.push(u0,0,u1,0,u1,v1,u0,0,u1,v1,u0,v1);d+=l;tri+=2}}
   const pl=[],ho=[];for(const r of po){if(pl.length)ho.push(pl.length/2);for(const q of r)pl.push(q)}const ix=Earcut.triangulate(pl,ho);tri+=ix.length/3;const R=M[2],k=.86+(s%7)*.035,co=bm?[235,235,235]:m.caldo?[232*k,196*k,176*k]:[150*k,146*k,140*k];
   for(const i of ix){R.p.push(...pt(pl[i*2],pl[i*2+1],top));R.c.push(...co);if(bm)R.u.push(pl[i*2]/ext,pl[i*2+1]/ext);else R.u.push(pl[i*2]*mu/6,pl[i*2+1]*mu/6)}}}
 const out=M.map(q=>({p:new Float32Array(q.p),c:new Uint8Array(q.c.map(v=>Math.min(255,v))),u:new Float32Array(q.u)})),tr=[];for(const o of out)tr.push(o.p.buffer,o.c.buffer,o.u.buffer);if(bm)tr.push(bm);
 postMessage({id:m.id,ok:1,M:out,C,bm,tri},tr)}catch(e){postMessage({id:m.id,ok:0,e:String(e)})}}
onmessage=e=>{const m=e.data;if(m.k==="via"){const a=vivi.get(m.id);a&&a.abort()}else if(m.k==="t")tassello(m);else if(m.k==="e")edifici(m)};
