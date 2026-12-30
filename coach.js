(()=>{
const API='https://generativelanguage.googleapis.com/v1beta/models',MODELS=[['gemini-3.5-flash-lite','minimal'],['gemini-3.8-flash','low']];
const HELLO='Hallo, ich bin dein persönlicher KI-Assistent. Wenn du mich nutzen möchtest, geh auf aistudio.google.com/api-keys, generiere dir kostenlos einen API-Key und schreibe ihn hier in den Chat.\n\nGoogle erlaubt die Nutzung erst ab 18. Deine Fragen, Körperdaten und letzten Workouts gehen an Google.';
let box=null,msgs=[],key=null,busy=false,stops=[],uid=null,ready=false,note='',slow,partial='';
const fb=()=>window.cloud.fb,R=(...p)=>fb().F.doc(fb().db,'users',uid,...p);
const keep=(role,text)=>{const {F,db}=fb();msgs.push({role,text});draw();F.setDoc(F.doc(F.collection(db,'users',uid,'coach')),{role,text,at:F.serverTimestamp()}).catch(()=>toast('Chat could not be saved. Check the Firestore rules.'))};
function draw(){if(!box)return;const l=box.querySelector('.msgs'),link=t=>esc(t).replace('aistudio.google.com/api-keys','<a href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener">aistudio.google.com/api-keys</a>');
const open=ready&&key&&!busy&&msgs.at(-1)?.role=='user';
l.innerHTML=[...(ready&&!key?[{role:'model',text:HELLO}]:[]),...msgs].map(m=>`<div class="msg ${m.role=='user'?'mine':''}">${link(m.text)}</div>`).join('')
+(busy?partial?`<div class="msg">${link(partial)}</div>`:'<div class="msg dots3" aria-label="Coach is typing"><i></i><i></i><i></i></div>':'')
+(!ready?`<p>${note||'Chat wird geladen'}</p>`:note||open?`<p>${note||'Auf deine letzte Frage fehlt die Antwort.'}</p>`:'')
+(open?'<button class="retry">Erneut versuchen</button>':'')||'<p>Frag deinen Coach.</p>';
const r=l.querySelector('.retry');if(r)r.onclick=reply;l.scrollTop=l.scrollHeight}
function system(){const p=S.profile||{},recent=S.workouts.slice(0,5).map(w=>`${day(w.startedAt)} ${w.type} ${Math.round(w.duration/60)} min ${w.exercises.map(e=>e.name).join(', ')}`).join('; ');
return `You are a friendly personal fitness coach inside the app DUMMIBELL. Answer in the user's language, short and practical, in plain text without markdown. Topics: training, recovery, healthy food and recipes. You are not a doctor: for pain, injury or illness advise seeing a professional. Never suggest extreme diets, very low calorie intake, dehydration or performance drugs; if there are signs of an eating disorder, gently point to professional help. User data: weight ${p.weight||'unknown'} kg, height ${p.height||'unknown'} cm. Recent workouts: ${recent||'none'}.`}
async function ask_(){const contents=msgs.slice(-12).map(m=>({role:m.role,parts:[{text:m.text}]}));while(contents[0]?.role!='user')contents.shift();let status=0;
// fastest model first; the answer is streamed, and a silent connection is dropped after 12 seconds
for(const [model,level] of MODELS){const stop=new AbortController();let timer,text='';const alive=()=>{clearTimeout(timer);timer=setTimeout(()=>stop.abort(),12000)};
try{alive();const r=await fetch(`${API}/${model}:streamGenerateContent?alt=sse`,{method:'POST',signal:stop.signal,headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:system()}]},contents,generationConfig:{thinkingConfig:{thinkingLevel:level},maxOutputTokens:2048}})});status=r.status;
if(r.ok){const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';
for(;;){const {value,done}=await reader.read();alive();buffer+=done?'\n':decoder.decode(value,{stream:true});const lines=buffer.split('\n');buffer=lines.pop();
for(const l of lines){if(!l.startsWith('data:'))continue;try{text+=(JSON.parse(l.slice(5)).candidates?.[0]?.content?.parts||[]).filter(x=>!x.thought).map(x=>x.text||'').join('')}catch(e){}}
partial=text.replace(/\*\*|^#+ /gm,'');if(partial)draw();if(done)break}
clearTimeout(timer);return partial.trim()||'Darauf kann ich leider nicht antworten.'}
clearTimeout(timer);if(![400,404,429,500,503].includes(status))break}catch(e){clearTimeout(timer);if(text)return partial.trim();status=0}}
throw {status}}
// every failure ends the typing dots and says why in the chat
async function reply(){const who=uid;busy=true;note='';partial='';draw();
try{const answer=await ask_();busy=false;if(who==uid)keep('model',answer)}catch(e){if(who!=uid)return;busy=false;
note=(e.status==429?'Dein Google-Limit ist erreicht. Versuch es später.':[400,401,403].includes(e.status)?'Google lehnt die Anfrage ab. Schick mir einen neuen Key oder prüfe die Abrechnung in AI Studio.':e.status?'Google ist gerade überlastet oder nicht erreichbar.':'Keine Antwort erhalten. Prüfe deine Verbindung.')+(e.status?` (Fehler ${e.status})`:'');draw()}}
async function send(text){if(busy||!ready)return false;const who=uid;note='';
if(/^[A-Za-z0-9._-]{30,}$/.test(text)){busy=true;draw();try{const r=await fetch(API+'?pageSize=1',{signal:AbortSignal.timeout(15000),headers:{'x-goog-api-key':text}});
if(r.ok){key=text;fb().F.setDoc(R('private','ai'),{key:text}).catch(()=>toast('Key not saved. Check the Firestore rules.'));if(who!=uid)return true;keep('model','KI ist eingerichtet. Womit kann ich dir helfen?')}
else toast([400,401,403].includes(r.status)?'Schlüssel ist falsch.':'Google ist gerade nicht erreichbar.')}catch(e){toast('Keine Verbindung.')}busy=false;draw();return true}
if(!key){toast('Bitte schick mir zuerst deinen API-Key.');return false}
keep('user',text);reply();return true}

const behind=on=>['#view','#nav','body>header'].forEach(s=>$(s).inert=on);
function close(){stops.forEach(f=>f());stops=[];clearTimeout(slow);box?.remove();box=null;behind(false)}
window.coach={reset(){close();msgs=[];key=null;busy=false;ready=false;note='';uid=null},
show(){uid=window.cloud.user.uid;if(!busy)note='';const {F,db}=fb();box=document.createElement('div');box.className='chat';box.setAttribute('role','dialog');box.setAttribute('aria-label','Personal Coach');
box.innerHTML=`<header>${ib('back','Back','','')}<div><i class="face">AI</i><small>Personal Coach</small></div>${ib('dots','Remove API key','','','more')}</header><div class="msgs" aria-live="polite"></div><div class="composer"><input maxlength="1000" placeholder="Message" aria-label="Message" enterkeyhint="send" autocomplete="off" autocorrect="off">${ib('up','Send','','','send')}</div>`;
document.body.append(box);behind(true);pinChat();const input=box.querySelector('input'),go=box.querySelector('.send');
const submit=async()=>{const t=input.value.trim();if(!t||busy)return;input.value='';if(!await send(t))input.value=t};
box.querySelector('[aria-label=Back]').onclick=close;go.onpointerdown=e=>e.preventDefault();go.onclick=submit;input.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing)submit()};
box.querySelector('.more').onclick=async()=>{if(!key||!await ask('Remove your API key from your account?','Remove'))return;try{await F.deleteDoc(R('private','ai'));key=null;draw()}catch(e){toast('That did not work. Check the Firestore rules.')}};
// live listeners never block the screen the way a one-off read can
const lost=()=>{note='Chat konnte nicht geladen werden. Prüfe die Firestore-Regeln.';draw()};
slow=setTimeout(()=>{if(!ready){note='Die Verbindung dauert länger als sonst. Prüfe dein Internet.';draw()}},8000);
stops.push(F.onSnapshot(R('private','ai'),{includeMetadataChanges:true},s=>{const k=s.data()?.key;if(!k&&s.metadata.fromCache)return;key=k||null;if(!ready){ready=true;note=''}draw()},lost));
stops.push(F.onSnapshot(F.query(F.collection(db,'users',uid,'coach'),F.orderBy('at','desc'),F.limit(40)),s=>{msgs=s.docs.map(d=>d.data({serverTimestamps:'estimate'})).sort((a,b)=>(a.at?.toMillis?.()||0)-(b.at?.toMillis?.()||0));draw()},lost));
draw()}};
})();
