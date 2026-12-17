import {itinerary} from './itinerary.js';
import {maps,transit,accents,photoKey} from './routes.js';
import {photos} from './photos.js';
import {mapView,mapHTML,mountMap} from './live-map.js';

const $=s=>document.querySelector(s);
const kinds={travel:'Travel',food:'Food',see:'Things to do',shop:'Shopping'};
const e=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const enc=encodeURIComponent;
const mapURL=q=>'https://www.google.com/maps/search/?api=1&hl=en&query='+enc(q);
const findImages=q=>'https://www.google.com/search?tbm=isch&q='+enc(q);
const search=q=>'https://www.google.com/search?q='+enc(q);
const renderLink=(href,name,cl='')=>`<a ${cl?'class="'+cl+'"':''} href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(name)} <span aria-hidden="true">↗</span></a>`;
const filters=['all',...Object.keys(kinds)];
let filter='all';
let day=20;
let currentMapKey='';
let previousDay,previousFilter;
let additions=[];
let lastFeed='';
let acceptedFeeds=[[],[],[]];
const safeURL=value=>{
 try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password ? u.href : '';} catch {return '';}
};
function dayItems(d){
 const key='2026-12-'+d.day;
 return d.items.concat(additions.filter(x=>x.date===key&&typeof x.title==='string'&&x.title.trim()).map(x=>({
  name:x.title,at:typeof x.at==='string'?x.at:'Optional',type:Object.hasOwn(kinds,x.type)?x.type:'see',
  where:typeof x.where==='string'?x.where:'',note:typeof x.note==='string'?x.note:'',
  source:safeURL(x.url),point:x.point,plan:x.plan===true,isNew:true
 })));
}
async function refreshAdditions(){
 const feeds=await Promise.all(['food-additions.json','trip-suggestions.json','live-additions.json'].map(async file=>{
  try {const r=await fetch('./'+file,{cache:'no-cache'}); if(!r.ok) return null;const data=await r.json();return Array.isArray(data)?data.filter(x=>x&&typeof x==='object').slice(0,500):null;} catch{return null;}
 }));
 acceptedFeeds=feeds.map((x,i)=>x??acceptedFeeds[i]);
 const next=JSON.stringify(acceptedFeeds);
 if(next===lastFeed)return;
 lastFeed=next;additions=acceptedFeeds.flat();
 const opened=$('.geo-drawer[open]');
 if(opened)opened.addEventListener('close',render,{once:true});else render();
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
function ticket(t){
 const endpoint=(clock,zone,place)=>`<div class="ticket-end"><div><strong>${e(clock)}</strong>${zone?`<small>${e(zone)}</small>`:''}</div><span>${e(place)}</span></div>`;
 return `<div class="ticket"><div class="ticket-label">${e(t.mode)}</div><div class="ticket-endpoints">${endpoint(t.from,t.fromZone,t.fromPlace)}${t.to?`<span class="ticket-arrow" aria-hidden="true">→</span>${endpoint(t.to,t.toZone,t.toPlace)}`:''}</div>${t.detail?`<div class="ticket-detail">${e(t.detail)}</div>`:''}</div>`;
}
const photoLabels={'canal':'Ōtani River, Kinosaki Onsen','kiyamachi':'Kiyamachi Koji, Kinosaki Onsen','motoyu':'Motoyu hot-spring source','haruka':'HARUKA train at Kansai Airport Station','kounotori':'Kounotori limited express','kix':'Kansai Airport Terminal 1','kobe':'Meriken Park, Kobe','namba':'Osaka-Namba Station','changi':'Cactus Garden at Changi Terminal 1','kinosaki-station':'Kinosaki Onsen Station','yunosato':'Yunosato Street, Kinosaki Onsen','kannabe':'View from Mount Kannabe (not current snow conditions)','straw':'Kinosaki Straw Craft Museum','ropeway':'Kinosaki Onsen Ropeway','mandara':'Mandara-yu bathhouse','ichino':'Ichino-yu bathhouse'};
// Use only existing photos that actually show the scheduled place or vehicle.
function eventPhoto(x,i,d,guide){
 const supplied=guide.photo;
 const named=/^(?:Kiyamachi Street$|Willow Street|Stroll along Willow Street|Motoyu|Ropeway to Mount Daishi|Kinosaki Straw Craft Museum|Mandara-yu Onsen|Ichino-yu public bath|Explore Yunosato Street|Explore the Kannabe area)/i.test(x.name);
 const key=(named||(!x.isNew&&d.day===20&&i>0&&i<4))?photoKey(x,d.day,i):null;
 const photo=photos[key];
 const p=supplied?.src&&supplied.alt?supplied:photo?{src:photo.file,alt:photoLabels[key],credit:photo.author+' · '+photo.license,url:photo.source,licenseUrl:photo.licenseUrl}:null;
 if(!p)return '';
 const img=/^media\/[a-z0-9_.\/-]+$/i.test(p.src)&&!p.src.includes('..')?p.src:safeURL(p.src);
 if(!img)return '';
 const source=safeURL(p.url);
 const license=safeURL(p.licenseUrl);
 return `<figure class="event-photo guide-photo"><img src="${e(img)}" width="320" height="190" alt="${e(p.alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><figcaption>${/regional|not confirmed/i.test(p.alt)?`<span>${e(p.alt)}</span>`:''}${source?renderLink(source,p.credit||'Photo source'):e(p.credit||'')}${license?renderLink(license,'Licence'):''}</figcaption></figure>`;
}
const guideIcons={
 google:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.3 2.9-7.5Z"/><path fill="#34a853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.6A10 10 0 0 0 12 22Z"/><path fill="#fbbc05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3a10 10 0 0 0 0 9l3.4-2.6Z"/><path fill="#ea4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.8A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9 5.5l3.4 2.6C7.2 7.7 9.4 6 12 6Z"/></svg>',
 video:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="5" fill="#c72726"/><path fill="white" d="m10 8 6 4-6 4z"/></svg>',
 reviews:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2.5 2.9 5.8 6.4.9-4.7 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.7-4.5 6.4-.9z"/></svg>',
 photos:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><path d="m4 17 4-3 3 2 4-6 5 6" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>'
};
function guideLink(url,key,label,description=label){
 return `<a class="guide-link" href="${e(url)}" title="${e(description)}" target="_blank" rel="noopener noreferrer">${guideIcons[key]}${e(label)}</a>`;
}
function eventGuide(x,i,d,t){
 const data=globalThis.KANSAI_PLACE_GUIDE||{};
 const guide=!x.private&&Object.hasOwn(data,x.name)?data[x.name]||{}:{};
 const photo=x.private?'':eventPhoto(x,i,d,guide);
 const q=guide.googleQuery||x.imageQuery||[x.name,x.where||d.city,'Japan'].filter(Boolean).join(', ');
 const review=safeURL(guide.reviewUrl);
 const video=safeURL(guide.video?.url);
 const gallery=safeURL(guide.galleryUrl);
 const why=guide.description||x.note;
 const keepNote=guide.description&&x.note&&/halal|reservation|mirin|alcohol|sake|diet|book|closed|closure|confirm|cancel|opening|last entry|stairs|weather|snow|cash|verify|last train|check/i.test(x.note);
 const links=x.private?'':`<div class="guide-links" aria-label="Explore this stop">${guideLink(search(q),'google','Google')}${review?guideLink(review,'reviews','Reviews'):''}${gallery?guideLink(gallery,'photos','Venue photos'):!photo?guideLink(findImages(q),'photos','Photos'):''}${video?guideLink(video,'video',guide.video.label||'Watch on YouTube'):''}</div>`;
 return {photo,why,keepNote,links};
}

function event(x,i,d){
 const t=x.isNew?null:transit[d.day]?.[i];
 const coords=Array.isArray(x.point)&&x.point.length===2&&x.point.every(Number.isFinite)?x.point.join(','):'';
 const url=x.where&&!x.where.includes('→')&&!x.private?mapURL(coords||x.where+(d.day===21?', Kinosaki Onsen, Japan':'')):null;
 const {photo,why,keepNote,links}=eventGuide(x,i,d,t);
 const time=t?(t.to?`${t.from} ${t.fromZone||''} → ${t.to} ${t.toZone||''}`:`${t.from} ${t.fromZone||''}`).trim():`${x.at||'Flexible'}${/\d/.test(x.at||'')?' JST':''}`;
 return `<li class="event ${t?'transport':''} ${x.isNew?'new-event':''}" id="${cardID(i)}" tabindex="-1">
 <details class="timeline-entry" data-event="${i}"><summary><span class="clock">${e(time)}</span><span class="timeline-name"><strong>${e(x.name)}</strong><small>${kinds[x.type]}${x.isNew?' · New':''}</small></span><span class="timeline-caret" aria-hidden="true">⌄</span></summary>
 <div class="timeline-detail ${photo?'has-photo':''}"><div>${t?ticket(t):''}${why?`<p>${e(why)}</p>`:''}${keepNote?`<p class="guide-caveat">${e(x.note)}</p>`:''}
 ${url?renderLink(url,x.where,'pin'):''}
 ${x.source?renderLink(x.source,x.isNew?'Place details':'Official status','pin official'):''}${links}</div>${photo}</div></details></li>`;
}
const startStay=d=>d.day===20?'':d.day<=23?'Nishimuraya Hotel Shogetsutei':d.day<=26?'ORIENTAL HOTEL':'W Osaka';
const revealDay=()=>$(window.matchMedia('(max-width: 700px)').matches?'#days':'#itinerary').scrollIntoView({block:'start',behavior:'instant'});
function showEntry(i){
 if(!Number.isInteger(i))return;
 const id=cardID(i);
 if(!document.getElementById(id)){filter='all';render();}
 const target=document.getElementById(id),pocket=$('.timeline-scroll');
 if(!target||!pocket)return;
 const panel=target.querySelector('details');if(panel)panel.open=true;
 const top=pocket.scrollTop+target.getBoundingClientRect().top-pocket.getBoundingClientRect().top-4;
 pocket.scrollTo({top,behavior:'instant'});
 target.focus({preventScroll:true});
}

function render(){
 const d=pickDay(); day=d.day;
 const j=itinerary.indexOf(d);
 const m=maps[d.day];
 const items=dayItems(d);
 const mapKey=day+'|'+JSON.stringify(items.filter(x=>x.isNew));
 const sameList=previousDay===day&&previousFilter===filter;
 const selectedEvent=previousDay===day?$('.geo-atlas')?.dataset.selectedEvent:null;
 const oldScroll=sameList?$('.timeline-scroll')?.scrollTop??0:0;
 const openIDs=sameList?Array.from(document.querySelectorAll('.timeline-entry[open]'),x=>x.closest('li')?.id):[];
 const oldFocus=sameList?document.activeElement?.closest('.timeline-entry')?.closest('li')?.id:null;
 const oldMap=mapKey===currentMapKey?$('.geo-atlas'):null;
 const clockOrder=(x,i)=>{
   const m=(x.at||'').match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?/i);
   if(d.day===22&&!x.plan)return 2000+i;
   if(!m)return i<d.items.length?-100+i:1500+i;
   let h=Number(m[1]); if(m[3])h=h%12+(m[3].toLowerCase()==='pm'?12:0);
   return h*60+Number(m[2]);
 };
 const plan=items.some(x=>x.plan);
 const things=items.map((x,i)=>({x,i})).filter(({x})=>filter==='all'||x.type===filter);
 if(plan)things.sort((a,b)=>clockOrder(a.x,a.i)-clockOrder(b.x,b.i));
 const jump=(x)=>x ? `<a href="#dec-${x.day}">${x.day<day?'←':'→'} ${x.day} Dec</a>`:'<span></span>';
 $('#days').innerHTML=itinerary.map(x=>`<a href="#dec-${x.day}" ${x.day===day?'aria-current="date"':''} aria-label="${x.weekday} ${x.day} December, ${e(x.city)}"><span>${e(x.weekday)}</span><b>${x.day}</b><small>Dec</small></a>`).join('');
 const stay=startStay(d);
 $('#dayView').innerHTML=`<div class="day-workspace">
 ${oldMap?'<div class="geo-slot"></div>':mapHTML(mapView(d,m,items,transit))}
 <section class="timeline-pocket" aria-labelledby="daily-plan-title">
  <header class="timeline-head"><div><h4 id="daily-plan-title">Day plan</h4><p>${e(d.weekday)} ${d.day} Dec · ${e(d.city)}</p></div>
  <select aria-label="Filter day plan" data-activity-filter>${filters.filter(k=>k==='all'||items.some(x=>x.type===k)).map(k=>`<option value="${k}" ${k===filter?'selected':''}>${kinds[k]||'All stops'}</option>`).join('')}</select></header>
  <div class="timeline-scroll" tabindex="0" role="region" aria-label="Scrollable day plan for December ${d.day}">
   ${stay&&filter==='all'?`<p class="timeline-start">Start at the hotel <span>${e(stay)}</span></p>`:''}
   ${things.length?`<ol class="events">${things.map(({x,i})=>event(x,i,d)).join('')}</ol>`:'<p class="empty">Nothing scheduled for this filter.</p>'}
   <p class="timeline-footnote">${plan?'Yellow entries are suggested. ':''}JST = Japan time. SGT = Singapore time. Check transport tickets for changes.</p>
  </div>
 </section></div>
 ${banner(d,m)}
 <div class="bottom">${jump(itinerary[j-1])}${jump(itinerary[j+1])}</div>`;
 if(oldMap)$('.geo-slot').replaceWith(oldMap);
 else {
  const atlas=$('.geo-atlas');
  mountMap(atlas,mapView(d,m,items,transit),()=>itinerary.map(x=>mapView(x,maps[x.day],dayItems(x),transit)));
  if(selectedEvent!=null)atlas.dispatchEvent(new CustomEvent('trip:select-entry',{detail:Number(selectedEvent)}));
 }
 for(const id of openIDs){const details=document.getElementById(id)?.querySelector('details');if(details)details.open=true;}
 $('.timeline-scroll').scrollTop=oldScroll;
 if(oldFocus)document.getElementById(oldFocus)?.querySelector('summary')?.focus({preventScroll:true});
 previousDay=day;previousFilter=filter;currentMapKey=mapKey;
}
$('#dayView').addEventListener('click',event=>{
 const btn=event.target.closest('button[data-jump]');
 if(btn)showEntry(Number(btn.dataset.jump));
 const summary=event.target.closest('.timeline-entry > summary');
 if(summary&&!summary.parentElement.open){
  const idx=Number(summary.parentElement.dataset.event);
  $('.geo-atlas')?.dispatchEvent(new CustomEvent('trip:select-entry',{detail:idx}));
 }
});
$('#dayView').addEventListener('error',event=>{
 const img=event.target;
 if(!img.matches?.('.guide-photo img'))return;
 const detail=img.closest('.timeline-detail');
 const links=detail?.querySelector('.guide-links');
 const google=links?.querySelector('.guide-link');
 if(google){
  const q=new URL(google.href).searchParams.get('q');
  if(q)links.insertAdjacentHTML('beforeend',guideLink(findImages(q),'photos','Photos'));
 }
 detail?.classList.remove('has-photo');
 img.closest('.guide-photo')?.remove();
},true);
$('#dayView').addEventListener('trip:show-entry',event=>showEntry(event.detail));
$('#dayView').addEventListener('change',event=>{
 const select=event.target.closest('select[data-activity-filter]');
 if(!select)return;
 filter=select.value;render();$('[data-activity-filter]')?.focus({preventScroll:true});
});
window.addEventListener('hashchange',()=>{const next=pickDay();if(next.day!==day){filter='all';render();}if(/^#dec-\d+$/.test(location.hash))revealDay();});
render();
if(/^#dec-\d+$/.test(location.hash))requestAnimationFrame(revealDay);

refreshAdditions();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAdditions();});
setInterval(()=>{if(!document.hidden)refreshAdditions();},60000);
