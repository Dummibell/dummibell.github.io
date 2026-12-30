const MUSCLES={chest:'Chest',back:'Back',shoulders:'Shoulders',biceps:'Biceps',triceps:'Triceps',forearms:'Forearms',core:'Core',glutes:'Glutes',quads:'Quads',hams:'Hamstrings',calves:'Calves'};
// which muscles an exercise works: 1 = main, .5 = helping
function worked(name){const n=name.toLowerCase(),has=r=>r.test(n),cat=lib().find(e=>e.n==name)?.c;
if(has(/wrist|forearm|farmer|dead hang|reverse curl/))return {forearms:1};
if(has(/calf/))return {calves:1};
if(has(/leg curl|romanian|good morning|nordic|stiff/))return {hams:1,glutes:.5,back:.5};
if(has(/leg extension/))return {quads:1};
return {Chest:{chest:1,shoulders:.5,triceps:.5},Back:{back:1,biceps:.5,forearms:.5},Shoulders:{shoulders:1,triceps:.5},
Arms:has(/curl/)?{biceps:1,forearms:.5}:has(/tricep|dip|skull|pushdown|close-grip|kickback/)?{triceps:1}:{biceps:1,triceps:1},
Legs:{quads:1,glutes:.5,hams:.5},Glutes:{glutes:1,hams:.5},Core:{core:1},'Full Body':{chest:.5,back:.5,shoulders:.5,quads:.5,glutes:.5,core:.5}}[cat]||{}}
function muscles(list){const m={},add=(k,v)=>m[k]=(m[k]||0)+v;
for(const w of list){for(const e of w.exercises){const sets=e.sets.filter(s=>s.done).length;if(sets)for(const [k,f] of Object.entries(worked(e.name)))add(k,sets*f)}
// cardio counts lightly: one set per 15 minutes
const legs={Running:{quads:1,hams:1,calves:1,glutes:.5},Walking:{calves:1,quads:.5,glutes:.5},Cycling:{quads:1,glutes:.5,calves:.5},Hiking:{quads:1,glutes:1,calves:1},Swimming:{back:1,shoulders:1,core:.5,triceps:.5}}[w.type];
if(legs)for(const [k,f] of Object.entries(legs))add(k,f*w.duration/900)}return m}
function bodyMap(m){const max=Math.max(1,...Object.values(m));
const on=k=>m[k]?`class="m hit" style="fill-opacity:${(.3+.7*m[k]/max).toFixed(2)}"`:'class="m"';
const two=s=>s+`<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`,e=(k,x,y,rx,ry,r=0)=>`<ellipse ${on(k)} cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})"/>`,p=(k,d)=>`<path ${on(k)} d="${d}"/>`;
const skin=`<circle class="skin" cx="50" cy="17" r="11"/>`+two(`<path class="skin" d="M50 29H45V36Q33 38 26 45Q20 52 20 66L16 90L13 113Q12 122 18 122L23 114L29 93L33 74L37 66L39 92Q34 108 32 124L33 160L35 178L33 195L37 224L34 231H45L46 222L47 196L46 178L49 140L50 126Z"/>`);
const arm=back=>e(back?'triceps':'biceps',27.500,68,4.800,12,14)+e('forearms',21,97,4.200,15,15)+e('shoulders',30,49,8,7.500,-30);
const front=skin+two(arm(false)+p('chest','M49 44Q38 42 34 49Q33 62 41 65Q48 66 49 61Z')+p('core','M49 69H43Q40 70 41 79L43 100Q45 108 49 109Z')+e('quads',41,142,6.800,27,5)+e('calves',40,199,4.500,17,2));
const rear=skin+two(arm(true)+p('back','M49 33L36 45Q40 52 49 56Z')+p('back','M49 58Q40 52 34 53Q35 74 43 87L49 92Z')+p('core','M49 95L43 92L42 104L49 106Z')+e('glutes',42,117,8,10,8)+e('hams',41,152,6.500,23,4)+e('calves',40,199,5.200,18,3));
return `<figure class="body"><svg viewBox="0 0 220 252" role="img" aria-label="Trained muscles: ${Object.keys(m).map(k=>MUSCLES[k]).join(', ')||'none'}"><g transform="translate(5 0)">${front}</g><g transform="translate(115 0)">${rear}</g><text x="55" y="248">Front</text><text x="165" y="248">Back</text></svg></figure>`}
function muscleBars(m){const list=Object.entries(m).sort((a,b)=>b[1]-a[1]),max=list[0]?.[1];return list.map(([k,v])=>`<div class="mbar"><span>${MUSCLES[k]}</span><i><em style="transform:scaleX(${v/max})"></em></i><b>${+v.toFixed(1)}</b></div>`).join('')}
