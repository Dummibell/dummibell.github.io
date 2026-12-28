const KEY='dummybell',TYPES=['Running','Walking','Cycling','Swimming','Hiking','Bodyweight','Yoga','Mobility','Home workout','Other'];
const LIB={Chest:['Bench press','Incline dumbbell press','Push-up'],Back:['Deadlift','Barbell row','Pull-up','Lat pulldown'],Shoulders:['Overhead press','Lateral raise'],Arms:['Biceps curl','Triceps pushdown'],Legs:['Squat','Leg press','Lunge'],Glutes:['Hip thrust'],Core:['Plank','Crunch'],'Full Body':['Burpee','Clean and press'],Other:[]};
let S={workouts:[],custom:[],active:null,rest:90,timer:null},tab='Dashboard',edit=null,q='',kind='',since='',days=30,pick='';
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){alert('Saved data could not be read.')}
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('Could not save. Export a backup in Settings.')}};
const day=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const clock=s=>[s/3600|0,(s/60|0)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
const vol=w=>w.exercises.reduce((a,e)=>a+e.sets.reduce((b,s)=>b+(s.done?s.weight*s.reps:0),0),0);
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0),mins=w=>Math.round(w.duration/60);
const lib=()=>[...Object.entries(LIB).flatMap(([c,a])=>a.map(n=>({n,c}))),...S.custom];
const P={Dashboard:'M3 11 12 4l9 7M5 10v10h14V10',Workout:'M6 6v12M3 9v6M18 6v12M21 9v6M6 12h12',History:'M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',Progress:'M4 20v-6M10 20V9M16 20v-9M22 20V4',Settings:'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',check:'M4 12l5 5L20 6',x:'M6 6l12 12M18 6 6 18',up:'M12 19V5M5 12l7-7 7 7',plus:'M12 5v14M5 12h14'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const ib=(n,label,act,arg,cls='')=>`<button class="ib ${cls}" data-a="${act}" data-v="${arg}" aria-label="${label}">${ic(n)}</button>`;
const current=()=>edit||S.active;
const btn=(label,act,cls='',arg='')=>`<button class="${cls}" data-a="${act}" data-v="${esc(arg)}">${label}</button>`;
const field=(label,key,val,type='number',attr='')=>`<label>${label}<input type="${type}" ${type=='number'?'min="0" step="any" inputmode="decimal"':''} data-k="${key}" value="${esc(val)}" ${attr}></label>`;
const stats=a=>'<div class="stats">'+a.map(([v,l])=>`<div class="g"><b>${v}</b><span>${l}</span></div>`).join('')+'</div>';
const item=w=>`<button class="g item" data-a="open" data-v="${w.id}">${esc(w.title)}<small>${day(w.startedAt)} · ${esc(w.type)} · ${mins(w)} min${w.type=='Gym'?` · ${vol(w)} kg`:w.distance?` · ${esc(w.distance)} km`:''}</small></button>`;
function records(){const r={};S.workouts.forEach(w=>w.exercises.forEach(e=>e.sets.forEach(s=>{if(s.done&&s.weight>0&&s.reps>0&&!(r[e.name]>=s.weight))r[e.name]=+s.weight})));return r}
function streak(){const d=new Set(S.workouts.map(w=>day(w.startedAt))),t=new Date();if(!d.has(day(t)))t.setDate(t.getDate()-1);let n=0;while(d.has(day(t))){n++;t.setDate(t.getDate()-1)}return n}
const views={
Dashboard(){const W=S.workouts,now=new Date(),mon=new Date(now);mon.setHours(12,0,0,0);mon.setDate(mon.getDate()-(mon.getDay()+6)%7);
const week=[...'MTWTFSS'].map((l,i)=>{const d=new Date(mon);d.setDate(d.getDate()+i);return {l,n:d.getDate(),on:W.some(w=>day(w.startedAt)==day(d)),today:day(d)==day(now)}}),n=W.filter(w=>day(w.startedAt)>=day(mon)).length,pr=Object.entries(records()).at(-1);
return `<div class="dash">
<h1 class="hero">${S.active?'Workout in progress':week.some(d=>d.today&&d.on)?'Trained today':'Ready when you are'}</h1>
<section class="g week"><div><b>${n}</b> ${n==1?'workout':'workouts'} this week</div><ol>${week.map(d=>`<li class="${d.on?'did':''} ${d.today?'now':''}" aria-label="${d.n}${d.on?', trained':''}"><small>${d.l}</small><span>${d.n}</span></li>`).join('')}</ol></section>
<div class="trio">${[[W.length,'Total'],[Math.round(sum(W,mins)),'Minutes'],[sum(W,vol).toLocaleString('en-GB'),'Volume, kg']].map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
<div class="row">${S.active?btn('Resume workout','go','p','Workout'):btn('Start gym workout','start','p','Gym')+btn('Activity','go','fit','Workout')}</div>
<section class="recent"><h2>Recent</h2>${W.length?`<div class="list">${W.slice(0,2).map(item).join('')}</div>`:'<p>Your finished workouts appear here.</p>'}${pr?`<p class="pr">Latest record: ${esc(pr[0])}, ${pr[1]} kg · ${streak()} day streak</p>`:''}</section></div>`},
Workout(){const w=current();if(!w)return `<h1>Start a workout</h1>${btn('Gym workout','start','p item','Gym')}<div class="stats">${TYPES.map(t=>btn(t,'start','',t)).join('')}</div><h2>Custom activity</h2><div class="row"><input id="ct" aria-label="Activity name" placeholder="Activity name">${btn('Start','custom','fit')}</div>`;
const sets=w.exercises.flatMap(e=>e.sets),done=sets.filter(s=>s.done).length;
return `<div class="row"><h1>${edit?'Edit workout':'<span id="el"></span>'}</h1><span class="fit">${done} done, ${sets.length-done} left</span></div>
${field('Name','title',w.title,'text')}<div class="row">${field('Date and start','start',day(w.startedAt)+'T'+new Date(w.startedAt).toTimeString().slice(0,5),'datetime-local')}${edit?field('Minutes','min',mins(w)):''}</div>
${w.type!='Gym'?`<div class="row">${field('Distance, km','distance',w.distance)}${field('Session type','session',w.session,'text')}</div>`:''}
${w.exercises.map((e,i)=>`<div class="g"><div class="row"><b>${esc(e.name)}</b>${ib('up','Move up','up',i)}${ib('x','Remove exercise','delex',i)}</div><div class="set"><small>kg</small><small>Reps</small><small>RPE</small></div>${e.sets.map((s,j)=>`<div class="set">${['weight','reps','rpe'].map(k=>`<input type="number" min="0" step="any" inputmode="decimal" aria-label="${k}" data-k="${k}" data-i="${i}" data-j="${j}" value="${esc(s[k])}">`).join('')}${ib('check',s.done?'Completed, undo':'Complete set','done',i+','+j,s.done?'on':'')}${ib('x','Delete set','delset',i+','+j)}</div>`).join('')}<div class="row" style="margin-top:6px">${btn('Add set','addset','',i)}</div></div>`).join('')}
${w.type=='Gym'||w.type=='Bodyweight'||w.type=='Home workout'?`<h2>Add exercise</h2><input id="find" aria-label="Search exercises" placeholder="Search by name or category"><div id="found"></div>`:''}
<label>Notes<textarea data-k="notes">${esc(w.notes)}</textarea></label>
${edit?'':`<div class="g dock"><b id="rest"></b><div class="row">${btn('Start/Pause','timer')+btn('Reset','reset')}<input type="number" min="5" data-k="rest" aria-label="Rest seconds" value="${S.rest}"></div></div>`}
<div class="row">${btn(edit?'Save changes':'Finish workout','finish','p')}${btn(edit?'Delete':'Discard','drop','fit')}${edit?btn('Cancel','cancel','fit'):''}</div>`},
History(){return `<h1>History</h1><div class="row"><input id="q" placeholder="Search" aria-label="Search workouts" value="${esc(q)}"><select id="kind" aria-label="Activity type"><option value="">All types</option>${[...new Set(S.workouts.map(w=>w.type))].map(t=>`<option ${t==kind?'selected':''}>${esc(t)}</option>`).join('')}</select><input id="since" type="date" aria-label="From date" value="${since}"></div><div id="list"></div>`},
Progress(){const W=S.workouts.filter(w=>!days||w.startedAt>Date.now()-days*864e5),names=Object.keys(records());if(!names.includes(pick))pick=names[0];
const pts=W.flatMap(w=>{const s=w.exercises.filter(e=>e.name==pick).flatMap(e=>e.sets).filter(s=>s.done&&s.weight>0&&s.reps>0);return s.length?[[w.startedAt,Math.max(...s.map(x=>+x.weight)),Math.round(Math.max(...s.map(x=>x.weight*(x.reps>1?1+x.reps/30:1))))]]:[]}).reverse();
const chart=(a,label)=>{if(a.length<2)return `<p>${label}: log at least two sessions to see a chart.</p>`;const m=Math.max(...a)||1;return `<p>${label} (oldest to newest, peak ${m})</p><svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="${label}: ${a.join(', ')}"><path d="M0 39H100M0 20H100" stroke="#fff2" stroke-width=".3"/><polyline fill="none" stroke="#8fa8db" stroke-width="1" points="${a.map((v,i)=>i*100/(a.length-1)+','+(39-v/m*36)).join(' ')}"/></svg>`};
const run=W.filter(w=>w.distance>0);
return `<h1>Progress</h1><div class="row">${[7,30,90,0].map(d=>btn(d?d+' days':'All','days',d==days?'on':'',d)).join('')}</div><br>${stats([[W.length,'Workouts'],[sum(W,mins),'Minutes'],[sum(run,w=>+w.distance).toFixed(1),'Distance, km']])}
${chart(W.map(vol).filter(v=>v).reverse(),'Volume per session, kg')}${names.length?`<select id="pick" aria-label="Exercise">${names.map(n=>`<option ${n==pick?'selected':''}>${esc(n)}</option>`).join('')}</select>${chart(pts.map(p=>p[1]),'Top weight, kg')}${chart(pts.map(p=>p[2]),'Estimated 1RM, kg')}<p>All-time best: ${records()[pick]} kg</p>`:''}
${[...new Set(run.map(w=>w.type))].map(t=>chart(run.filter(w=>w.type==t).map(w=>+(w.duration/60/w.distance).toFixed(2)).reverse(),esc(t)+' pace, min/km')).join('')}`},
Settings(){return `<h1>Settings</h1><p>Data is stored only in this browser. There is no cloud sync.</p><br>${btn('Export backup','export','item')}<label>Restore backup<input type="file" id="imp" accept=".json"></label><h2>Custom exercises</h2>${S.custom.map((e,i)=>`<div class="row g"><span>${esc(e.n)}<br><small>${esc(e.c)}</small></span>${btn('Rename','ren','fit',i)}${btn('Delete','delc','fit',i)}</div>`).join('')||'<p>Create one from the exercise search during a workout.</p>'}`}};
function found(){const v=$('#find').value.trim(),l=lib().filter(e=>(e.n+' '+e.c).toLowerCase().includes(v.toLowerCase()));
$('#found').innerHTML=l.slice(0,v?8:4).map(e=>btn(`${esc(e.n)}<small>${esc(e.c)}</small>`,'addex','item',e.n)).join('')+(v&&!lib().some(e=>e.n.toLowerCase()==v.toLowerCase())?`<select id="cat" aria-label="Category">${Object.keys(LIB).map(c=>`<option>${c}</option>`).join('')}</select>${btn('Create exercise','newex','item',v)}`:'')}
function list(){$('#list').innerHTML=S.workouts.filter(w=>(w.title+w.notes+w.exercises.map(e=>e.name)).toLowerCase().includes(q.toLowerCase())&&(!kind||w.type==kind)&&(!since||day(w.startedAt)>=since)).map(item).join('')||'<p>No matching workouts.</p>'}
let shown='',fq='';const pos={};
function render(){const m=$('#view');if(shown)pos[shown]=m.scrollTop;const y=pos[tab]||0;m.innerHTML=views[tab]();shown=tab;if($('#find'))$('#find').value=fq;
$('#date').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
const nav=$('#nav');if(!nav.firstChild)nav.innerHTML=Object.keys(views).map(v=>btn(ic(v)+`<span>${v=='Dashboard'?'Home':v}</span>`,'go','',v)).join('');
[...nav.children].forEach(c=>{const on=c.dataset.v==tab;c.classList.toggle('on',on);on?c.setAttribute('aria-current','page'):c.removeAttribute('aria-current')});if($('#find'))found();if($('#list'))list();m.scrollTop=y;tick()}
function tick(){const w=S.active,t=S.timer;if($('#el')&&w)$('#el').textContent=clock((Date.now()-w.startedAt)/1000|0);
if(t&&t.end&&t.end<=Date.now()){S.timer=null;save();navigator.vibrate?.(300);if(window.Notification?.permission=='granted')try{new Notification('Rest finished')}catch(e){}alert('Rest finished');return}
if($('#rest'))$('#rest').textContent='Rest '+clock(S.timer?Math.ceil(S.timer.end?(S.timer.end-Date.now())/1000:S.timer.left):S.rest).slice(3)}
function begin(type){if(S.active){tab='Workout';return}edit=null;S.active={id:Date.now().toString(36),type,title:type+' workout',startedAt:Date.now(),duration:0,notes:'',distance:'',session:'',exercises:[]};tab='Workout'}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v,w=current(),[i,j]=v.split(',').map(Number);let top=false;
if(a=='go'){tab=v;edit=null;top=true}
if(a=='start'){begin(v);top=true}
if(a=='custom'&&$('#ct').value.trim())begin($('#ct').value.trim());
if(a=='open'){pos.Workout=0;edit=structuredClone(S.workouts.find(x=>x.id==v));tab='Workout';top=true}
if(a=='addex'||a=='newex'){if(a=='newex')S.custom.push({n:v,c:$('#cat').value});w.exercises.push({name:v,sets:[{weight:'',reps:'',rpe:'',done:false}]})}
if(a=='addset')w.exercises[i].sets.push({...(w.exercises[i].sets.at(-1)||{weight:'',reps:'',rpe:''}),done:false});
if(a=='delset')w.exercises[i].sets.splice(j,1);
if(a=='delex'&&confirm('Remove this exercise?'))w.exercises.splice(i,1);
if(a=='up'&&i)w.exercises.splice(i-1,0,...w.exercises.splice(i,1));
if(a=='done'){const s=w.exercises[i].sets[j];s.done=!s.done}
if(a=='timer'){const t=S.timer;if(!t){window.Notification?.requestPermission?.();S.timer={end:Date.now()+S.rest*1000}}else S.timer=t.end?{left:(t.end-Date.now())/1000}:{end:Date.now()+t.left*1000}}
if(a=='reset')S.timer=null;
if(a=='finish'){if(!w.exercises.some(e=>e.sets.some(s=>s.done))&&w.type=='Gym')return alert('Log at least one set first.');
if(edit)S.workouts=S.workouts.map(x=>x.id==w.id?w:x);else{const old=records();w.duration=Math.max(0,(Date.now()-w.startedAt)/1000|0);S.workouts.unshift(w);S.active=S.timer=null;const n=records(),pr=Object.keys(n).filter(k=>n[k]>(old[k]||0));alert(`Workout saved\n${mins(w)} min, ${vol(w)} kg`+(pr.length?'\nNew records: '+pr.join(', '):''))}
S.workouts.sort((x,y)=>y.startedAt-x.startedAt);edit=null;tab='History';top=true}
if(a=='drop'){if(!confirm('Delete this workout?'))return;if(edit)S.workouts=S.workouts.filter(x=>x.id!=w.id);else S.active=S.timer=null;edit=null;tab='History'}
if(a=='cancel'){edit=null;tab='History'}
if(a=='days')days=+v;
if(a=='ren'){const n=prompt('Exercise name',S.custom[i].n);if(n?.trim())S.custom[i].n=n.trim()}
if(a=='delc'&&confirm('Delete exercise? History is kept.'))S.custom.splice(i,1);
if(a=='export'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));l.download='dummibell-backup.json';l.click()}
if(a=='start'||a=='custom'||a=='finish')pos.Workout=pos.History=0;if(a=='addex'||a=='newex')fq='';
save();render()});
document.addEventListener('input',ev=>{const e=ev.target,k=e.dataset.k,w=current();
if(e.id=='find'){fq=e.value;return found()}if(e.id=='q'){q=e.value;return list()}
if(!k)return;if(k=='rest')S.rest=Math.max(5,+e.value||90);else if(e.dataset.i)w.exercises[e.dataset.i].sets[e.dataset.j][k]=e.value;else if(k=='start'){if(e.value)w.startedAt=+new Date(e.value)}else if(k=='min')w.duration=e.value*60;else w[k]=e.value;save()});
document.addEventListener('change',async ev=>{const e=ev.target;if(e.id=='kind'){kind=e.value;list()}if(e.id=='since'){since=e.value;list()}if(e.id=='pick'){pick=e.value;render()}
if(e.id=='imp'){try{const d=JSON.parse(await e.files[0].text());if(!Array.isArray(d.workouts)||!Array.isArray(d.custom))throw 0;if(confirm('Replace all current data?')){S=d;save();render()}}catch(x){alert('That is not a Dummibell backup.')}}});
addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement?.matches('input,textarea,select'))scrollTo(0,0)},50));
const fit=()=>{const v=window.visualViewport;if(v&&v.scale<=1.01){const k=innerHeight-v.height>120;document.body.style.height=k?v.height+'px':'';document.body.classList.toggle('kb',k);if(k)scrollTo(0,0)}};
window.visualViewport?.addEventListener('resize',fit);
setInterval(tick,500);render();
