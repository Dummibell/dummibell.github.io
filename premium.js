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
// swipe from the left edge: the previous page is already underneath and the current one slides off it
(()=>{let s=null,busy=false;
const EDGE=28,EASE='cubic-bezier(.32,.72,0,1)';
const snapshot=()=>({tab,detail,y:document.querySelector('#view').scrollTop,state:JSON.stringify([S.flow,S.add,S.active,S.timer])});
function lift(g){const view=document.querySelector('#view');
if(g.chat){g.top=g.chat;g.top.style.animation='none';view.classList.remove('fade');g.under=view}
else{const box=view.getBoundingClientRect(),top=view.cloneNode(true);top.removeAttribute('id');top.querySelectorAll('.hx').forEach(x=>x.remove());top.inert=true;
top.classList.remove('fade');top.classList.add('sliding');top.style.cssText=`top:${box.top}px;left:${box.left}px;width:${box.width}px;height:${box.height}px`;document.body.append(top);top.scrollTop=view.scrollTop;
// show the real previous page underneath; it is put back if the swipe is cancelled
g.before=snapshot();g.back.click();view.classList.remove('fade');g.under=view;g.top=top}
g.top.classList.add('lifted')}
const move=(g,dx)=>{const w=innerWidth;g.top.style.transform=`translate3d(${dx}px,0,0)`;g.under.style.transform=`translate3d(${-(w-Math.min(dx,w))*.25}px,0,0)`;g.under.style.opacity=.5+.5*Math.min(dx/w,1)};
function restore(b){tab=b.tab;detail=b.detail;[S.flow,S.add,S.active,S.timer]=JSON.parse(b.state);save();render();document.querySelector('#view').classList.remove('fade');document.querySelector('#view').scrollTop=b.y}
document.addEventListener('touchstart',e=>{s=null;const t=e.touches[0];if(busy||e.touches.length>1||t.clientX>EDGE||e.target.closest('input:not([type=checkbox]),textarea,select,.track,.veil,.update,.ob'))return;
const chat=document.querySelector('.chat'),back=(chat||document.querySelector('#view'))?.querySelector('[aria-label=Back]');
if(back)s={x:t.clientX,y:t.clientY,chat,back,on:false,dx:0,last:[t.clientX,e.timeStamp],speed:0}},{passive:true});
document.addEventListener('touchmove',e=>{if(!s)return;const t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
if(!s.on){if(Math.abs(dx)<6&&Math.abs(dy)<6)return;if(dx<Math.abs(dy)){s=null;return}s.on=true;lift(s)}
e.cancelable&&e.preventDefault();s.speed=(t.clientX-s.last[0])/Math.max(1,e.timeStamp-s.last[1]);s.last=[t.clientX,e.timeStamp];s.dx=Math.max(0,dx);move(s,s.dx)},{passive:false});
const end=e=>{const g=s;s=null;if(!g?.on)return;busy=true;
const go=e.type=='touchend'&&(g.speed>.35||g.dx>innerWidth*.4&&g.speed>-.15),ms=matchMedia('(prefers-reduced-motion:reduce)').matches?0:230;
[g.top,g.under].forEach(el=>el.style.transition=`transform ${ms}ms ${EASE},opacity ${ms}ms`);move(g,go?innerWidth:0);if(go)buzz(8);
setTimeout(()=>{if(g.chat){if(go)g.back.click();else g.top.classList.remove('lifted')}else{g.top.remove();if(!go)restore(g.before)}
[g.top,g.under].forEach(el=>el.style.transition=el.style.transform=el.style.opacity='');busy=false},ms)};
document.addEventListener('touchend',end);document.addEventListener('touchcancel',end)})();
