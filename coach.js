(()=>{
const API='https://generativelanguage.googleapis.com/v1beta/models',MODELS=['gemini-3.8-flash','gemini-3.5-flash-lite'];
const HELLO='Hallo, ich bin dein persönlicher KI-Assistent. Wenn du mich nutzen möchtest, geh auf aistudio.google.com/api-keys, generiere dir kostenlos einen API-Key und schreibe ihn hier in den Chat.\n\nGoogle erlaubt die Nutzung erst ab 18. Deine Fragen, Körperdaten und letzten Workouts gehen an Google.';
let box=null,msgs=[],key=null,busy=false,stop=null,uid=null;
const fb=()=>window.cloud.fb,R=(...p)=>fb().F.doc(fb().db,'users',uid,...p);
const keep=(role,text)=>{const {F,db}=fb();msgs.push({role,text});draw();F.setDoc(F.doc(F.collection(db,'users',uid,'coach')),{role,text,at:F.serverTimestamp()}).catch(()=>toast('Chat could not be saved. Check the Firestore rules.'))};
function draw(){if(!box)return;const l=box.querySelector('.msgs'),link=t=>esc(t).replace('aistudio.google.com/api-keys','<a href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener">aistudio.google.com/api-keys</a>');
l.innerHTML=[...(key?[]:[{role:'model',text:HELLO}]),...msgs].map(m=>`<div class="msg ${m.role=='user'?'mine':''}">${link(m.text)}</div>`).join('')+(busy?'<div class="msg dots3" aria-label="Typing"><i></i><i></i><i></i></div>':'')||'<p>Frag deinen Coach.</p>';l.scrollTop=l.scrollHeight}
function system(){const p=S.profile||{},recent=S.workouts.slice(0,5).map(w=>`${day(w.startedAt)} ${w.type} ${Math.round(w.duration/60)} min ${w.exercises.map(e=>e.name).join(', ')}`).join('; ');
return `You are a friendly personal fitness coach inside the app DUMMIBELL. Answer in the user's language, short and practical, in plain text without markdown. Topics: training, recovery, healthy food and recipes. You are not a doctor: for pain, injury or illness advise seeing a professional. Never suggest extreme diets, very low calorie intake, dehydration or performance drugs; if there are signs of an eating disorder, gently point to professional help. User data: weight ${p.weight||'unknown'} kg, height ${p.height||'unknown'} cm. Recent workouts: ${recent||'none'}.`}
async function ask_(){const contents=msgs.slice(-12).map(m=>({role:m.role,parts:[{text:m.text}]}));while(contents[0]?.role!='user')contents.shift();let status=0;
for(const m of MODELS){const r=await fetch(`${API}/${m}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:system()}]},contents})});status=r.status;
if(r.ok){const d=await r.json(),t=(d.candidates?.[0]?.content?.parts||[]).filter(x=>!x.thought).map(x=>x.text||'').join('').replace(/\*\*|^#+ /gm,'').trim();return t||'Darauf kann ich leider nicht antworten.'}
if(![404,429,500,503].includes(status))break}
throw {status}}
async function send(text){if(busy)return false;const who=uid;
if(/^[A-Za-z0-9._-]{30,}$/.test(text)){busy=true;draw();try{const r=await fetch(API+'?pageSize=1',{headers:{'x-goog-api-key':text}});
if(r.ok){await fb().F.setDoc(R('private','ai'),{key:text});if(who!=uid)return true;key=text;busy=false;keep('model','KI ist eingerichtet. Womit kann ich dir helfen?')}
else toast([400,401,403].includes(r.status)?'Schlüssel ist falsch.':'Google ist gerade nicht erreichbar.')}catch(e){toast(e.code=='permission-denied'?'Key not saved. Check the Firestore rules.':'Keine Verbindung.')}busy=false;draw();return true}
if(!key){toast('Bitte schick mir zuerst deinen API-Key.');return false}
keep('user',text);busy=true;draw();
try{const answer=await ask_();busy=false;if(who==uid)keep('model',answer)}catch(e){busy=false;draw();toast(e.status==429?'Dein Google-Limit ist erreicht. Versuch es später.':[400,401,403].includes(e.status)?'Google lehnt den Schlüssel ab. Schick mir einen neuen oder prüfe die Abrechnung in AI Studio.':'Der Coach ist gerade nicht erreichbar.')}return true}
const fit=()=>{const v=window.visualViewport;if(box&&v){box.style.height=v.height+'px';box.style.top=v.offsetTop+'px';box.classList.toggle('kb',innerHeight-v.height>120);const l=box.querySelector('.msgs');l.scrollTop=l.scrollHeight}};
window.visualViewport?.addEventListener('resize',fit);
const behind=on=>['#view','#nav','body>header'].forEach(s=>$(s).inert=on);
function close(){stop?.();stop=null;box?.remove();box=null;behind(false)}
window.coach={reset(){close();msgs=[];key=null;busy=false},
async show(){uid=window.cloud.user.uid;const {F,db}=fb();box=document.createElement('div');box.className='chat';box.setAttribute('role','dialog');box.setAttribute('aria-label','Personal Coach');
box.innerHTML=`<header>${ib('back','Back','','')}<div><i class="face">AI</i><small>Personal Coach</small></div>${ib('dots','Remove API key','','','more')}</header><div class="msgs" aria-live="polite"><p>…</p></div><div class="composer"><input maxlength="1000" placeholder="Message" aria-label="Message" enterkeyhint="send" autocomplete="off" autocorrect="off">${ib('up','Send','','','send')}</div>`;
document.body.append(box);behind(true);fit();const input=box.querySelector('input'),go=box.querySelector('.send');
const submit=async()=>{const t=input.value.trim();if(!t||busy)return;input.value='';if(!await send(t))input.value=t};
box.querySelector('[aria-label=Back]').onclick=close;go.onpointerdown=e=>e.preventDefault();go.onclick=submit;input.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing)submit()};
box.querySelector('.more').onclick=async()=>{if(!key||!await ask('Remove your API key from your account?','Remove'))return;try{await F.deleteDoc(R('private','ai'));key=null;draw()}catch(e){toast('That did not work. Check the Firestore rules.')}};
try{key=(await F.getDoc(R('private','ai'))).data()?.key||null}catch(e){toast('Coach needs the new Firestore rules.')}
if(!box)return;stop=F.onSnapshot(F.query(F.collection(db,'users',uid,'coach'),F.orderBy('at','desc'),F.limit(40)),s=>{if(busy)return;msgs=s.docs.map(d=>d.data({serverTimestamps:'estimate'})).sort((a,b)=>(a.at?.toMillis?.()||0)-(b.at?.toMillis?.()||0));draw()},()=>{});draw()}};
})();
