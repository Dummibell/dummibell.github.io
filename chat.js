(()=>{
const STICKERS=['dumbbell','flame','biceps','dumbbell-black','barbell','kettlebell','gloves','shoe','bag','shaker','bottle','timer'];
const art=n=>STICKERS.includes(n)?`<img src="sticker-${n}.webp" alt="${n.replace('-',' ')} sticker" draggable="false">`:'';
P.dots='M5 12h.01M12 12h.01M19 12h.01';
const behind=on=>['#view','#nav','body>header'].forEach(s=>$(s).inert=on);
const BAD='arschloch|hurensohn|wichser|fotze|schlampe|missgeburt|fick dich|bring dich um|kill yourself|kys|fuck you|bitch|asshole|cunt';
const clean=s=>!new RegExp('(^|[^a-zäöüß])('+BAD+')($|[^a-zäöüß])').test(s.toLowerCase());
let me=null,rooms={},open=null,box=null,typedAt=0,hide;
const fb=()=>window.cloud.fb,R=(...p)=>fb().F.doc(fb().db,...p),C=(...p)=>fb().F.collection(fb().db,...p);
const id=u=>[me.uid,u].sort().join('_'),ms=t=>t?.toMillis?.()??Date.now(),quiet=()=>{};
const unread=u=>{const r=rooms[u];return r?r.msgs.filter(m=>m.from==u&&m.at>r.read).length:0};
const changed=()=>{$('.friends')?.classList.toggle('dot',Object.keys(rooms).some(unread)||window.social.requests());if(tab=='Friends'&&!open&&!document.activeElement?.matches('input'))render()};
function join(u){const {F}=fb(),p=id(u),r=rooms[u]={msgs:[],read:0,typing:false,subs:[]};
const on=(ref,fn)=>r.subs.push(F.onSnapshot(ref,fn,quiet));
on(F.query(C('chats',p,'messages'),F.orderBy('at','desc'),F.limit(100)),s=>{r.msgs=s.docs.map(d=>{const x=d.data({serverTimestamps:'estimate'});return {...x,id:d.id,at:ms(x.at)}}).sort((a,b)=>a.at-b.at);if(open==u)draw();changed()});
on(R('chats',p,'reads',me.uid),s=>{const x=s.data({serverTimestamps:'estimate'});r.read=x?ms(x.at):0;changed()});
on(R('chats',p,'typing',u),s=>{const x=s.data();r.typing=!!x?.at&&Date.now()-ms(x.at)<10000;clearTimeout(hide);hide=setTimeout(()=>{r.typing=false;if(open==u)draw()},5000);if(open==u)draw()})}
function card(json){let w;try{w=JSON.parse(json)}catch(e){return ''}
return `<details class="shared"><summary><b>${esc(w.title)}</b><small>${esc(w.type=='Gym'?'Strength':w.type)} · ${Math.round(w.duration/60)||0} min${w.distance?` · ${esc(w.distance)} km`:''}</small></summary>${(w.exercises||[]).map(e=>`<div>${esc(e.name)}<small>${e.sets.map(x=>`${x.weight?esc(x.weight)+' kg × ':''}${esc(x.reps)}`).join(', ')}</small></div>`).join('')}</details>`}
let shown=new Set();
function draw(){const r=rooms[open];if(!box||!r)return;const list=box.querySelector('.msgs'),end=list.scrollHeight-list.scrollTop-list.clientHeight<80,opened=new Set([...list.querySelectorAll('details[open]')].map(d=>d.closest('[data-id]').dataset.id));
list.innerHTML=r.msgs.map(m=>`<div data-id="${m.id}" class="msg ${m.sticker?'sticker':''} ${m.from==me.uid?'mine':''} ${shown.has(m.id)?'':'pop'}">${m.sticker?art(m.sticker):m.workout?card(m.workout):esc(m.text)}</div>`).join('')+(r.typing?'<div class="msg dots3" aria-label="Typing"><i></i><i></i><i></i></div>':'')||'<p>Say hello.</p>';
list.querySelectorAll('[data-id]').forEach(n=>{if(opened.has(n.dataset.id))n.firstElementChild.open=true});r.msgs.forEach(m=>shown.add(m.id));if(end)list.scrollTop=list.scrollHeight;
if(unread(open)&&!document.hidden){r.read=Date.now();fb().F.setDoc(R('chats',id(open),'reads',me.uid),{at:fb().F.serverTimestamp()}).catch(quiet)}}
const typing=on=>{if(open)fb().F.setDoc(R('chats',id(open),'typing',me.uid),{at:on?fb().F.serverTimestamp():null}).catch(quiet)};
async function send(data){if(!clean(data.text??data.workout??''))return toast('Please keep it friendly. This was not sent.'),false;
const {F,db}=fb(),b=F.writeBatch(db),at=F.serverTimestamp();b.set(F.doc(C('chats',id(open),'messages')),{...data,from:me.uid,at});b.set(R('users',me.uid,'rate','chat'),{at});
typedAt=0;typing(false);buzz(12);b.commit().catch(e=>toast(e.code=='permission-denied'?'Not sent. Wait a moment or check the Firestore rules.':'Not sent.'));return true}

function close(){behind(false);typing(false);box?.remove();box=null;open=null;changed()}
function show(u){const p=window.social.person(u);open=u;shown=new Set(rooms[u]?.msgs.map(m=>m.id));box=document.createElement('div');box.className='chat';box.setAttribute('role','dialog');box.setAttribute('aria-label','Chat with '+(p.name||'friend'));
box.innerHTML=`<header>${ib('back','Back','','')}<div><i class="face">${esc((p.name||'?')[0].toUpperCase())}</i><small>${esc(p.name||'Friend')}</small></div>${ib('dots','Report or block','','','more')}</header><div class="msgs" aria-live="polite"></div><div class="picker" hidden></div><div class="plusmenu" hidden><button data-m="sticker">Sticker</button><button data-m="workout">Workout</button></div>
<div class="composer">${ib('plus','Send a workout','','','plus')}<input maxlength="1000" placeholder="Message" aria-label="Message" enterkeyhint="send">${ib('up','Send','','','send')}</div>`;
document.body.append(box);behind(true);const input=box.querySelector('input'),pick=box.querySelector('.picker'),menu=box.querySelector('.plusmenu');
const submit=async()=>{const text=input.value.trim();if(text&&await send({text})){input.value=''}};
box.querySelector('[aria-label=Back]').onclick=close;box.querySelector('.send').onpointerdown=e=>e.preventDefault();box.querySelector('.send').onclick=submit;
input.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing)submit()};input.oninput=()=>{if(input.value&&Date.now()-typedAt>3000){typedAt=Date.now();typing(true)}};input.onblur=()=>{typedAt=0;typing(false)};
box.querySelector('.plus').onclick=()=>{const close=!menu.hidden||!pick.hidden;pick.hidden=true;menu.hidden=close};
menu.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;input.blur();menu.hidden=true;pick.hidden=false;
if(b.dataset.m=='sticker'){pick.innerHTML=`<div class="stickers">${STICKERS.map(n=>`<button data-k="${n}" aria-label="Send ${n} sticker">${art(n)}</button>`).join('')}</div>`;return}
pick.innerHTML=S.workouts.slice(0,15).map(w=>`<button class="item line" data-w="${esc(w.id)}"><span>${esc(label(w))}<small>${day(w.startedAt)}</small></span><b>${esc(metric(w))}</b></button>`).join('')||'<p>No workouts to send yet.</p>'};
pick.onclick=async e=>{const k=e.target.closest('[data-k]');if(k){if(await send({sticker:k.dataset.k}))pick.hidden=true;return}const b=e.target.closest('[data-w]');if(!b)return;const w=S.workouts.find(x=>x.id==b.dataset.w);
// notes stay private
if(await send({workout:JSON.stringify({title:w.title,type:w.type,duration:w.duration,distance:w.distance,exercises:w.exercises.map(x=>({name:x.name,sets:x.sets.filter(s=>s.done).map(s=>({weight:s.weight,reps:s.reps}))}))})}))pick.hidden=true};
box.querySelector('.more').onclick=async()=>{const u2=open;if(!await ask('Report and block this person?','Report and block'))return;const {F}=fb();
try{await F.setDoc(F.doc(C('reports')),{from:me.uid,about:u2,messages:rooms[u2].msgs.slice(-10).map(m=>({from:m.from,text:m.text||m.workout||'sticker: '+m.sticker})),at:F.serverTimestamp()});
await F.setDoc(R('users',me.uid,'blocks',u2),{at:F.serverTimestamp()});close();await F.deleteDoc(R('friends',id(u2)));toast('Blocked and reported')}catch(e){toast('That did not work. Check the Firestore rules.')}};
pinChat();draw()}
window.chat={unread,show,sync(user,friends){if(user?.uid!=me?.uid){Object.values(rooms).forEach(r=>r.subs.forEach(f=>f()));rooms={};if(box){behind(false);box.remove();box=null;open=null}}me=user;if(!me)return;
for(const u of Object.keys(rooms))if(!friends.includes(u)){rooms[u].subs.forEach(f=>f());delete rooms[u];if(open==u)close()}friends.filter(u=>!rooms[u]).forEach(join)}};
})();
