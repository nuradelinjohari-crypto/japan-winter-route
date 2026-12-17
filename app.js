import { itinerary } from './itinerary.js';
const $ = (s) => document.querySelector(s);
const kinds={travel:'Travel',food:'Food',see:'Things to do',shop:'Shopping'};
const filters=['all',...Object.keys(kinds)];
const escape=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let filter='all';
function render(){
 const n=Number(location.hash.match(/^#dec-(\d{2})$/)?.[1]);
 const i=Math.max(0,itinerary.findIndex(d=>d.day===n));
 const d=itinerary[i];
 $('#days').innerHTML=itinerary.map(x=>`<a href="#dec-${x.day}" ${x.day===d.day?'aria-current="date"':''} aria-label="${x.weekday} ${x.day} December, ${escape(x.city)}"><span>${x.weekday}</span><b>${x.day}</b><small>Dec</small></a>`).join('');
 const things=d.items.filter(x=>filter==='all'||x.type===filter);
 const links=(x)=>x ? `<a href="#dec-${x.day}">${x.day<d.day?'←':'→'} ${x.day} Dec</a>`:'<span></span>';
 const list=things.map(x=>`<li class="event"><span class="clock">${escape(x.at||'Flexible')}</span><div><span class="kind ${x.type}">${kinds[x.type]}</span><h4>${escape(x.name)}</h4>${x.note?`<p>${escape(x.note)}</p>`:''}${x.where&&!x.where.includes('→')?`<a class="pin" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(x.where+', Japan')}" target="_blank" rel="noopener noreferrer">${escape(x.where)} ↗</a>`:''}</div></li>`).join('');
 $('#dayView').innerHTML=`<div class="day-inner"><div class="day-head"><p>${d.weekday} ${d.day} Dec / ${escape(d.tag)}</p><h3>${escape(d.title)}</h3><p class="summary">${escape(d.summary)}</p></div><div>${d.items.length?`<div class="controls" aria-label="Filter activities">${filters.filter(k=>k==='all'||d.items.some(x=>x.type===k)).map(k=>`<button type="button" data-filter="${k}" aria-pressed="${k===filter}">${kinds[k]||'All'}</button>`).join('')}</div>`:''}<div aria-live="polite">${list?`<ol class="events">${list}</ol>`:'<p class="empty">Nothing scheduled here in the source itinerary.</p>'}</div><div class="bottom">${links(itinerary[i-1])}${links(itinerary[i+1])}</div></div></div>`;
}
$('#dayView').addEventListener('click',event=>{const btn=event.target.closest('[data-filter]'); if(!btn)return; filter=btn.dataset.filter; render(); $('#dayView').querySelector(`[data-filter="${filter}"]`)?.focus({preventScroll:true});});
window.addEventListener('hashchange',()=>{filter='all';render();if(/^#dec-\d+$/.test(location.hash))$('#itinerary').scrollIntoView({block:'start',behavior:'instant'});});
render(); if(/^#dec-\d+$/.test(location.hash)) requestAnimationFrame(()=>$('#itinerary').scrollIntoView({block:'start'}));
