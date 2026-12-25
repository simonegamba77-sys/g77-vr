/* G77 Foto 360 - mette insieme l'originale e la sua versione a colori. by Simone Gamba */
const COL=/^colou?r[ie]?$|^colorat[aoei]$/,LUOGO=new Set(["ponte","sp","psp","pontesp","s","p","di","a","da","la","il","in","via"]);
export const parole=n=>n.replace(/\.(jpe?g|png|webp|gif|bmp|avif)$/i,"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").split(/[^a-z0-9]+/).filter(Boolean);
export const nomeColore=n=>{const p=parole(n);return p.length>2||!COL.test(p[0]||"")?p.some(x=>COL.test(x)):false};
const chiave=n=>{const p=parole(n),i=p.findIndex(x=>COL.test(x));/* "color.2" = seconda versione a colori */return(i>0?p.slice(0,i).concat(p.slice(i+1).filter(x=>!/^\d$/.test(x))):p).join(" ")};
const senzaLuogo=k=>k.split(" ").filter(x=>!LUOGO.has(x)).join(" ");
const simNomi=(a,b)=>{const A=new Set(a.split(" ").filter(x=>!LUOGO.has(x))),B=new Set(b.split(" ").filter(x=>!LUOGO.has(x)));if(!A.size||!B.size)return 0;let c=0;for(const x of A)if(B.has(x))c++;return c/Math.max(A.size,B.size)};
/* somiglianza tra due foto: impronta 24x24 in grigi, provando piccoli spostamenti e ritagli (le versioni a colori spesso sono ritagliate) */
const N=24;
const camp=(s,x,y)=>{x=Math.max(0,Math.min(N-1.001,x));y=Math.max(0,Math.min(N-1.001,y));const i=x|0,j=y|0,f=x-i,g=y-j;return(s[j*N+i]*(1-f)+s[j*N+i+1]*f)*(1-g)+(s[j*N+N+i]*(1-f)+s[j*N+N+i+1]*f)*g};
const corr=(a,b,zx,zy,dx,dy)=>{let n=0,sa=0,sb=0,aa=0,bb=0,ab=0;for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){const p=a[y*N+x],q=camp(b,(x-11.5)*zx+11.5+dx,(y-11.5)*zy+11.5+dy);n++;sa+=p;sb+=q;aa+=p*p;bb+=q*q;ab+=p*q}const v=(aa-sa*sa/n)*(bb-sb*sb/n);return v>1e-6?(ab-sa*sb/n)/Math.sqrt(v):0};
/* si toglie la luce generale (cielo chiaro, terra scura), che si somiglia in tutte le foto: contano le forme */
const FO=new WeakMap(),forme=s=>{if(FO.has(s))return FO.get(s);const o=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let m=0,n=0;for(let j=Math.max(0,y-3);j<=Math.min(N-1,y+3);j++)for(let i=Math.max(0,x-3);i<=Math.min(N-1,x+3);i++){m+=s[j*N+i];n++}o[y*N+x]=s[y*N+x]-m/n}FO.set(s,o);return o};
export const somiglia=(a,b)=>{if(!a||!b)return 0;a=forme(a);b=forme(b);let m=-1;for(const zx of[.86,1,1.16])for(const zy of[.86,1,1.16])for(const dx of[-1.5,0,1.5])for(const dy of[-1.5,0,1.5])m=Math.max(m,corr(a,b,zx,zy,dx,dy));return m};
/* foto: [{id,name,sig,sat}] -> [{titolo, versioni:[originale, colori...]}] */
export function abbina(foto){
 const L=foto.map(f=>({f,k:chiave(f.name),c:nomeColore(f.name)}));
 const nomi=new Map();for(const x of L){if(!nomi.has(x.k))nomi.set(x.k,[]);nomi.get(x.k).push(x)}
 /* stesso nome con estensione diversa (es. .jpg e .png): quella piu' colorata e' la versione a colori */
 for(const g of nomi.values())if(g.length>1&&!g.some(x=>x.c)){g.sort((a,b)=>a.f.sat-b.f.sat);if(g[g.length-1].f.sat>g[0].f.sat*2+4)for(const x of g.slice(1))x.c=true}
 const orig=L.filter(x=>!x.c),coppie=new Map(orig.map(o=>[o,[]])),soli=[];
 const trova=(c,cand)=>{let m=null,mp=0;for(const o of cand){const n=c.k===o.k?1:senzaLuogo(c.k)&&senzaLuogo(c.k)===senzaLuogo(o.k)?.9:simNomi(c.k,o.k),s=somiglia(c.f.sig,o.f.sig);
   const ok=n>=.9&&s>.42||s>.6;const p=s+n*.35;if(ok&&p>mp){m=o;mp=p}}return m};
 for(const c of L.filter(x=>x.c)){const o=trova(c,orig);if(o)coppie.get(o).push(c);else soli.push(c)}
 /* versioni a colori con un nome qualunque: stessa immagine, ma l'altra e' in bianco e nero */
 const via=new Set();for(const c of orig){if(c.f.sat<6||coppie.get(c).length)continue;let m=null,mp=.68;for(const o of orig){if(o===c||via.has(o)||o.f.sat*2+4>c.f.sat)continue;const s=somiglia(c.f.sig,o.f.sig);if(s>mp){mp=s;m=o}}if(m){coppie.get(m).push(c);via.add(c)}}
 let q=0;const G=[];for(const o of orig){if(via.has(o))continue;G.push({k:o.k,versioni:[o.f,...coppie.get(o).map(c=>c.f)]})}for(const c of soli)G.push({k:c.k,versioni:[c.f]});
 const T=(g,f)=>{const p=parole(f.name);const lungo=p.filter(x=>/^\d{6,}$/.test(x)).length;if(lungo||/^chatgpt/.test(p[0]||""))return"";return g.k.replace(/^./,x=>x.toUpperCase())};
 for(const g of G)g.titolo=T(g,g.versioni[0]);
 G.sort((a,b)=>!a.titolo-!b.titolo||a.titolo.localeCompare(b.titolo,"it",{numeric:true})||(a.versioni[0].name<b.versioni[0].name?-1:1));
 for(const g of G)if(!g.titolo)g.titolo="Foto senza nome "+ ++q;
 return G.map(g=>({titolo:g.titolo,versioni:g.versioni}))}
