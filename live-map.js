import {geoStops,geoLegs,geoMeta,geoSources} from './geo-data.js';
import {weatherMarkup,weatherPanelMarkup,mountWeather} from './weather.js';

const css='./map.css';
if(!document.querySelector('link[href="'+css+'"]')) {
 const l=document.createElement('link');l.rel='stylesheet';l.href=css;document.head.append(l);
}

const esc=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const enc=encodeURIComponent;
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
const place=(name,pt)=>'https://www.google.com/maps/search/?api=1&hl=en&query='+enc(valid(pt)?pt.join(','):name);
const route=(from,to,mode,waypoints=[])=>'https://www.google.com/maps/dir/?api=1&hl=en&origin='+enc(from)+'&destination='+enc(to)+'&travelmode='+mode+(waypoints.length?'&waypoints='+enc(waypoints.join('|')):'');
const ext=(href,html)=>`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${html} <span aria-hidden="true">↗</span></a>`;
const pin=i=>i+1;
const center={20:[35.625,134.811],21:[35.625,134.811],22:[35.59,134.74],23:[34.694,135.195],24:[34.694,135.195],25:[34.694,135.195],26:[34.668,135.501],27:[34.668,135.501],28:[34.435,135.244]};
let leaflet, instance, viewKey, markers=new Map(), allBounds, localBounds, stylingObserver, weather, mapLayer='street';
const byKey=k=>Object.hasOwn(geoStops,k)&&valid(geoStops[k])?geoStops[k]:null;
const lookup=(x)=>[x.query,x.where,x.label].map(byKey).find(Boolean)||null;
const modeFor=m=>/walk|foot|pedestrian/i.test(m||'')?'walking':/rail|train|transit|bus/i.test(m||'')?'transit':'driving';
const formatDistance=m=>m<1000 ? '≈ '+Math.round(m)+' m' : '≈ '+(m/1000).toFixed(1)+' km';
const clock=t=> t ? [t.from&&`${t.from} ${t.fromZone||''}`.trim(),t.to&&`${t.to} ${t.toZone||''}`.trim()].filter(Boolean).join(' → ') : '';
const timing=(x,d,transits)=>x.note||clock(transits[d.day]?.[x.event])||(d.items[x.event]?.at?d.items[x.event].at+( /\d/.test(d.items[x.event].at)?' JST':''):'Flexible');

function addContextStops(stops,dayItems){
 const pack=[...stops];
 for(const [event,x] of dayItems.entries()){
  const query=x.where||x.name;
  if(x.private||pack.some(p=>p.event===event||p.query===query))continue;
  const point=valid(x.point)?x.point:lookup({where:x.where,label:x.name});
  if(!point&&!x.isNew)continue;
  pack.push({label:x.name,query,where:x.where,note:x.at||'Flexible',event,isNew:x.isNew,point});
 }
 return pack;
}
export function mapView(d,m,items,transits){
 const stops=addContextStops(m.stops,items);
 return {
  day:d.day, dayData:d, items, caption:m.caption, fallback:center[d.day], routePlan:m.alternative?null:m.links,
  stops:stops.map((x,i)=>{
   const a=items[x.event]||{};
   const locKey=[x.query,x.where,x.label].find(k=>byKey(k));
   const area=geoMeta[locKey]?.area===true;
   const source=geoSources[locKey]||(x.point&&a.source)||null;
   return {...x,point:x.point||lookup(x),i,label:x.label,area,source,at:timing(x,d,transits),
    trip:!a.private?clock(transits[d.day]?.[x.event]):'',detail:!a.private?a.note||'':''};
  }),
  legs:(geoLegs[d.day]||[]).filter(x=>x&&typeof x.from==='string'&&typeof x.to==='string')
 };
}
export function mapHTML(v){
 const mainLink=v.stops.find(s=>s.point&&s.point[1]>120)||v.stops[0];
 const townTransfer={22:['Kinosaki Onsen Station','Izushi Bus Center, Toyooka','transit'],24:['Kobe Municipal Subway Sannomiya Station','Arima Onsen Station','transit']};
 const directionsLink=townTransfer[v.day]?route(...townTransfer[v.day]):v.routePlan&&v.routePlan[2]!=='driving'&&!(v.routePlan[2]==='transit'&&v.routePlan[3].length)?route(...v.routePlan):'';
 const legHTML=v.legs.map(l=>{
  const label=q=>v.stops.find(s=>s.query===q)?.label||q;
  const mode=modeFor(l.mode);
  const end=q=>mode==='transit'?q:(byKey(q)?.join(',')||q);
  return `<li><div><strong>${esc(label(l.from))} → ${esc(label(l.to))}</strong><small>${esc(l.label||l.mode||'Route')}${Number.isFinite(l.distanceM)?' · '+formatDistance(l.distanceM):''}${l.distanceKind?' · '+esc(l.distanceKind):''}</small></div>${/^flight$/i.test(l.mode||'')?(l.source&&/^https:\/\//.test(l.source)?ext(l.source,'Source'):''):ext(route(end(l.from),end(l.to),mode),'Directions')}</li>`;
 }).join('');
 return `<section class="atlas geo-atlas" aria-labelledby="map-title">
   <div class="atlas-head"><div><p>Daily map · English</p><h4 id="map-title">${esc(v.caption)}</h4></div><button class="geo-menu-button" type="button" data-geo-menu aria-haspopup="dialog" aria-controls="map-menu"><span aria-hidden="true">☰</span> Map menu</button></div>
   <div class="geo-map-wrap"><div class="geo-canvas" role="region" aria-label="Interactive map for December ${v.day}"><div class="geo-fallback">Loading the street map… <br>Open the map menu for places and directions.</div></div></div>
   <dialog class="geo-drawer" id="map-menu" aria-labelledby="map-menu-title">
   <header><h4 id="map-menu-title">Map menu</h4><button type="button" data-geo-close aria-label="Close map menu">×</button></header>
   <nav class="geo-drawer-nav" aria-label="Map menu sections"><button type="button" data-geo-tab="places" aria-pressed="true">Places</button><button type="button" data-geo-tab="weather" aria-pressed="false">Weather</button><button type="button" data-geo-tab="views" aria-pressed="false">Map views</button></nav>
   <section data-geo-panel="views" hidden><div class="geo-actions"><div class="geo-layer" role="group" aria-label="Map view"><button type="button" data-geo-layer="street" aria-pressed="${mapLayer==='street'}">Street</button><button type="button" data-geo-layer="satellite" aria-pressed="${mapLayer==='satellite'}">Satellite</button></div><button type="button" data-geo-fit>See all pins</button><button type="button" data-geo-export>Export pins for My Maps</button>${directionsLink?ext(directionsLink,'Open day route in Google Maps'):mainLink?ext(place(mainLink.query,mainLink.point),'Open in Google Maps'):''}</div></section>
   <section data-geo-panel="weather" hidden>${weatherMarkup(v.dayData)}${weatherPanelMarkup(v.dayData)}</section>
   <section data-geo-panel="places"><div class="geo-selected" aria-live="polite"><p>Tap a pin or stop to see its time, notes and directions.</p></div>
   <div class="geo-lists"><ol class="geo-stops" aria-label="Stops">${v.stops.map(s=>`<li><button type="button" class="geo-stop ${s.isNew?'geo-new':''}" data-geo-stop="${s.i}" aria-pressed="false"><span>${pin(s.i)}</span><strong>${esc(s.label)}</strong><small>${esc(s.at)}${s.area?' · area reference':!s.point?' · place link':''}</small></button></li>`).join('')}</ol>
   ${legHTML?`<div class="geo-legs"><h5>Between stops</h5><ul>${legHTML}</ul><small>Walking and driving distances are routed estimates. Rail and flight distances are labeled separately.</small></div>`:''}</div></section>
   </dialog>
 </section>`;
}
function loadLeaflet(){
 if(globalThis.L)return Promise.resolve(globalThis.L);
 if(!leaflet)leaflet=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='./vendor/leaflet/leaflet.css';css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';css.crossOrigin='anonymous';
  const script=document.createElement('script');script.src='./vendor/leaflet/leaflet.js';script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';script.crossOrigin='anonymous';
  script.onload=()=>globalThis.L?resolve(globalThis.L):reject(Error('Map library unavailable'));
  script.onerror=()=>reject(Error('Map library unavailable'));document.head.append(css,script);
 }).catch(err=>{leaflet=undefined;throw err;});
 return leaflet;
}
function fit(bounds,maxZoom=16){
 if(instance&&bounds?.isValid())instance.fitBounds(bounds,{padding:[24,30],maxZoom,animate:false});
}
function showStop(root,v,i,pan){
 const s=v.stops[i];if(!s)return;
 root.dispatchEvent(new CustomEvent('trip:map-stop',{detail:s}));
 root.querySelectorAll('[data-geo-stop]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.geoStop)===i)));
 const pane=root.querySelector('.geo-selected');
 pane.innerHTML=`<div><span class="geo-number">${pin(i)}</span><strong>${esc(s.label)}</strong><small>${esc(s.at)}${s.trip&&s.trip!==s.at?' · '+esc(s.trip):''}${s.area?' · Area reference, not a venue':''}</small></div>
  ${s.detail?`<p>${esc(s.detail)}</p>`:''}
  <div>${ext(place(s.query,s.point),s.point?'Place in Google Maps':'Search place in Google Maps')}
  ${s.source?.startsWith('https://')?ext(s.source,'Pin source'):''}
  ${Number.isInteger(s.event)?`<button class="txtbtn" data-jump="${s.event}" type="button">Itinerary details ↓</button>`:''}</div>`;
 const p=markers.get(i);
 for(const index of markers.keys())markers.get(index)?.getElement()?.classList.toggle('geo-pin-active',index===i);
 if(p&&instance&&pan){
  if(!instance.getBounds().pad(-.12).contains(s.point))instance.setView(s.point,Math.max(instance.getZoom(),14),{animate:false});
  p.openPopup();
 }
}
export function mountMap(root,v,allViews){
 if(!root)return;
 viewKey=root;
 instance?.remove();instance=null;markers=new Map();stylingObserver?.disconnect();
 const canvas=root.querySelector('.geo-canvas');
 const drawer=root.querySelector('.geo-drawer');
 const menu=root.querySelector('[data-geo-menu]');
 const selectTab=tab=>{
  root.querySelectorAll('[data-geo-panel]').forEach(p=>p.hidden=p.dataset.geoPanel!==tab);
  root.querySelectorAll('[data-geo-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.geoTab===tab)));
  if(tab==='weather'&&root.querySelector('[data-wx-panel]')?.hidden)root.querySelector('[data-wx-toggle]')?.click();
 };
 const closeDrawer=()=>{if(drawer?.open)drawer.close();};
 drawer?.addEventListener('close',()=>menu?.focus({preventScroll:true}));
 drawer?.addEventListener('click',ev=>{if(ev.target===drawer)closeDrawer();});
 let selectLayer,ready=false,pending;
 function selectEntry(index){
  if(!Number.isInteger(index))return;
  const entry=v.items[index];
  if(!entry)return;
  root.dataset.selectedEvent=String(index);
  if(!ready){pending=index;return;}
  const identity=(name='')=>name.trim().toLowerCase();
  const exact=v.stops.filter(s=>s.point&&s.event===index);
  const byWhere=entry.where&&!entry.private?v.stops.filter(s=>s.point&&[s.query,s.where].some(name=>name&&identity(name)===identity(entry.where))):[];
  const s=exact.find(p=>p.point[1]>120)||exact[0]||byWhere[0];
  if(s){root.dataset.selectedPin=String(s.i);showStop(root,v,s.i,true);return;}
  delete root.dataset.selectedPin;
  instance?.closePopup();
  for(const marker of markers.values())marker.getElement()?.classList.remove('geo-pin-active');
  root.querySelectorAll('[data-geo-stop]').forEach(b=>b.setAttribute('aria-pressed','false'));
 }
 root.addEventListener('trip:select-entry',event=>selectEntry(event.detail));
 weather?.destroy();
 weather=mountWeather(root,v.dayData);
 const localWeather=weather;
 root.addEventListener('trip:map-stop',ev=>localWeather?.select(ev.detail));
 root.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-geo-menu')){if(!drawer.open)drawer.showModal();return;}
  if(b.hasAttribute('data-geo-close')){closeDrawer();return;}
  if(b.hasAttribute('data-geo-tab')){selectTab(b.dataset.geoTab);return;}
  if(b.hasAttribute('data-geo-stop')){
   const idx=Number(b.dataset.geoStop);showStop(root,v,idx,true);
   if(v.stops[idx]?.point)closeDrawer();
  }
  if(b.hasAttribute('data-geo-layer')){
   mapLayer=b.dataset.geoLayer;
   root.querySelectorAll('[data-geo-layer]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.geoLayer===mapLayer)));
   selectLayer?.();
   closeDrawer();
  }
  if(b.hasAttribute('data-geo-fit')){fit(allBounds);closeDrawer();}
  if(b.hasAttribute('data-jump'))closeDrawer();
  if(b.hasAttribute('data-geo-export'))downloadKML(allViews());
 });
 loadLeaflet().then(L=>{
  if(viewKey!==root||!canvas.isConnected)return;
  const pts=v.stops.filter(s=>s.point);
  const regional=pts.filter(s=>s.point[1]>120);
  canvas.textContent='';
  instance=L.map(canvas,{scrollWheelZoom:false,attributionControl:true,minZoom:3});
  instance.setView(v.fallback,14);
  instance.attributionControl.setPrefix(false);
  const gsi='https://cyberjapandata.gsi.go.jp/xyz/';
  const credit='<a href="https://maps.gsi.go.jp/development/ichiran.html">Geospatial Information Authority of Japan</a>';
  const layers={
   street:L.tileLayer('https://tile.openstreetmap.jp/styles/osm-bright-en/{z}/{x}/{y}.png',{maxNativeZoom:18,maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://wiki.openstreetmap.org/wiki/Japan/OSMFJ_Tileserver">OSM Japan</a>'}),
   satellite:L.tileLayer(gsi+'seamlessphoto/{z}/{x}/{y}.jpg',{maxNativeZoom:18,maxZoom:19,attribution:credit+' · © <a href="https://www.openstreetmap.org/copyright">OSM</a> routing'})
  };
  let activeLayer;
  selectLayer=()=>{
   if(activeLayer)instance.removeLayer(activeLayer);
   canvas.classList.remove('no-tiles');
   activeLayer=layers[mapLayer];
   activeLayer.addTo(instance);
  };
  Object.values(layers).forEach(layer=>{
   layer.on('tileerror',()=>{if(layer===activeLayer&&!canvas.querySelector('.leaflet-tile-loaded'))canvas.classList.add('no-tiles');});
   layer.on('tileload',()=>{if(layer===activeLayer)canvas.classList.remove('no-tiles');});
  });
  selectLayer();
  L.control.scale({imperial:false}).addTo(instance);
  for(const leg of v.legs){
   if(Array.isArray(leg.geometry)&&leg.geometry.length>1&&leg.geometry.every(valid)){
    L.polyline(leg.geometry,{color:'#8d4835',weight:4,opacity:.82}).bindTooltip(esc(leg.mode||'Route')+(Number.isFinite(leg.distanceM)?' · '+formatDistance(leg.distanceM):'')).addTo(instance);
   }
  }
  for(const s of pts){
   const pop=`<div class="geo-popup"><strong>${esc(s.label)}</strong><small>${esc(s.at)}</small>${ext(place(s.query,s.point),'Google Maps')}${Number.isInteger(s.event)?`<button class="txtbtn" data-pin-jump="${s.event}" type="button">See in day plan ↓</button>`:''}</div>`;
   const icon=L.divIcon({className:'geo-pin'+(s.isNew?' geo-pin-new':''),html:`<span>${pin(s.i)}</span>`,iconSize:[27,27],iconAnchor:[13,13],popupAnchor:[0,-10]});
   const marker=L.marker(s.point,{icon,alt:s.label,title:s.label,keyboard:true,riseOnHover:true}).bindPopup(pop).on('click',()=>{delete root.dataset.selectedPin;delete root.dataset.selectedEvent;showStop(root,v,s.i,false);}).on('popupopen',event=>{
    const b=event.popup.getElement()?.querySelector('[data-pin-jump]');
    if(b)b.onclick=()=>root.dispatchEvent(new CustomEvent('trip:show-entry',{bubbles:true,detail:Number(root.dataset.selectedPin)===s.i?Number(root.dataset.selectedEvent):s.event}));
   }).addTo(instance);
   markers.set(s.i,marker);
  }
  allBounds=L.latLngBounds(pts.map(s=>s.point));
  localBounds=L.latLngBounds((regional.length?regional:pts).map(s=>s.point));
  fit(localBounds);
  ready=true;if(pending!=null)selectEntry(pending);
  stylingObserver=new ResizeObserver(()=>instance?.invalidateSize({pan:false}));
  stylingObserver.observe(canvas);
 }).catch(()=>{if(canvas.isConnected)canvas.innerHTML='<div class="geo-fallback">Street map unavailable. The stop list and Google Maps directions still work.</div>';});
}
function downloadKML(views){
 const xml=s=>esc(s).replace(/&#39;/g,'&apos;');
 const folders=views.map(v=>`<Folder><name>Dec ${v.day} · ${xml(v.caption)}</name>${v.stops.filter(s=>s.point).map(s=>`<Placemark><name>${xml(s.label)}</name><description>${xml(s.at+' '+s.detail)}</description><Point><coordinates>${s.point[1]},${s.point[0]},0</coordinates></Point></Placemark>`).join('')}</Folder>`).join('');
 const b=new Blob([`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Winter in Kansai</name>${folders}</Document></kml>`],{type:'application/vnd.google-earth.kml+xml'});
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='winter-in-kansai-pins.kml';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
