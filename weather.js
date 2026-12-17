const CITIES={
 'Kinosaki Onsen':[35.626,134.810],'Kobe':[34.690,135.195],'Osaka':[34.670,135.503],
 'Kansai Airport':[34.435,135.243],'Singapore':[1.364,103.991]
};
const CACHE_MS=10*60*1000, cache=new Map(), mounted=new WeakMap(), active=new Set();
const DAY=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const esc=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=(n,d=0)=>Number.isFinite(n)?n.toFixed(d):'—';
const degree=n=>Number.isFinite(n)?Math.round(n)+'°':'—';
const tripISO=d=>'2026-12-'+String(d?.day||20).padStart(2,'0');
const dateTitle=iso=>/^\d{4}-\d{2}-\d{2}$/.test(iso)?DAY.format(new Date(iso+'T12:00:00Z')):'';
const codeInfo=c=>{
 if(c===0)return ['Clear','sun'];
 if(c===1||c===2)return ['Partly cloudy','partial'];
 if(c===3)return ['Overcast','cloud'];
 if(c===45||c===48)return ['Fog','fog'];
 if([51,53,55,56,57].includes(c))return ['Drizzle','rain'];
 if([61,63,65,66,67,80,81,82].includes(c))return ['Rain','rain'];
 if([71,73,75,77,85,86].includes(c))return ['Snow','snow'];
 if([95,96,99].includes(c))return ['Thunderstorms','storm'];
 return ['Conditions unavailable','cloud'];
};
function icon(name){
 const forms={
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
 partial:'<path d="M3 9h2m6-6v2M5 5l1 1m8 1a4 4 0 0 0-7 3m12 9H6a3 3 0 0 1-1-6 5 5 0 0 1 9-2 4 4 0 1 1 5 8Z"/>',
 cloud:'<path d="M19 18H6a4 4 0 0 1-1-8 6 6 0 0 1 11-1 4.5 4.5 0 1 1 3 9Z"/>',
 rain:'<path d="M19 15H6a3.5 3.5 0 0 1-1-7 6 6 0 0 1 11-1 4 4 0 1 1 3 8ZM8 18l-2 3m7-3-2 3m7-3-2 3"/>',
 snow:'<path d="M19 14H6a3.5 3.5 0 0 1-1-7 6 6 0 0 1 11-1 4 4 0 1 1 3 8ZM8 17v4m-2-2h4m6-2v4m-2-2h4"/>',
 storm:'<path d="M19 14H6a3.5 3.5 0 0 1-1-7 6 6 0 0 1 11-1 4 4 0 1 1 3 8Zm-7 1-3 4h4l-2 3"/>',
 fog:'<path d="M4 9h16M6 13h14M3 17h13M9 21h11"/>'
 };
 return `<svg class="wx-symbol" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${forms[name]||forms.cloud}</svg>`;
}
export function weatherMarkup(day){
 return `<button class="weather-badge" type="button" data-wx-open aria-expanded="false" aria-controls="weather-${day.day}" aria-label="Open detailed local weather for ${esc(day.city)}">
  <span class="wx-badge-top"><span data-wx-city>${esc(day.city)}</span><time data-wx-clock>—</time></span>
  <span class="wx-badge-value"><span data-wx-icon>${icon('cloud')}</span><strong data-wx-temp>—</strong><small data-wx-condition>Loading</small></span>
  <span class="wx-badge-foot"><small data-wx-feels>Feels —</small><small data-wx-precip>Precip. —</small></span>
 </button>`;
}
export function weatherPanelMarkup(day){
 return `<section class="weather-panel" aria-label="Weather">
   <button class="weather-tab" type="button" data-wx-toggle aria-expanded="false" aria-controls="weather-${day.day}"><span>天気 <span aria-hidden="true">·</span> Weather</span><span aria-hidden="true" class="wx-arrow">↘</span></button>
   <div class="weather-body" id="weather-${day.day}" hidden data-wx-panel><p data-wx-status role="status">Loading model forecast…</p><div data-wx-forecast></div><p class="wx-credit">Weather model estimates · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>. Farther-out forecasts can change.</p></div>
 </section>`;
}
function locality(day,stop){
 let p=stop?.point||[stop?.lat,stop?.lon];
 const good=Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
 const city=good?(stop.label||day.city):day.city;
 if(!good)p=CITIES[day.city]||CITIES.Osaka;
 const sg=p[0]>1&&p[0]<2&&p[1]>103&&p[1]<104.5;
 return {city,p,tz:sg?'Asia/Singapore':'Asia/Tokyo',tzLabel:sg?'SGT':'JST'};
}
export function weatherURL(point,timezone){
 const q=new URLSearchParams({
  latitude:point[0].toFixed(3),longitude:point[1].toFixed(3),timezone,forecast_days:'16',
  current:'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,relative_humidity_2m',
  hourly:'temperature_2m,apparent_temperature,weather_code,precipitation_probability,precipitation',
  daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset'
 });
 return 'https://api.open-meteo.com/v1/forecast?'+q;
}
async function getWeather(place){
 const url=weatherURL(place.p,place.tz);
 const old=cache.get(url);
 if(old&&Date.now()-old.at<CACHE_MS)return old.result;
 const result=fetch(url,{signal:AbortSignal.timeout(8500),referrerPolicy:'no-referrer'}).then(async r=>{
  if(!r.ok)throw Error('Weather service unavailable');
  const x=await r.json();
  if(!x?.current||!Array.isArray(x?.hourly?.time)||!Array.isArray(x?.daily?.time))throw Error('Weather data unavailable');
  return x;
 }).catch(err=>{if(cache.get(url)?.result===result)cache.delete(url);throw err;});
 cache.set(url,{at:Date.now(),result});
 if(cache.size>60)cache.delete(cache.keys().next().value);
 return result;
}
function applyCSS(){
 if(document.querySelector('link[data-wx-css],link[href$="weather.css"]'))return;
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./weather.css',import.meta.url).href;
 link.dataset.wxCss='yes';document.head.append(link);
}
function dateISO(now,tz){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 return ['year','month','day'].map(k=>parts.find(x=>x.type===k)?.value).join('-');
}
function castClock(now,tz){
 return new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
}
function fcBody(x,day,place){
 const iso=tripISO(day), h=x.hourly, d=x.daily;
 const today=dateISO(new Date(),place.tz);
 const hasDay=d.time.includes(iso);
 const now=castClock(new Date(),place.tz).slice(0,2)+':00';
 const indexes=h.time.map((t,i)=>({t,i})).filter(({t})=>hasDay&&iso>today?t.startsWith(iso):t>=today+'T'+now).slice(0,hasDay&&iso>today?24:12);
 const cards=indexes.map(({t,i})=>{
  const [text,ico]=codeInfo(h.weather_code?.[i]);
  const chance=num(h.precipitation_probability?.[i]);
  return `<li><time>${esc(t.slice(11,16))}</time><span title="${esc(text)}">${icon(ico)}<span class="wx-sr">${esc(text)}</span></span><strong>${degree(h.temperature_2m?.[i])}</strong><small title="Precipitation chance">${chance==='—'?'—':chance+'%'}</small></li>`;
 }).join('');
 const times=d.time.map((s,i)=>({s,i})).filter(({s},i)=>i<8||hasDay&&s===iso||hasDay&&Date.parse(s)-Date.parse(iso)>=0&&Date.parse(s)-Date.parse(iso)<=2*86400000);
 const min=Math.min(...times.map(({i})=>d.temperature_2m_min?.[i]).filter(Number.isFinite));
 const max=Math.max(...times.map(({i})=>d.temperature_2m_max?.[i]).filter(Number.isFinite));
 const range=Number.isFinite(min)&&Number.isFinite(max)?Math.max(max-min,1):1;
 const daily=times.map(({s,i})=>{
  const [desc,ico]=codeInfo(d.weather_code?.[i]);
  const low=d.temperature_2m_min?.[i],high=d.temperature_2m_max?.[i],chance=num(d.precipitation_probability_max?.[i]);
  const lo=Number.isFinite(low)?100*(low-min)/range:0, hi=Number.isFinite(high)?100*(high-min)/range:0;
  return `<li class="${s===iso?'wx-trip-day':''}"><span class="wx-day-name">${s===today?'Today':esc(dateTitle(s))} ${s===iso?'<i>Trip day</i>':''}</span><span title="${esc(desc)}">${icon(ico)}<span class="wx-sr">${esc(desc)}</span></span><span class="wx-day-rain" aria-label="Precipitation chance ${chance==='—'?'unavailable':chance+' percent'}">${chance==='—'?'—':chance+'%'}</span><span class="wx-low">${degree(low)}</span><span class="wx-range" aria-hidden="true"><i style="--low:${lo}%;--width:${Math.max(0,hi-lo)}%"></i></span><strong>${degree(high)}</strong></li>`;
 }).join('');
 const cur=x.current, di=d.time.indexOf(iso), precip=num(d.precipitation_sum?.[di],1);
 const [desc,ico]=codeInfo(cur.weather_code);
 const tiles=[
  ['Feels like',degree(cur.apparent_temperature)],['Humidity',Number.isFinite(cur.relative_humidity_2m)?num(cur.relative_humidity_2m)+'%':'—'],
  ['Wind',Number.isFinite(cur.wind_speed_10m)?num(cur.wind_speed_10m)+' km/h':'—'],[hasDay?'Trip-day precipitation':'Recent precipitation',hasDay?(precip==='—'?'—':precip+' mm'):(Number.isFinite(cur.precipitation)?num(cur.precipitation,1)+' mm':'—')]
 ].map(([l,val])=>`<div><span>${l}</span><strong>${val}</strong></div>`).join('');
 const hourlyTitle=hasDay&&iso>today?'Hourly · '+dateTitle(iso):'Next 12 hours';
 return `<header class="wx-current"><div><p class="wx-kicker">Current model conditions · ${place.tzLabel}</p><h4>${esc(place.city)}</h4><p>${esc(desc)}${typeof cur.time==='string'?' · as of '+esc(cur.time.slice(11,16)):''}</p></div><div class="wx-big-temp">${icon(ico)} <strong>${degree(cur.temperature_2m)}</strong></div></header>
 <div class="wx-metrics">${tiles}</div>
 ${!hasDay?`<p class="wx-notice">${esc(dateTitle(iso))} ${iso<today?'has passed. Showing upcoming conditions instead.':'is outside the available forecast. Showing upcoming conditions instead.'}</p>`:''}
 <div class="wx-card"><h5>${esc(hourlyTitle)} <small>Local times · precipitation chance</small></h5><ol class="wx-hourly">${cards}</ol></div>
 <div class="wx-card"><h5>Daily forecast <small>Low / high · °C</small></h5><ol class="wx-daily">${daily}</ol></div>`;
}
export function mountWeather(host,day,stop){
 if(!host)return {select(){},destroy(){}};
 mounted.get(host)?.destroy();
 for(const el of active)if(!el.isConnected)mounted.get(el)?.destroy();
 applyCSS();
 const badge=host.querySelector('[data-wx-open]'), tab=host.querySelector('[data-wx-toggle]'), body=host.querySelector('[data-wx-panel]');
 const read=k=>host.querySelector('[data-wx-'+k+']');
 let place=locality(day,stop), dead=false, token=0, timer, refreshTimer, activeData=null;
 const set=(k,t)=>{const n=read(k);if(n)n.textContent=t;};
 const setIcon=s=>{const n=read('icon');if(n)n.innerHTML=icon(s);};
 const setStatus=t=>{const status=read('status');if(status){status.textContent=t;status.hidden=!t;}};
 const setLoading=()=>{set('city',place.city);set('temp','—');set('condition','Loading');set('feels','Feels —');set('precip','Precip. —');setIcon('cloud');setStatus('Loading model forecast…');const n=read('forecast');if(n)n.innerHTML='';};
 const tick=()=>set('clock',castClock(new Date(),place.tz)+' '+place.tzLabel);
 const go=async(withLoading=true)=>{
  if(dead)return;
  const nonce=++token;
  if(withLoading){activeData=null;setLoading();}tick();
  try {
   const data=await getWeather(place);
   if(dead||nonce!==token)return;
   activeData=data;
   const c=data.current,[text,ico]=codeInfo(c.weather_code);
   set('temp',Number.isFinite(c.temperature_2m)?degree(c.temperature_2m)+'C':'—');
   set('condition',text);setIcon(ico);
   set('feels','Feels '+degree(c.apparent_temperature));
   const mins=Math.round((c.interval||900)/60);
   set('precip',Number.isFinite(c.precipitation)?num(c.precipitation,1)+' mm · '+mins+'m':'Precip. —');
   read('precip')?.setAttribute('title','Model-estimated precipitation in the past '+mins+' minutes');
   setStatus('');
   if(body&&!body.hidden){const n=read('forecast');if(n)n.innerHTML=fcBody(data,day,place);}
  } catch{
   if(dead||nonce!==token)return;
   if(activeData){set('condition','Last update');setStatus('Live refresh unavailable. Showing the last forecast.');}
   else {set('condition','Unavailable');setStatus('Weather is temporarily unavailable. The local clock is still live.');}
  }
 };
 function reveal(open,scroll=false){
  if(!body)return;
  body.hidden=!open;
  tab?.setAttribute('aria-expanded',String(open));badge?.setAttribute('aria-expanded',String(open));
  if(open&&activeData){const n=read('forecast');if(n)n.innerHTML=fcBody(activeData,day,place);}
  if(open&&scroll){tab?.focus({preventScroll:true});tab?.scrollIntoView({block:'nearest'});}
 }
 const badgeClick=e=>{e.stopPropagation();reveal(true,true);};
 const tabClick=()=>reveal(!!body?.hidden);
 badge?.addEventListener('click',badgeClick);tab?.addEventListener('click',tabClick);
 const controller={
  select(next){const loc=locality(day,next);if(JSON.stringify(loc)===JSON.stringify(place))return;place=loc;go();},
  destroy(){dead=true;clearInterval(timer);clearInterval(refreshTimer);badge?.removeEventListener('click',badgeClick);tab?.removeEventListener('click',tabClick);active.delete(host);mounted.delete(host);}
 };
 mounted.set(host,controller);active.add(host);
 timer=setInterval(tick,15000);refreshTimer=setInterval(()=>{if(!document.hidden)go(false);},CACHE_MS);
 tick();go();return controller;
}
