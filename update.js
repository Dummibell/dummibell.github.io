(()=>{
const KEY='dummibell-hash',BUILD=document.querySelector('meta[name=build]')?.content||'';let checking=false,shown=false;
// a unique address and no-store, so neither the browser, the service worker nor GitHub's cache can answer with an old copy
const get=async u=>{const r=await fetch(u+(u.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'});if(!r.ok)throw r.status;return r.text()};
const files=doc=>[...doc.querySelectorAll('script[src],link[rel=stylesheet],link[rel=manifest]')].map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(u=>!/^https?:/.test(u));
async function latest(){const html=await get('index.html'),doc=new DOMParser().parseFromString(html,'text/html');return {html,doc,build:doc.querySelector('meta[name=build]')?.content||''}}
// second net for files changed by hand without a new build number
async function hash({html,doc}){const all=[html,...await Promise.all([...files(doc),'sw.js'].map(get))].join('\n');
return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(all)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
// a cold start can already load the new files: compare with the version this device last confirmed
const SEEN='dummibell-seen',seen=localStorage.getItem(SEEN),used=seen||localStorage.getItem('dummibell-build')||localStorage.getItem('dummybell');
async function check(){if(checking||shown||!navigator.onLine||!location.protocol.startsWith('http'))return;checking=true;
try{const now=await latest();if(now.build!=BUILD)show();else{const h=await hash(now),mine=JSON.parse(localStorage.getItem(KEY)||'null');
if(mine?.build!=BUILD)localStorage.setItem(KEY,JSON.stringify({build:BUILD,hash:h}));else if(mine.hash!=h)show()}}catch(e){}checking=false}
async function update(){const now=await latest();
// refresh the browser's stored copy of every file, including the address the app was opened with
await Promise.all([location.pathname,'index.html','sw.js',...files(now.doc)].map(u=>fetch(u,{cache:'reload'}).then(r=>{if(!r.ok)throw r.status;return r.blob()})));
await navigator.serviceWorker?.getRegistration().then(r=>r?.update()).catch(()=>{});await window.caches?.delete('dummibell');
localStorage.setItem(KEY,JSON.stringify({build:now.build,hash:await hash(now)}));localStorage.setItem(SEEN,now.build)}
function show(){shown=true;document.activeElement?.blur();const o=document.createElement('div');o.className='update';o.setAttribute('role','alertdialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Neues Update');
o.innerHTML=`<div class="card"><img src="apple-touch-icon.png?v=2" alt=""><h1>Neues Update</h1><p>Es gibt eine neue Version von DUMMIBELL. Bitte aktualisiere die App.</p><button class="p">Jetzt aktualisieren</button><div class="load" hidden><i></i></div></div>`;
const b=o.querySelector('button');b.onclick=async()=>{b.hidden=true;o.querySelector('.load').hidden=false;
try{await Promise.all([update(),new Promise(r=>setTimeout(r,1000))]);location.reload()}
catch(e){o.querySelector('p').textContent='Das hat nicht geklappt. Prüfe deine Verbindung und versuche es noch einmal.';o.querySelector('.load').hidden=true;b.hidden=false}};
document.body.append(o)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
['online','focus','pageshow'].forEach(t=>addEventListener(t,check));
setInterval(()=>{if(!document.hidden)check()},60000);
if(!used)localStorage.setItem(SEEN,BUILD);else if(seen!==BUILD)show();
check()})();
