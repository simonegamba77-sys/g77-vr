// Il PC di Simone in 3D: foto vera su un volume, ventole e luci RGB calcolate dal vivo
(()=>{
const VS=`attribute vec3 p;attribute vec2 u;attribute float f;uniform mat4 m;uniform mat4 o;varying vec3 w;varying vec2 v;varying float k;varying vec3 n;
void main(){w=p;v=u;k=f;vec3 a=f<.5?vec3(0,0,1):f<1.5?vec3(0,1,0):f<2.5?vec3(-1,0,0):f<3.5?vec3(1,0,0):vec3(0,1,0);n=mat3(o)*a;gl_Position=m*vec4(p,1.);}`;
const FS=`precision highp float;varying vec3 w;uniform vec3 eye;uniform sampler2D d;varying vec2 v;varying float k;varying vec3 n;uniform sampler2D a,b;uniform float t,g,kk;
vec3 H(float h){vec3 c=.54+.50*cos(6.28318*(h+vec3(0.,.66,.34)));return c*c*.35+c*.72;}
vec3 vent(vec3 c,vec2 q,vec2 ce,vec2 r,float gi,float hub,float base){
 vec2 d=(q-ce)/r;float s=length(d),an=atan(d.y,d.x)/6.28318;
 float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float lu=mx*smoothstep(.06,.22,mx-mn*.55);
 float z=smoothstep(1.16,.98,s);if(z<=0.)return c;
 float gir=an+gi*.9*t*g+.10*s;                     // pale piegate che girano
 float pa=.5+.5*cos(6.28318*gir*7.);pa=mix(1.,.34+.9*smoothstep(.12,.88,pa),smoothstep(hub,hub+.10,s)*smoothstep(1.06,.9,s));
 vec3 rg=H(an*1.-t*.22*gi+.08*s);                 // l'arcobaleno gira al contrario
 float an2=smoothstep(hub-.09,hub,s)*smoothstep(hub+.13,hub+.03,s);
 vec3 o=rg*lu*pa*(1.35+.9*an2)+vec3(1.)*an2*lu*.30;
 return mix(c,o,z*base);}
vec3 interno(vec2 u){vec3 f=texture2D(d,u,-1.2).rgb;vec3 c=f;vec2 q=u*vec2(832.,1152.);
 float mx=max(f.r,max(f.g,f.b)),mn=min(f.r,min(f.g,f.b)),sa=mx-mn;c=mix(f,H(u.y*.5+u.x*.35-t*.13)*mx*1.2+f*.12,smoothstep(.12,.36,sa)*.72);
 {{vec2 ce=vec2(752.1,291.1),ra=vec2(102.2,136.4);float e0=length((q-ce)/ra);if(e0<1.08)c=mix(c,vent(f*1.15,q,ce,ra,-1.,.36,1.),smoothstep(1.04,.97,e0));}{vec2 ce=vec2(749.8,589.1),ra=vec2(102.1,136.0);float e0=length((q-ce)/ra);if(e0<1.08)c=mix(c,vent(f*1.15,q,ce,ra,1.,.36,1.),smoothstep(1.04,.97,e0));}{vec2 ce=vec2(748.7,883.3),ra=vec2(102.0,135.6);float e0=length((q-ce)/ra);if(e0<1.08)c=mix(c,vent(f*1.15,q,ce,ra,-1.,.36,1.),smoothstep(1.04,.97,e0));}{vec2 ce=vec2(91.4,332.7),ra=vec2(62.8,158.7);float e0=length((q-ce)/ra);if(e0<1.08)c=mix(c,vent(f*1.15,q,ce,ra,1.,.36,1.),smoothstep(1.04,.97,e0));}
  float e1=length((q-vec2(346.0,397.9))/vec2(69.6,90.4));c+=H(atan(q.y-397.9,(q.x-346.0)*1.30)/6.28318-t*.30)*exp(-(e1-.97)*(e1-.97)*260.)*.75;
  c+=H(q.y/1152.*.8-t*.16)*smoothstep(11.,5.,min(abs(q.x-475.1),abs(q.x-511.7)))*step(213.3,q.y)*step(q.y,551.2)*f.g*.8;c*=1.06;}
 return c;}
void main(){vec3 c;
 if(k<.5){vec2 q=v*vec2(640.,1408.);vec3 f=texture2D(a,v).rgb;c=f;
  float mx=max(f.r,max(f.g,f.b)),mn=min(f.r,min(f.g,f.b)),sa=mx-mn;
  c=mix(f,H(v.y*.55+v.x*.25-t*.11)*mx*1.25,smoothstep(.10,.30,sa)*step(q.y,1300.));
  {
  c=vent(c,q,vec2(318.,342.),vec2(186.,168.),1.,.33,1.);
  float s2=step(0.,(q.y-1030.)+(q.x-88.)*.545);if(s2>0.)c=vent(c,q,vec2(312.,1018.),vec2(200.,178.),1.,.34,1.);}
  c+=f*.25;}
 else if(k<1.5){vec2 q=v*vec2(640.,1216.);vec3 f=texture2D(b,v).rgb;c=f;
  if(q.x>95.&&q.x<470.&&q.y>120.&&q.y<1010.){c=q.y<608.?vent(c,q,vec2(255.,402.),vec2(215.,232.),-1.,.27,1.):vent(c,q,vec2(255.,806.),vec2(215.,232.),-1.,.27,1.);}c*=1.08;}
 else if(k<2.5){vec2 q=vec2((w.z+.86)/1.72,(1.19-w.y)/2.38);               // fianco di vetro
  vec2 b0=min(q-vec2(.035,.03),vec2(.955,.965)-q)*vec2(1.72,2.38);float gl0=smoothstep(0.,.012,min(b0.x,b0.y));
  vec3 rd=normalize(w-eye);const float D=.17;float tt=min(D/max(rd.x,.05),.55);vec3 h=w+rd*tt;vec2 z=vec2((h.z+.80)/1.60,(1.11-h.y)/2.22);
  vec2 zc=clamp(z,vec2(0.),vec2(1.));float fu=max(abs(z.x-zc.x)*1.6,abs(z.y-zc.y)*2.2);
  vec3 i=interno(zc);float ou=smoothstep(.002,.012,fu);i=i*(1.-ou*(1.-.5*exp(-fu*5.)))+H(zc.y*.6-t*.11)*.06*ou;   // pareti interne
  float fl=smoothstep(.035,.0,abs(fract(q.x*.42+q.y*.30-.16-.05*sin(t*.3))-.5)*.5)*.5;float fr=pow(1.-abs(rd.x),3.);
  vec3 ve=i*1.30+vec3(.75,.85,1.)*(fl*.03);
  vec3 ca=vec3(.020,.021,.027)+H(t*-.11+q.y*.5)*.02;float bo=smoothstep(.020,.0,abs(min(b0.x,b0.y)-.006));
  c=mix(ca,ve,gl0)+bo*H(q.y*.6+q.x*.4-t*.14)*.28;}
 else if(k<3.5){c=vec3(.024,.026,.034)+H(v.y*.5-t*.11)*exp(-v.x*5.)*.06;}
 else{vec2 d=v*2.-1.;float s=length(d);float e=exp(-s*s*5.5)*smoothstep(1.,.55,s);gl_FragColor=vec4(H(atan(d.y,d.x)/6.28318+t*.07)*.55*e,e*.55);return;}
 float di=k<.5?.80+.30*max(n.z,0.):k>1.5&&k<2.5?1.:.72+.42*max(n.y,0.);gl_FragColor=vec4(c*di*kk,1.);}`;
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let i=0;i<4;i++)s+=a[i*4+r]*b[c*4+i];o[c*4+r]=s}return o};
const ry=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])},rx=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
function foto(cv){const i=new Image;i.src='img/pc-foto.webp';i.alt=cv.getAttribute('aria-label').replace(' in 3D, con le ventole che girano e le luci RGB','');i.style.cssText='position:absolute;inset:0;margin:auto;height:88%;max-width:90%;object-fit:contain;filter:drop-shadow(0 0 50px #7a5cff88)';cv.replaceWith(i)}
function avvia(cv){
 const gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return foto(cv);
 const S=(y,s)=>{const q=gl.createShader(y);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(q);return q},P=gl.createProgram();
 try{gl.attachShader(P,S(gl.VERTEX_SHADER,VS));gl.attachShader(P,S(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P)}catch(e){console.warn(e);return foto(cv)}gl.useProgram(P);
 const X=.5,Y=1.19,Z=.86,D=[],Q=(f,a,b,c,d)=>{for(const[i,u]of[[a,[0,0]],[b,[1,0]],[c,[1,1]],[a,[0,0]],[c,[1,1]],[d,[0,1]]])D.push(...i,...u,f)};
 Q(4,[-2.6,-Y-.01,-2.6],[2.6,-Y-.01,-2.6],[2.6,-Y-.01,2.6],[-2.6,-Y-.01,2.6]);
 Q(0,[-X,Y,Z],[X,Y,Z],[X,-Y,Z],[-X,-Y,Z]);Q(1,[-X,Y,-Z],[X,Y,-Z],[X,Y,Z],[-X,Y,Z]);Q(2,[-X,Y,Z],[-X,Y,-Z],[-X,-Y,-Z],[-X,-Y,Z]);Q(3,[X,Y,Z],[X,Y,-Z],[X,-Y,-Z],[X,-Y,Z]);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.STATIC_DRAW);
 [['p',3,0],['u',2,12],['f',1,20]].forEach(([n,z,o])=>{const l=gl.getAttribLocation(P,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,24,o)});
 const U=n=>gl.getUniformLocation(P,n),um=U('m'),uo=U('o'),ut=U('t'),ug=U('g'),uk=U('kk');gl.uniform1i(U('a'),0);gl.uniform1i(U('b'),1);gl.uniform1i(U('d'),2);const ue=U('eye');
 const an=gl.getExtension('EXT_texture_filter_anisotropic');let pr=0;
 const T=(i,s)=>{const m=new Image;m.onload=()=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   const c=document.createElement('canvas');c.width=1024;c.height=2048;c.getContext('2d').drawImage(m,0,0,1024,2048);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
   if(++pr===3){cv.classList.add('ok');giro(performance.now())}};m.src=s};
 T(0,cv.dataset.f);T(1,cv.dataset.s);T(2,cv.dataset.i);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const fermo=matchMedia('(prefers-reduced-motion: reduce)');let vis=true,raf=0,t0=performance.now(),mx=0,my=0,cx=0,cy=0,dr=null,ext=0,ex=0,vel=.25;
 function dis(now){const t=(now-t0)/1000;const d=Math.min(devicePixelRatio||1,2),w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);
  cx+=(mx-cx)*.06;cy+=(my-cy)*.06;if(!dr)ext*=.985;ex+=(ext-ex)*.15;vel+=(1-vel)*.01;
  const f=fermo.matches,ya=(f?.72:.70+Math.sin(t*.42)*.50)+cx*.35+ex,pi=.34+(f?0:Math.sin(t*.31)*.07)+cy*.14,a=w/h,F=1/Math.tan(.30),di=Math.max(5.75,4.9/a);
  const pj=new Float32Array([F/a,0,0,0,0,F,0,0,0,0,-1.105,-1,0,0,-2.105,0]),tr=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,.10+(f?0:Math.sin(t*.9)*.03),-di,1]),ro=mul(rx(pi),ry(ya));
  gl.uniformMatrix4fv(um,false,mul(pj,mul(tr,ro)));gl.uniformMatrix4fv(uo,false,ro);{const y0=-tr[13],z0=di;gl.uniform3f(ue,ro[1]*y0+ro[2]*z0,ro[5]*y0+ro[6]*z0,ro[9]*y0+ro[10]*z0)}gl.uniform1f(ut,f?1.7:t%3600);gl.uniform1f(ug,1);gl.uniform1f(uk,f?1:Math.min(1,.05+t*.8)*(t<1.1&&Math.sin(t*46)>.55?.35:1));
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,6);gl.depthMask(true);gl.drawArrays(gl.TRIANGLES,6,24)}
 function giro(n){cancelAnimationFrame(raf);if(pr<3||!vis)return;dis(n);if(!fermo.matches||dr)raf=requestAnimationFrame(giro)}
 new IntersectionObserver(e=>{vis=e[0].isIntersecting;giro(performance.now())}).observe(cv);addEventListener('resize',()=>giro(performance.now()));fermo.addEventListener('change',()=>giro(performance.now()));
 const box=cv.closest('section')||cv;box.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){const r=box.getBoundingClientRect();mx=(e.clientX-r.left)/r.width*2-1;my=(e.clientY-r.top)/r.height*2-1}if(dr!==null){ext=Math.max(-1.1,Math.min(1.1,dr.e+(e.clientX-dr.x)/180))}});
 cv.addEventListener('pointerdown',e=>{dr={x:e.clientX,e:ext};cv.setPointerCapture(e.pointerId)});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{dr=null});
}
document.querySelectorAll('canvas.pc3d').forEach(avvia)})();
