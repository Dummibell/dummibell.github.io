(()=>{
let me=null,card=null,friends=[],requests=[],people={},subs=[],tabF='friends',code='',found=null,invite=null,sent='',ready=false;
const fb=()=>window.cloud.fb,R=(...p)=>fb().F.doc(fb().db,...p),C=(...p)=>fb().F.collection(fb().db,...p);
const pair=(a,b)=>a<b?[a,b]:[b,a];
const rand=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');
const oops=e=>{if(e?.code!='unavailable')toast(e?.code=='permission-denied'?'Not allowed. Check the Firestore rules.':'That did not work. Try again.')};
const redraw=()=>{$('.friends')?.classList.toggle('dot',!!requests.length||friends.some(u=>window.chat?.unread(u)));if(tab=='Friends'&&!document.activeElement?.matches('input'))render()};
const listen=(ref,fn)=>subs.push(fb().F.onSnapshot(ref,fn,oops));
const watch=(uid,status)=>{if(!people[uid]){people[uid]={};listen(R('cards',uid),s=>{Object.assign(people[uid],s.data());redraw()})}
if(status&&!people[uid].live){people[uid].live=true;listen(R('status',uid),s=>{people[uid].training=s.data()?.training;redraw()})}};
const myName=()=>(S.profile?.name||me.displayName||'Athlete').slice(0,40);
// the code document can only ever be created once, which keeps every ID unique
async function register(){const {F,db}=fb();for(let i=0;i<5;i++){const id=rand(8);const done=await F.runTransaction(db,async t=>{const mine=await t.get(R('cards',me.uid));if(mine.exists())return mine.data();
if((await t.get(R('codes',id))).exists())return null;const data={code:id,name:myName(),level:levelInfo().level};t.set(R('codes',id),{uid:me.uid});t.set(R('cards',me.uid),data);return data});if(done)return done}throw{}}
async function makeInvite(){const key='dummibell-link-'+me.uid;let v=JSON.parse(localStorage.getItem(key)||'null');
if(!v||v.until<Date.now()+864e5){v={token:rand(24),until:Date.now()+7*864e5};await fb().F.setDoc(R('invites',v.token),{owner:me.uid,expires:new Date(v.until)});localStorage.setItem(key,JSON.stringify(v))}
invite=location.origin+location.pathname+'?invite='+v.token}
async function befriend(other,token){const {F,db}=fb(),users=pair(me.uid,other),b=F.writeBatch(db);b.set(R('friends',users.join('_')),token?{users,invite:token}:{users});
if(!token)b.delete(R('users',me.uid,'requests',other));await b.commit()}
async function accept(){const token=localStorage.getItem('dummibell-invite');if(!token||!ready||!card)return;localStorage.removeItem('dummibell-invite');
try{const s=await fb().F.getDoc(R('invites',token)),owner=s.data()?.owner;if(!owner)return toast('This invite link is not valid.');if(owner==me.uid)return toast('That is your own invite link.');
if(!friends.includes(owner))await befriend(owner,token);tab='Friends';tabF='friends';render();toast('You are now friends.')}catch(e){toast('This invite link has expired or could not be used.')}}
window.social={person:u=>people[u]||{},requests:()=>!!requests.length,
async start(user){subs.forEach(f=>f());subs=[];window.coach?.reset();window.chat?.sync(null,[]);me=user;card=null;friends=[];requests=[];people={};invite=null;found=null;sent='';ready=false;redraw();if(!me)return;
try{card=await register();if(me!==user)return;
listen(fb().F.query(C('friends'),fb().F.where('users','array-contains',me.uid)),s=>{friends=s.docs.map(d=>d.data().users.find(u=>u!=me.uid));friends.forEach(u=>watch(u,true));window.chat?.sync(me,friends);ready=true;redraw();accept()});
listen(C('users',me.uid,'requests'),s=>{requests=s.docs.map(d=>d.id);requests.forEach(u=>watch(u));redraw()});
await makeInvite();this.publish();redraw()}catch(e){oops(e)}},
publish(){if(!me||!card||!window.cloud.ready)return;const data={name:myName(),level:levelInfo().level},training=S.active?S.active.startedAt:0,now=JSON.stringify([data,training]);if(now==sent)return;sent=now;
const {F}=fb();Promise.all([F.setDoc(R('cards',me.uid),{...data,code:card.code}),F.setDoc(R('status',me.uid),{training})]).catch(e=>{sent='';oops(e)})}};
const face=n=>`<i class="face">${esc((n||'?').slice(0,1).toUpperCase())}</i>`;
const row=(u,extra,status)=>{const p=people[u]||{},on=p.training&&Date.now()-p.training<144e5;return `<div class="line friend">${face(p.name)}<span>${esc(p.name||'…')}<small>Level ${p.level||1}${status?` · <em class="${on?'on-now':''}">${on?'Training now':'Not training'}</em>`:''}</small></span>${extra}</div>`};
const b=(label,act,v='',cls='')=>`<button class="${cls}" data-s="${act}" data-u="${esc(v)}">${label}</button>`;
views.Friends=()=>{const head=`<div class="top">${ib('back','Back','go','Dashboard')}</div><h1>Friends</h1>`;
if(!window.cloud?.user)return head+`<div class="empty"><p>Create an account to add friends.</p><button class="p" data-a="account" data-v="">Sign in or create account</button></div>`;
if(!card)return head+'<p>Connecting…</p>';
return head+`<div class="seg">${b('Friends','tab','friends',tabF=='friends'?'on':'')}${b('Requests'+(requests.length?` (${requests.length})`:''),'tab','requests',tabF=='requests'?'on':'')}</div>`+(tabF=='requests'?
requests.map(u=>row(u,b('Accept','yes',u,'fit on')+b('Decline','no',u,'fit'))).join('')+`<h2>Add a friend</h2><div class="row"><input id="code" placeholder="Friend ID" aria-label="Friend ID" maxlength="8" autocapitalize="characters" autocomplete="off" value="${esc(code)}">${b('Find','find','','fit on')}</div>${found?row(found,b('Add','send',found,'fit on')):''}
<h2>Your ID</h2><div class="row"><b class="myid">${card.code}</b>${b('Copy','copy','','fit')}</div>${b('Share invite link','share','','p share')}`:
`<div class="line friend"><i class="face">AI</i><span>Personal Coach<small>Your AI assistant</small></span><button class="fit chatbtn" data-s="coach" aria-label="Chat with Personal Coach"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c5 0 9 3.200 9 7.500S17 19 12 19q-1.500 0-2.900-.4L4 20l1.400-3.600Q3 14.400 3 11.500C3 7.200 7 4 12 4z"/></svg></button></div>`+friends.map(u=>row(u,b(`<svg class="i" viewBox="0 0 24 24" aria-label="Chat"><path d="M12 4c5 0 9 3.200 9 7.500S17 19 12 19q-1.500 0-2.900-.4L4 20l1.400-3.600Q3 14.400 3 11.500C3 7.200 7 4 12 4z"/></svg>${window.chat.unread(u)?`<em class="badge">${window.chat.unread(u)}</em>`:''}`,'chat',u,'fit chatbtn')+b('Remove','remove',u,'fit ghost'),true)).join(''))};
document.addEventListener('input',e=>{if(e.target.id=='code'){code=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');found=null}});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-s]');if(!el)return;const a=el.dataset.s,u=el.dataset.u;buzz(8);
try{if(a=='tab')tabF=u;if(a=='chat')return window.chat.show(u);if(a=='coach')return window.coach.show();
if(a=='share'){if(!invite)return toast('Link is not ready yet.');if(navigator.share)await navigator.share({title:'DUMMIBELL',text:'Train with me on DUMMIBELL',url:invite}).catch(()=>{});else{await navigator.clipboard.writeText(invite);toast('Link copied')}return}
if(a=='copy'){await navigator.clipboard.writeText(card.code);toast('ID copied')}
if(a=='find'){const s=await fb().F.getDoc(R('codes',code||'-')),id=s.data()?.uid;found=null;if(!id)toast('No player with this ID.');else if(id==me.uid)toast('That is your own ID.');else if(friends.includes(id))toast('You are already friends.');else{found=id;watch(id)}}
if(a=='send'){if(requests.includes(u))await befriend(u);else await fb().F.setDoc(R('users',u,'requests',me.uid),{from:me.uid});found=null;code='';toast('Request sent')}
if(a=='yes')await befriend(u);
if(a=='no')await fb().F.deleteDoc(R('users',me.uid,'requests',u));
if(a=='remove'&&await ask('Remove this friend?','Remove'))await fb().F.deleteDoc(R('friends',pair(me.uid,u).join('_')));
render()}catch(x){oops(x)}});
const token=new URLSearchParams(location.search).get('invite');
if(token){localStorage.setItem('dummibell-invite',token);history.replaceState(null,'',location.pathname);setTimeout(()=>{if(!window.cloud?.user){if(!$('.ob'))intro(true);toast('Sign in to accept the invite.')}},2500)}
})();
