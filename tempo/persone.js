/* G77 - persone vere: corpi e movimenti ripresi da attori (Microsoft Rocketbox, MIT), vestite secondo l'epoca. by Simone Gamba */
import {T,PI,rnd,mat,pezzo,attacca,stoffa} from "./vero.js";
const st=(c,r=.95)=>mat("",{c,r,m:0,ds:1});
const S={
 romano:{b:["veste1","veste3","veste4"],c:[0xf4efe4,0xb8483c,0xf0eadc,0xe8d4a0],cint:0x5a3a24,toga:1},romana:{b:["romana1","romana2","romana3"],c:[0xe4d0a8,0x9a5064,0x6c8caa,0xd8a058],cint:0xc8a050},
 egizio:{b:["corto1","veste4","corto2"],c:[0xf4eedc,0xeadfc4],cint:0xb8883c},egizia:{b:["romana3","romana2"],c:[0xf4eedc,0xe0cc9c],cint:0xc8983c},faraone:{b:["veste4"],c:[0xf0d890],cint:0xd8a030},
 contadino:{b:["corto1","corto3","corto2"],c:[0x8a6a48,0x6c7450,0x7c5644,0x94805a],cint:0x2c1c10},contadina:{b:["velonero","romana2"],c:[0x7a5a40,0x946048,0x5c5a70],buio:"velonero",cint:0},
 vichingo:{b:["corto3","corto2"],c:[0x5c6a58,0x7c4c38,0x4c5c70],cint:0x20140c,elmo:1},primitivo:{b:["corto2","corto3"],c:[0x5c3e26,0x6e4e32,0x463424],cint:0x20140c,lancia:1},primitiva:{b:["velonero"],c:[0x5a3e28,0x6a4a30],buio:"velonero"},
 signore:{b:["nero","grigio"],cil:1},signora:{b:["tailleur","rossa"],capel:1},operaio:{b:["grigio","giardiniere"],cop:1},
 rinascimento:{b:["corto2","veste4","corto1"],c:[0x9a3844,0x3e5c86,0x4e6e48],cint:0x20140c,ber:1},dama:{b:["romana2","romana1"],c:[0x9a3444,0x3c6c70,0xb8883c],cint:0xc8a050},
 cowboy:{b:["quadri","boscaiolo"],capp2:1},druido:{b:["veste1","veste3","veste4"],c:[0xf0ece2,0xd8d2c4,0xc8c4b4]},cavaliere:{b:["corto1","corto2"],c:[0x9c2c34,0x34508c,0xc09028],cint:0x20140c,elmo:1},
 maschera:{b:["velonero","romana2"],mask:1,c:[0x7a2444,0x2c4a72],buio:"velonero"},mascherato:{b:["nero"],cil:1,mask:1}};
let giro=0;
export async function persona(nome,o={},W){const s=S[nome],i=o.tipo??giro++,b=s.b[i%s.b.length],clip=o.seduto?/Siedi/:o.fermo?(o.gesto?/Parla/:/Fermo/):o.clip||/walk/i;if(W)W.usati.add(b);const g=await pezzo(b,{clip});if(!g)return null;
 const c=o.tinta??(s.c&&s.c[i%s.c.length]);if(c!==undefined&&s.c)stoffa(g,c,{buio:s.buio===b});
 const H=g.userData.p.riposo.Bip01_Head;if(H){const h=new T.Vector3().setFromMatrixPosition(H),K=new T.Group();K.position.copy(h);const at=(m,ge,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const e=new T.Mesh(ge,m);e.position.set(x,y,z);e.rotation.set(rx,ry,rz);K.add(e)};
  if(s.cil){const m=mat("",{c:0x111114,r:.55});at(m,new T.CylinderGeometry(.112,.104,.19,32),0,.255,.0);at(m,new T.CylinderGeometry(.175,.175,.012,36),0,.165,.0)}
  if(s.capel){const m=st(0x3a2a30);at(m,new T.CylinderGeometry(.2,.21,.018,36),0,.165,.005,.08);at(m,new T.CylinderGeometry(.095,.118,.085,28),0,.21,0)}
  if(s.cop){const m=st(0x46423c);at(m,new T.SphereGeometry(.137,26,12,0,2*PI,0,PI/2).scale(1,.62,1.08),0,.125,.0);at(m,new T.CylinderGeometry(.1,.1,.012,24,1,false,-PI/2,PI),0,.13,.085,.12)}
  if(s.ber){const m=st(new T.Color(c??0x40302c).multiplyScalar(.45).getHex());at(m,new T.SphereGeometry(.165,28,12,0,2*PI,0,PI/2).scale(1,.42,1),.015,.14,.0,0,0,-.14)}
  if(s.elmo){const f=mat("",{c:0x9aa0a4,m:.95,r:.38});at(f,new T.SphereGeometry(.128,30,14,0,2*PI,0,PI/2).scale(1,1.12,1.12),0,.1,.0);at(f,new T.TorusGeometry(.13,.009,8,36).scale(1,1.12,1).rotateX(PI/2),0,.1,0);at(f,new T.BoxGeometry(.02,.1,.012),0,.055,.142)}
  if(s.capp2){const m=st([0x6a4a2c,0x2c241c][i%2],.9),br=new T.CylinderGeometry(.215,.215,.01,48,1),p=br.attributes.position;for(let k=0;k<p.count;k++)p.setY(k,p.getY(k)+Math.pow(Math.abs(p.getX(k))/.215,2.4)*.065-Math.pow(Math.abs(p.getZ(k))/.215,2)*.012);br.computeVertexNormals();at(m,br,0,.14,.005);const tp=new T.CylinderGeometry(.095,.127,.135,32,4),q=tp.attributes.position;for(let k=0;k<q.count;k++){if(q.getY(k)>.05)q.setY(k,q.getY(k)-.03*Math.exp(-Math.pow(q.getX(k)/.03,2)))}tp.computeVertexNormals();at(m,tp,0,.205,0)}
  if(s.mask)at(mat("",{c:0xf0e6cc,r:.35}),new T.SphereGeometry(.105,28,14,PI*.14,PI*.72,PI*.3,PI*.26).scale(1,1.1,1.12),0,.055,.0);
  if(K.children.length)attacca(g,"Bip01_Head",K)}
 const Pv=g.userData.p.riposo.Bip01_Spine1;if(s.cint&&Pv&&!o.seduto){const h=new T.Vector3().setFromMatrixPosition(Pv),K=new T.Group();K.position.copy(h);const e=new T.Mesh(new T.TorusGeometry(.165,.014,8,44).scale(1.06,.82,1.6).rotateX(PI/2),st(s.cint,.7));e.position.set(0,-.02,.012);K.add(e);attacca(g,"Bip01_Spine1",K)}
 if(s.lancia&&!o.fermo){const R=g.userData.p.riposo.Bip01_R_Hand;if(R){const h=new T.Vector3().setFromMatrixPosition(R),K=new T.Group();K.position.copy(h);K.add(new T.Mesh(new T.CylinderGeometry(.014,.016,2.1,10),mat("legno",{c:0x6a4a2c})));K.rotation.x=.9;attacca(g,"Bip01_R_Hand",K)}}
 if(o.seduto&&o.largo){const B={};g.traverse(e=>{if(e.isBone)B[e.name]=e});const m=g.userData.mix,q=new T.Quaternion(),r=new T.Quaternion(),z=new T.Vector3(),Q=(b,a)=>{const pe=b.parent;pe.getWorldQuaternion(q);g.getWorldQuaternion(r);q.premultiply(r.invert()).invert();z.set(0,0,1).applyQuaternion(q);b.quaternion.premultiply(r.setFromAxisAngle(z,a))};g.userData.mix={update:d=>{m.update(d);g.updateMatrixWorld(true);Q(B.Bip01_L_Thigh,o.largo);Q(B.Bip01_R_Thigh,-o.largo)}}}
 if(o.s)g.scale.setScalar(o.s);return g}
