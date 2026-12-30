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
// one side of each figure is drawn (centre x=60) and mirrored; every path is its own muscle
const SILHOUETTE='M60 29H54V39Q47 45 37 48Q26 50 23 62Q21 72 22 80L18 97Q11 112 10 132L7 144Q7 153 13 154Q17 150 18 134Q25 120 29 100L33 86L38 72Q39 90 43 108Q42 118 38 128Q34 150 40 188Q37 204 39 214L45 244L40 258Q41 263 54 262L55 250Q54 238 54 228Q59 212 55 192Q58 170 60 142Z';
const ARM=[['shoulders','M39 49Q27 50 25 62Q24 71 28 76Q32 66 38 60Q42 53 46 49Z'],['forearms','M24 99Q29 97 29 102Q26 118 17 132L15 130Q18 112 24 99Z'],['forearms','M21 98Q16 108 13.500 128L12.500 126Q13 108 21 98Z']];
const FRONT=[...ARM,['','M54 32L59 44L59.500 36L57 31Z'],['','M52.500 39L42 47L52 46Z'],
['chest','M59.300 49Q50 46 44 50Q42 58 37 64Q43 75 54 73Q59.300 72 59.300 68Z'],
['biceps','M30 72Q37 66 37 74Q35 88 29 96Q24 94 25 86Q26 77 30 72Z'],['triceps','M24 68Q22 80 21.500 92Q24 88 25 80Q26 74 27 72Z'],
['core','M39.500 71L46 76L40.500 79Z'],['core','M40 81L46 85L42 88Z'],
['core','M51 76Q55 74 59.300 75V84Q55 85 51 84Z'],['core','M51 86Q55 85 59.300 86V95Q55 96 51 95Z'],['core','M51.500 97Q55 96 59.300 97V106Q55 107 51.500 106Z'],['core','M52 108Q55 108 59.300 108V132Q54 126 52 108Z'],
['core','M42 90L49.500 81Q49 96 50 108L52 123L43 113Q42 101 42 90Z'],
['quads','M47 129Q53 142 50.500 162L48 184Q43 172 43 156Q43 141 47 129Z'],['quads','M41 130Q36 150 39 170Q41 182 46 186Q42 166 42 152Q42 140 45 131Z'],
['quads','M52 164Q57 172 54.500 184Q52 190 49.500 186Q49 176 52 164Z'],['quads','M51 134L59.300 143Q58.500 156 55.500 166Q53 150 50 136Z'],
['','M45 188Q49 186 52 189L51 197Q48 199 45 196Z'],['calves','M43 199Q48 205 47 222L45.500 242Q42 224 41 212Z'],['calves','M52.500 199Q57 211 53.500 229Q50 219 50 208Z']];
const BACK=[...ARM,['back','M59.300 31L55 32Q53 42 40 48Q50 52 54 62L59.300 86Z'],
['back','M43 54Q51 55 54 65L44 70Q40 62 43 54Z'],['back','M39 72Q48 73 55 70L58.500 90Q57 103 51 112Q43 101 40 88Z'],['back','M52 113L59.300 92V124Q54 122 52 113Z'],['core','M42.500 100L50 113L43.500 122Z'],
['triceps','M31 66Q37 66 37 73Q35 82 31 84Q28 76 31 66Z'],['triceps','M28 70Q28 82 31 87Q30 93 27 96Q23 90 24 82Q25 74 28 70Z'],
['glutes','M59.300 126Q47 118 40 130Q36 144 46 151Q56 153 59.300 143Z'],
['hams','M42 154Q48 155 49 160L47.500 188Q42 182 40 170Q39 160 42 154Z'],['hams','M51 155Q58 153 58 158Q57 174 53 188Q49 178 50 164Z'],
['calves','M45 195Q40 204 40.500 216Q43 227 48 223Q50 208 45 195Z'],['calves','M51 195Q56 204 55 219Q52 228 49.500 223Q48 208 51 195Z'],['calves','M43 228Q49 234 53 230L50.500 244H46.500Z']];
const SPOT={chest:[0,47,60],shoulders:[0,31,59],biceps:[0,31,83],triceps:[1,30,80],forearms:[0,20,113],core:[0,55,96],back:[1,49,86],glutes:[1,48,137],quads:[0,45,155],hams:[1,45,170],calves:[1,47,210]};
function bodyMap(m){const max=Math.max(1,...Object.values(m));
const heat=k=>!m[k]?'idle':m[k]/max<.34?'low':m[k]/max<.67?'mid':'high';
const figure=list=>{const half=`<path class="skin" d="${SILHOUETTE}"/>`+list.map(([k,d])=>`<path class="m ${heat(k)}" d="${d}"/>`).join('');
return `<ellipse class="skin" cx="60" cy="17" rx="11" ry="14"/>${half}<g transform="matrix(-1 0 0 1 120 0)">${half}</g>`};
const tags=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v],i)=>{const [side,x,y]=SPOT[k],cx=side*120+(i?120-x:x);
return `<g class="tag"><rect x="${cx-15}" y="${y-8}" width="30" height="16" rx="8"/><text x="${cx}" y="${y+3}">${Math.round(v/max*100)}%</text></g>`}).join('');
return `<figure class="body"><svg viewBox="0 0 240 280" role="img" aria-label="Trained muscles: ${Object.keys(m).map(k=>MUSCLES[k]).join(', ')||'none'}">${figure(FRONT)}<g transform="translate(120 0)">${figure(BACK)}</g>${tags}<text class="side" x="60" y="277">Front</text><text class="side" x="180" y="277">Back</text></svg></figure>`}
function muscleBars(m){const list=Object.entries(m).sort((a,b)=>b[1]-a[1]),max=list[0]?.[1];return list.map(([k,v])=>`<div class="mbar"><span>${MUSCLES[k]}</span><i><em style="transform:scaleX(${v/max})"></em></i><b>${+v.toFixed(1)}</b></div>`).join('')}
