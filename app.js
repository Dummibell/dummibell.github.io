const KEY='dummybell',TYPES=['Running','Walking','Cycling','Swimming','Hiking','Bodyweight','Yoga','Mobility','Home workout','Other'];
const LIB={'Chest':['Bench press','Incline bench press','Decline bench press','Dumbbell bench press','Incline dumbbell press','Chest press machine','Cable fly','Dumbbell fly','Pec deck','Cable crossover','Push-up','Chest dip'],'Back':['Deadlift','Barbell row','Dumbbell row','T-bar row','Seated cable row','Lat pulldown','Close-grip pulldown','Pull-up','Chin-up','Machine row','Straight-arm pulldown','Back extension','Face pull'],'Shoulders':['Overhead press','Dumbbell shoulder press','Arnold press','Machine shoulder press','Lateral raise','Cable lateral raise','Front raise','Rear delt fly','Upright row','Shrug'],'Arms':['Biceps curl','Barbell curl','Hammer curl','Preacher curl','Incline curl','Cable curl','Concentration curl','Triceps pushdown','Overhead triceps extension','Skull crusher','Close-grip bench press','Triceps dip','Wrist curl','Reverse curl','Farmer walk'],'Legs':['Squat','Front squat','Hack squat','Leg press','Lunge','Bulgarian split squat','Leg extension','Leg curl','Romanian deadlift','Goblet squat','Step-up','Standing calf raise','Seated calf raise'],'Glutes':['Hip thrust','Glute bridge','Cable kickback','Sumo deadlift','Hip abduction machine','Good morning'],'Core':['Plank','Side plank','Crunch','Cable crunch','Sit-up','Hanging leg raise','Russian twist','Ab wheel rollout','Mountain climber','Dead bug'],'Full Body':['Burpee','Clean and press','Kettlebell swing','Thruster','Snatch','Power clean','Battle ropes'],'Other':[]};
let S={workouts:[],custom:[],active:null,rest:90,timer:null},tab='Dashboard',edit=null,q='',kind='',since='',days=30,pick='';
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){localStorage.setItem(KEY+'-corrupt-'+Date.now(),localStorage.getItem(KEY));setTimeout(()=>toast('Saved data could not be read. A copy was kept.'))}
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save. Export a backup in Settings.')}window.cloud?.push()};
const day=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const clock=s=>[s/3600|0,(s/60|0)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
const vol=w=>w.exercises.reduce((a,e)=>a+e.sets.reduce((b,s)=>b+(s.done?s.weight*s.reps:0),0),0);
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0),mins=w=>Math.round(w.duration/60);
const lib=()=>[...Object.entries(LIB).flatMap(([c,a])=>a.map(n=>({n,c}))),...S.custom];
const P={Dashboard:'M3 11 12 4l9 7M5 10v10h14V10',Workout:'M6 6v12M3 9v6M18 6v12M21 9v6M6 12h12',History:'M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',Progress:'M4 20v-6M10 20V9M16 20v-9M22 20V4',Settings:'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',check:'M4 12l5 5L20 6',x:'M6 6l12 12M18 6 6 18',up:'M12 19V5M5 12l7-7 7 7',plus:'M12 5v14M5 12h14',play:'M8 5v14l11-7z',pause:'M9 5v14M15 5v14',reset:'M4 12a8 8 0 1 0 2.500-5.800L4 8M4 3v5h5',back:'M15 5l-7 7 7 7'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const ib=(n,label,act,arg,cls='')=>`<button class="ib ${cls}" data-a="${act}" data-v="${arg}" aria-label="${label}">${ic(n)}</button>`;
const current=()=>edit||S.active;
const btn=(label,act,cls='',arg='')=>`<button class="${cls}" data-a="${act}" data-v="${esc(arg)}">${label}</button>`;
const field=(label,key,val,type='number',attr='')=>`<label>${label}<input type="${type}" ${type=='number'?'min="0" step="any" inputmode="decimal"':''} data-k="${key}" value="${esc(val)}" ${attr}></label>`;
const stats=a=>'<div class="stats">'+a.map(([v,l])=>`<div class="g"><b>${v}</b><span>${l}</span></div>`).join('')+'</div>';
const label=w=>w.title&&w.title!=w.type+' workout'?w.title:w.type=='Gym'?'Strength':w.type;
const metric=w=>w.distance?w.distance+' km':vol(w)?vol(w).toLocaleString('en-GB')+' kg':mins(w)+' min';
const item=w=>`<button class="item line" data-a="view" data-v="${w.id}"><span>${esc(label(w))}<small>${new Date(w.startedAt).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})} · ${mins(w)} min</small></span><b>${esc(metric(w))}</b></button>`;
const monday=t=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d};
let detail=null,cameFrom='';
function records(){const r={};S.workouts.forEach(w=>w.exercises.forEach(e=>e.sets.forEach(s=>{if(s.done&&s.weight>0&&s.reps>0&&!(r[e.name]>=s.weight))r[e.name]=+s.weight})));return r}
function streak(){const d=new Set(S.workouts.map(w=>day(w.startedAt))),t=new Date();if(!d.has(day(t)))t.setDate(t.getDate()-1);let n=0;while(d.has(day(t))){n++;t.setDate(t.getDate()-1)}return n}

let doneW=null,err='',lastKey='';
const DIST=['Running','Cycling','Walking','Swimming','Hiking'];
const fresh=()=>({step:'type',type:'',min:'',distance:'',session:'',notes:''});
const F=()=>S.flow||(S.flow=fresh());
const steps=()=>['type','time',...(DIST.includes(F().type)?['dist']:[]),...(F().type=='Yoga'?['style']:[]),'check'];
const tile=(label,act,v,icon)=>`<button class="tile" data-a="${act}" data-v="${esc(v)}">${icon?ic(icon):''}<span>${esc(label)}</span></button>`;
Object.assign(P,{Gym:P.Workout,Running:'M13 4a1.5 1.5 0 1 0 .1 0M7 21l4-6-2-4 4-3 3 4h3M5 11l4-3h4M11 15l4 2v4',Cycling:'M6 14a4 4 0 1 0 .1 0M18 14a4 4 0 1 0 .1 0M6 18l4-8h6l2 8M10 10l3 8M9 7h3M15 6h2l-1 4',Walking:'M13 4a1.5 1.5 0 1 0 .1 0M10 21l2-6 3 3v3M12 15l0-7-4 3v3M12 9l3 3 3 1',Swimming:'M3 18q3-3 6 0t6 0 6 0M7 13l5-4 4 4M16 6a1.5 1.5 0 1 0 .1 0',Other:P.plus});
function screen(o){const key=o.key,anim=key!=lastKey?'enter':'';lastKey=key;
return `<div class="step ${anim}">${o.back?`<div class="top">${ib('back','Back',o.back,'')}${o.of?`<span>Step ${o.n} of ${o.of}</span><i><em style="transform:scaleX(${o.n/o.of})"></em></i>`:''}</div>`:''}<h1>${o.title}</h1>${o.help?`<p>${o.help}</p>`:''}<div class="body">${o.body}</div>${err?`<p class="err" role="alert">${err}</p>`:''}${o.foot||''}</div>`}
const amount=(k,val,unit,delta,presets)=>`<div class="big"><input type="number" inputmode="decimal" min="0" step="any" data-f="${k}" value="${esc(val)}" placeholder="0" aria-label="${unit}"><small>${unit}</small></div><div class="row">${btn('− '+delta,'f-add','',k+','+-delta)}${btn('+ '+delta,'f-add','',k+','+delta)}</div><div class="chips">${presets.map(p=>btn(p,'f-set',val!==''&&+val==p?'on':'',k+','+p)).join('')}</div>`;
function wizard(){const f=F(),all=steps(),o={key:f.step,n:all.indexOf(f.step)+1,of:f.type?all.length:0,back:f.step=='type'?'':'f-back'},next=btn('Continue','f-next','p'),swim=f.type=='Swimming';
if(f.step=='type')return screen({...o,title:'What are you doing?',body:`<div class="tiles">${[['Strength','Gym'],['Running','Running'],['Cycling','Cycling'],['Walking','Walking'],['Swimming','Swimming'],['Other','Other']].map(([l,v])=>tile(l,'f-type',v,v)).join('')}</div>`});
if(f.step=='more')return screen({...o,of:0,title:'Which activity?',body:`<div class="tiles">${['Hiking','Bodyweight','Yoga','Mobility','Home workout'].map(t=>tile(t,'f-type',t)).join('')}</div><input data-f="type" aria-label="Own activity" placeholder="Or type your own">`,foot:next});
if(f.step=='time')return screen({...o,title:'How long were you active?',body:amount('min',f.min,'minutes',5,[15,30,45,60]),foot:next+btn('Time it live instead','f-live','link')});
if(f.step=='dist')return screen({...o,title:'How far did you go?',help:'Optional. You can skip this.',body:amount('distance',f.distance===''?'':swim?Math.round(f.distance*1000):f.distance,swim?'metres':'kilometres',swim?50:.5,swim?[250,500,1000,1500]:f.type=='Cycling'?[10,20,30,50]:[2,5,8,10]),foot:next+btn('Skip','f-skip','link')});
if(f.step=='style')return screen({...o,title:'What kind of yoga?',help:'Optional.',body:`<div class="tiles">${['Vinyasa','Hatha','Yin','Power'].map(t=>tile(t,'f-style',t)).join('')}</div>`,foot:btn('Skip','f-skip','link')});
return screen({...o,title:'All correct?',body:summary({type:f.type,duration:f.min*60,distance:f.distance,session:f.session,exercises:[]}),foot:btn('Save workout','f-save','p')})}
function summary(w){const sets=w.exercises.flatMap(e=>e.sets).filter(x=>x.done).length;
return `<dl class="g">${[['Activity',w.type=='Gym'?'Strength':w.type],['Duration',mins(w)+' min'],w.distance?['Distance',w.distance+' km']:0,w.session?['Style',w.session]:0,sets?['Sets',sets]:0,vol(w)?['Volume',vol(w)+' kg']:0].filter(Boolean).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`}
const finished=()=>screen({key:'done',title:'Workout complete.',body:`<div class="tick">${ic('check')}</div>`+`<p class="gain">+${workoutXp(doneW.w)} XP</p>`+summary(doneW.w)+levelBar()+(doneW.pr.length?`<p>New record: ${esc(doneW.pr.join(', '))}</p>`:''),foot:btn('Back to home','go','p','Dashboard')});
function picker(w){const a=S.add||(S.add={step:'cat'}),o={key:'add'+a.step,n:{cat:1,ex:2,set:3}[a.step],of:3,back:'a-back'};
if(a.step=='cat')return screen({...o,title:'What do you want to train?',body:`<div class="tiles">${Object.keys(LIB).map(c=>tile(c,'a-cat',c)).join('')}</div>`});
if(a.step=='ex')return screen({...o,title:'Choose an exercise',body:`<div class="list">${lib().filter(e=>e.c==a.cat).map(e=>btn(esc(e.n),'a-ex','item',e.n)).join('')}</div><div class="row"><input id="own" aria-label="Own exercise" placeholder="Your own exercise">${btn('Add','a-new','fit')}</div>`});
return screen({...o,title:esc(a.name),help:a.last?'Filled in from last time.':'Enter one set. Leave weight empty for bodyweight.',body:`<h2>Weight</h2>${amount('weight',a.weight,'kg',2.5,[])}<h2>Repetitions</h2>${amount('reps',a.reps,'reps',1,[])}`,foot:btn('Save set','a-save','p')})}
function choose(n){const l=S.workouts.flatMap(w=>w.exercises).find(e=>e.name==n)?.sets.filter(x=>x.done).at(-1);Object.assign(S.add,{step:'set',name:n,last:!!l,weight:l?.weight??'',reps:l?.reps??''})}
function move(d){const f=F(),a=steps();f.step=a[a.indexOf(f.step)+d]||'type'}
function guided(a,v){const f=S.flow,w=current(),[k,n]=v.split(',');err='';
if(a=='f-type'){if(v=='Gym'){S.flow=null;S.add=null;begin('Gym')}else if(v=='Other'){f.step='more';f.type=''}else{if(f.type!=v)Object.assign(f,{distance:'',session:''});f.type=v;f.step='time'}}
if(a=='f-back'){if(f.step=='more'){f.step='type';f.type=''}else if(f.step=='time'){f.step='type'}else move(-1)}
if(a=='f-next'){if(f.step=='more'){if(!f.type.trim())err='Pick or type an activity.';else f.step='time'}else if(f.step=='time'&&!(f.min>0))err='Enter how many minutes, for example 30.';else move(1)}
if(a=='f-skip'){if(f.step=='dist')f.distance='';else f.session='';move(1)}
if(a=='f-style'){f.session=v;move(1)}
if(a=='f-live'){const t=f.type;S.flow=null;begin(t)}
if(a=='f-save'){const x={id:Date.now().toString(36),type:f.type,title:f.type+' workout',startedAt:Date.now()-f.min*6e4,duration:Math.round(f.min*60),distance:f.distance,session:f.session,notes:f.notes,exercises:[]};S.workouts.unshift(x);S.workouts.sort((p,q)=>q.startedAt-p.startedAt);S.flow=null;doneW={w:x,pr:[]}}
if(a=='f-add'||a=='f-set'){const t=w&&S.add?S.add:f,m=k=='distance'&&f.type=='Swimming'?1000:1;const val=a=='f-set'?+n:Math.max(0,(+t[k]||0)*m+ +n);t[k]=+(val/m).toFixed(3)}
if(a=='a-open')S.add={step:'cat'};
if(a=='a-cat')S.add={step:'ex',cat:v};
if(a=='a-ex')choose(v);
if(a=='a-new'){const name=$('#own').value.trim();if(!name)err='Type a name first.';else{if(!lib().some(e=>e.n.toLowerCase()==name.toLowerCase()))S.custom.push({n:name,c:S.add.cat});choose(name)}}
if(a=='a-back'){const t=S.add.step;if(t=='set')S.add.step='ex';else if(t=='ex')S.add.step='cat';else{if(!w.exercises.length)S.active=S.timer=null;S.add=null}}
if(a=='a-save'){const t=S.add;if(!(t.reps>0))err='Enter the repetitions.';else{let e=w.exercises.find(x=>x.name==t.name);if(!e)w.exercises.push(e={name:t.name,sets:[]});e.sets.push({weight:t.weight,reps:t.reps,rpe:'',done:true});S.add=null;autoRest()}}}
const views={
Dashboard(){const W=S.workouts,mon=monday(Date.now()),n=W.filter(w=>w.startedAt>=+mon).length;
const dots=[...'MTWTFSS'].map((l,i)=>{const d=new Date(mon);d.setDate(d.getDate()+i);const on=W.some(w=>day(w.startedAt)==day(d));return `<li class="${on?'did':''} ${day(d)==day(Date.now())?'now':''}" aria-label="${d.toLocaleDateString('en-GB',{weekday:'long'})}${on?', trained':''}"><span>${l}</span></li>`}).join('');
return `<div class="home"><div><p>${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p><h1>${S.active?'Workout in progress':W.some(w=>day(w.startedAt)==day(Date.now()))?'Done for today':'Ready when you are'}</h1></div>
<div><ol>${dots}</ol><p>${n} ${n==1?'workout':'workouts'} this week</p></div>
${levelBar()}
${btn(S.active?'Resume workout':'Start workout','go','p','Workout')}
${W.length?`<section><h2>Last workout</h2>${item(W[0])}</section>`:''}</div>`},
Workout(){if(doneW)return finished();const w=current();if(!w)return wizard();
if(!edit&&(S.add||(w.type=='Gym'&&!w.exercises.length)))return picker(w);if(!w)return `<h1>Start a workout</h1>${btn('Gym workout','start','p item','Gym')}<div class="stats">${TYPES.map(t=>btn(t,'start','',t)).join('')}</div><h2>Custom activity</h2><div class="row"><input id="ct" aria-label="Activity name" placeholder="Activity name">${btn('Start','custom','fit')}</div>`;
const sets=w.exercises.flatMap(e=>e.sets),done=sets.filter(s=>s.done).length;
return `<div class="row"><h1>${edit?'Edit workout':'<span id="el"></span>'}</h1><span class="fit">${done} done, ${sets.length-done} left</span></div>
${field('Name','title',w.title,'text')}<div class="row">${field('Date and start','start',day(w.startedAt)+'T'+new Date(w.startedAt).toTimeString().slice(0,5),'datetime-local')}${edit?field('Minutes','min',mins(w)):''}</div>
${w.type!='Gym'?`<div class="row">${field('Distance, km','distance',w.distance)}${field('Session type','session',w.session,'text')}</div>`:''}
${w.exercises.map((e,i)=>`<div class="g"><div class="row"><b>${esc(e.name)}</b>${ib('up','Move up','up',i)}${ib('x','Remove exercise','delex',i)}</div><div class="set"><small>kg</small><small>Reps</small><small>RPE</small></div>${e.sets.map((s,j)=>`<div class="set">${['weight','reps','rpe'].map(k=>`<input type="number" min="0" step="any" inputmode="decimal" aria-label="${k}" data-k="${k}" data-i="${i}" data-j="${j}" value="${esc(s[k])}">`).join('')}${ib('check',s.done?'Completed, undo':'Complete set','done',i+','+j,s.done?'on':'')}${ib('x','Delete set','delset',i+','+j)}</div>`).join('')}<div class="row" style="margin-top:6px">${btn('Add set','addset','',i)}</div></div>`).join('')}
${!edit&&['Gym','Bodyweight','Home workout'].includes(w.type)?btn('Add exercise','a-open','item tile'):''}${edit&&['Gym','Bodyweight','Home workout'].includes(w.type)?`<h2>Add exercise</h2><input id="find" aria-label="Search exercises" placeholder="Search by name or category"><div id="found"></div>`:''}

${edit?'':`<div class="g dock"><b id="rest"></b><div class="row">${ib(S.timer?.end?'pause':'play',S.timer?.end?'Pause rest timer':'Start rest timer','timer','','on')+ib('reset','Reset rest timer','reset','')}<input type="number" min="5" data-k="rest" aria-label="Rest seconds" value="${S.rest}"></div></div>`}
<div class="row">${btn(edit?'Save changes':'Finish workout','finish','p')}${btn(edit?'Delete':'Discard','drop','fit')}${edit?btn('Cancel','cancel','fit'):''}</div>`},
History(){const w=S.workouts.find(x=>x.id==detail);
if(w)return `<div class="top">${ib('back','Back','unview','')}</div><h1>${esc(label(w))}</h1><p>${new Date(w.startedAt).toLocaleString('en-GB',{dateStyle:'full',timeStyle:'short'})}</p>${summary(w)}${Object.keys(muscles([w])).length?`<h2>Muscles worked</h2>${bodyMap(muscles([w]))}${muscleBars(muscles([w]))}`:''}${w.exercises.map(e=>`<h2>${esc(e.name)}</h2>${e.sets.filter(x=>x.done).map((x,i)=>`<div class="line"><span>Set ${i+1}</span><b>${x.weight?esc(x.weight)+' kg × ':''}${esc(x.reps)} reps</b></div>`).join('')}`).join('')}${btn('Edit workout','open','',w.id)}`;
detail=null;if(!S.workouts.length)return `<h1>History</h1><div class="empty"><p>No workouts yet. Your finished workouts appear here.</p>${btn('Start workout','go','p','Workout')}</div>`;
return `<h1>History</h1><input id="q" placeholder="Search" aria-label="Search workouts" value="${esc(q)}"><details ${kind||since?'open':''}><summary>Filter</summary><div class="row"><select id="kind" aria-label="Activity type"><option value="">All types</option>${[...new Set(S.workouts.map(w=>w.type))].map(t=>`<option ${t==kind?'selected':''}>${esc(t)}</option>`).join('')}</select><input id="since" type="date" aria-label="From date" value="${since}"></div></details><div id="list"></div>`},
Progress(){const all=S.workouts;if(!all.length)return `<h1>Progress</h1><div class="empty">${bodyMap({})}<p>Your muscles light up here after your first workout.</p>${btn('Start workout','go','p','Workout')}</div>`;
const W=all.filter(w=>!days||w.startedAt>Date.now()-days*864e5),time=Math.round(sum(W,mins)),km=sum(W,w=>+w.distance||0),kg=sum(W,vol);
const week=all.filter(w=>w.startedAt>=+monday(Date.now())),wm=muscles(week),rm=muscles(W);
const weeks=[7,6,5,4,3,2,1,0].map(k=>{const a=monday(Date.now());a.setDate(a.getDate()-7*k);const b=new Date(a);b.setDate(b.getDate()+7);return {a,n:all.filter(w=>w.startedAt>=+a&&w.startedAt<+b).length}}),max=Math.max(1,...weeks.map(x=>x.n));
let row=0;for(let i=7;i>=0;i--){if(weeks[i].n)row++;else if(i<7)break}
const count={};W.forEach(w=>w.exercises.forEach(e=>{const n=e.sets.filter(x=>x.done).length;if(n)count[e.name]=(count[e.name]||0)+n}));
const top=Object.entries(count).sort((a,b)=>b[1]-a[1]).slice(0,3),types={};W.forEach(w=>types[label({type:w.type})]=(types[label({type:w.type})]||0)+1);
const names=Object.keys(records());if(!names.includes(pick))pick=names[0];
const best=W.map(w=>Math.max(0,...w.exercises.filter(e=>e.name==pick).flatMap(e=>e.sets).filter(x=>x.done&&x.reps>0).map(x=>+x.weight||0))).filter(v=>v).reverse(),hi=Math.max(...best);
const oneRm=n=>Math.round(Math.max(...all.flatMap(w=>w.exercises.filter(e=>e.name==n).flatMap(e=>e.sets)).filter(x=>x.done&&x.weight>0&&x.reps>0).map(x=>x.weight*(x.reps>1?1+x.reps/30:1))));
const line=(a,b)=>`<div class="line"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
return `<h1>Progress</h1><h2>This week</h2>${bodyMap(wm)}${Object.keys(wm).length?`<p class="center">${Object.entries(wm).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>MUSCLES[x[0]]).join(' · ')}</p>`:'<p class="center">Nothing trained yet this week.</p>'}
<div class="seg">${[7,30,90,0].map(d=>btn(d?d+' days':'All','days',d==days?'on':'',d)).join('')}</div>
<div class="grid">${[[W.length,'Workouts'],[time<60?time+' min':(time/60).toFixed(1)+' h','Active time'],[kg>=1000?(kg/1000).toFixed(1)+' t':kg+' kg','Weight moved'],[km?+km.toFixed(1)+' km':'–','Distance'],[W.length?Math.round(time/W.length)+' min':'–','Average workout'],[row+(row==1?' week':' weeks'),'In a row']].map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
<h2>Workouts per week</h2><div class="bars">${weeks.map(x=>`<div aria-label="Week of ${day(x.a)}: ${x.n} workouts"><b>${x.n}</b><i style="height:${x.n/max*64+2}px"></i><small>${x.a.getDate()}/${x.a.getMonth()+1}</small></div>`).join('')}</div>
${Object.keys(rm).length?`<h2>Sets per muscle</h2>${muscleBars(rm)}`:''}
${top.length?`<h2>Most trained</h2>${top.map(([n,v])=>line(n,v+' sets')).join('')}`:''}${Object.entries(types).sort((a,b)=>b[1]-a[1]).map(([t,n])=>line(t,n+'×')).join('')}
${names.length?`<h2>Personal records</h2>${names.slice(0,6).map(n=>line(n,records()[n]+' kg · est. max '+oneRm(n)+' kg')).join('')}<h2>Strength trend</h2><select id="pick" aria-label="Exercise">${names.map(n=>`<option ${n==pick?'selected':''}>${esc(n)}</option>`).join('')}</select>${best.length>1?`<svg role="img" aria-label="Heaviest weight per workout: ${best.join(', ')} kg" viewBox="0 0 100 40" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" points="${best.map((v,i)=>i*100/(best.length-1)+','+(38-v/hi*34)).join(' ')}"/></svg><p>${best[0]} kg first, ${best.at(-1)} kg latest.</p>`:'<p>Log this exercise twice in this period to see the trend.</p>'}`:''}
<h2>Recent workouts</h2>${all.slice(0,5).map(item).join('')}`},
Settings(){const u=window.cloud?.user,p=S.profile||{},name=p.name||u?.displayName||u?.email?.split('@')[0]||'Guest';
const initials=name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
const sw=(k,l)=>`<button class="line" role="switch" aria-checked="${S[k]!==false}" data-a="opt" data-v="${k}"><span>${l}</span><i class="toggle"></i></button>`;
const num=(k,l,unit)=>`<label class="line"><span>${l}</span><input type="number" inputmode="decimal" min="0" data-p="${k}" value="${esc(p[k])}" placeholder="–"><em>${unit}</em></label>`;
const act=(a,l)=>`<button class="line" data-a="${a}" data-v=""><span>${l}</span><em>›</em></button>`;
return `<div class="top">${ib('back','Back','go','Dashboard')}</div>
<div class="profile"><label class="avatar" aria-label="Choose profile picture">${p.photo?`<img src="${esc(p.photo)}" alt="">`:`<span>${esc(initials)}</span>`}<input type="file" id="photo" accept="image/*"></label><h1>${esc(name)}</h1><p>${u?esc(u.email):'Guest · saved on this device only'}</p>${levelBar()}${p.photo?act('nophoto','Remove picture'):'<small>Tap the circle to add a picture</small>'}</div>
${u?'':'<button class="p" data-a="account" data-v="">Sign in or create account</button>'}
${u?`<p>${window.cloud.synced?'All changes are saved to your account.':window.cloud.blocked?'Sync is blocked by the database rules. Your data is safe on this device.':'Waiting to sync. Your data is safe on this device.'}</p>`:''}<h2>Profile</h2><div class="group"><label class="line"><span>Name</span><input data-p="name" value="${esc(p.name)}" placeholder="${esc(name)}" maxlength="40"></label>${num('weight','Body weight','kg')}${num('height','Height','cm')}</div>
${u?'<button class="signout" data-a="signout" data-v="">Sign out</button>':''}
<h2>Workout</h2><div class="group">${sw('haptics','Haptics')}${sw('autoRest','Auto rest timer')}<label class="line"><span>Rest time</span><input type="number" inputmode="numeric" min="5" data-k="rest" value="${S.rest}"><em>sec</em></label></div>
<h2>Data</h2><div class="group">${act('export','Export backup')}<label class="line"><span>Restore backup</span><em>›</em><input type="file" id="imp" accept=".json" hidden></label>${act('intro','Show introduction')}</div>
${trashed().length?`<h2>Recently deleted</h2><div class="group">${trashed().slice(0,10).map(w=>`<div class="line"><span>${esc(label(w))}<small>${day(w.startedAt)}</small></span>${btn('Restore','untrash','fit',w.id)}</div>`).join('')}</div>`:''}<h2>Custom exercises</h2>${S.custom.length?`<div class="group">${S.custom.map((e,i)=>`<div class="line"><span>${esc(e.n)}<small>${esc(e.c)}</small></span>${btn('Rename','ren','fit',i)}${btn('Delete','delc','fit',i)}</div>`).join('')}</div>`:'<p>Add your own from the exercise list during a workout.</p>'}`}};
const trashed=()=>[...new Map([...(window.cloud?.trash||[]),...(S.trash||[])].map(w=>[w.id,w])).values()].filter(w=>!S.workouts.some(x=>x.id==w.id));
addEventListener('storage',e=>{if(e.key==KEY&&e.newValue){Object.assign(S,JSON.parse(e.newValue));render()}});
function found(){const v=$('#find').value.trim(),l=lib().filter(e=>(e.n+' '+e.c).toLowerCase().includes(v.toLowerCase()));
$('#found').innerHTML=l.slice(0,v?8:4).map(e=>btn(`${esc(e.n)}<small>${esc(e.c)}</small>`,'addex','item',e.n)).join('')+(v&&!lib().some(e=>e.n.toLowerCase()==v.toLowerCase())?`<select id="cat" aria-label="Category">${Object.keys(LIB).map(c=>`<option>${c}</option>`).join('')}</select>${btn('Create exercise','newex','item',v)}`:'')}
function list(){let group='';$('#list').innerHTML=S.workouts.filter(w=>(w.title+label(w)+w.notes+w.exercises.map(e=>e.name)).toLowerCase().includes(q.toLowerCase())&&(!kind||w.type==kind)&&(!since||day(w.startedAt)>=since)).map(w=>{const m=+monday(w.startedAt),now=monday(Date.now()),last=new Date(now);last.setDate(last.getDate()-7);const g=m==+now?'This week':m==+last?'Last week':new Date(w.startedAt).toLocaleDateString('en-GB',{month:'long',year:'numeric'});const h=g!=group?`<h2>${group=g}</h2>`:'';return h+item(w)}).join('')||'<p>No matching workouts.</p>'}
let shown='',fq='';const pos={};
function render(){const m=$('#view');if(shown!=tab)entered=performance.now();if(shown&&shown!=tab){m.classList.remove('fade');void m.offsetWidth;m.classList.add('fade')}if(shown)pos[shown]=m.scrollTop;const y=pos[tab]||0;m.innerHTML=views[tab]();shown=tab;if($('#find'))$('#find').value=fq;

const nav=$('#nav'),tabs=['Dashboard','Workout','History','Progress'],at=tabs.indexOf(tab);if(!nav.firstChild)nav.innerHTML='<i class="pill"></i>'+tabs.map(v=>btn(ic(v)+`<span>${v=='Dashboard'?'Home':v}</span>`,'go','',v)).join('');
nav.querySelectorAll('button').forEach(c=>{const on=c.dataset.v==tab;c.classList.toggle('on',on);on?c.setAttribute('aria-current','page'):c.removeAttribute('aria-current')});
nav.firstChild.style.cssText=`transform:translateX(${Math.max(at,0)*100}%);opacity:${at<0?0:1}`;
if($('#find'))found();if($('#list'))list();m.scrollTop=y;tick();overlay();awake()}
function tick(){const w=S.active,t=S.timer;if($('#el')&&w)$('#el').textContent=clock((Date.now()-w.startedAt)/1000|0);
if(t&&t.end&&t.end<=Date.now()){S.timer=null;save();render();buzz([80,80,80]);if(window.Notification?.permission=='granted')try{new Notification('Rest finished')}catch(e){}toast('Rest finished');return}
if($('#rest'))$('#rest').textContent='Rest '+clock(S.timer?Math.ceil(S.timer.end?(S.timer.end-Date.now())/1000:S.timer.left):S.rest).slice(3)}
function begin(type){if(S.active){tab='Workout';return}edit=null;S.active={id:Date.now().toString(36),type,title:type+' workout',startedAt:Date.now(),duration:0,notes:'',distance:'',session:'',exercises:[]};tab='Workout'}
document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const was=levelInfo().level,a=b.dataset.a,v=b.dataset.v,w=current(),[i,j]=v.split(',').map(Number);let top=false;
guided(a,v);if(a=='view'){cameFrom=tab;detail=v;tab='History';pos.History=0}if(a=='unview'){detail=null;if(cameFrom=='Progress')tab=cameFrom}if(a=='go'){detail=null;doneW=null;err='';tab=v;edit=null;top=true}
if(a=='start'){begin(v);top=true}
if(a=='custom'&&$('#ct').value.trim())begin($('#ct').value.trim());
if(a=='open'){pos.Workout=0;edit=structuredClone(S.workouts.find(x=>x.id==v));tab='Workout';top=true}
if(a=='addex'||a=='newex'){if(a=='newex')S.custom.push({n:v,c:$('#cat').value});w.exercises.push({name:v,sets:[{weight:'',reps:'',rpe:'',done:false}]})}
if(a=='addset')w.exercises[i].sets.push({...(w.exercises[i].sets.at(-1)||{weight:'',reps:'',rpe:''}),done:false});
if(a=='delset'){const list=w.exercises[i].sets,[old]=list.splice(j,1);toast('Set removed',()=>{list.splice(j,0,old);save();render()})}
if(a=='delex'&&await ask('Remove this exercise?','Remove'))w.exercises.splice(i,1);
if(a=='up'&&i)w.exercises.splice(i-1,0,...w.exercises.splice(i,1));
if(a=='done'){const s=w.exercises[i].sets[j];s.done=!s.done;if(s.done&&!edit)autoRest()}
if(a=='timer'){const t=S.timer;if(!t){window.Notification?.requestPermission?.();S.timer={end:Date.now()+S.rest*1000}}else S.timer=t.end?{left:(t.end-Date.now())/1000}:{end:Date.now()+t.left*1000}}
if(a=='reset')S.timer=null;
if(a=='finish'){if(!w.exercises.some(e=>e.sets.some(s=>s.done))&&w.type=='Gym')return toast('Log at least one set first.');
if(edit)S.workouts=S.workouts.map(x=>x.id==w.id?w:x);else{const old=records();w.duration=Math.max(0,(Date.now()-w.startedAt)/1000|0);S.workouts.unshift(w);S.active=S.timer=null;const n=records(),pr=Object.keys(n).filter(k=>n[k]>(old[k]||0));doneW={w,pr};S.add=null}
S.workouts.sort((x,y)=>y.startedAt-x.startedAt);tab=edit?'History':'Workout';edit=null;pos.Workout=0}
if(a=='drop'){if(!await ask(edit?'Delete this workout?':'Discard this workout?',edit?'Delete':'Discard'))return;if(edit){(S.trash||=[]).unshift(...S.workouts.filter(x=>x.id==w.id));S.trash.splice(50);S.workouts=S.workouts.filter(x=>x.id!=w.id)}else S.active=S.timer=null;edit=null;tab='History'}
if(a=='cancel'){edit=null;tab='History'}
if(a=='days')days=+v;
if(a=='ren'){const n=await ask('Exercise name','Save',S.custom[i].n);if(n?.trim())S.custom[i].n=n.trim()}
if(a=='delc'&&await ask('Delete exercise? History is kept.','Delete'))S.custom.splice(i,1);
if(a=='export'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));l.download='dummibell-backup.json';l.click()}
if(a=='start'||a=='custom'||a=='finish')pos.Workout=pos.History=0;if(a=='addex'||a=='newex')fq='';
if(a=='untrash'){const t=trashed().find(x=>x.id==v);if(t){S.workouts.push(t);S.workouts.sort((x,y)=>y.startedAt-x.startedAt);S.trash=(S.trash||[]).filter(x=>x.id!=v);toast('Workout restored')}}
if(a=='nophoto')delete S.profile.photo;if(a=='intro')intro();if(a=='account')intro(true);if(a=='signout')window.cloud.out();
if(a=='opt'){S[v]=S[v]===false}
buzz(['finish','f-save','a-save','done'].includes(a)&&!err?[12,60,18]:['drop','delset','delex','delc'].includes(a)||err?30:8);
if((a=='finish'||a=='f-save')&&levelInfo().level>was)celebrate(levelInfo().level);
save();render()});
document.addEventListener('input',ev=>{const e=ev.target,k=e.dataset.k,w=current();
if(e.id=='find'){fq=e.value;return found()}if(e.id=='q'){q=e.value;return list()}
const fk=e.dataset.f;if(fk){const t=S.active&&S.add?S.add:F();t[fk]=fk=='distance'&&t.type=='Swimming'&&e.value!==''?e.value/1000:e.value;return save()}if(e.dataset.p){(S.profile||={})[e.dataset.p]=e.value;return save()}if(!k)return;if(k=='rest')S.rest=Math.max(5,+e.value||90);else if(e.dataset.i)w.exercises[e.dataset.i].sets[e.dataset.j][k]=e.value;else if(k=='start'){if(e.value)w.startedAt=+new Date(e.value)}else if(k=='min')w.duration=e.value*60;else w[k]=e.value;save()});
document.addEventListener('change',async ev=>{const e=ev.target;if(e.id=='kind'){kind=e.value;list()}if(e.id=='since'){since=e.value;list()}if(e.id=='pick'){pick=e.value;render()}
if(e.dataset.p=='name')render();if(e.id=='photo'&&e.files[0]){try{const img=await createImageBitmap(e.files[0]),c=document.createElement('canvas'),m=Math.min(img.width,img.height);c.width=c.height=256;c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,256,256);(S.profile||={}).photo=c.toDataURL('image/jpeg',.8);save();render()}catch(x){toast('That picture could not be read.')}}
if(e.id=='imp'){try{const d=JSON.parse(await e.files[0].text());if(!Array.isArray(d.workouts)||!Array.isArray(d.custom))throw 0;if(await ask('Add the workouts from this backup? Nothing is replaced.','Add')){S.workouts.push(...d.workouts.filter(w=>!S.workouts.some(x=>x.id==w.id)));S.workouts.sort((x,y)=>y.startedAt-x.startedAt);S.custom.push(...d.custom.filter(c=>!S.custom.some(x=>x.n==c.n)));save();render()}}catch(x){toast('That is not a DUMMIBELL backup.')}}});
addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement?.matches('input,textarea,select'))scrollTo(0,0)},50));
const fit=()=>{const v=window.visualViewport;if(v&&v.scale<=1.01&&!document.querySelector('.chat')){const k=innerHeight-v.height>120;document.body.style.height=k?v.height+'px':'';document.body.classList.toggle('kb',k);if(k)scrollTo(0,0)}};
window.visualViewport?.addEventListener('resize',fit);
document.addEventListener('visibilitychange',awake);
setInterval(tick,500);render();
