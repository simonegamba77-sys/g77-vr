/* G77 - il paesaggio di allora. Unisce le foto aeree storiche dell'istituto geografico giapponese (GSI: 1945-50 e 1961-69) con i colori
   del satellite, toglie i quartieri di oggi e rimette il mare dove le banchine sono state costruite dopo la guerra. by Simone Gamba */
const PI=Math.PI,cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const eox=(z,x,y)=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`,gsi=(s,z,x,y)=>`https://cyberjapandata.gsi.go.jp/xyz/${s}/${z}/${x}/${y}.png`;
/* terra che nel 1945 era ancora mare: [longitudine, latitudine] */
const MARE=[
[[132.355,34.357],[132.385,34.3655],[132.39,34.374],[132.401,34.377],[132.404,34.366],[132.415,34.357],[132.415,34.335],[132.355,34.335]],
[[132.424,34.356],[132.436,34.3585],[132.437,34.362],[132.447,34.365],[132.4575,34.366],[132.458,34.358],[132.456,34.353],[132.452,34.34],[132.43,34.335],[132.42,34.345]],
[[132.463,34.362],[132.475,34.364],[132.495,34.363],[132.505,34.362],[132.53,34.362],[132.53,34.345],[132.505,34.352],[132.49,34.352],[132.484,34.35],[132.476,34.349],[132.465,34.352]],
[[129.818,32.7195],[129.828,32.734],[129.836,32.73],[129.838,32.72],[129.824,32.712]],[[129.824,32.7005],[129.833,32.704],[129.836,32.695],[129.84,32.684],[129.822,32.688]]];
const X=(lo,z)=>(lo+180)/360*2**z,Y=(la,z)=>(1-Math.asinh(Math.tan(la*PI/180))/PI)/2*2**z;
/* zone con foto storiche: serie, ovest, sud, est, nord */
const SER=[["ort_old10",131.9,33.95,132.95,34.75],["ort_USA10",132.32,34.32,132.56,34.52],["ort_old10",129.6,32.55,130.25,33.1]];
const img=async u=>{for(let k=0;k<2;k++)try{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);const r=await fetch(u,{signal:c.signal,mode:"cors"});clearTimeout(t);if(r.status===404)return null;if(!r.ok)throw r.status;return await createImageBitmap(await r.blob())}catch(e){if(k)return undefined}};
const tela=(w,h)=>{const c=new OffscreenCanvas(w,h);return[c,c.getContext("2d",{willReadFrequently:true})]};
/* luce e contrasto medi della foto storica: servono a togliere le differenze fra una strisciata e l'altra */
const ME=new Map();function media(s,x,y){const k=s+x+"/"+y;let p=ME.get(k);if(p)return p;p=(async()=>{const[c,g]=tela(768,768);await Promise.all([...Array(9)].map(async(_,i)=>{const b=await img(gsi(s,10,x-1+i%3,y-1+(i/3|0)));if(b){g.drawImage(b,i%3*256,(i/3|0)*256,256,256);b.close()}}));const d=g.getImageData(0,0,768,768).data,n=768,A=new Float32Array(n*n),B=new Float32Array(n*n),W=new Float32Array(n*n);for(let i=0;i<n*n;i++){const w=d[i*4+3]/255,h=d[i*4];W[i]=w;A[i]=h*w;B[i]=h*h*w}
 const sf=(a,r)=>{const o=new Float32Array(n*n);for(let y=0;y<n;y++){let s=0;for(let i=-r;i<n;i++){if(i+r<n)s+=a[y*n+i+r];if(i-r-1>=0)s-=a[y*n+i-r-1];if(i>=0)o[y*n+i]=s}}for(let x=0;x<n;x++){let s=0;for(let i=-r;i<n;i++){if(i+r<n)s+=o[(i+r)*n+x];if(i-r-1>=0)s-=o[(i-r-1)*n+x];if(i>=0)a[i*n+x]=s}}return a};
 for(let q=0;q<2;q++){sf(A,4);sf(B,4);sf(W,4)}const m=new Float32Array(258*258),v=new Float32Array(258*258);for(let j=0;j<258;j++)for(let i=0;i<258;i++){const e=(j+255)*n+i+255,w=W[e]+1e-6,a=A[e]/w;m[j*258+i]=a;v[j*258+i]=Math.sqrt(Math.max(0,B[e]/w-a*a))}return{m,v}})();ME.set(k,p);if(ME.size>14)ME.delete(ME.keys().next().value);return p}
const camp=(a,u,v)=>{u=cl(u*256+.5,0,256.99);v=cl(v*256+.5,0,256.99);const i=u|0,j=v|0,f=u-i,g=v-j,k=j*258+i;return(a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+258]*(1-f)+a[k+259]*f)*g};
export async function antico(z,x,y){const n=256,b=await img(eox(z,x,y));if(!b)throw"nofoto";const[c,g]=tela(n,n);g.drawImage(b,0,0,n,n);if(z<8)return c.transferToImageBitmap();
 const I=g.getImageData(0,0,n,n),S=I.data;/* colori larghi, senza i dettagli di oggi: dal pezzo e dai vicini di livello superiore */
 const zb=Math.max(8,z-3),f=2**(z-zb),bx=x/f,by=y/f,[cb,gb]=tela(n,n);{const X0=Math.floor(bx),Y0=Math.floor(by),q=256/f;const p=await img(eox(zb,X0,Y0));gb.imageSmoothingQuality="high";gb.drawImage(b,0,0,n,n);if(p&&f>1){const[t,h]=tela(300,300);h.drawImage(p,22,22,256,256);gb.globalAlpha=.75;gb.filter="blur(5px)";gb.drawImage(p,(bx-X0)*256-4,(by-Y0)*256-4,q+8,q+8,-4*n/q,-4*n/q,n+8*n/q,n+8*n/q);gb.filter="none";gb.globalAlpha=1;p.close()}}b.close();const L=gb.getImageData(0,0,n,n).data;
 /* mare di allora */const[cm,gm]=tela(n,n);gm.fillStyle="#fff";gm.filter=`blur(${Math.max(.6,2**(z-13)*1.5)}px)`;let c1=0;for(const P of MARE){gm.beginPath();P.forEach(([o,a],i)=>{const u=(X(o,z)-x)*n,v=(Y(a,z)-y)*n;i?gm.lineTo(u,v):gm.moveTo(u,v)});gm.closePath();gm.fill();c1=1}const Q=gm.getImageData(0,0,n,n).data;
 /* foto storiche */const w0=x/2**z*360-180,e0=(x+1)/2**z*360-180,la=q=>Math.atan(Math.sinh(PI*(1-2*q/2**z)))*180/PI,s0=la(y+1),n0=la(y);const F=z<10?[]:(await Promise.all(SER.filter(s=>w0<s[3]&&e0>s[1]&&s0<s[4]&&n0>s[2]).map(async s=>{const f=2**(z-10),X0=Math.floor(x/f),Y0=Math.floor(y/f);const[h,m]=await Promise.all([img(gsi(s[0],z,x,y)),media(s[0],X0,Y0)]);if(!h)return null;const[t,k]=tela(n,n);k.drawImage(h,0,0,n,n);h.close();return{d:k.getImageData(0,0,n,n).data,m,u:x/f-X0,v:y/f-Y0,q:1/f}}))).filter(Boolean);
 let s=(x*73856093^y*19349663)>>>0;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4;let r=S[k],G=S[k+1],B=S[k+2];const lr=L[k],lg=L[k+1],lb=L[k+2],lum=(r+G+B)/3,LL=(lr+lg+lb)/3;
  /* acqua vera di oggi e mare di allora */let ac=ss(-1,5,B-G)*ss(96,66,lum)*ss(4,12,B-r);const ma=Q[k+3]/255;
  /* quartieri moderni: grigi e chiari */const cr=Math.max(lr,lg,lb)-Math.min(lr,lg,lb),ur=ss(34,14,cr)*ss(52,78,LL)*(1-ac);
  let tr=lr*(1-ur)+124*ur,tg=lg*(1-ur)+113*ur,tb=lb*(1-ur)+92*ur;
  let v=0,al=0;for(const f of F){const a=f.d[k+3]/255;if(a<.5)continue;const u=f.u+(i+.5)/n*f.q,w=f.v+(j+.5)/n*f.q,m=camp(f.m.m,u,w),e=camp(f.m.v,u,w);v=cl((f.d[k]-m)/(e*1.5+16),-2.1,2.1);al=1}
  if(al){const t=1+v*(v>0?.40:.34);tr=tr*t+4;tg=tg*t+4;tb=tb*t+3}else{/* fuori dalle foto storiche: campi e case basse al posto della citta' */const q=lum/Math.max(20,LL);s=(s*1664525+1013904223)>>>0;const no=.93+(s>>>24)/255*.14,t=cl(q,.55,1.3);tr=(tr*(1-ur)*q+ur*tr*.86*(.55+.45*t)*no)||tr;tg=tg*(1-ur)*q+ur*tg*.92*(.55+.45*t)*no;tb=tb*(1-ur)*q+ur*tb*.8*(.55+.45*t)*no}
  const o=al?cl(v,-1,1)*2:0;r=tr*(1-ac)+r*ac;G=tg*(1-ac)+G*ac;B=tb*(1-ac)+B*ac;if(ma>0){r=r*(1-ma)+(19+o)*ma;G=G*(1-ma)+(35+o)*ma;B=B*(1-ma)+(54+o)*ma}S[k]=r;S[k+1]=G;S[k+2]=B}
 g.putImageData(I,0,0);return c.transferToImageBitmap()}
