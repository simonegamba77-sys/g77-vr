// conta le visite in forma anonima: nessun nome, nessun cookie, solo numeri
(()=>{try{
if(location.hostname!=='simonegamba77-sys.github.io')return;
const q=new URLSearchParams(location.search);
if(q.has('nonconto'))localStorage.setItem('g77nonconto','1');
if(localStorage.getItem('g77nonconto')||navigator.webdriver||/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(navigator.userAgent))return;
const U='https://abacus.jasoncameron.dev/hit/g77corpshop/',
hit=k=>fetch(U+k,{keepalive:true,cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit'}).catch(()=>{});
hit('pagine');
if(!sessionStorage.getItem('g77visita')){
sessionStorage.setItem('g77visita','1');
const z=(Intl.DateTimeFormat().resolvedOptions().timeZone||''),
zona=/^Europe\/(Rome|Vatican|San_Marino)$/.test(z)?'it':/^(Europe\/|Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe))/.test(z)?'eu':/^Asia\/(Shanghai|Urumqi|Chongqing|Harbin|Hong_Kong|Macau)$/.test(z)?'cn':z==='Asia/Tokyo'?'jp':/^(Asia|Indian)\//.test(z)?'as':/^(Australia|Pacific)\/(?!Honolulu)/.test(z)?'oc':/^Africa\//.test(z)?'af':/^America\/(Argentina|Sao_Paulo|Bogota|Lima|Santiago|Caracas|La_Paz|Montevideo|Asuncion|Guayaquil|Buenos_Aires|Bahia|Fortaleza|Recife|Manaus|Belem|Cuiaba|Campo_Grande|Porto_Velho|Rio_Branco|Boa_Vista|Araguaina|Maceio|Noronha|Cayenne|Paramaribo|Guyana|Punta_Arenas)/.test(z)?'sa':/^(America|US|Canada)\/|^Pacific\/Honolulu$/.test(z)?'na':'altro',
r=(document.referrer+' '+navigator.userAgent).toLowerCase(),h=(()=>{try{return new URL(document.referrer).hostname}catch(e){return''}})(),
da=/tiktok|bytedance|musical_ly/.test(r)?'tiktok':/instagram/.test(r)?'instagram':/facebook|fban|fbav/.test(r)?'facebook':/youtube|youtu\.be/.test(r)?'youtube':/(^|\.)google\./.test(h)?'google':/bing\.|duckduckgo|yahoo|yandex|ecosia|naver|baidu/.test(h)?'motori':/itch\.io/.test(h)?'itch':(!h||/simonegamba/.test(h))?'diretto':'altro',
g=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
hit('visite');hit('g'+g);hit('zona-'+zona);hit('da-'+da)}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&/itch\.io|amazon\.|play\.google\.|books\.google\./.test(a.hostname))hit('compra')},true);
}catch(e){}})();
