// musica di sottofondo: parte al primo tocco, si spegne col pulsante, si ferma con video e audio
(()=>{const g=(document.documentElement.lang||'it').slice(0,2),T={it:['Spegni la musica','Accendi la musica','Musica'],de:['Musik ausschalten','Musik einschalten','Musik'],fr:['Couper la musique','Mettre la musique','Musique'],en:['Turn music off','Turn music on','Music'],es:["Quitar la música", "Poner música", "Música"],pt:["Desligar a música", "Ligar a música", "Música"],nl:["Muziek uit", "Muziek aan", "Muziek"],pl:["Wyłącz muzykę", "Włącz muzykę", "Muzyka"],ro:["Oprește muzica", "Pornește muzica", "Muzică"],tr:["Müziği kapat", "Müziği aç", "Müzik"],ru:["Выключить музыку", "Включить музыку", "Музыка"],uk:["Вимкнути музику", "Увімкнути музику", "Музика"],ar:["أوقف الموسيقى", "شغّل الموسيقى", "موسيقى"],hi:["संगीत बंद करें", "संगीत चलाएँ", "संगीत"],zh:["关闭音乐", "播放音乐", "音乐"],ja:["音楽を止める", "音楽を流す", "音楽"],ko:["음악 끄기", "음악 켜기", "음악"]}[g]||['Spegni la musica','Accendi la musica','Musica'];
const S={l(k,s){try{return s.getItem(k)}catch(e){return null}},s(k,v,s){try{s.setItem(k,v)}catch(e){}}};
let A=null,on=S.l('g77musica',localStorage)!=='no',via=false,altri=0,r;
const b=document.createElement('button');b.type='button';b.className='musica';b.innerHTML='<span class="onde" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="tx"></span>';document.body.appendChild(b);
const segna=()=>{const s=!!A&&!A.paused;b.classList.toggle('suona',s);b.querySelector('.tx').textContent=s?T[2]:T[1];b.setAttribute('aria-label',s?T[0]:T[1]);b.title=s?T[0]:T[1]};
const sfuma=(a,f)=>{cancelAnimationFrame(r);const v0=A.volume,t0=performance.now(),D=a>v0?2500:500;(function p(t){const k=Math.min(1,Math.max(0,(t-t0)/D));A.volume=v0+(a-v0)*k;if(k<1)r=requestAnimationFrame(p);else if(f)f()})(t0)};
const parti=()=>{if(!A){A=new Audio('musica.m4a?v=2');A.loop=true;A.preload='auto';A.volume=0;A.dataset.g77=1;const t=+S.l('g77tempo',sessionStorage);if(t)A.currentTime=t;A.onplay=A.onpause=segna}
 return A.play().then(()=>{via=true;sfuma(1);segna()}).catch(()=>{via=false})};
const ferma=()=>{if(A&&!A.paused)sfuma(0,()=>{A.pause();segna()})};
b.onclick=e=>{e.stopPropagation();if(A&&!A.paused){on=false;ferma()}else{on=true;altri=0;parti()}S.s('g77musica',on?'si':'no',localStorage)};
const primo=e=>{if(via||!on||b.contains(e.target)||(e.target.closest&&e.target.closest('video,audio')))return;const l=e.target.closest&&e.target.closest('a[href]');if(l&&(l.target==='_blank'||l.origin!==location.origin))return;if(l&&l.pathname!==location.pathname)S.s('g77tempo',S.l('g77tempo',sessionStorage)||'0.01',sessionStorage);parti()};
['click','keydown'].forEach(k=>document.addEventListener(k,primo));
document.addEventListener('play',e=>{if(e.target!==A){altri=1;ferma()}},true);
['pause','ended'].forEach(k=>document.addEventListener(k,e=>{if(e.target!==A&&altri){altri=0;if(on&&via)setTimeout(()=>{if(!altri&&on&&!document.hidden)parti()},600)}},true));
document.addEventListener('visibilitychange',()=>{if(!A)return;if(document.hidden){cancelAnimationFrame(r);A.pause()}else if(on&&via&&!altri)parti()});
addEventListener('pagehide',()=>{if(A)S.s('g77tempo',A.currentTime,sessionStorage)});
if(on&&S.l('g77tempo',sessionStorage))parti();segna()})();
