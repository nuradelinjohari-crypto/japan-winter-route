import {itinerary} from './itinerary.js';
import {maps,transit,accents,photoKey} from './routes.js';
import {photos} from './photos.js';
import {artFor} from './art.js';

const $=s=>document.querySelector(s);
const kinds={travel:'Travel',food:'Food',see:'Things to do',shop:'Shopping'};
const e=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const enc=encodeURIComponent;
const mapURL=q=>'https://www.google.com/maps/search/?api=1&query='+enc(q);
const findImages=q=>'https://www.google.com/search?tbm=isch&q='+enc(q);
const directions=([from,to,mode,waypoints])=>'https://www.google.com/maps/dir/?api=1&origin='+enc(from)+'&destination='+enc(to)+'&travelmode='+mode+(waypoints.length?'&waypoints='+enc(waypoints.join('|')):'');
const renderLink=(href,name,cl='')=>`<a ${cl?'class="'+cl+'"':''} href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(name)} <span aria-hidden="true">↗</span></a>`;
const filters=['all',...Object.keys(kinds)];
let filter='all';
let day=20;
let selectedStop=-1;
let additions=[];
let lastFeed='';
const safeURL=value=>{
 try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password ? u.href : '';} catch {return '';}
};
function dayItems(d){
 const key='2026-12-'+d.day;
 return d.items.concat(additions.filter(x=>x.date===key&&typeof x.title==='string'&&x.title.trim()).map(x=>({
  name:x.title,at:typeof x.at==='string'?x.at:'Optional',type:Object.hasOwn(kinds,x.type)?x.type:'see',
  where:typeof x.where==='string'?x.where:'',note:typeof x.note==='string'?x.note:'',
  source:safeURL(x.url),isNew:true
 })));
}
async function refreshAdditions(){
 const feeds=await Promise.all(['food-additions.json','live-additions.json'].map(async file=>{
  try {const r=await fetch('./'+file,{cache:'no-cache'}); if(!r.ok) return null;const data=await r.json();return Array.isArray(data)?data.filter(x=>x&&typeof x==='object').slice(0,500):null;} catch{return null;}
 }));
 if(feeds.some(x=>x===null)) return;
 const next=JSON.stringify(feeds);
 if(next===lastFeed)return;
 lastFeed=next;additions=feeds.flat();render();
}

const cardID=i=>'activity-'+i;
const pickDay=()=>itinerary.find(x=>x.day===Number(location.hash.match(/^#dec-(\d{2})$/)?.[1]))||itinerary[0];

function banner(d,m){
 const p=photos[accents[d.day]];
 return `<header class="day-head">
 <div class="day-stamp" aria-hidden="true">${e(m.kanji)}</div>
 <div><p class="day-meta">${e(d.weekday)} ${d.day} Dec · ${e(d.city)}</p><h3>${e(d.title)}</h3><p class="summary">${e(d.summary)}</p></div>
 ${p?`<figure class="day-photo"><img src="${e(p.file)}" alt="" loading="lazy" width="440" height="220"><figcaption>${renderLink(p.source,p.author+' · '+p.license)}</figcaption></figure>`:''}
 </header>`;
}
function atlas(d,m){
 const town=m.style==='town';
 const paths=town?'M0 156C104 134 157 154 228 182S352 212 438 176 544 136 616 151 701 160 760 141L760 194C680 208 636 181 589 184S503 185 448 213 307 242 210 223 79 185 0 199Z':'M0 0H760V105C658 122 634 177 538 160S426 124 367 146 255 199 170 170 59 144 0 169Z';
 const contours=town?'M0 100C102 27 246 44 311 106S437 105 538 59 667 58 760 94M0 122C95 54 224 63 299 128S438 137 554 88 685 94 760 119M0 252C101 236 187 230 277 269S479 272 576 241 693 242 760 223':'M-10 206Q75 197 173 232T358 219Q449 177 518 206T764 165M-10 228Q85 217 174 253T368 240Q444 195 522 227T764 187M-10 255Q73 242 169 271T327 277Q444 210 526 250T764 211';
 const points=m.stops.map(x=>x.x+','+x.y).join(' ');
 const svg=`<svg viewBox="0 0 760 304" preserveAspectRatio="none" role="img" aria-label="Schematic map of ${e(m.caption)}">
 <defs><pattern id="atlasgrid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0v22" fill="none" stroke="#566c62" opacity=".19"/></pattern></defs>
 <path d="M0 0h760v304H0z" fill="#e5e5d7"/><path d="${paths}" fill="#b7cbc7"/><path d="M0 0h760v304H0z" fill="url(#atlasgrid)"/><path d="${contours}" fill="none" stroke="#7d8e75" opacity=".5"/>
 <text class="water" x="${town?297:55}" y="${town?208:58}">${e(m.water)}</text>
 ${m.stops.length>1?`<polyline points="${points}" fill="none" stroke="#f9f5e4" stroke-width="9" stroke-linejoin="round"/><polyline points="${points}" fill="none" stroke="#9c4739" stroke-width="4" stroke-dasharray="${m.alternative?'3 9':'8 6'}" stroke-linecap="round" stroke-linejoin="round"/>`:''}
 </svg>`;
 const stopButtons=m.stops.map((p,i)=>`<button class="marker ${i===selectedStop?'active':''}" data-stop="${i}" style="--x:${p.x/7.6}%;--y:${p.y/3.04}%" type="button" aria-pressed="${i===selectedStop}" aria-label="${i+1}. ${e(p.label)}" title="${e(p.label)}">${i+1}</button>`).join('');
 const list=m.stops.map((p,i)=>`<li><button class="stop" data-stop="${i}" type="button" aria-pressed="${i===selectedStop}"><span>${i+1}</span><strong>${e(p.label)}</strong><small>${e(p.note)}</small></button></li>`).join('');
 const sel=m.stops[selectedStop];
 return `<section class="atlas" aria-labelledby="map-title"><div class="atlas-head"><div><p>旅の地図 · Daily route</p><h4 id="map-title">${e(m.caption)}</h4></div><span>Dec ${d.day}</span></div>
 <div class="map-drawing">${svg}${stopButtons}</div>
 <ol class="stoplist">${list}</ol>
 <div class="map-foot">
 <span>Schematic · not to scale ${d.day<=22?' · '+renderLink('https://kinosaki-spa.gr.jp/core/wp-content/uploads/2025/06/kinosaki_pamph_en_2025.pdf#page=22','Official walking map'):''}</span>
 ${sel?`<span>${renderLink(mapURL(sel.query),'Map: '+sel.label)}${Number.isInteger(sel.event)?` · <button class="txtbtn" data-jump="${sel.event}" type="button">Go to activity ↓</button>`:''}</span>`:m.links?renderLink(directions(m.links),'Open route in Google Maps'):renderLink(mapURL(m.stops[0].query),'Open area in Google Maps')}
 </div></section>`;
}
function ticket(t){
 const endpoint=(clock,zone,place)=>`<div class="ticket-end"><div><strong>${e(clock)}</strong>${zone?`<small>${e(zone)}</small>`:''}</div><span>${e(place)}</span></div>`;
 return `<div class="ticket"><div class="ticket-label">${e(t.mode)}</div><div class="ticket-endpoints">${endpoint(t.from,t.fromZone,t.fromPlace)}${t.to?`<span class="ticket-arrow" aria-hidden="true">→</span>${endpoint(t.to,t.toZone,t.toPlace)}`:''}</div>${t.detail?`<div class="ticket-detail">${e(t.detail)}</div>`:''}</div>`;
}
const photoLabels={'canal':'Ōtani River, Kinosaki Onsen','kiyamachi':'Kiyamachi Koji, Kinosaki Onsen','motoyu':'Motoyu hot-spring source','haruka':'HARUKA train at Kansai Airport Station','kounotori':'Kounotori limited express','kix':'Kansai Airport Terminal 1','kobe':'Meriken Park, Kobe','namba':'Osaka-Namba Station','changi':'Cactus Garden at Changi Terminal 1','kinosaki-station':'Kinosaki Onsen Station','yunosato':'Yunosato Street, Kinosaki Onsen','kannabe':'View from Mount Kannabe (not current snow conditions)','straw':'Kinosaki Straw Craft Museum','ropeway':'Kinosaki Onsen Ropeway','mandara':'Mandara-yu bathhouse','ichino':'Ichino-yu bathhouse'};
function imageTile(x,i,d,t){
 const k=photoKey(x,d.day,i);
 const p=photos[k];
 const q=x.imageQuery||x.where||x.name+', '+d.city+', Japan';
 const fix=!p&&x.type==='travel'&&t?.mode==='Flight'?'Flight':t?.mode;
 const src=p?.file||artFor(x.type,x.name,fix);
 const what=photoLabels[k]||x.name;
 const image=`<img src="${e(src)}" width="320" height="190" alt="${p?e(what):''}" loading="lazy" decoding="async">`;
 const credit=p?`<details><summary>Photo credit</summary>${e(what)} · ${renderLink(p.source,p.author)} · ${p.licenseUrl?renderLink(p.licenseUrl,p.license):e(p.license)} · displayed cropped</details>`:'<span>Illustration</span>';
 return `<figure class="event-photo">${image}<figcaption>${credit}${!x.private?renderLink(findImages(q),'See images'):'<span>Private details omitted</span>'}</figcaption></figure>`;
}

function event(x,i,d){
 const t=x.isNew?null:transit[d.day]?.[i];
 const url=x.where&&!x.where.includes('→')&&!x.private?mapURL(x.where+(d.city==='Kinosaki Onsen'?', Kinosaki Onsen, Japan':'')):null;
 return `<li class="event ${t?'transport':''} ${x.isNew?'new-event':''}" id="${cardID(i)}" tabindex="-1">
 ${imageTile(x,i,d,t)}<div class="event-copy"><div class="event-meta"><span class="kind ${e(x.type)}">${kinds[x.type]}</span>${x.isNew?'<span class="new-label">New addition</span>':''}${!t?`<span class="clock">${e(x.at||'Flexible')}${/\d/.test(x.at||'')?' JST':''}</span>`:''}</div>
 <h4>${e(x.name)}</h4>${t?ticket(t):''}${x.note?`<p>${e(x.note)}</p>`:''}
 ${url?renderLink(url,x.where,'pin'):''}
 ${x.source?renderLink(x.source,x.isNew?'Place details':'Official status','pin official'):''}
 </div></li>`;
}
function render(){
 const d=pickDay(); day=d.day;
 const j=itinerary.indexOf(d);
 const m=maps[d.day];
 const items=dayItems(d);
 const things=items.map((x,i)=>({x,i})).filter(({x})=>filter==='all'||x.type===filter);
 const jump=(x)=>x ? `<a href="#dec-${x.day}">${x.day<day?'←':'→'} ${x.day} Dec</a>`:'<span></span>';
 $('#days').innerHTML=itinerary.map(x=>`<a href="#dec-${x.day}" ${x.day===day?'aria-current="date"':''} aria-label="${x.weekday} ${x.day} December, ${e(x.city)}"><span>${e(x.weekday)}</span><b>${x.day}</b><small>Dec</small></a>`).join('');
 $('#dayView').innerHTML=`${atlas(d,m)}${banner(d,m)}
 <div class="schedule-head"><h4>The day’s stops</h4><p>JST: Japan · SGT: Singapore<br>Transport times come from the trip plan. Check tickets for changes.</p></div>

 ${items.some(x=>x.isNew)?`<p class="new-key"><span aria-hidden="true"></span><button class="txtbtn" type="button" data-jump="${d.items.length}">New stops ↓</button> · Optional additions</p>`:''}
 ${items.length?`<div class="controls" aria-label="Filter activities">${filters.filter(k=>k==='all'||items.some(x=>x.type===k)).map(k=>`<button type="button" data-filter="${k}" aria-pressed="${k===filter}">${kinds[k]||'All'}</button>`).join('')}</div>`:''}
 <div aria-live="polite">${things.length?`<ol class="events">${things.map(({x,i})=>event(x,i,d)).join('')}</ol>`:'<p class="empty">Nothing scheduled here in the source itinerary.</p>'}</div>
 <div class="bottom">${jump(itinerary[j-1])}${jump(itinerary[j+1])}</div>`;
}
$('#dayView').addEventListener('click',event=>{
 const btn=event.target.closest('button');
 if(!btn)return;
 if(btn.hasAttribute('data-filter')){
  filter=btn.dataset.filter;render();$('#dayView').querySelector(`[data-filter="${filter}"]`)?.focus({preventScroll:true});
 }
 if(btn.hasAttribute('data-stop')){
  selectedStop=Number(btn.dataset.stop);
  const where=btn.classList.contains('marker')?'marker':'stop';
  const previous=$('.atlas');
  previous.outerHTML=atlas(pickDay(),maps[day]);
  $('.'+where+'[data-stop="'+selectedStop+'"]')?.focus({preventScroll:true});
 }
 if(btn.hasAttribute('data-jump')){
  const id=cardID(Number(btn.dataset.jump));
  if(!document.getElementById(id)){filter='all';render();}
  const target=document.getElementById(id);target?.focus({preventScroll:true});target?.scrollIntoView({block:'center',behavior:'instant'});
 }
});
window.addEventListener('hashchange',()=>{const next=pickDay();if(next.day!==day){filter='all';selectedStop=-1;render();}if(/^#dec-\d+$/.test(location.hash))$('#itinerary').scrollIntoView({block:'start',behavior:'instant'});});
render();
if(/^#dec-\d+$/.test(location.hash))requestAnimationFrame(()=>$('#itinerary').scrollIntoView({block:'start'}));

refreshAdditions();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAdditions();});
setInterval(()=>{if(!document.hidden)refreshAdditions();},60000);
