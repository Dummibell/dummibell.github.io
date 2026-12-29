// XP comes from saved workouts, so it syncs with them: 50 each, 1 per minute (max 90), 5 per completed set (max 30 sets)
const workoutXp=w=>50+Math.min(90,Math.round(w.duration/60))+5*Math.min(30,w.exercises.flatMap(e=>e.sets).filter(s=>s.done).length);
function levelInfo(){let xp=S.workouts.reduce((n,w)=>n+workoutXp(w),0),level=1,need=100;while(xp>=need){xp-=need;level++;need+=50}return {level,xp,need}}
let entered=0;
function levelBar(){const l=levelInfo(),t=Math.round(performance.now()-entered);return `<div class="level" role="progressbar" aria-label="Level ${l.level}" aria-valuemin="0" aria-valuemax="${l.need}" aria-valuenow="${l.xp}"><div><b>Level ${l.level}</b><span>${l.xp} / ${l.need} XP</span></div><i><em class="${t<700?'run':''}" style="transform:scaleX(${l.xp/l.need});animation-delay:-${t}ms"></em></i><small>${l.need-l.xp} XP to level ${l.level+1}</small></div>`}
function celebrate(level){const o=document.createElement('div');o.className='lv';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Level '+level+' reached');
o.innerHTML=`<div class="burst" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--r:${i*360/28}deg;--d:${110+i%4*32}px;--w:${i%3*60}ms"></i>`).join('')}</div>
<div class="medal"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/></svg><b>${level}</b></div><h1>Level up!</h1><p>You reached level ${level}. Keep going.</p><button class="p">Continue</button>`;
o.querySelector('button').onclick=()=>{buzz(8);o.remove()};document.body.append(o);o.querySelector('button').focus({preventScroll:true});buzz([30,50,30,50,140])}
