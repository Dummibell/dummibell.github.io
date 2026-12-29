const HX=window.FORCE_HX||'switch' in document.createElement('input');
const buzz=p=>{if(S.haptics!==false&&navigator.userActivation?.hasBeenActive!==false)navigator.vibrate?.(p)};
function toast(msg,undo){$('.toast')?.remove();const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.innerHTML=`<span>${esc(msg)}</span>`;
if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{t.remove();undo()};t.append(b)}document.body.append(t);setTimeout(()=>t.remove(),4000)}
function ask(title,ok,value){return new Promise(res=>{const v=document.createElement('div'),text=value!==undefined;v.className='veil';
v.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${text?`<input value="${esc(value)}" aria-label="${esc(title)}">`:''}<button class="p">${esc(ok)}</button><button>Cancel</button></div>`;
const [yes,no]=v.querySelectorAll('button'),end=r=>{v.remove();res(r)};yes.onclick=()=>end(text?v.querySelector('input').value:true);no.onclick=()=>end(null);
v.onclick=e=>{if(e.target==v)end(null)};v.onkeydown=e=>{if(e.key=='Escape')end(null)};document.body.append(v);no.focus()})}
// iOS 26.5+ only ticks on a real tap on a switch, so an invisible one lies over the key buttons
// one invisible switch per button, kept in place so it does not vanish under a finger
const DIRECT='.google,[data-s=share],[data-s=copy],[data-a=export],[data-a=timer]';
function overlay(){const on=HX&&S.haptics!==false;
document.querySelectorAll('.hx').forEach(l=>{if(!on||!l._b?.isConnected||l._b._hx!==l)l.remove()});if(!on)return;
document.querySelectorAll('button').forEach(b=>{let l=b._hx;if(!b.offsetWidth){l?.remove();return}
if(!l||!l.isConnected||l.previousSibling!==b){l?.remove();l=document.createElement('label');l.className='hx';l._b=b;b._hx=l;l.setAttribute('aria-hidden','true');l.innerHTML='<input type="checkbox" switch tabindex="-1">';
l.firstChild.onclick=function(){this.blur();b.matches(DIRECT)?b.click():setTimeout(()=>b.click())};if(b.closest('.composer'))l.onpointerdown=e=>e.preventDefault();b.after(l)}
const css=`left:${b.offsetLeft}px;top:${b.offsetTop}px;width:${b.offsetWidth}px;height:${b.offsetHeight}px`;if(l._css!=css)l.style.cssText=l._css=css})}
let queued=0,rest;
const later=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;overlay()})};
new MutationObserver(m=>{if(m.some(r=>r.type=='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.className!='hx')))later()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});
document.addEventListener('scroll',()=>{clearTimeout(rest);rest=setTimeout(overlay,120)},true);
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!b.matches('[data-a],[data-s]')&&!b.closest('.ob'))buzz(8)},true);
// one place that keeps a chat sitting on the keyboard; without a focused field CSS alone places it
function pinChat(){const box=document.querySelector('.chat'),v=window.visualViewport;if(!box||!v)return;
const typing=box.contains(document.activeElement)&&document.activeElement.matches('input:not([type=checkbox])'),list=box.querySelector('.msgs'),end=list.scrollHeight-list.scrollTop-list.clientHeight<80;
box.style.top=typing?v.offsetTop+'px':'';box.style.height=typing?v.height+'px':'';box.style.bottom=typing?'auto':'';box.classList.toggle('kb',typing);if(end)list.scrollTop=list.scrollHeight}
// iOS reports the keyboard late and not always with an event, so follow it for a moment after each focus change
let until=0;const follow=()=>{pinChat();if(Date.now()<until)requestAnimationFrame(follow)},chase=()=>{until=Date.now()+900;requestAnimationFrame(follow)};
['focusin','focusout'].forEach(t=>document.addEventListener(t,chase));
['resize','scroll'].forEach(t=>window.visualViewport?.addEventListener(t,pinChat));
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
