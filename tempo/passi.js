/* G77 Viaggi nel Tempo - camminare a piedi dentro le epoche. by Simone Gamba
   Per ogni epoca c'e' una mappa (passi.json, calcolata prima dai modelli 3D) con la quota del terreno e i posti dove non si passa:
   muri, colonne, acqua, bordo della nave. Cosi' nel visore camminare non costa niente. */
import * as T from "../lib/three.js";
const N=101,PA=.4,HA=(N-1)/2*PA,SU=new T.Vector3(0,1,0),V=new T.Vector3(),Q=new T.Quaternion(),L=new T.Vector3();
let D=null;const carica=(k=0)=>fetch(new URL("passi.json?v=2",import.meta.url)).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{D=j}).catch(e=>{if(k<6)setTimeout(()=>carica(k+1),1500*(k+1));else console.warn("passi",e)});carica();
export class Passi{
 constructor(){this.p=new T.Vector3();this.vel=new T.Vector3();this.id="";this.m=null;this.auto=false;this.fatti=0;this.muro=0;this.tot=0}
 entra(id){this.p.set(0,0,0);this.vel.set(0,0,0);this.id=id;this.m=null;this.auto=false;this.h0=null;this.tot=0}
 mappa(){if(!this.m&&D&&D[this.id]){const s=atob(D[this.id]),m=new Uint8Array(N*N);for(let i=0;i<m.length;i++)m[i]=s.charCodeAt(i);this.m=m;this.h0=this.quota(0,0)??0}return this.m}
 get si(){return !!this.mappa()}
 cella(i,j){if(i<0||j<0||i>=N||j>=N)return null;const b=this.m[j*N+i];return b?(b-1)/254*12-6:null}
 quota(x,z){/* media morbida delle celle vicine, senza contare i muri */const a=(x+HA)/PA,b=(z+HA)/PA,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;let s=0,w=0;for(const[p,q,k]of[[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]]){const h=this.cella(p,q);if(h!==null&&k>1e-4){s+=h*k;w+=k}}return w>.02?s/w:null}
 libero(x,z){return this.cella(Math.round((x+HA)/PA),Math.round((z+HA)/PA))!==null}
 /* testa nel mondo -> posto dentro l'epoca */
 dove(o,testa,base,rot){Q.copy(rot).invert();return o.copy(testa).sub(base).applyQuaternion(Q).add(this.p)}
 /* av = avanti/indietro, la = di lato (-1..1), rispetto a dove guardi */
 tick(dt,av,la,sguardo,testa,base,rot,passo){if(!this.mappa())return 0;V.set(0,0,-1).applyQuaternion(sguardo);if(Math.abs(V.y)>.94)V.set(0,V.y>0?-1:1,0).applyQuaternion(sguardo);V.y=0;V.normalize();const sx=-V.z,sz=V.x;/* destra */let k=Math.hypot(av,la);const mx=k>1?1/k:1;k=Math.min(1,k);const vm=k>.92&&av>.6?2.5:1.5;const wx=(V.x*av+sx*la)*mx*vm,wz=(V.z*av+sz*la)*mx*vm;
  const f=Math.min(1,dt*(k?7:11));this.vel.x+=(wx-this.vel.x)*f;this.vel.z+=(wz-this.vel.z)*f;if(!k&&this.vel.length()<.03)this.vel.set(0,0,0);this.muro=0;let fatto=0;
  if(this.vel.x||this.vel.z){Q.copy(rot).invert();V.copy(this.vel).multiplyScalar(dt).applyQuaternion(Q);this.dove(L,testa,base,rot);const x=L.x,z=L.z,fu=!this.libero(x,z);/* se sei gia' fuori mappa puoi solo tornare verso il centro *//* non si va addosso a persone, animali e veicoli */const vicini=[];if(this.ag)for(const g of this.ag){const o=g.o,d=o.userData.dim;if(!d||o.position.y>1.6||o.position.y<-2)continue;const e=Math.min(3,Math.max(.3,Math.min(d.x,d.z)*.5*(o.scale.x||1)))+.32,q=Math.hypot(o.position.x-x,o.position.z-z);if(q<e+1.2)vicini.push([o.position.x,o.position.z,e,q])}const urto=(a,b)=>vicini.some(v=>{const n=Math.hypot(v[0]-a,v[1]-b);return n<v[2]&&n<v[3]});
   const ok=(a,b)=>!urto(a,b)&&(this.libero(a+Math.sign(a-x)*.12,b+Math.sign(b-z)*.12)||fu&&a*a+b*b<x*x+z*z);let a=V.x,b=V.z;if(!ok(x+a,z+b)){if(Math.abs(a)>1e-6&&ok(x+a,z))b=0;else if(Math.abs(b)>1e-6&&ok(x,z+b))a=0;else a=b=0;this.muro=1}
   this.p.x+=a;this.p.z+=b;fatto=Math.hypot(a,b);this.tot+=fatto;this.fatti+=fatto;if(this.fatti>.72){this.fatti=0;passo&&passo()}}
  this.dove(L,testa,base,rot);const h=this.quota(L.x,L.z);if(h!==null){const y=h-this.h0;this.p.y+=(y-this.p.y)*Math.min(1,dt*9)}return fatto}
 /* gira la scena intorno alla testa, senza spostarti */
 gira(ang,testa,base,rot){this.dove(L,testa,base,rot);Q.setFromAxisAngle(SU,ang);rot.premultiply(Q);Q.copy(rot).invert();V.copy(testa).sub(base).applyQuaternion(Q);this.p.x=L.x-V.x;this.p.z=L.z-V.z}
 /* la base si sposta sulla testa: il posto dove sei non cambia */
 ricentra(testa,base,rot){this.dove(L,testa,base,rot);this.p.x=L.x;this.p.z=L.z}
 posa(g,base,rot,EY){g.quaternion.copy(rot);g.position.copy(this.p).applyQuaternion(rot).negate().add(base);g.position.y-=EY}
}
