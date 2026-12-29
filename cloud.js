const V='https://www.gstatic.com/firebasejs/13.5.0/firebase-';
const [A,U,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+n+'.js')));
const app=A.initializeApp({apiKey:"AIzaSyAvGVzfQH9EkJS1-XFWYbXVaXdPvvK_80I",authDomain:"dummibell-12a96.firebaseapp.com",projectId:"dummibell-12a96",storageBucket:"dummibell-12a96.firebasestorage.app",messagingSenderId:"60769926107",appId:"1:60769926107:web:4e79140a3d18a8b2b945fe"});
const auth=U.getAuth(app),db=F.getFirestore(app);
let user=null,base={},remote=null,dead={},pending={},stored='',stop=null,timer;
const TEXT={'auth/invalid-credential':'Email or password is wrong.','auth/email-already-in-use':'This email already has an account. Sign in instead.','auth/weak-password':'Use at least 6 characters.','auth/invalid-email':'Check the email address.','auth/missing-password':'Enter a password.','auth/popup-blocked':'The browser blocked the Google window.','auth/unauthorized-domain':'This domain is not authorised in Firebase yet.','auth/operation-not-allowed':'This sign-in method is off in Firebase.','auth/network-request-failed':'No connection.','auth/too-many-requests':'Too many attempts. Try later.','permission-denied':'Sync blocked. Check the Firestore rules.'};
let blocked=false;
const fail=e=>{if(e.code=='permission-denied'){if(blocked)return;blocked=true}if(!/popup-closed|cancelled-popup|unavailable/.test(e.code))toast(TEXT[e.code]||'Something went wrong. ('+e.code+')')};
const local=()=>({...Object.fromEntries(S.workouts.map(w=>[w.id,JSON.stringify(w)])),_meta:JSON.stringify({custom:S.custom,rest:S.rest,profile:S.profile})});
const keep=()=>localStorage.setItem('dummibell-sync-'+user.uid,JSON.stringify(base));
const version=(who,id,json)=>({ref:F.doc(F.collection(db,'users',who,'versions')),data:{item:id,json,at:F.serverTimestamp()}});
// a transaction only writes if the server still holds what we last saw, and archives that copy first
async function write(id,v,expected){const who=user.uid,ref=F.doc(db,'users',who,'items',id);pending[id]=v;
try{const done=await F.runTransaction(db,async t=>{const s=await t.get(ref),d=s.exists()?s.data():null,cur=d&&!d.deleted?d.json:undefined;
if(cur===v)return true;if(cur!==expected)return false;
if(cur!==undefined&&v!==undefined){const old=version(who,id,cur);t.set(old.ref,old.data)}
t.set(ref,v===undefined?{json:cur,deleted:true,at:F.serverTimestamp()}:{json:v,at:F.serverTimestamp()});return true});
if(user?.uid!=who)return;const mine=id in pending&&pending[id]===v;if(mine)delete pending[id];
if(!done)return window.cloud.push();
if(v===undefined){delete base[id];if(mine){dead[id]=remote[id];delete remote[id]}}else{base[id]=v;if(mine){remote[id]=v;delete dead[id]}}keep();level()}catch(e){delete pending[id];fail(e)}}
const synced=()=>{if(!remote||Object.keys(pending).length)return false;const l=local();return Object.keys({...l,...remote}).every(k=>l[k]===remote[k])};
function level(){window.social?.publish();if(!user||!synced())return;const l=levelInfo(),data={level:l.level,xp:S.workouts.reduce((n,w)=>n+workoutXp(w),0),workouts:S.workouts.length};
if(stored!=user.uid+JSON.stringify(data)){stored=user.uid+JSON.stringify(data);F.setDoc(F.doc(db,'users',user.uid),data,{merge:true}).catch(e=>{stored='';fail(e)})}}
// three-way merge: base is what was last confirmed on both sides
function merge(){if(!user||!remote)return;const l=local(),out={};
for(const id of new Set([...Object.keys(l),...Object.keys(remote),...Object.keys(base)])){const known=id in remote||id in dead||id in pending,a=l[id],b=known?base[id]:undefined,r=id in pending?pending[id]:remote[id];let v=a,push=false;
if(a===r){if(!(id in pending)){if(a===undefined)delete base[id];else base[id]=a}}
else if(a===b){v=r;if(!(id in pending)){if(r===undefined)delete base[id];else base[id]=r}}
else if(r===b)push=true;
else if(b===undefined&&id=='_meta'){const x=JSON.parse(a),y=JSON.parse(r);v=JSON.stringify({custom:[...y.custom,...x.custom.filter(c=>!y.custom.some(d=>d.n==c.n))],rest:y.rest,profile:x.profile||y.profile?{...x.profile,...y.profile}:undefined});push=true}
else if(b===undefined||a===undefined)v=r;
else push=true;
if(v!==a&&a!==undefined&&a!==b){const old=version(user.uid,id,a);F.setDoc(old.ref,old.data).catch(fail)}
if(v!==undefined)out[id]=v;if(push&&!(id in pending&&pending[id]===v))write(id,v,remote[id])}
keep();const meta=JSON.parse(out._meta||l._meta);delete out._meta;
const list=Object.values(out).map(j=>JSON.parse(j)).sort((x,y)=>y.startedAt-x.startedAt);
const before=JSON.stringify([S.workouts,S.custom,S.rest,S.profile]);
if(before!=JSON.stringify([list,meta.custom,meta.rest,meta.profile])){S.workouts=list;S.custom=meta.custom;S.rest=meta.rest;S.profile=meta.profile;save();if(!document.activeElement?.matches('input,textarea,select'))render()}level()}
const wipe=()=>Object.assign(S,{workouts:[],custom:[],active:null,timer:null,flow:null,add:null,profile:undefined,trash:[]});
U.onAuthStateChanged(auth,u=>{stop?.();stop=null;remote=null;dead={};pending={};stored='';user=u;
if(u){if(S.owner&&S.owner!=u.uid){localStorage.setItem('dummibell-stash-'+S.owner,JSON.stringify(S));wipe();const kept=localStorage.getItem('dummibell-stash-'+u.uid);
if(kept){const k=JSON.parse(kept);Object.assign(S,{workouts:k.workouts,custom:k.custom,profile:k.profile,rest:k.rest,active:k.active,trash:k.trash});localStorage.removeItem('dummibell-stash-'+u.uid)}}S.owner=u.uid;S.onboarded=true;try{base=JSON.parse(localStorage.getItem('dummibell-sync-'+u.uid))||{}}catch(e){base={}}
document.querySelector('.ob')?.remove();
stop=F.onSnapshot(F.collection(db,'users',u.uid,'items'),{includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;remote={};dead={};for(const d of snap.docs){const x=d.data();(x.deleted?dead:remote)[d.id]=x.json}merge()},fail);save()}
render();window.social?.start(u)});
window.cloud={fb:{F,db},get ready(){return !!remote},get user(){return user},get synced(){return synced()},get blocked(){return blocked},
get trash(){return Object.entries(dead).filter(([k,j])=>k!='_meta'&&j).map(([,j])=>JSON.parse(j))},
google:()=>U.signInWithPopup(auth,new U.GoogleAuthProvider()).catch(fail),
email:(mail,pass,create)=>(create?U.createUserWithEmailAndPassword:U.signInWithEmailAndPassword)(auth,mail.trim(),pass).catch(fail),
reset:mail=>U.sendPasswordResetEmail(auth,mail.trim()).then(()=>toast('If an account exists, a reset email is on its way.')).catch(fail),
push(){clearTimeout(timer);timer=setTimeout(()=>{merge();window.social?.publish()},800)},
async out(){if(!synced()){merge();return toast('Not synced yet. Stay online for a moment, then sign out.')}
if(!await ask('Sign out? Your data stays in your account and leaves this device.','Sign out'))return;
if(!synced())return toast('Not synced yet. Please try again.');
const uid=user.uid;window.social?.start(null);F.setDoc(F.doc(db,'status',uid),{training:0}).catch(()=>{});stop?.();stop=null;user=null;wipe();delete S.owner;localStorage.removeItem('dummibell-sync-'+uid);await U.signOut(auth);save();render()}};
render();
addEventListener('online',()=>window.cloud.push());
setInterval(()=>{if(user&&remote&&!blocked&&!synced())merge()},30000);
