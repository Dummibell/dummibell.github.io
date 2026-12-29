(()=>{
const KEY='dummibell-build';let checking=false,found=null;
// fingerprint of the page and every script, style and manifest it loads, as the server has them now
async function server(mode){const get=async u=>{const r=await fetch(u,{cache:mode});if(!r.ok)throw r.status;return r.text()};
const html=await get('index.html'),doc=new DOMParser().parseFromString(html,'text/html');
const files=[...doc.querySelectorAll('script[src],link[rel=stylesheet],link[rel=manifest]')].map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(u=>!/^https?:/.test(u));
const all=[html,...await Promise.all([...files,'sw.js'].map(get))].join('\n');
const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(all));return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function check(){if(checking||found||!navigator.onLine||!location.protocol.startsWith('http'))return;checking=true;
try{const now=await server('no-cache'),mine=localStorage.getItem(KEY);if(!mine)localStorage.setItem(KEY,now);else if(mine!=now){found=now;show()}}catch(e){}checking=false}
function show(){document.activeElement?.blur();const o=document.createElement('div');o.className='update';o.setAttribute('role','alertdialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Neues Update');
o.innerHTML=`<div class="card"><img src="apple-touch-icon.png?v=2" alt=""><h1>Neues Update</h1><p>Es gibt eine neue Version von DUMMIBELL. Bitte aktualisiere die App.</p><button class="p">Jetzt aktualisieren</button><div class="load" hidden><i></i></div></div>`;
const b=o.querySelector('button');b.onclick=async()=>{b.hidden=true;o.querySelector('.load').hidden=false;
try{const [now]=await Promise.all([server('reload'),new Promise(r=>setTimeout(r,1000))]);localStorage.setItem(KEY,now);location.reload()}
catch(e){o.querySelector('p').textContent='Das hat nicht geklappt. Prüfe deine Verbindung und versuche es noch einmal.';o.querySelector('.load').hidden=true;b.hidden=false}};
document.body.append(o)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
addEventListener('online',check);
check()})();
