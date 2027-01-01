// PC Lab: scrivania dimostrativa con effetti 3D (finestre elastiche, cubo, lampada magica, fuoco)
(()=>{
const cv=document.getElementById('scriv');if(!cv)return;
const gl=cv.getContext('webgl2',{alpha:false,antialias:true})||cv.getContext('webgl',{alpha:false,antialias:true});if(!gl){cv.closest('.mon').classList.add('no');return}
const G2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext,W=1600,H=1000,BAR=72,M=44,NX=14,NY=10;
const VS='attribute vec3 p;attribute vec2 u;uniform mat4 m;varying vec2 v;void main(){v=u;gl_Position=m*vec4(p,1.);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D s;uniform float al,fu,t,lu;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 c=texture2D(s,v)*al;c.rgb*=lu;
 if(fu>0.){float b=v.y+ .10*n(vec2(v.x*9.,t*2.))+.05*n(vec2(v.x*26.,t*4.))-.07;float l=1.15-fu*1.3;float a=texture2D(s,v).a;c*=step(b,l);
  float k=(b-l);float fi=exp(-pow(k*11.,2.))*step(-.16,k);float fl=n(vec2(v.x*14.,v.y*9.+t*5.))*n(vec2(v.x*30.,v.y*16.+t*8.));float e=fi*(.5+1.5*fl);
  vec3 r=mix(vec3(1.,.22,.02),vec3(1.,.9,.45),clamp(e*1.1,0.,1.))*e*1.7;float q=smoothstep(.0,.08,v.x)*smoothstep(1.,.92,v.x);c.rgb=c.rgb*(1.-.7*fi*step(k,0.))+r*q;c.a=max(c.a,e*.35*q);}
 gl_FragColor=c;}`;
const S=(y,x)=>{const q=gl.createShader(y);gl.shaderSource(q,x);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(q));return q},P=gl.createProgram();
gl.attachShader(P,S(gl.VERTEX_SHADER,VS));gl.attachShader(P,S(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);gl.useProgram(P);
const U=n=>gl.getUniformLocation(P,n),um=U('m'),ua=U('al'),uf=U('fu'),ut=U('t'),ul=U('lu');
const vb=gl.createBuffer(),ib=gl.createBuffer(),buf=new Float32Array((NX+1)*(NY+1)*5),idx=new Uint16Array(NX*NY*6);
for(let j=0,k=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;idx.set([a,b,c,b,d,c],k);k+=6}
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);
for(const[n,z,o]of[['p',3,0],['u',2,12]]){const l=gl.getAttribLocation(P,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,20,o)}
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
const F='Archivo,"Segoe UI",Roboto,Arial,sans-serif',MO='ui-monospace,Consolas,"DejaVu Sans Mono",monospace';
const tela=(w,h,z=1)=>{const c=document.createElement('canvas');c.width=w*z;c.height=h*z;const x=c.getContext('2d');x.scale(z,z);return[c,x]};
const tex=(c,t)=>{t=t||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);if(G2){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect?x.roundRect(a,b,w,h,r):x.rect(a,b,w,h)},T=(x,s,a,b,z,c,f=F,w=600,al='left')=>{x.font=`${w} ${z}px ${f}`;x.fillStyle=c;x.textAlign=al;x.textBaseline='middle';x.fillText(s,a,b)};
// ---- sfondi
function sfondo(k){const[c,x]=tela(W,H);const L=k%2,C=[['#061a3c','#0b57c9','#35b6ff','#b9f0ff'],['#2a0b3a','#8a1f6b','#ff6a3d','#ffd08a'],['#120a2e','#4a1fb0','#c13bff','#ffb3f4'],['#04231f','#0b6b5a','#31d39a','#e6ffb8']][k];
 const g=x.createLinearGradient(0,0,L?0:W,H);g.addColorStop(0,C[0]);g.addColorStop(.62,C[1]);g.addColorStop(1,C[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
 if(!L){x.globalCompositeOperation='lighter';for(let i=0;i<26;i++){const q=i/25;x.beginPath();for(let a=0;a<=W;a+=20){const y=H*(.30+.42*q)+Math.sin(a/W*5.2+q*3.1+k)*150*(1-.45*q)+Math.sin(a/W*11+q*5)*34;a?x.lineTo(a,y):x.moveTo(a,y)}x.strokeStyle=q<.5?C[2]:C[3];x.globalAlpha=.10+.16*Math.sin(q*Math.PI);x.lineWidth=30*(1-q)+6;x.stroke()}x.globalAlpha=1;x.globalCompositeOperation='source-over'}
 else{const s=x.createRadialGradient(W*.66,H*.44,10,W*.66,H*.44,420);s.addColorStop(0,C[3]);s.addColorStop(.16,C[3]);s.addColorStop(.17,C[2]+'99');s.addColorStop(1,C[2]+'00');x.fillStyle=s;x.fillRect(0,0,W,H);
  for(let m=0;m<5;m++){x.beginPath();x.moveTo(0,H);for(let a=0;a<=W;a+=10){const y=H*(.50+.105*m)+Math.sin(a*.0042*(1+m*.35)+m*2.3+k)*62+Math.sin(a*.013+m*5)*20-Math.abs(Math.sin(a*.0061+m*1.7))*56;x.lineTo(a,y)}x.lineTo(W,H);x.closePath();x.globalAlpha=.34+.13*m;x.fillStyle=C[0];x.fill()}x.globalAlpha=1}
 // barra
 x.fillStyle='#0b0d14d8';x.fillRect(0,H-BAR,W,BAR);x.fillStyle='#ffffff22';x.fillRect(0,H-BAR,W,1.5);
 const d=new Date,o=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);T(x,o,W-30,H-BAR/2,26,'#fff',F,700,'right');
 if(!L){for(let i=0;i<4;i++){x.fillStyle=C[3];rr(x,W/2-196+(i%2)*19,H-BAR/2-18+(i>>1)*19,16,16,3);x.fill()}}
 else{x.strokeStyle=C[3];x.lineWidth=6;x.beginPath();x.arc(46,H-BAR/2,17,0,7);x.stroke();x.fillStyle=C[3];x.beginPath();x.arc(46,H-BAR/2,6,0,7);x.fill();T(x,'Applicazioni',80,H-BAR/2,24,'#fff',F,600)}
 return tex(c)}
// ---- finestre
const base=(w,h,tit,L,sc)=>{const[c,x]=tela(w+2*M,h+2*M,1.15);x.save();x.shadowColor='#000c';x.shadowBlur=36;x.shadowOffsetY=12;x.fillStyle=sc;rr(x,M,M,w,h,L?14:12);x.fill();x.restore();x.save();rr(x,M,M,w,h,L?14:12);x.clip();x.translate(M,M);
 x.fillStyle=L?'#2c2633':'#1d2230';x.fillRect(0,0,w,50);T(x,tit,L?w/2:22,26,23,'#eef1f8',F,650,L?'center':'left');
 if(L){for(const[i,k]of[[0,'#ff6a5e'],[1,'#ffc14d']]){x.fillStyle=k;x.beginPath();x.arc(w-26-i*36,25,11,0,7);x.fill()}}else{x.strokeStyle='#eef1f8';x.lineWidth=2.4;x.beginPath();x.moveTo(w-34,17);x.lineTo(w-18,33);x.moveTo(w-18,17);x.lineTo(w-34,33);x.moveTo(w-92,26);x.lineTo(w-74,26);x.stroke()}
 return[c,x]};
const cart=(x,a,b,k)=>{const g=x.createLinearGradient(0,b,0,b+62);g.addColorStop(0,k[0]);g.addColorStop(1,k[1]);x.fillStyle=k[1];rr(x,a,b-9,38,20,6);x.fill();x.fillStyle=g;rr(x,a,b,86,62,8);x.fill();x.fillStyle='#ffffff30';x.fillRect(a+6,b+8,74,3)};
const DIS={
 file:(w,h,L)=>{const[c,x]=base(w,h,L?'File':'I miei file',L,L?'#211c28':'#141824');x.fillStyle='#ffffff0c';x.fillRect(0,50,190,h);['Scrivania','Documenti','Immagini','Musica','Disco C'].forEach((s,i)=>{if(i===1){x.fillStyle=L?'#ff7a4d44':'#3aa0ff44';rr(x,12,72+i*52,166,42,9);x.fill()}T(x,s,28,93+i*52,21,'#dfe4ef')});
  const k=L?['#ffa15e','#e2602e']:['#ffe08a','#f0b430'];['Foto','Lavoro','Giochi','Video','Musica','Backup','Progetti','Scuola'].forEach((s,i)=>{const a=226+(i%4)*(w-226)/4.05,b=92+(i/4|0)*152;cart(x,a,b,k);T(x,s,a+43,b+88,20,'#e8ecf5',F,600,'center')});T(x,'8 cartelle, tutto al sicuro',226,h-28,19,'#9aa3b6');x.restore();return c},
 att:(w,h,L,t)=>{const[c,x]=base(w,h,L?'Monitor di sistema':'Prestazioni del PC',L,'#0f121b');const g=(y,n,f,k,v)=>{T(x,n,24,y+18,21,'#dfe4ef');T(x,v,w-24,y+18,23,k,F,800,'right');const hh=(h-50)/2-62;x.fillStyle='#ffffff0a';x.fillRect(24,y+38,w-48,hh);x.beginPath();x.moveTo(24,y+38+hh);for(let i=0;i<=60;i++)x.lineTo(24+(w-48)*i/60,y+38+hh*(1-f(i/60*7+t)));x.lineTo(w-24,y+38+hh);x.closePath();x.globalAlpha=.25;x.fillStyle=k;x.fill();x.globalAlpha=1;x.beginPath();for(let i=0;i<=60;i++){const a=24+(w-48)*i/60,b=y+38+hh*(1-f(i/60*7+t));i?x.lineTo(a,b):x.moveTo(a,b)}x.strokeStyle=k;x.lineWidth=3.5;x.stroke()};
  const a=z=>.30+.16*Math.sin(z*1.7)+.13*Math.sin(z*3.9+1)+.06*Math.sin(z*9),b=z=>.42+.06*Math.sin(z*.8)+.03*Math.sin(z*4);g(58,'Processore',a,L?'#ff8a4d':'#35b6ff',Math.round(a(7+t)*60)+'%');g(58+(h-50)/2-4,'Memoria',b,L?'#ffd08a':'#b06bff',Math.round(b(7+t)*80)+'%');x.restore();return c},
 inst:(w,h,L,t)=>{const[c,x]=base(w,h,'Installazione',L,'#121624');const p=Math.min(1,(t%14)/10),q=p>=1;x.lineWidth=14;x.strokeStyle='#ffffff18';x.beginPath();x.arc(110,h/2+26,52,0,7);x.stroke();x.strokeStyle='#4fd18b';x.lineCap='round';x.beginPath();x.arc(110,h/2+26,52,-1.57,-1.57+6.283*Math.max(.01,p));x.stroke();if(q){x.beginPath();x.moveTo(88,h/2+27);x.lineTo(104,h/2+43);x.lineTo(134,h/2+8);x.stroke()}else T(x,Math.round(p*100)+'%',110,h/2+27,26,'#fff',F,800,'center');T(x,q?'Il PC è pronto':'Windows, driver e aggiornamenti',196,h/2+8,25,'#fff',F,750);T(x,q?'Buon divertimento!':'I tuoi file sono già al sicuro',196,h/2+46,21,'#a9b2c6');x.restore();return c},
 term:(w,h,L,t)=>{const[c,x]=base(w,h,'Terminale',L,'#120d18ee');const R=[['$ ','installa linux --versione la-tua'],['','Ubuntu, Mint, Debian, Fedora, Arch...'],['','Salvo i tuoi file ............ fatto'],['','Scheda video ................. fatto'],['','Wi-Fi e audio ................ fatto'],['$ ','avvia scrivania --effetti 3d'],['','Finestre elastiche, cubo, fuoco: attivi'],['$ ','']];let n=Math.floor((t%17)*24),y=84;for(const[a,s]of R){if(n<=0&&a!=='$ ')break;const z=s.slice(0,Math.max(0,a?n:n>0?99:0));if(a)T(x,a,24,y,24,'#ff8a4d',MO,700);T(x,z,24+(a?30:0),y,24,a?'#fff':/fatto|attivi/.test(s)?'#9be8a8':'#c9bfe0',MO,500);n-=a?s.length+8:16;if(n<=0){if(t%1<.55){x.fillStyle='#ff8a4d';x.fillRect(28+(a?30:0)+x.measureText(z).width,y-13,13,26)}break}y+=44}x.restore();return c},
 gioco:(w,h,L,t)=>{const[c,x]=base(w,h,'Gioco a 120 immagini al secondo',L,'#0a0618');const y0=50,hh=h-50,ho=y0+hh*.5;let g=x.createLinearGradient(0,y0,0,ho);g.addColorStop(0,'#12063a');g.addColorStop(1,'#ff3fa4');x.fillStyle=g;x.fillRect(0,y0,w,hh*.5);g=x.createLinearGradient(0,ho-130,0,ho);g.addColorStop(0,'#ffe66b');g.addColorStop(1,'#ff4f8b');x.fillStyle=g;x.beginPath();x.arc(w/2,ho,120,Math.PI,0);x.fill();x.fillStyle='#0b0524';x.fillRect(0,ho,w,hh*.5);x.strokeStyle='#37e6ff';x.lineWidth=2;for(let i=-14;i<=14;i++){x.globalAlpha=.55;x.beginPath();x.moveTo(w/2+i*18,ho);x.lineTo(w/2+i*120,h);x.stroke()}for(let i=0;i<12;i++){const q=((i+t*2.4)%12)/12,y=ho+hh*.5*q*q;x.globalAlpha=.25+.7*q;x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}x.globalAlpha=1;
  const cx=w/2+Math.sin(t*1.3)*90,cy=h-58;x.fillStyle='#12121c';rr(x,cx-74,cy-30,148,48,12);x.fill();x.fillStyle='#ff2f5e';rr(x,cx-66,cy-14,36,11,4);x.fill();rr(x,cx+30,cy-14,36,11,4);x.fill();x.fillStyle='#7a5cff';rr(x,cx-48,cy-52,96,28,10);x.fill();x.restore();return c}};
const SET=[[['file',150,90,780,430],['att',880,250,600,470],['inst',330,560,640,240]],[['att',900,90,580,440],['file',130,420,760,430],['term',420,170,800,450]],[['att',110,360,560,450],['gioco',520,120,880,560]],[['file',140,110,760,430],['term',640,370,800,450]]];
const IC={file:'#ffd25e',att:'#35b6ff',inst:'#4fd18b',term:'#ff8a4d',gioco:'#ff5fa8'};
class Fin{constructor(k,d,i){[this.k,this.x,this.y,this.w,this.h]=d;this.f=k;this.ix=W/2-120+i*76+(k%2?0:20);const n=(NX+1)*(NY+1);this.p=new Float32Array(n*2);this.v=new Float32Array(n*2);this.calma();this.lam=0;this.lt=0;this.fu=0;this.al=1;this.g=null;this.vivo=this.k!=='file';this.dis(0)}
 rip(i,j){return[this.x-M+(this.w+2*M)*i/NX,this.y-M+(this.h+2*M)*j/NY]}
 calma(){for(let j=0,k=0;j<=NY;j++)for(let i=0;i<=NX;i++,k++){const[a,b]=this.rip(i,j);this.p[k*2]=a;this.p[k*2+1]=b}this.v.fill(0)}
 dis(t){this.t=tex(DIS[this.k](this.w,this.h,this.f%2,t),this.t)}
 passo(dt){let e=0;for(let j=0,k=0;j<=NY;j++)for(let i=0;i<=NX;i++,k++){const[a,b]=this.rip(i,j);let s=150,d=8.5;if(this.g){const q=Math.hypot((i/NX-this.g[0])*1.3,j/NY-this.g[1]);s=135+900*Math.exp(-q*q*16);d=6+30*Math.exp(-q*q*16)}
   for(const[z,r]of[[0,a],[1,b]]){const m=k*2+z;let n=0,c=0;if(i>0){n+=this.p[m-2];c++}if(i<NX){n+=this.p[m+2];c++}if(j>0){n+=this.p[m-2*(NX+1)];c++}if(j<NY){n+=this.p[m+2*(NX+1)];c++}
    let of=0;const g=(u,v)=>{const[q,w]=this.rip(u,v);return z?w:q};if(i>0)of+=g(i-1,j);if(i<NX)of+=g(i+1,j);if(j>0)of+=g(i,j-1);if(j<NY)of+=g(i,j+1);const f=(r-this.p[m])*s+((n-this.p[m]*c)-(of-r*c))*520-this.v[m]*d;this.v[m]+=f*dt;this.p[m]+=this.v[m]*dt;e+=Math.abs(this.v[m])}}return e}}
const FI=SET.map((l,k)=>l.map((d,i)=>new Fin(k,d,i))),SF=[0,1,2,3].map(sfondo);
const IT=FI.map((l,k)=>l.map((f,i)=>{const[c,x]=tela(64,64,2);const g=x.createLinearGradient(0,0,64,64);g.addColorStop(0,IC[f.k]);g.addColorStop(1,'#1b1f2c');x.fillStyle=g;rr(x,6,6,52,52,13);x.fill();T(x,{file:'F',att:'%',inst:'i',term:'>_',gioco:'▶'}[f.k],32,34,f.k==='term'?24:28,'#fff',F,850,'center');return tex(c)}));
const cur=(()=>{const[c,x]=tela(64,64,2);x.beginPath();x.moveTo(8,6);x.lineTo(8,48);x.lineTo(19,38);x.lineTo(27,56);x.lineTo(35,52);x.lineTo(27,35);x.lineTo(42,34);x.closePath();x.fillStyle='#fff';x.strokeStyle='#000';x.lineWidth=3;x.fill();x.stroke();return tex(c)})();
const ring=(()=>{const[c,x]=tela(64,64,2);x.strokeStyle='#fff';x.lineWidth=5;x.beginPath();x.arc(32,32,26,0,7);x.stroke();return tex(c)})();
// ---- matrici
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let i=0;i<4;i++)s+=a[i*4+r]*b[c*4+i];o[c*4+r]=s}return o},RY=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])},RX=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])},TR=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
const PJ=(()=>{const F=1.6/.5;return new Float32Array([F/1.6,0,0,0,0,F,0,0,0,0,-1.02,-1,0,0,-.2,0])})();
let ang=0,meta=0,zoom=0,incl=0,ora=0,faccia=0,tr=null,mouse=[1100,650],finto=true,clic=0,ult=-9,vis=false,raf=0,pr=0,acc=0,seq=0,fase=0;
const ease=p=>p<0?0:p>1?1:p*p*(3-2*p);
function quad(m,t,x,y,w,h,z,al=1,lu=1){let k=0;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const a=x+w*i/NX,b=y+h*j/NY;buf[k++]=(a/W-.5)*1.6;buf[k++]=.5-b/H;buf[k++]=.8+z;buf[k++]=i/NX;buf[k++]=j/NY}via(m,t,al,0,lu)}
function via(m,t,al,fu,lu=1){gl.bufferSubData(gl.ARRAY_BUFFER,0,buf);gl.uniformMatrix4fv(um,false,m);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1f(ua,al);gl.uniform1f(uf,fu);gl.uniform1f(ul,lu);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0)}
function finestra(m,f,z){if(f.al<=.01||f.lam>=1&&f.lt>=1)return;let k=0;const B=H-BAR/2,L=f.lam;for(let j=0,n=0;j<=NY;j++)for(let i=0;i<=NX;i++,n++){let a=f.p[n*2],b=f.p[n*2+1];if(L>0){const v=j/NY,q=ease(L*1.75-(1-v)*.75),r=ease(Math.min(1,L*2.1)*(.35+.65*v)+Math.max(0,L-.45)*1.5);a+=((f.ix+(i/NX-.5)*44)-a)*Math.min(1,r);b+=(B-b)*q}buf[k++]=(a/W-.5)*1.6;buf[k++]=.5-b/H;buf[k++]=.8+z;buf[k++]=i/NX;buf[k++]=j/NY}via(m,f.t,f.al*(L>.93?(1-L)/.07:1),f.fu)}
function disegna(){const w=Math.round(cv.clientWidth*Math.min(2,devicePixelRatio||1)),h=Math.round(w*H/W);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(.035,.03,.09,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(ut,ora);
 const d=2.4+zoom*1.9,VI=mul(PJ,mul(TR(0,zoom*.04,-d),RX(incl)));const o=[0,1,2,3].map(k=>{const a=k*Math.PI/2-ang;return[k,Math.cos(a),a]}).sort((a,b)=>a[1]-b[1]);
 for(const[k,c,a]of o){if(zoom<.002&&c<.9)continue;const m=mul(VI,RY(a)),lu=.35+.65*Math.max(0,(c+1)/2);if(c<-.15&&zoom>.002){quad(m,SF[k],0,0,W,H,0,1,.25);continue}quad(m,SF[k],0,0,W,H,0,1,lu);
  FI[k].forEach((f,i)=>{quad(m,IT[k][i],f.ix-29,H-BAR/2-29,58,58,.001,f.lt?.55:1,lu)});FI[k].forEach((f,i)=>finestra(m,f,.002+(i+1)*.075*zoom))}
 if(finto&&zoom<.05&&!fermo.matches){const m=mul(VI,RY(0));const I=mul(VI,RY(0));quad(I,cur,mouse[0]-8,mouse[1]-6,70,70,.002);if(clic>0)quad(I,ring,mouse[0]-60*(1.2-clic),mouse[1]-60*(1.2-clic),120*(1.2-clic),120*(1.2-clic),.002,clic)}}
const fermo=matchMedia('(prefers-reduced-motion: reduce)');
const su=f=>{const l=FI[f.f];l.splice(l.indexOf(f),1);IT[f.f].push(IT[f.f].splice(0,0)[0]);IT[f.f].pop();l.push(f)};
function cubo(n){if(tr)return;const a=Math.round(ang/(Math.PI/2)),b=a+n;tr={a:a*Math.PI/2,b:b*Math.PI/2,t:0,d:1.5+.5*Math.abs(n)};faccia=((b%4)+4)%4;agg()}
const lampada=f=>{f=f||cima();if(!f)return;f.lt=f.lt?0:1},fuoco=f=>{f=f||cima();if(f&&!f.fu){f.fu=.001}},cima=()=>[...FI[faccia]].reverse().find(f=>!f.lt&&!f.fu);
function prendi(f,x,y){f.g=[(x-f.x+M)/(f.w+2*M),(y-f.y+M)/(f.h+2*M)];f.o=[x-f.x,y-f.y]}
function porta(f,x,y){f.x=Math.max(-f.w*.45,Math.min(W-f.w*.5,x-f.o[0]));f.y=Math.max(6,Math.min(H-BAR-70,y-f.o[1]))}
// dimostrazione automatica
let demo=null;const vai=(x,y,d)=>({x0:mouse[0],y0:mouse[1],x,y,d,t:0});
const PASSI=['trascina','cubo','trascina','lampada','cubo','fuoco','cubo','trascina','cubo'];
function auto(dt){if(tr||!demo&&ora-ult<(fase?1.1:1.6))return;if(!demo){const p=PASSI[seq++%PASSI.length];fase=1;const f=cima();if(p==='cubo'){cubo(1);ult=ora+2;return}if(!f){ult=ora;return}const sx=f.x+f.w*.42,sy=f.y+26;demo={p,f,m:vai(sx,sy,.8),n:0};return}
 const D=demo,m=D.m;m.t+=dt;const q=ease(m.t/m.d);if(D.p==='trascina'&&D.n>0){const r=D.t0+=dt,a=Math.min(1,r/3.2);mouse=[D.cx+Math.sin(r*3.1)*210*Math.sin(a*Math.PI),D.cy+Math.sin(r*4.6+.4)*85*Math.sin(a*Math.PI)];porta(D.f,...mouse);if(a>=1){D.f.g=null;demo=null;ult=ora+1}return}
 mouse=[m.x0+(m.x-m.x0)*q,m.y0+(m.y-m.y0)*q];if(m.t>=m.d){clic=1;if(D.p==='trascina'){D.n=1;D.t0=0;su(D.f);prendi(D.f,...mouse);D.cx=mouse[0];D.cy=mouse[1]}else if(D.p==='lampada'){const f=D.f;if(D.n++){lampada(f);demo=null;ult=ora+1.4}else{lampada(f);D.m=vai(f.ix,H-BAR/2,1.5)}}else{fuoco(D.f);demo=null;ult=ora+2.6}}}
function passo(n){raf=0;if(!vis)return;const dt=Math.min(.05,(n-pr)/1000||.016);pr=n;ora+=dt;clic=Math.max(0,clic-dt*2);
 if(tr){tr.t+=dt/tr.d;const q=Math.min(1,tr.t),e=ease((q-.14)/.72);ang=tr.a+(tr.b-tr.a)*e;zoom=ease(q/.28)*ease((1-q)/.28);incl=.42*zoom;if(q>=1){ang=tr.b;zoom=incl=0;tr=null;ult=Math.max(ult,ora)}}
 if(finto&&!fermo.matches)auto(dt);acc+=dt;const agg2=acc>.09;if(agg2)acc=0;
 FI.forEach((l,k)=>{const q=k===faccia||tr;if(!q)return;l.forEach(f=>{const s=4;for(let i=0;i<s;i++)f.passo(Math.min(.017,dt)/s*1.0);if(f.lam<f.lt)f.lam=Math.min(1,f.lam+dt*1.5);else if(f.lam>f.lt)f.lam=Math.max(0,f.lam-dt*1.5);if(f.fu){f.fu+=dt*.62;if(f.fu>1.25){f.al=0;if(f.fu>1.9){f.fu=0;f.al=.01;f.calma()}}}else if(f.al<1)f.al=Math.min(1,f.al+dt*2.4);if(agg2&&f.vivo&&!f.lt)f.dis(ora)})});
 disegna();raf=requestAnimationFrame(passo)}
const parti=()=>{if(vis&&!raf){pr=performance.now();raf=requestAnimationFrame(passo)}};
new IntersectionObserver(e=>{vis=e[0].isIntersecting;parti()},{threshold:.15}).observe(cv);
// mano dell'utente
let pre=null;const dove=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]},trova=(x,y)=>[...FI[faccia]].reverse().find(f=>!f.lt&&!f.fu&&x>f.x&&x<f.x+f.w&&y>f.y&&y<f.y+f.h);
const mia=()=>{if(demo&&demo.f)demo.f.g=null;demo=null;finto=false;clearTimeout(mia.t);mia.t=setTimeout(()=>{finto=true;ult=ora;mouse=[W*.7,H*.7]},9000)};
cv.addEventListener('touchstart',e=>{const q=dove(e.touches[0]);if(!tr&&trova(...q)||q[1]>H-BAR)e.preventDefault()},{passive:false});
cv.addEventListener('pointerdown',e=>{mia();if(tr)return;const[x,y]=dove(e);if(y>H-BAR){const f=FI[faccia].find(f=>Math.abs(f.ix-x)<40);if(f)lampada(f);return}const f=trova(x,y);if(!f)return;su(f);if(y<f.y+54){if(x>f.x+f.w-48){fuoco(f);return}if(x>f.x+f.w-104){lampada(f);return}}prendi(f,x,y);pre=f;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(pre){mia();porta(pre,...dove(e))}else if(!tr)cv.style.cursor=trova(...dove(e))?'grab':''});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{if(pre){pre.g=null;pre=null}});
const bt=document.querySelectorAll('[data-os]');function agg(){bt.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.os===faccia%2))}
bt.forEach(b=>b.onclick=()=>{mia();if(+b.dataset.os!==faccia%2)cubo(1)});
document.querySelectorAll('[data-ef]').forEach(b=>b.onclick=()=>{mia();const k=b.dataset.ef;if(k==='cubo')cubo(4);else if(tr)return;else if(k==='lampada'){const g=FI[faccia].filter(f=>f.lt);const f=cima();if(f){lampada(f);setTimeout(()=>{if(f.lt)lampada(f)},1700)}else g.forEach(lampada)}else if(k==='fuoco')fuoco();else{const f=cima();if(f){const n=f.v.length/2;for(let i=0;i<n;i++){const a=i%(NX+1)/NX,b=(i/(NX+1)|0)/NY;f.v[i*2]+=Math.sin(b*6.28)*1900+(a-.5)*1500;f.v[i*2+1]+=Math.sin(a*6.28+1)*1700+(b-.5)*1100}}}});
window.__scriv={cubo,lampada,fuoco,FI,stato:()=>({faccia,zoom,ang})};agg();disegna();
})();
