function intro(toAccount){
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const rows=a=>`<div class="art glass">${a.map(([i,t,s])=>`<div class="ar">${icon(i)}<span>${t}<small>${s}</small></span></div>`).join('')}</div>`;
const slides=[
['<img class="app" src="apple-touch-icon.png" alt="DUMMIBELL icon">','Welcome to DUMMIBELL','Your simple workout companion.'],
[rows([['Gym','Strength','Pick a muscle and an exercise'],['Running','Cardio','Time and distance'],['Other','And more','Yoga, hiking or your own']]),'Guided, step by step','Answer one question at a time. That is it.'],
[rows([['check','Save a set','Weight and repetitions'],['History','Rest timer','Starts after each set']]),'Stay in your flow','Log a set in seconds and rest well.'],
[`<div class="art glass"><div class="ob-bars">${[30,48,40,66,58,88].map(h=>`<i style="height:${h}%"></i>`).join('')}</div></div>`,'See your progress','Your history and trends build up with every workout.']];
const o=document.createElement('div');o.className='ob';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Introduction');
o.innerHTML=`<div class="track">${slides.map(([a,t,s])=>`<section><div class="mid">${a}<h1>${t}</h1><p>${s}</p></div><button class="p next">Continue</button></section>`).join('')}
<section><div class="mid"><h1>Create your account</h1><p>Keep your workouts safe and on all your devices.</p><div class="choose"><button class="p google"><img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="20" height="20" onerror="this.remove()">Continue with Google</button><button class="glass mail"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 7l9 7 9-7"/></svg>Continue with email</button></div>
<div class="form" hidden><input type="email" placeholder="Email" aria-label="Email" autocomplete="email"><input type="password" placeholder="Password" aria-label="Password" autocomplete="new-password"><button class="p create">Create account</button><button class="guest switch">I already have an account</button><button class="guest forgot" hidden>Forgot password?</button></div></div><button class="guest">Continue as guest</button></section></div>
<div class="dots">${[0,1,2,3,4].map(i=>`<button aria-label="Slide ${i+1}"><i></i></button>`).join('')}</div>`;
document.body.append(o);
const t=o.querySelector('.track'),dots=[...o.querySelectorAll('.dots button')];let at=0,signIn=false;
const mark=()=>{dots.forEach((d,i)=>d.classList.toggle('cur',i==at));[...t.children].forEach((c,i)=>c.inert=i!=at)};
const go=i=>t.scrollTo({left:i*t.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
t.onscroll=()=>{const i=Math.round(t.scrollLeft/t.clientWidth);if(i!=at){at=i;buzz(6);mark()}};
o.onclick=e=>{const b=e.target.closest('button');if(!b)return;buzz(8);
if(b.classList.contains('next'))go(at+1);if(dots.includes(b))go(dots.indexOf(b));
const need=()=>window.cloud||toast('No connection to sign-in. Try again in a moment.'),mail=o.querySelector('[type=email]').value,pw=o.querySelector('[type=password]');
if(b.matches('.google'))need()&&window.cloud?.google();
if(b.matches('.create'))need()&&window.cloud?.email(mail,pw.value,!signIn);
if(b.matches('.forgot'))need()&&window.cloud?.reset(mail);
if(b.matches('.switch')){signIn=!signIn;o.querySelector('.create').textContent=signIn?'Sign in':'Create account';b.textContent=signIn?'Create a new account':'I already have an account';o.querySelector('.forgot').hidden=!signIn;pw.autocomplete=signIn?'current-password':'new-password';o.querySelector('section:last-child h1').textContent=signIn?'Welcome back':'Create your account';overlay()}
if(b.matches('.mail')){o.querySelector('.choose').hidden=true;o.querySelector('.form').hidden=false;overlay()}
if(b.matches('.guest:not(.switch,.forgot)')){S.onboarded=true;save();o.remove();overlay()}};
mark();if(toAccount){t.scrollLeft=4*t.clientWidth}overlay()}
if(!S.onboarded&&!S.workouts.length&&!S.active)intro();
