const V='https://www.gstatic.com/firebasejs/13.5.0/firebase-';
const [A,U,F]=await Promise.all(['app','auth','firestore'].map(n=>import(V+n+'.js')));
const app=A.initializeApp({apiKey:"AIzaSyAvGVzfQH9EkJS1-XFWYbXVaXdPvvK_80I",authDomain:"dummibell-12a96.firebaseapp.com",projectId:"dummibell-12a96",storageBucket:"dummibell-12a96.firebasestorage.app",messagingSenderId:"60769926107",appId:"1:60769926107:web:4e79140a3d18a8b2b945fe"});
const auth=U.getAuth(app),db=F.getFirestore(app);
let user=null,base={},remote=null,pending={},stop=null,timer;
const TEXT={'auth/invalid-credential':'Email or password is wrong.','auth/email-already-in-use':'This email already has an account. Sign in instead.','auth/weak-password':'Use at least 6 characters.','auth/invalid-email':'Check the email address.','auth/missing-password':'Enter a password.','auth/popup-blocked':'The browser blocked the Google window.','auth/unauthorized-domain':'This domain is not authorised in Firebase yet.','auth/operation-not-allowed':'This sign-in method is off in Firebase.','auth/network-request-failed':'No connection.','auth/too-many-requests':'Too many attempts. Try later.','permission-denied':'Sync blocked. Check the Firestore rules.'};
const fail=e=>{if(!/popup-closed|cancelled-popup/.test(e.code))toast(TEXT[e.code]||'Something went wrong. ('+e.code+')')};
const local=()=>({...Object.fromEntries(S.workouts.map(w=>[w.id,JSON.stringify(w)])),_meta:JSON.stringify({custom:S.custom,rest:S.rest,profile:S.profile})});
const keep=()=>localStorage.setItem('dummibell-sync-'+user.uid,JSON.stringify(base));
async function write(id,v){const who=user.uid,ref=F.doc(db,'users',who,'items',id);pending[id]=v;
try{await(v===undefined?F.deleteDoc(ref):F.setDoc(ref,{json:v}));if(user?.uid!=who)return;if(v===undefined)delete base[id];else base[id]=v;
if(id in pending&&pending[id]===v){delete pending[id];if(v===undefined)delete remote[id];else remote[id]=v}keep()}catch(e){delete pending[id];fail(e)}}
// three-way merge: base is what was last confirmed on both sides
function merge(){if(!user||!remote)return;const l=local(),out={};
for(const id of new Set([...Object.keys(l),...Object.keys(remote),...Object.keys(base)])){const a=l[id],b=base[id],r=id in pending?pending[id]:remote[id];let v=a,push=false;
if(a===r){if(!(id in pending)){if(a===undefined)delete base[id];else base[id]=a}}
else if(a===b){v=r;if(!(id in pending)){if(r===undefined)delete base[id];else base[id]=r}}
else if(r===b)push=true;
else if(b===undefined&&id=='_meta'){const x=JSON.parse(a),y=JSON.parse(r);v=JSON.stringify({custom:[...y.custom,...x.custom.filter(c=>!y.custom.some(d=>d.n==c.n))],rest:y.rest,profile:x.profile||y.profile?{...x.profile,...y.profile}:undefined});push=true}
else if(b===undefined||a===undefined)v=r;
else push=true;
if(v!==undefined)out[id]=v;if(push&&!(id in pending&&pending[id]===v))write(id,v)}
keep();const meta=JSON.parse(out._meta||l._meta);delete out._meta;
const list=Object.values(out).map(j=>JSON.parse(j)).sort((x,y)=>y.startedAt-x.startedAt);
const before=JSON.stringify([S.workouts,S.custom,S.rest,S.profile]);
if(before!=JSON.stringify([list,meta.custom,meta.rest,meta.profile])){S.workouts=list;S.custom=meta.custom;S.rest=meta.rest;S.profile=meta.profile;save();if(!document.activeElement?.matches('input,textarea,select'))render()}}
const wipe=()=>Object.assign(S,{workouts:[],custom:[],active:null,timer:null,flow:null,add:null,profile:undefined});
U.onAuthStateChanged(auth,u=>{stop?.();stop=null;remote=null;pending={};user=u;
if(u){if(S.owner&&S.owner!=u.uid)wipe();S.owner=u.uid;S.onboarded=true;try{base=JSON.parse(localStorage.getItem('dummibell-sync-'+u.uid))||{}}catch(e){base={}}
document.querySelector('.ob')?.remove();
stop=F.onSnapshot(F.collection(db,'users',u.uid,'items'),{includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;remote=Object.fromEntries(snap.docs.map(d=>[d.id,d.data().json]));merge()},fail);save()}
render()});
window.cloud={get user(){return user},
google:()=>U.signInWithPopup(auth,new U.GoogleAuthProvider()).catch(fail),
email:(mail,pass,create)=>(create?U.createUserWithEmailAndPassword:U.signInWithEmailAndPassword)(auth,mail.trim(),pass).catch(fail),
reset:mail=>U.sendPasswordResetEmail(auth,mail.trim()).then(()=>toast('If an account exists, a reset email is on its way.')).catch(fail),
push(){clearTimeout(timer);timer=setTimeout(merge,800)},
async out(){const l=local(),dirty=!remote||Object.keys({...l,...base}).some(k=>l[k]!==base[k]);
if(!await ask(dirty?'Some changes are not synced yet and will be lost. Sign out anyway?':'Sign out? Your data stays in your account and leaves this device.','Sign out'))return;
stop?.();stop=null;user=null;wipe();delete S.owner;localStorage.removeItem('dummibell-sync-'+auth.currentUser.uid);await U.signOut(auth);save();render()}};
render();
