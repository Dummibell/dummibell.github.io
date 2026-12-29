const HX=window.FORCE_HX||'switch' in document.createElement('input');
const buzz=p=>{if(S.haptics!==false&&navigator.userActivation?.hasBeenActive!==false)navigator.vibrate?.(p)};
function toast(msg,undo){$('.toast')?.remove();const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.innerHTML=`<span>${esc(msg)}</span>`;
if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{t.remove();undo()};t.append(b)}document.body.append(t);setTimeout(()=>t.remove(),4000)}
function ask(title,ok,value){return new Promise(res=>{const v=document.createElement('div'),text=value!==undefined;v.className='veil';
v.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${text?`<input value="${esc(value)}" aria-label="${esc(title)}">`:''}<button class="p">${esc(ok)}</button><button>Cancel</button></div>`;
const [yes,no]=v.querySelectorAll('button'),end=r=>{v.remove();res(r)};yes.onclick=()=>end(text?v.querySelector('input').value:true);no.onclick=()=>end(null);
v.onclick=e=>{if(e.target==v)end(null)};v.onkeydown=e=>{if(e.key=='Escape')end(null)};document.body.append(v);no.focus()})}
// iOS 26.5+ only ticks on a real tap on a switch, so an invisible one lies over the key buttons
function overlay(){document.querySelectorAll('.hx').forEach(x=>x.remove());if(!HX||S.haptics===false)return;
document.querySelectorAll('nav button,.tile,.p[data-a],[data-a=done],.gear,.lv button,.ob section button:not(.google,.create)').forEach(b=>{const l=document.createElement('label');l.className='hx';l.setAttribute('aria-hidden','true');l.innerHTML='<input type="checkbox" switch tabindex="-1">';
l.style.cssText=`left:${b.offsetLeft}px;top:${b.offsetTop}px;width:${b.offsetWidth}px;height:${b.offsetHeight}px`;l.firstChild.onclick=()=>setTimeout(()=>b.click());b.after(l)})}
let lock=null;
async function awake(){try{if(S.active&&!lock&&!document.hidden){lock=await navigator.wakeLock?.request('screen');lock?.addEventListener('release',()=>lock=null)}else if(!S.active&&lock){await lock.release()}}catch(e){}}
function autoRest(){if(S.autoRest!==false&&S.active&&!S.timer)S.timer={end:Date.now()+S.rest*1000}}
addEventListener('resize',overlay);
document.addEventListener('focusin',e=>{if(e.target.type=='number')e.target.select()});
if('serviceWorker' in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js');
// app-like gestures: no zoom, and no dragging unless something really has more content
const stop=e=>e.cancelable&&e.preventDefault();
['gesturestart','gesturechange','dblclick'].forEach(t=>document.addEventListener(t,stop,{passive:false}));
let from=null;
document.addEventListener('touchstart',e=>{from=e.touches[0]},{passive:true});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)return stop(e);if(!from)return;
const x=Math.abs(e.touches[0].clientX-from.clientX)>Math.abs(e.touches[0].clientY-from.clientY);
for(let n=e.target;n&&n!==document.body;n=n.parentElement){const s=getComputedStyle(n),more=x?n.scrollWidth>n.clientWidth+1&&/auto|scroll/.test(s.overflowX):n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(s.overflowY);if(more)return}
stop(e)},{passive:false});
