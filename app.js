const T={de:'Start|Training|Verlauf|Fortschritt|Optionen|Krafttraining starten|Andere Aktivität|Diese Woche|Minuten|Gesamt|Zuletzt|Noch kein Training. Starte oben dein erstes.|Übung suchen oder neu anlegen|Hinzufügen|Satz hinzufügen|Wdh.|Training beenden|Verwerfen|Zuletzt|Pause|Weiter|Zurücksetzen|Aktivität|Dauer (Min.)|Distanz (km)|Notiz|Speichern|Suchen|Löschen|Wirklich löschen?|Bestleistungen|Minuten pro Woche (8 Wochen)|Sprache|Pausendauer (Sek.)|Daten exportieren|Daten importieren|Alle Daten löschen|Vorhandene Daten ersetzen?|Ungültige Datei|Speichern fehlgeschlagen. Bitte Daten exportieren.|Laufen,Gehen,Radfahren,Schwimmen,Wandern,Yoga,Mobilität,Home-Workout,Körpergewicht,Sonstiges|Kniebeuge,Bankdrücken,Kreuzheben,Schulterdrücken,Klimmzug,Rudern,Bizepscurl,Trizepsdrücken,Beinpresse,Hip Thrust,Plank|Training gespeichert|Schließe zuerst einen Satz ab.',
en:'Home|Workout|History|Progress|Settings|Start strength workout|Other activity|This week|Minutes|Total|Latest|No workouts yet. Start your first one above.|Search or create exercise|Add|Add set|Reps|Finish workout|Discard|Last time|Pause|Resume|Reset|Activity|Duration (min)|Distance (km)|Note|Save|Search|Delete|Really delete?|Personal records|Minutes per week (8 weeks)|Language|Rest duration (sec)|Export data|Import data|Delete all data|Replace existing data?|Invalid file|Saving failed. Please export your data.|Running,Walking,Cycling,Swimming,Hiking,Yoga,Mobility,Home workout,Bodyweight,Other|Squat,Bench press,Deadlift,Overhead press,Pull-up,Row,Biceps curl,Triceps pushdown,Leg press,Hip thrust,Plank|Workout saved|Complete a set first.'};
const blank=()=>({lang:'de',rest:90,custom:[],workouts:[],active:null,timer:null});
let D=blank(),view=0,db,q='';
const t=i=>T[D.lang].split('|')[i],list=i=>t(i).split(',');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>Math.max(0,parseFloat(String(v).replace(',','.'))||0);
const fmt=n=>n.toLocaleString(D.lang,{maximumFractionDigits:2});
const day=d=>new Date(d).toLocaleDateString(D.lang,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
function save(){try{const x=db.transaction('s','readwrite');x.objectStore('s').put(D,'d');x.onabort=()=>alert(t(39))}catch{alert(t(39))}}
const title=w=>w.gym?t(1):list(40)[w.type];
const monday=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return +d};
const sets=x=>x.sets.map(s=>`${fmt(num(s.w))} kg × ${num(s.r)}`).join(', ');
const prev=n=>{for(const w of D.workouts){const x=(w.ex||[]).find(x=>x.name===n);if(x)return sets(x)}};
const item=w=>`<li><b>${e(title(w))}</b> <small>${day(w.date)}, ${num(w.min)} min${w.km?', '+fmt(num(w.km))+' km':''}</small><br><small>${(w.ex||[]).map(x=>e(x.name)+': '+sets(x)).join('<br>')}${e(w.note)}</small>`;
const btn=(a,l,c='')=>`<button class="${c}" data-a="${a}">${l}</button>`;
const V=[()=>{const W=D.workouts,k=W.filter(w=>w.date>=monday());return `<small>${day(Date.now())}</small><h1>Dummybell</h1>
${btn('gym',D.active?t(1)+': '+t(20):t(5),'p')}<div class="r">${btn('other',t(6),'f')}</div>
<div class="g s">${[[k.length,7],[k.reduce((a,w)=>a+num(w.min),0),8],[W.length,9]].map(([n,l])=>`<div><b>${n}</b><small>${t(l)}</small></div>`).join('')}</div>
<h2>${t(10)}</h2>${W[0]?'<ul>'+item(W[0])+'</li></ul>':`<p class="m">${t(11)}</p>`}`},
()=>{const a=D.active;if(!a)return `<h1>${t(1)}</h1>${btn('gym',t(5),'p')}
<h2>${t(6)}</h2><form class="g" id="f"><label>${t(22)}<select name="type">${list(40).map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></label>
<label>${t(23)}<input name="min" inputmode="decimal" required></label><label>${t(24)}<input name="km" inputmode="decimal"></label><label>${t(25)}<input name="note"></label><button class="p">${t(26)}</button></form>`;
return `<h1>${t(1)}</h1><p class="m" id="el"></p><div class="g r"><b class="f" id="tm"></b>${btn('pause',D.timer?.left?t(20):t(19))}${btn('reset',t(21))}</div>
${a.ex.map((x,i)=>`<section class="g"><b>${e(x.name)}</b><br><small>${prev(x.name)?t(18)+': '+prev(x.name):''}</small>
${x.sets.map((s,j)=>`<div class="r ${s.d?'done':''}">${j+1}<input aria-label="kg" placeholder="kg" inputmode="decimal" data-k="${i},${j},w" value="${e(s.w)}"><input aria-label="${t(15)}" placeholder="${t(15)}" inputmode="numeric" data-k="${i},${j},r" value="${e(s.r)}">${btn('done,'+i+','+j,s.d?'✓':'OK')}${btn('rm,'+i+','+j,'−')}</div>`).join('')}
<div class="r">${btn('set,'+i,t(14),'f')}</div></section>`).join('')}
<div class="r"><input id="x" list="l" placeholder="${t(12)}" aria-label="${t(12)}">${btn('add',t(13))}</div><datalist id="l">${[...new Set([...list(41),...D.custom])].map(n=>`<option value="${e(n)}">`).join('')}</datalist>
${btn('finish',t(16),'p')}<div class="r">${btn('discard',t(17),'f')}</div>`},
()=>`<h1>${t(2)}</h1><input id="q" placeholder="${t(27)}" aria-label="${t(27)}" value="${e(q)}"><ul>${D.workouts.map((w,i)=>item(w)+`<br>${btn('del,'+i,t(28))}</li>`).join('')||t(11)}</ul>`,
()=>{const b=Array(8).fill(0),r={};D.workouts.forEach(w=>{const i=Math.ceil((monday()-w.date)/6048e5);if(i<8)b[Math.max(0,i)]+=num(w.min);(w.ex||[]).forEach(x=>x.sets.forEach(s=>{const n=r[x.name]||={w:0,m:0};n.w=Math.max(n.w,num(s.w));if(num(s.r)&&num(s.r)<=12)n.m=Math.max(n.m,num(s.w)*(1+num(s.r)/30))}))});
const m=Math.max(...b,1);return `<h1>${t(3)}</h1><h2>${t(31)}</h2><div class="g"><svg viewBox="0 0 320 110" preserveAspectRatio="none">${b.reverse().map((v,i)=>`<rect x="${i*40+8}" y="${108-v/m*100}" width="24" height="${v/m*100+2}" rx="4"><title>${v} min</title></rect>`).join('')}</svg><small>max. ${Math.max(...b)} min</small></div>
<h2>${t(30)}</h2><ul>${Object.entries(r).map(([n,v])=>`<li><b>${e(n)}</b><br>${fmt(v.w)} kg${v.m?', 1RM ≈ '+fmt(Math.round(v.m))+' kg':''}</li>`).join('')||t(11)}</ul>`},
()=>`<h1>${t(4)}</h1><div class="g"><label>${t(32)}<select id="lang"><option value="de">Deutsch</option><option value="en" ${D.lang=='en'?'selected':''}>English</option></select></label><label>${t(33)}<input id="rest" inputmode="numeric" value="${D.rest}"></label></div>
${btn('export',t(34),'p')}<h2>${t(35)}</h2><input type="file" id="imp" accept=".json"><div class="r">${btn('clear',t(36),'f')}</div>`];
const $=s=>document.querySelector(s);
function draw(){document.documentElement.lang=D.lang;$('#v').innerHTML=V[view]();$('#n').innerHTML=[0,1,2,3,4].map(i=>`<button data-v="${i}" ${i==view?'aria-current="page"':''}>${t(i)}</button>`).join('');tick()}
function tick(){const a=D.active,m=$('#tm');if(!m)return;const T0=D.timer;let s=T0?Math.ceil(T0.left||Math.max(0,(T0.end-Date.now())/1000)):D.rest;const f=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');m.textContent=f(s);$('#el').textContent=f((Date.now()-a.start)/1000)}
const acts={gym(){D.active||={start:Date.now(),ex:[]};view=1},other(){view=1},
add(){const n=$('#x').value.trim();if(!n)return;if(!list(41).includes(n)&&!D.custom.includes(n))D.custom.push(n);D.active.ex.push({name:n,sets:[{w:'',r:''}]})},
set(i){const s=D.active.ex[i].sets;s.push({...s.at(-1)||{w:'',r:''},d:false})},rm(i,j){D.active.ex[i].sets.splice(j,1)},
done(i,j){const s=D.active.ex[i].sets[j];if(!s.d&&!num(s.r))return;s.d=!s.d;if(s.d)D.timer={end:Date.now()+D.rest*1000}},
pause(){const x=D.timer;if(!x)D.timer={end:Date.now()+D.rest*1000};else if(x.left)D.timer={end:Date.now()+x.left*1000};else x.left=Math.max(0,(x.end-Date.now())/1000)},reset(){D.timer=null},
finish(){const a=D.active,ex=a.ex.map(x=>({name:x.name,sets:x.sets.filter(s=>s.d)})).filter(x=>x.sets.length);if(!ex.length)return alert(t(43));D.workouts.unshift({gym:true,date:a.start,min:Math.max(1,Math.round((Date.now()-a.start)/6e4)),ex});D.active=D.timer=null;view=0;alert(t(42))},
discard(){if(confirm(t(29)))D.active=D.timer=null},del(i){if(confirm(t(29)))D.workouts.splice(i,1)},clear(){if(confirm(t(29)))D=blank()},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D)],{type:'application/json'}));a.download='dummybell.json';a.click()}};
onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.v){view=+b.dataset.v;draw();return}if(!b.dataset.a)return;const[a,...p]=b.dataset.a.split(',');acts[a](...p.map(Number));save();draw()};
onsubmit=ev=>{ev.preventDefault();const f=Object.fromEntries(new FormData(ev.target));if(!num(f.min))return;D.workouts.unshift({type:+f.type,date:Date.now(),min:num(f.min),km:num(f.km),note:f.note});view=0;save();draw()};
oninput=ev=>{const x=ev.target;if(x.dataset.k){const[i,j,k]=x.dataset.k.split(',');D.active.ex[i].sets[j][k]=x.value;save()}if(x.id=='q'){q=x.value;document.querySelectorAll('li').forEach(l=>l.hidden=!l.textContent.toLowerCase().includes(q.toLowerCase()))}};
onchange=async ev=>{const x=ev.target;if(x.id=='lang')D.lang=x.value;else if(x.id=='rest')D.rest=num(x.value)||90;else if(x.id=='imp'){try{const n=JSON.parse(await x.files[0].text());if(!T[n.lang]||!Array.isArray(n.custom)||!n.workouts.every(w=>w.date&&(w.gym?w.ex.every(y=>Array.isArray(y.sets)):list(40)[w.type])))throw 0;if(!confirm(t(37)))return;D={...blank(),...n}}catch{return alert(t(38))}}else return;save();draw()};
setInterval(tick,500);
const o=indexedDB.open('dummybell',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=()=>alert(t(39));
o.onsuccess=()=>{db=o.result;const g=db.transaction('s').objectStore('s').get('d');g.onsuccess=()=>{D=g.result||D;draw()}};
navigator.serviceWorker?.register('sw.js');
