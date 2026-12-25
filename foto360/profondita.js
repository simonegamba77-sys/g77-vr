/* G77 Foto 360 - calcola vicino e lontano in ogni foto (MiDaS 2.1 small, licenza MIT), tutto sul dispositivo. by Simone Gamba */
importScripts("ai/ort.wasm.min.js");
ort.env.wasm.wasmPaths=new URL("ai/",self.location.href).href;ort.env.wasm.numThreads=1;
let ses=null;const N=256;
const carica=()=>ses||(ses=ort.InferenceSession.create(new URL("ai/profondita.onnx",self.location.href).href,{executionProviders:["wasm"]}).catch(e=>{ses=null;throw e}));
let coda=Promise.resolve();
self.onmessage=e=>{const{id,blob}=e.data;coda=coda.then(async()=>{try{
 const s=await carica(),b=await createImageBitmap(blob,{resizeWidth:N,resizeHeight:N,resizeQuality:"high"});
 const c=new OffscreenCanvas(N,N),g=c.getContext("2d",{willReadFrequently:true});g.drawImage(b,0,0,N,N);b.close();
 const p=g.getImageData(0,0,N,N).data,x=new Float32Array(3*N*N),m=[.485,.456,.406],d=[.229,.224,.225];
 for(let i=0;i<N*N;i++)for(let k=0;k<3;k++)x[k*N*N+i]=(p[i*4+k]/255-m[k])/d[k];
 const r=await s.run({[s.inputNames[0]]:new ort.Tensor("float32",x,[1,3,N,N])}),y=r[s.outputNames[0]].data;
 /* il bordo del risultato non e' affidabile: si ripete la riga appena dentro */
 const B=5,q=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)q[j*N+i]=y[Math.min(N-1-B,Math.max(B,j))*N+Math.min(N-1-B,Math.max(B,i))];
 const o=Float32Array.from(q).sort(),lo=o[N*N*.01|0],hi=o[N*N*.99|0],u=new Uint8Array(N*N);
 for(let i=0;i<u.length;i++)u[i]=Math.max(0,Math.min(255,(q[i]-lo)/Math.max(1e-6,hi-lo)*255));
 self.postMessage({id,prof:u},[u.buffer])}catch(err){self.postMessage({id,errore:String(err&&err.message||err)})}})};
