"use strict";
const $=s=>document.querySelector(s);
const safe=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const icons={plan:"M4 5h16v16H4z M8 3v5m8-5v5M4 10h16m-12 5h2m4 0h2",map:"m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15",sun:"M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",ticket:"M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zm12 2v2m0 4v2",money:"M3 6h18v12H3zm9 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6",chev:"m9 5 7 7-7 7",back:"m15 5-7 7 7 7",pin:"M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0zM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0",fit:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",x:"m6 6 12 12M6 18 18 6",cloud:"M6 17a4 4 0 0 1-.7-8A6 6 0 0 1 17 10a3.5 3.5 0 1 1 .5 7z",rain:"M6 15a4 4 0 0 1-.7-8A6 6 0 0 1 17 8a3.5 3.5 0 1 1 .5 7zM9 18l-1 3m6-3-1 3m6-3-1 3",moon:"M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5z",route:"m2 19 7-11 5 7 3-4 5 8z",bed:"M3 20v-9m18 9v-9M3 17h18M5 11V5h14v6M3 13v-2h18v2",food:"M5 3v7m4-7v7m-2 1v10m-3-14v2a3 3 0 0 0 6 0V7m9-4c-4 2-5 5-5 9h5m0-9v18",town:"M3 21h18M5 21V10l7-6 7 6v11m-9 0v-6h4v6",waves:"M2 8q2-3 5 0t5 0 5 0 5 0M2 14q2-3 5 0t5 0 5 0 5 0M2 20q2-3 5 0t5 0 5 0 5 0",wind:"M2 8h13a2 2 0 1 0-2-2M2 12h17a2 2 0 1 1-2 2M3 17h8",drop:"M12 3C10 6 6 10 6 14a6 6 0 0 0 12 0c0-4-4-8-6-11z",plane:"m3 12 8 1 6-8 3 1-2 7 4 4-2 2-6-3-4 3-3-1 2-3-6-1z"};
const icon=n=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n]+'"/></svg>';
const types={vuelo:["Vuelo","plane","#385987"],gestion:["Gesti�n","ticket","#4a587c"],alojamiento:["Alojamiento","bed","#4948a3"],pueblo:["Pueblo","town","#90540b"],ruta:["Ruta","route","#196747"],piscina:["Piscina natural","waves","#0c7074"],playa:["Playa","waves","#0c7074"],mirador:["Mirador","route","#673f9a"],restaurante:["Restaurante","food","#a44041"],cafe:["Caf�","food","#845729"]};
const tabItems=[["plan","Itinerario","plan"],["map","Mapa","map"],["weather","Tiempo","sun"],["wallet","Reservas","ticket"],["expense","Gastos","money"]];
const TILE_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
const now=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat("sv-SE",{timeZone:"Atlantic/Canary",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute};};
const dateName=(date,opts)=>new Intl.DateTimeFormat("es-ES",{timeZone:"Atlantic/Canary",...opts}).format(new Date(date+"T12:00:00Z"));
const capitalize=s=>s[0].toUpperCase()+s.slice(1);
const eur=n=>new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"}).format(n/100);
const link=(label,href,kind="")=>'<a class="btn '+kind+'" href="'+safe(href)+'" '+(href.startsWith("tel:")?"":'target="_blank" rel="noopener noreferrer"')+'>'+safe(label)+'</a>';
const maps=s=>s.links?.gmaps||"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(s.lat+","+s.lng);
let data, day=0, view="plan", zone=0, showSuggestions=false, opener, toastTimer;
let selected="", map, markers, path, mapLevel=1, mapSequence=0, walletOpen=null;
let ledger, expenseEdit=null, weatherSequence=0;
const routeRequests=new Map();
const dialog=$("#detail");
function toast(message){const el=$("#toast");el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200);}
const current=()=>data.days[day];
const allStops=()=>[...current().stops,...current().suggestions.filter(s=>suggestionSet().has(s.id))].sort((a,b)=>a.time.localeCompare(b.time));
const suggestionSet=()=>new Set(read("tenerife-route-suggestions",[]));
let routeStops=()=>allStops().filter(s=>s.status==="plan"||suggestionSet().has(s.id));
const header=(title,sub="")=>'<header><h1>'+title+'</h1>'+(sub?'<p class="sub">'+sub+'</p>':"")+'</header>';
function display(next){view=next;renderTabs();map?.remove();map=null;mapSequence++;window.scrollTo(0,0);({plan:renderPlan,map:renderMap,weather:renderWeather,wallet:renderWallet,expense:renderExpenses}[view])();}
function renderTabs(){$("#tabs").innerHTML=tabItems.map(([id,label,glyph])=>'<button data-tab="'+id+'" '+(view===id?'aria-current="page"':'')+'>'+icon(glyph)+label+'</button>').join("");}
function sheet(title,body,cls=""){opener=dialog.open?opener:document.activeElement;dialog.className="sheet-modal "+(cls||"glass");$("#dialogBody").innerHTML='<div class="xhead"><h2>'+safe(title)+'</h2><button class="circle" data-close aria-label="Cerrar">'+icon("x")+'</button></div>'+body;if(!dialog.open)dialog.showModal();}
dialog.addEventListener("close",()=>{if(walletOpen){walletOpen=null;$("#walletStack")?.classList.remove("expanded");}opener?.focus();});
function detailsContent(s,{bare=false,inMap=false}={}){
 const d=s.details||{},type=types[s.type], practical={hours:"Horario",price:"Entrada",avgPricePerPerson:"Precio por persona",parking:"Aparcamiento",accessibility:"Accesibilidad",footwear:"Calzado",recommendedDuration:"Duraci�n",difficulty:"Dificultad",walkKm:"Distancia",bestTime:"Mejor hora",priceNote:"Precio"};
 const rows=Object.entries(practical).filter(([key])=>d[key]).map(([key,label])=>'<div><dt>'+label+'</dt><dd>'+safe(d[key])+'</dd></div>').join("");
 const photos=d.photos?.length?d.photos.map(p=>'<a href="'+safe(p.url)+'" target="_blank" rel="noopener noreferrer" title="'+safe(p.credit)+'"><img loading="lazy" src="'+safe(p.url)+'" alt="'+safe(s.name)+'"></a>').join(""):[type[0],...(d.traits||[]).slice(0,2)].map(label=>'<div>'+icon(type[1])+safe(label)+'</div>').join("");
 const list=(name,items)=>items?.length?'<h3 class="sectionLabel">'+name+'</h3><ul>'+items.map(x=>'<li>'+safe(x)+'</li>').join("")+'</ul>':"";
 return '<div style="--type:'+type[2]+'">'+(bare?"":'<div class="thumbs" aria-label="Im�genes e ilustraciones">'+photos+'</div>')+'<p class="sub">'+safe(d.summary)+'</p><div>'+((d.traits||[]).map(t=>'<span class="chip">'+safe(t)+'</span>').join(""))+'</div>'+(rows?'<h3 class="sectionLabel">Datos pr�cticos</h3><dl class="facts">'+rows+'</dl>':"")+list("Qu� hacer aqu�",d.todo)+list("Cerca",d.nearby?.map(x=>x.name+" � "+x.distance))+list("Consejos",d.tips)+'<div class="actions">'+(inMap?'<button class="btn primary" data-fit>Encuadrar ruta</button>':'<button class="btn primary" data-onmap="'+safe(s.id)+'">C�mo llegar</button>')+link("Google Maps",maps(s))+link("Apple Maps","https://maps.apple.com/?daddr="+encodeURIComponent(s.details?.address||s.lat+","+s.lng))+(s.web?link("Web",s.web):"")+(s.phone?link("Llamar","tel:"+s.phone):"")+(s.status==="sugerencia"?'<button class="btn" data-route-add="'+safe(s.id)+'">'+(suggestionSet().has(s.id)?"Quitar de la ruta":"A�adir a la ruta")+'</button>':"")+'</div>'+(d.sources?.length?'<div class="actions">'+d.sources.map(url=>link("Fuente",url,"link")).join("")+'</div>':"")+'</div>';
}
function renderPlan(animate=false){
 const t=now(),today=t.date===current().date;
 const next=t.date<current().date?current().stops[0]:today?current().stops.find(s=>s.time>=t.time):null;
 const rows=allStops().filter(s=>showSuggestions||s.status==="plan").map(s=>{
 const type=types[s.type],suggestion=s.status==="sugerencia";
 return '<details name="agenda" class="card entry '+(suggestion?"optional":"")+'" style="--type:'+type[2]+'"><summary><time>'+s.time+'</time><span><strong>'+safe(s.name)+'</strong><small>'+type[0]+'</small>'+(suggestion?'<span class="chip suggest">Sugerencia</span>':"")+'</span><span class="chev">'+icon("chev")+'</span></summary><div class="inside">'+detailsContent(s)+'</div></details>';
 }).join("");
 $("#app").innerHTML='<section class="page '+(next?"hasNext":"")+'">'+header("Itinerario","Tenerife con Dani")+'<div class="days" aria-label="D�as del viaje">'+data.days.map((d,i)=>'<button data-day="'+i+'" aria-pressed="'+(i===day)+'" aria-label="'+dateName(d.date,{weekday:"long",day:"numeric",month:"long"})+'">'+["D","L","M","X","J"][i]+' '+Number(d.date.slice(-2))+'</button>').join("")+'</div><label class="toggleRow">Mostrar sugerencias <input id="suggestions" type="checkbox" '+(showSuggestions?"checked":"")+'></label>'+(current().warnings||[]).map(v=>'<p class="warn">'+safe(v)+'</p>').join("")+'<div class="list group '+(animate?"slide":"")+'">'+rows+'</div></section>'+(next?'<button class="next glass" data-next="'+next.id+'"><strong>Siguiente � '+safe(next.name)+' � '+next.time+'</strong><small>'+safe(next.details?.summary)+'</small></button>':"");
 $("#suggestions").onchange=e=>{showSuggestions=e.target.checked;renderPlan();$("#suggestions").focus();};
 $("#app").querySelectorAll(".entry").forEach(el=>el.addEventListener("toggle",()=>{if(el.open)$("#app").querySelectorAll(".entry[open]").forEach(other=>{if(other!==el)other.open=false;});}));
}
function uniquePoints(stops){return stops.filter((s,i)=>i===0||s.lat!==stops[i-1].lat||s.lng!==stops[i-1].lng);}
function routeKey(){return "route-v2-"+current().date+"-"+routeStops().map(s=>s.id).join("-");}
async function requestRoute(){
 const key=routeKey();const cached=read(key,null);if(cached)return cached;if(routeRequests.has(key))return routeRequests.get(key);
 const points=uniquePoints(routeStops());if(points.length<2)return null;
 const coords=points.map(s=>s.lng+","+s.lat).join(";");
 const promise=(async()=>{try{const r=await fetch("https://router.project-osrm.org/route/v1/driving/"+coords+"?overview=full&geometries=geojson&steps=false",{signal:AbortSignal.timeout(8500)});if(!r.ok)throw Error();const v=(await r.json()).routes?.[0];if(!v?.geometry?.coordinates?.length)throw Error();const result={coordinates:v.geometry.coordinates.map(([lng,lat])=>[lat,lng]),legs:v.legs};save(key,result);return result;}catch{return null;}})();routeRequests.set(key,promise);return promise;
}
function showStop(id,fly=true){
 const s=allStops().find(x=>x.id===id);if(!s)return;selected=id;
 const index=allStops().indexOf(s),r=read(routeKey(),null),idx=uniquePoints(routeStops()).findIndex(x=>x.lat===s.lat&&x.lng===s.lng),leg=idx>0?r?.legs?.[idx-1]:null;
 const el=$("#mapSheet");el.dataset.level=mapLevel;el.innerHTML='<button data-level class="handle" aria-label="Cambiar altura de la ficha"></button><div class="stopHead"><div><p class="sub">'+s.time+' � '+types[s.type][0]+(s.status==="sugerencia"?" � Sugerencia":"")+'</p><h2>'+safe(s.name)+'</h2></div><div class="stopArrows"><button class="circle" data-stop="'+(allStops()[index-1]?.id||"")+'" aria-label="Parada anterior" '+(index===0?"disabled":"")+'>'+icon("back")+'</button><button class="circle" data-stop="'+(allStops()[index+1]?.id||"")+'" aria-label="Parada siguiente" '+(index===allStops().length-1?"disabled":"")+'>'+icon("chev")+'</button></div></div>'+(leg?'<p class="sub">'+(leg.distance/1000).toLocaleString("es-ES",{maximumFractionDigits:1})+' km � '+Math.round(leg.duration/60)+' min desde la parada anterior</p>':"")+detailsContent(s,{inMap:true});
 wireSwipe(el,".handle",delta=>{mapLevel=Math.max(0,Math.min(2,mapLevel+(delta<0?1:-1)));el.dataset.level=mapLevel;});
 if(map){drawMarkers();if(fly)map.flyTo([s.lat,s.lng],Math.max(map.getZoom(),12),{duration:.55});}
 else drawSchematic(r);
}
function wireSwipe(host,selector,action){
 let start=null;
 host.onpointerdown=e=>{if(e.target.closest(selector)){start=e.clientY;e.target.setPointerCapture?.(e.pointerId);}};
 host.onpointerup=e=>{if(start!==null&&Math.abs(e.clientY-start)>35)action(e.clientY-start);start=null;};
 host.onpointercancel=()=>{start=null;};
}
function drawMarkers(){
 markers.clearLayers();
 const collisions=new Map();
 const plans=current().stops;
 for(const s of allStops()){
  const key=s.lat+","+s.lng,offset=collisions.get(key)||0;collisions.set(key,offset+1);
  const number=plans.indexOf(s)+1;
  const marker=L.marker([s.lat,s.lng],{title:s.name,alt:s.name,zIndexOffset:selected===s.id?1000:0,icon:L.divIcon({className:"",iconSize:[34,34],iconAnchor:[17-offset*23,17+offset*9],html:'<span class="pin '+(selected===s.id?"selected ":"")+(s.status==="sugerencia"?"optional":"")+'">'+(number||icon(types[s.type][1]))+'</span>'})});
  marker.on("click",()=>showStop(s.id));marker.addTo(markers);
 }
}
function drawSchematic(result){
 const el=$("#mapCanvas");if(!el)return;
 const stops=allStops(), coords=result?.coordinates||uniquePoints(routeStops()).map(s=>[s.lat,s.lng]);
 const south=Math.min(...stops.map(s=>s.lat))-.045,north=Math.max(...stops.map(s=>s.lat))+.045,west=Math.min(...stops.map(s=>s.lng))-.055,east=Math.max(...stops.map(s=>s.lng))+.055;
 const project=([lat,lng])=>[25+(lng-west)/(east-west)*340,100+(north-lat)/(north-south)*230];
 const line=coords.map(p=>project(p).join(",")).join(" ");
 const seen=new Map();
 el.innerHTML='<svg viewBox="0 0 390 490" aria-label="Mapa esquem�tico de las paradas"><rect width="390" height="490" fill="#dbeaf2"/><path d="M-20 240 Q100 100 229 102 T420 34 L420 500H-20Z" fill="#eaf3e3"/><polyline points="'+line+'" fill="none" stroke="#007aff" stroke-width="4" '+(result?"":'stroke-dasharray="7 6"')+'/>'+stops.map(s=>{const [cx,cy]=project([s.lat,s.lng]);const key=cx+","+cy,offset=seen.get(key)||0;seen.set(key,offset+1);const active=s.id===selected;return '<g data-stop="'+s.id+'" tabindex="0" role="button" aria-label="'+safe(s.name)+'" transform="translate('+(cx+offset*23)+' '+(cy-offset*9)+')"><circle r="'+(active?17:13)+'" fill="'+(active?"#007aff":"white")+'" stroke="'+(s.status==="sugerencia"?"#a3651d":"#007aff")+'" '+(s.status==="sugerencia"?'stroke-dasharray="3 2"':"")+'/><text text-anchor="middle" y="4" font-size="12" font-weight="700" fill="'+(active?"white":"#0056b2")+'">'+(current().stops.indexOf(s)+1||"�")+'</text></g>';}).join("")+'</svg>';
}
function fit(){if(map){const pts=allStops().map(s=>[s.lat,s.lng]);map.fitBounds(pts,{paddingTopLeft:[38,95],paddingBottomRight:[38,245],maxZoom:13});}else drawSchematic(read(routeKey(),null));}
function renderMap(){
 const sequence=++mapSequence;const rkey=routeKey();
 $("#app").innerHTML='<section class="mapView" aria-label="Mapa"><div id="mapCanvas" class="mapCanvas"></div><div class="mapPill glass">'+capitalize(dateName(current().date,{weekday:"long",day:"numeric"}))+' � '+routeStops().length+' paradas</div><div class="mapTools"><button class="circle glass" data-locate aria-label="Mi ubicaci�n">'+icon("pin")+'</button><button class="circle glass" data-fit aria-label="Encuadrar ruta">'+icon("fit")+'</button></div><div class="mapNote" id="routeNote" role="status">Calculando ruta.</div><div class="attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">� OpenStreetMap contributors</a> � <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a></div><section id="mapSheet" class="stopSheet glass" aria-label="Detalle de la parada"></section></section>';
 if(window.L){
  map=L.map("mapCanvas",{zoomControl:false,attributionControl:false});
  L.tileLayer(TILE_URL,{maxZoom:19}).addTo(map);
  L.control.zoom({position:"topleft"}).addTo(map);markers=L.layerGroup().addTo(map);path=L.layerGroup().addTo(map);fit();
 }
 showStop(allStops().find(s=>s.id===selected)?.id||current().stops[0].id,false);
 const paint=result=>{if(view!=="map"||sequence!==mapSequence||rkey!==routeKey())return;$("#routeNote").textContent=result?"":"Ruta aproximada � OSRM no disponible";$("#routeNote").hidden=!!result;if(map){path.clearLayers();L.polyline(result?.coordinates||uniquePoints(routeStops()).map(s=>[s.lat,s.lng]),{color:"#007aff",weight:4,dashArray:result?null:"7 6"}).addTo(path);}else drawSchematic(result);if(result)showStop(selected,false);};
 const cached=read(rkey,null);if(cached)paint(cached);else{paint(null);$("#routeNote").textContent="Calculando ruta.";requestRoute().then(paint);}
}

const weatherFields={current:"temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,is_day",hourly:"temperature_2m,weather_code,precipitation_probability,uv_index,dew_point_2m,is_day",daily:"weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max"};
function wxType(code,night=false){
 if(code===0)return [night?"Noche despejada":"Despejado",night?"moon":"sun"];
 if(code<=3)return [code===3?"Cubierto":"Intervalos nubosos","cloud"];
 if(code<=48)return ["Niebla","cloud"];
 if(code>=95)return ["Tormenta","rain"];
 if(code>=71&&code<=77||code===85||code===86)return ["Nieve","cloud"];
 if(code>=80)return ["Chubascos","rain"];
 return [code<=57?"Llovizna":"Lluvia","rain"];
}
const deg=n=>Number.isFinite(n)?Math.round(n)+"�":"-";
const unit=(n,u)=>Number.isFinite(n)?Math.round(n)+" "+u:"-";
function renderWeather(force=false){
 const activeZone=data.zones[zone],cache=read("wx-v2-"+activeZone.id,null),sequence=++weatherSequence;
 $("#app").innerHTML='<section id="wxView" class="weatherView"><div class="page">'+header("Tiempo")+'<label aria-label="Zona"><select id="wxZone">'+data.zones.map((z,i)=>'<option value="'+i+'" '+(i===zone?"selected":"")+'>'+safe(z.name+" � "+z.ref)+'</option>').join("")+'</select></label><div id="wxBody" aria-live="polite"></div></div></section>';
 $("#wxZone").onchange=e=>{zone=Number(e.target.value);renderWeather();};
 function draw(record,status){
  if(view!=="weather"||sequence!==weatherSequence)return;
  const el=$("#wxBody");if(!record){el.innerHTML='<div class="weatherPanel">'+status+(status.includes("consultar")?'<div class="actions"><button class="btn" data-refresh>Reintentar</button></div>':"")+'</div>';return;}
  const {current:c,hourly:h,daily:d}=record.payload;
  const [condition,glyph]=wxType(c.weather_code,!c.is_day);
  $("#wxView").dataset.sky=!c.is_day?"night":glyph==="rain"?"rain":glyph==="sun"?"sun":"cloud";
  const stamp=c.time.slice(0,13)+":00",slot=Math.max(0,h.time.indexOf(stamp));
  const solar=d.sunrise.map(t=>[t,"Amanece","sun"]).concat(d.sunset.map(t=>[t,"Anochece","moon"]));
  const timeRange=h.time.slice(slot,slot+24),hours=timeRange.map((t,i)=>[t,i?"": "Ahora",wxType(h.weather_code[slot+i],h.is_day?.[slot+i]===0)[1],deg(h.temperature_2m[slot+i])]).concat(solar.filter(([t])=>t>c.time&&t<=timeRange.at(-1)).map(([t,l,g])=>[t,l,g,""])).sort((a,b)=>a[0].localeCompare(b[0]));
  const min=Math.min(...d.temperature_2m_min),max=Math.max(...d.temperature_2m_max),span=max-min||1;
  const metrics=[["Viento","wind",unit(c.wind_speed_10m,"km/h"),"Direcci�n "+unit(c.wind_direction_10m,"�")],["Humedad","drop",unit(c.relative_humidity_2m,"%"),"Punto de roc�o "+deg(h.dew_point_2m[slot])],["Lluvia","rain",unit(h.precipitation_probability[slot],"%"),"M�xima del d�a "+unit(d.precipitation_probability_max[0],"%")],["Sol","sun",d.sunset[0]?.slice(-5)||"-","Amanecer "+(d.sunrise[0]?.slice(-5)||"-")],["�ndice UV","sun",unit(h.uv_index[slot],""),"M�ximo del d�a "+unit(d.uv_index_max[0],"")],["Sensaci�n t�rmica","cloud",deg(c.apparent_temperature),"Temperatura "+deg(c.temperature_2m)]];
  el.innerHTML='<div class="weatherTop"><h2>'+safe(activeZone.ref)+'</h2><p class="degrees">'+deg(c.temperature_2m)+'</p><p>'+condition+'</p><p>M�x. '+deg(d.temperature_2m_max[0])+' � M�n. '+deg(d.temperature_2m_min[0])+'</p></div>'+(activeZone.id==="teide"?'<p class="weatherPanel">A unos 2.300 m hace m�s fr�o y viento que en la costa.</p>':"")+'<div class="weatherPanel"><h2>Por horas</h2><div class="wxscroll">'+hours.map(([t,l,g,v])=>'<div class="wxitem">'+(l||t.slice(-5))+icon(g)+(v||t.slice(-5))+'</div>').join("")+'</div></div><div class="weatherPanel"><h2>Pr�ximos d�as</h2><div class="wxscroll">'+d.time.map((t,i)=>'<div class="wxitem forecastDay">'+dateName(t,{weekday:"short",day:"numeric"})+icon(wxType(d.weather_code[i])[1])+deg(d.temperature_2m_min[i])+' / '+deg(d.temperature_2m_max[i])+'<div class="bar"><span style="left:'+((d.temperature_2m_min[i]-min)/span*100)+'%;width:'+((d.temperature_2m_max[i]-d.temperature_2m_min[i])/span*100)+'%"></span></div></div>').join("")+'</div></div><div class="metrics">'+metrics.map(([l,g,v,extra],i)=>'<button class="weatherPanel" data-metric="'+i+'">'+icon(g)+' '+l+'<strong>'+v+'</strong><small>'+extra+'</small></button>').join("")+'</div><p class="sub" style="margin-top:12px">'+(status?status+" � ":"")+'Actualizado '+new Date(record.checked).toLocaleString("es-ES",{timeZone:data.trip.timezone,dateStyle:"short",timeStyle:"short"})+' � <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></p><button class="btn" data-refresh>'+(status.includes("Sin conexi�n")?"Reintentar":"Actualizar")+'</button>';
  el.querySelectorAll("[data-metric]").forEach(b=>b.onclick=()=>{const [l,,v,extra]=metrics[Number(b.dataset.metric)];sheet(l,'<p><strong>'+v+'</strong></p><p>'+extra+'</p><p class="sub">'+safe(activeZone.ref)+' � '+safe(c.time.replace("T"," � "))+' � Hora canaria</p>');});
 }
 if(cache&&!force&&Date.now()-cache.checked<1800000){draw(cache,"");return;}
 draw(cache,"Consultando previsi�n.");
 const query=new URLSearchParams({latitude:activeZone.lat,longitude:activeZone.lng,timezone:data.trip.timezone,forecast_days:"10",...weatherFields});
 fetch("https://api.open-meteo.com/v1/forecast?"+query,{signal:AbortSignal.timeout(11000)}).then(async response=>{
  if(!response.ok)throw Error();const payload=await response.json();if(!payload.current||!payload.hourly?.time?.length||!payload.daily?.time?.length)throw Error();
  const record={payload,checked:Date.now()};save("wx-v2-"+activeZone.id,record);draw(record,"");
 }).catch(()=>draw(cache,cache?"Sin conexi�n � �ltima previsi�n guardada":"No se pudo consultar la previsi�n."));
}
const walletColors=["#205488","#354c80","#505471","#32736c","#7e4c69","#8d4636","#52604a"];
const fieldNames={airline:"Aerol�nea",title:"Reserva",date:"Fecha",depart:"Salida",arrive:"Llegada",passenger:"Pasajero",bags:"Equipaje",beAt:"Estar en el aeropuerto",pickup:"Recogida",dropoff:"Devoluci�n",deposit:"Dep�sito",address:"Direcci�n",checkin:"Entrada",checkout:"Salida",amount:"Importe",note:"Indicaciones"};
function renderWallet(){
 $("#app").innerHTML='<section class="page">'+header("Reservas","Toca una tarjeta para verla completa")+'<div class="wallet" id="walletStack" style="height:'+(185+(data.bookings.length-1)*56)+'px">'+data.bookings.map((b,i)=>'<button class="walletCard" style="--n:'+i+';background:'+walletColors[i]+'" data-booking="'+i+'"><span class="line"><strong>'+safe(b.title)+'</strong>'+icon(b.type==="vuelo"?"plane":b.type==="alojamiento"?"bed":b.type==="cena"?"food":"ticket")+'</span><span class="sub">'+safe(b.airline||(b.date?friendlyDate(b.date):null)||fieldNames[b.type]||({coche:"Alquiler de coche",alojamiento:"Alojamiento"}[b.type]))+'</span><span class="flightRow">'+safe(b.depart?b.depart+"  "+b.arrive:b.checkin||b.date||b.pickup)+'</span></button>').join("")+'</div></section>';
}
function booking(i){
 const b=data.bookings[i],source=$('[data-booking="'+i+'"]'),bounds=source?.getBoundingClientRect();
 const stop=data.days.flatMap(d=>d.stops).find(s=>s.id===b.id);
 const rows=Object.entries(fieldNames).filter(([k])=>k!=="title"&&b[k]!=null).map(([k,label])=>'<div><dt>'+label+'</dt><dd>'+safe(k==="amount"?eur(Math.round(b[k]*100))+(b.type==='vuelo'?' ida y vuelta':''):friendlyDate(b[k]))+'</dd></div>').join("");
 sheet(b.title,'<div class="bookingHero" style="background:'+walletColors[i]+'"><p>'+safe(b.airline||b.note||b.date||"Reserva del viaje")+'</p><p class="flightRow">'+safe(b.depart?b.depart+"  "+b.arrive:b.title)+'</p></div><dl class="facts">'+rows+'</dl><div class="actions">'+(stop?link("C�mo llegar",maps(stop),"primary"):"")+'</div>',"walletFull");
 walletOpen=b.id;$("#walletStack").classList.add("expanded");
 const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches,hero=$(".bookingHero");
 if(bounds&&!reduce){const end=hero.getBoundingClientRect();hero.animate([{transformOrigin:"top left",transform:"translate("+(bounds.left-end.left)+"px,"+(bounds.top-end.top)+"px) scale("+(bounds.width/end.width)+",.64)"},{transform:"none"}],{duration:420,easing:"cubic-bezier(.32,.72,0,1)"});}
 let start=null;
 hero.onpointerdown=e=>{start=e.clientY;hero.setPointerCapture?.(e.pointerId);};
 hero.onpointermove=e=>{if(start!==null&&!reduce)dialog.style.transform="translateY("+Math.max(0,e.clientY-start)+"px)";};
 hero.onpointerup=e=>{if(start!==null&&e.clientY-start>120)dialog.close();dialog.style.transform="";start=null;};
 hero.onpointercancel=()=>{dialog.style.transform="";start=null;};
}
function loadLedger(){
 const stored=read("gastos-v1",null);if(stored?.seeded&&Array.isArray(stored.expenses)&&Array.isArray(stored.settlements))return stored;
 const legacy=read("tfe2026:expenses5",null),legacySettlements=read("tfe2026:settlements5",[]);
 const initial=data.expenses.map(e=>{const amount=Math.round(e.amount*100);return {...e,amount,vic:Math.floor(amount*e.split/100),payer:e.paidBy};});
 const migrated=Array.isArray(legacy)?legacy.map(e=>({...e,category:e.category||"otro"})):[];
 const known={"diamond":"e1","cozy":"e2","car":"e3","flights":"e4"};
 const edited=migrated.map(e=>({...e,id:known[e.id]||e.id}));
 const state={seeded:true,expenses:[...initial.filter(e=>!edited.some(m=>m.id===e.id)),...edited],settlements:legacySettlements};
 save("gastos-v1",state);return state;
}
const totals=()=>{
 const total=ledger.expenses.reduce((a,e)=>a+e.amount,0),vicPaid=ledger.expenses.filter(e=>e.payer==="Vic").reduce((a,e)=>a+e.amount,0),vicDue=ledger.expenses.reduce((a,e)=>a+e.vic,0);
 return {total,vicPaid,vicDue,net:vicPaid-vicDue-ledger.settlements.reduce((a,e)=>a+e.amount,0)};
};
const persist=()=>{if(!save("gastos-v1",ledger))toast("El dispositivo no ha podido guardar los cambios.");renderExpenses();};
const expenseCats={alojamiento:["Alojamiento","bed"],transporte:["Transporte","ticket"],comida:["Comida","food"],otro:["Otros","money"]};
function renderExpenses(){
 const {total,vicPaid,vicDue,net}=totals();
 const rows=ledger.expenses.map(e=>'<article class="expenseRow" data-expense-row="'+safe(e.id)+'">'+icon(expenseCats[e.category]?.[1]||"money")+'<button class="itemBtn" data-expense-edit="'+safe(e.id)+'"><strong>'+safe(e.concept)+'</strong><small>'+safe(e.date)+' � </small><span class="chip">'+safe(e.payer)+'</span></button><span class="amount">'+eur(e.amount)+'</span><div class="actions"><button class="btn" data-expense-edit="'+safe(e.id)+'">Editar</button><button class="btn" data-expense-delete="'+safe(e.id)+'">Borrar</button></div></article>').join("");
 const settled=ledger.settlements.map(e=>'<div class="expenseRow">'+icon("money")+'<span><strong>Saldo liquidado</strong><br><small>'+safe(e.date)+' � '+(e.amount>0?"Dani  Vic":"Vic  Dani")+'</small></span><b>'+eur(Math.abs(e.amount))+'</b></div>').join("");
 $("#app").innerHTML='<section class="page">'+header("Gastos")+'<div class="expenseSummary"><p class="sub">Qui�n debe a qui�n</p><strong>'+(net>0?"Dani te debe "+eur(net):net<0?"Le debes "+eur(-net):"Est�is a mano")+'</strong><p>Total '+eur(total)+'</p><p class="sub">Parte de Vic '+eur(vicDue)+' � Parte de Dani '+eur(total-vicDue)+'</p><p class="sub">Pagado por Vic '+eur(vicPaid)+' � Dani '+eur(total-vicPaid)+'</p><div class="actions"><button class="btn primary" data-expense-new>A�adir gasto</button>'+(net?'<button class="btn" data-settle>Marcar como saldado</button>':"")+'</div></div><h2 class="sectionLabel">Movimientos</h2><div class="group">'+(rows||'<p class="loading">Todav�a no hay gastos.</p>')+settled+'</div></section>';
 $("#app").querySelectorAll("[data-expense-row]").forEach(row=>{let start=null;row.onpointerdown=e=>{start=e.clientX;};row.onpointerup=e=>{if(start!==null&&e.clientX-start<-65){expenseOptions(row.dataset.expenseRow);}start=null;};});
}
function expenseOptions(id){const e=ledger.expenses.find(x=>x.id===id);if(e)sheet(e.concept,'<div class="actions"><button class="btn primary" data-expense-edit="'+safe(id)+'">Editar</button><button class="btn" data-expense-delete="'+safe(id)+'">Borrar</button></div>');}
function amountInput(value){return /^\d+(?:[,.]\d{1,2})?$/.test(value.trim())?Math.round(Number(value.trim().replace(",","."))*100):NaN;}
const amountValue=cents=>cents==null?"":(cents/100).toFixed(2).replace(".",",");
function expenseForm(id){
 const expense=ledger.expenses.find(e=>e.id===id);expenseEdit=expense?.id||null;
 const half=!expense||Math.abs(expense.amount/2-expense.vic)<=.5;
 sheet(expense?"Editar gasto":"A�adir gasto",'<form class="form" id="expenseForm"><label>Importe (?)<input name="amount" inputmode="decimal" required value="'+amountValue(expense?.amount)+'"></label><label>Concepto<input name="concept" maxlength="120" required value="'+safe(expense?.concept)+'"></label><label>Categor�a<select name="category">'+Object.entries(expenseCats).map(([k,[label]])=>'<option value="'+k+'" '+((expense?.category||"otro")===k?"selected":"")+'>'+label+'</option>').join("")+'</select></label><label>Fecha<input type="date" name="date" required value="'+safe(expense?.date||now().date)+'"></label><div>�Qui�n lo ha pagado?<div class="segmented">'+data.people.map(x=>'<label><input type="radio" name="payer" value="'+x+'" '+((expense?.payer||"Vic")===x?"checked":"")+'><span>'+x+'</span></label>').join("")+'</div></div><label class="split">Dividir al 50 % <input name="half" type="checkbox" '+(half?"checked":"")+'></label><div class="duo" id="shareFields" '+(half?"hidden":"")+'><label>Parte de Vic (?)<input name="vic" inputmode="decimal" value="'+amountValue(expense?.vic)+'"></label><label>Parte de Dani (?)<input name="dani" inputmode="decimal" value="'+amountValue(expense?expense.amount-expense.vic:null)+'"></label></div><button class="btn primary" type="submit">Guardar</button><p class="sub" id="formError" role="alert"></p></form>');
 const form=$("#expenseForm");const f=form.elements;
 f.half.onchange=()=>{$("#shareFields").hidden=f.half.checked;};
 form.onsubmit=e=>{e.preventDefault();const amount=amountInput(f.amount.value),vic=f.half.checked?Math.floor(amount/2):amountInput(f.vic.value),dani=f.half.checked?amount-vic:amountInput(f.dani.value),concept=f.concept.value.trim();
  if(!Number.isSafeInteger(amount)||!Number.isSafeInteger(vic)||!Number.isSafeInteger(dani)||amount<=0||vic+dani!==amount||!concept){$("#formError").textContent="Revisa que las dos partes sumen el importe.";return;}
  const entry={id:expenseEdit||crypto.randomUUID(),amount,vic,concept,date:f.date.value,payer:f.payer.value,category:f.category.value};
  ledger.expenses=expenseEdit?ledger.expenses.map(prev=>prev.id===expenseEdit?entry:prev):[...ledger.expenses,entry];dialog.close();persist();
 };
}
document.addEventListener("click",event=>{
 const el=event.target.closest("button,[data-stop]");if(!el)return;const d=el.dataset;
 if(d.tab){navigator.vibrate?.(10);if(d.tab!==view)display(d.tab);return;}
 if(d.day!=null){day=Number(d.day);selected="";zone=day<2?0:4;navigator.vibrate?.(10);renderPlan(true);$('[data-day="'+day+'"]')?.focus();return;}
 if(d.close!=null){dialog.close();return;}
 if(d.onmap){selected=d.onmap;mapLevel=2;if(dialog.open)dialog.close();display("map");return;}
 if(d.next){const s=allStops().find(x=>x.id===d.next);sheet(s.name,detailsContent(s));return;}
 if(d.routeAdd){const set=suggestionSet();if(set.has(d.routeAdd))set.delete(d.routeAdd);else set.add(d.routeAdd);save("tenerife-route-suggestions",[...set]);if(view==="map"){map?.remove();map=null;renderMap();}else{el.textContent=set.has(d.routeAdd)?"Quitar de la ruta":"A�adir a la ruta";}return;}
 if(d.stop){showStop(d.stop);return;}
 if(d.level!=null){mapLevel=(mapLevel+1)%3;$("#mapSheet").dataset.level=mapLevel;return;}
 if(d.fit!=null){fit();return;}
 if(d.locate!=null){if(!map||!navigator.geolocation){toast("La ubicaci�n requiere un mapa con conexi�n.");return;}navigator.geolocation.getCurrentPosition(p=>map?.flyTo([p.coords.latitude,p.coords.longitude],14),()=>toast("Activa el permiso de ubicaci�n para centrar el mapa."));return;}
 if(d.refresh!=null){renderWeather(true);return;}
 if(d.booking!=null){booking(Number(d.booking));return;}
 if(d.expenseNew!=null||d.expenseEdit){expenseForm(d.expenseEdit);return;}
 if(d.expenseDelete){const item=ledger.expenses.find(e=>e.id===d.expenseDelete);if(item&&confirm("�Borrar �"+item.concept+"�?")){if(dialog.open)dialog.close();ledger.expenses=ledger.expenses.filter(e=>e.id!==item.id);persist();}return;}
 if(d.settle!=null){const net=totals().net;if(net&&confirm("�Registrar una liquidaci�n de "+eur(Math.abs(net))+"?")){ledger.settlements.push({amount:net,date:now().date});persist();}}
});
document.addEventListener("keydown",event=>{const id=event.target.getAttribute("data-stop");if(id&&event.target instanceof SVGElement&&["Enter"," "].includes(event.key)){event.preventDefault();showStop(id);}});
async function init(){
 try{const response=await fetch("./data.json");if(!response.ok)throw Error();data=await response.json();day=Math.max(0,data.days.findIndex(d=>d.date===now().date));zone=day<2?0:4;ledger=loadLedger();display("plan");if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});}
 catch{$("#app").innerHTML='<p class="loading">No se han podido cargar los datos de Tenerife. <a href="./tenerife.html">Reintentar</a></p>';}
}
let frameworkApp, detailSheet;
function prepareFrameworkSheet() {
 if (!window.Framework7) return;
 if (!frameworkApp) frameworkApp = new Framework7({el:"#shell",theme:"ios",darkMode:false,init:true});
 if (!detailSheet) {
  detailSheet = frameworkApp.sheet.create({
   el:dialog, backdrop:true, closeByBackdropClick:true, swipeToClose:true,
   on:{closed(){dialog.dataset.open="false";dialog.dispatchEvent(new Event("close"));}}
  });
 }
}
Object.defineProperty(dialog,"open",{get(){return dialog.dataset.open==="true";}});
dialog.showModal=function(){
 prepareFrameworkSheet();
 dialog.dataset.open="true";
 if(detailSheet) detailSheet.open();
 else dialog.classList.add("fallback-open");
};
dialog.close=function(){
 dialog.dataset.open="false";
 if(detailSheet) detailSheet.close();
 else {dialog.classList.remove("fallback-open");dialog.dispatchEvent(new Event("close"));}
};

function flightVisual(booking) {
 const outbound=booking.id.endsWith('ida'),dani=booking.id.startsWith('vuelo-dani'),from=outbound?(dani?'BCN':'MAD'):'TFN',to=outbound?'TFN':(dani?'BCN':'MAD');
 return '<div class="flightAirports"><b>'+from+'</b><span class="flightLine">'+icon("plane")+'</span><b>'+to+'</b></div><div class="flightTimes"><span>'+safe(booking.depart)+'</span><span>'+safe(booking.arrive)+'</span></div><div class="flightTags"><span>'+friendlyDate(booking.date)+'</span><span>'+safe(booking.bags||'Horario por confirmar')+'</span></div>';
}
const baseRenderWallet=renderWallet;
renderWallet=function(){
 baseRenderWallet();
 const first=$("#walletStack .walletCard");
 const flight=data.bookings[0];
 first.innerHTML='<span class="line"><strong>'+safe(flight.airline)+'</strong><span class="chip">'+safe(flight.title.split(" ")[0])+'</span></span>'+flightVisual(flight);
};
const baseBooking=booking;
booking=function(index){
 baseBooking(index);
 const item=data.bookings[index];
 if(item.type==="vuelo"){
  const ticket=document.createElement("article");ticket.className="walletTicket";
  const container=$("#dialogBody");const hero=$(".bookingHero"),facts=container.querySelector(".facts"),actions=container.querySelector(".actions");container.append(ticket);ticket.append(hero);if(facts)ticket.append(facts);if(actions)ticket.append(actions);
  $(".bookingHero").innerHTML='<div class="line"><strong>'+safe(item.airline)+'</strong><span class="chip">'+safe(item.title.split(" ")[0])+'</span></div>'+flightVisual(item);
 }
};
const baseRenderExpenses=renderExpenses;
renderExpenses=function(){
 baseRenderExpenses();
 $("#gastos");
 const page=$("#app .page");
 page.querySelector("header p")?.remove();
 page.querySelector("header").insertAdjacentHTML("beforeend",'<p class="sub">A medias entre Vic y Dani</p>');
 const {total,vicPaid}=totals();
 const summary=$(".expenseSummary");
 summary.querySelectorAll(".sub").forEach((p,i)=>{if(i>1)p.hidden=true;});
 const strong=summary.querySelector("strong");
 const text=strong.textContent;
 summary.querySelector("p").textContent=text.includes("Dani te debe")?"DANI TE DEBE":text.includes("Le debes")?"LE DEBES":"SALDO";
 strong.textContent=text.replace("Dani te debe ","").replace("Le debes ","");
 const paid=summary.querySelectorAll("p");
 if(paid[2])paid[2].hidden=true;
 summary.insertAdjacentHTML("beforeend",'<div class="paidGrid"><div><small>Vic ha pagado</small><b>'+eur(vicPaid)+'</b></div><div><small>Dani ha pagado</small><b>'+eur(total-vicPaid)+'</b></div></div>');
 const add=summary.querySelector("[data-expense-new]");
 add.classList.add("expenseAdd");
 add.textContent="+ A�adir gasto";
 summary.after(add);
 const group=page.querySelector(".group");
 group.classList.add("expenseGroup");
 page.querySelector(".sectionLabel").hidden=true;
};

/* Agenda and map v3. Weather, expenses and Wallet presentation are preserved. */
types.luces=['Luces de Navidad','sun','#c88a17'];
Object.assign(fieldNames,{airlineRef:'Localizador Iberia',bookingRef:'Referencia de reserva',confirmation:'Confirmaci�n proveedor',policy:'Cobertura Total',phone:'Tel�fono'});
const located=s=>Number.isFinite(s.lat)&&Number.isFinite(s.lng);
const visibleMapStops=()=>allStops().filter(s=>located(s)&&!s.nightOnly&&(s.type!=='luces'||lightsVisible));
routeStops=()=>allStops().filter(s=>located(s)&&!s.nightOnly&&s.type!=='luces'&&(s.status==='plan'||suggestionSet().has(s.id)));
const friendlyDate=value=>typeof value==='string'?value.replace(/\b(20\d{2})-(\d{2})-(\d{2})\b/g,(_,y,m,dd)=>{const a=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];return Number(dd)+' '+a[Number(m)-1];}):value;
const practicalLabels={verification:'Estado',address:'Direcci�n',checkIn:'Entrada',checkOut:'Salida',hours:'Horario',price:'Entrada',parking:'Aparcamiento',footwear:'Calzado',recommendedDuration:'Duraci�n',difficulty:'Dificultad',bestTime:'Mejor hora',contact:'Contacto',bookingRef:'Reserva',coordinateStatus:'Ubicaci�n'};
const planSubtitle=s=>[types[s.type][0],s.details?.location||(s.type==='alojamiento'?s.details?.address:'')].filter(Boolean).join(' � ');
function miniatures(s,count=2){
 if(!['laja','garachico'].includes(s.id)&&!s.details?.photos?.length)return '';
 const labels=s.details?.photoLabels||[types[s.type][0],'Acceso','Entorno'];
 return '<div class="placePhotos" aria-label="Ilustraciones de referencia"><span class="sr-only">Ilustraciones del dise�o de referencia</span>'+Array.from({length:s.details?.photos?.length?Math.min(count,s.details.photos.length):count},(_,i)=>{const p=s.details?.photos?.[i];return '<figure class="scenery scenery-'+s.id+'-'+i+'">'+(p?'<img src="'+safe(p.url)+'" alt="'+safe(p.alt||s.name)+'">':'')+'<figcaption>'+safe(labels[i]||'Entorno')+'</figcaption></figure>';}).join('')+'</div>';
}
function placeLinks(s,agenda=false){return '<div class="actions placeLinks">'+link(agenda?'C�mo llegar':'Google Maps',s.links?.gmaps||maps(s),'primary')+(s.links?.web||s.web?link('Web',s.links?.web||s.web):'')+'</div>';}
function inlinePlan(s){return miniatures(s)+'<ul class="blueBullets">'+(s.details?.todo||[s.details?.summary]).filter(Boolean).slice(0,3).map(t=>'<li>'+safe(friendlyDate(t))+'</li>').join('')+'</ul>'+placeLinks(s,true)+(s.details?.verified===false?'<p class="unverified">Por confirmar antes de ir</p>':'')+'<button class="textMore" data-place-full="'+safe(s.id)+'">Ver ficha completa</button>';}
let expandedPlan='',lightsVisible=false,shortSheet=null,placePopup=null;
renderPlan=function(){
 document.body.classList.remove('mapSheetOpen');document.body.dataset.screen='plan';
 const today=now(),stops=allStops(),next=today.date===current().date?current().stops.find(s=>s.time>=today.time&&!s.nightOnly):null;
 $('#app').innerHTML='<section class="page itineraryPage '+(next?'hasNext':'')+'">'+header('Itinerario','Tenerife � con Dani')+'<div class="days" aria-label="D�as del viaje">'+data.days.map((d,i)=>'<button data-day="'+i+'" aria-pressed="'+(i===day)+'" aria-label="'+dateName(d.date,{weekday:'long',day:'numeric',month:'long'})+'"><span>'+dateName(d.date,{weekday:'short'}).replace('.','').toUpperCase()+'</span>'+Number(d.date.slice(-2))+'</button>').join('')+'</div><details class="beforeTrip"><summary>Antes de salir</summary><ul><li>Tarjeta f�sica a nombre de Vic, carn� y DNI; fianza 350 ?.</li><li>Comprobar tarjetas de embarque y horarios de Dani.</li><li>Revisar carretera de Masca, Teide y estado del mar cada ma�ana.</li><li>Abrigo y cortavientos para Roques de Garc�a; avisar a los anfitriones.</li><li>Descargar mapa sin conexi�n para Anaga, Masca y Teide.</li></ul></details><button class="ideasButton btn" data-ideas>Ideas para este d�a � '+current().suggestions.length+' opciones</button>'+(current().warning?'<p class="dayAlert">'+safe(current().warning)+'</p>':'')+'<div class="list agendaList">'+stops.filter(s=>s.status==='plan'||suggestionSet().has(s.id)).map(s=>'<details name="agenda" class="card entry '+(s.nightOnly?'nightCard':'')+(s.status==='sugerencia'?' ideaEntry':'')+'" data-plan-id="'+s.id+'" '+(expandedPlan===s.id?'open':'')+'><summary><time>'+s.time+'</time><span><strong>'+safe(s.name)+'</strong><small>'+safe(planSubtitle(s))+'</small>'+(s.status==='sugerencia'?'<span class="suggestLabel">SUGERENCIA</span>':s.id==='cordero'||s.id==='zicatela'?'<span class="reservedLabel">RESERVADO</span>':'<span class="planLabel">PLAN</span>')+'</span><span class="chev">'+icon('chev')+'</span></summary><div class="inside">'+inlinePlan(s)+'</div></details>').join('')+'</div></section>'+(next?'<button class="next glass" data-place-full="'+safe(next.id)+'"><small>SIGUIENTE</small><strong>'+safe(next.name)+'</strong></button>':'');
 $('#app').querySelectorAll('details.entry').forEach(el=>{el.querySelector('summary').onclick=e=>{e.preventDefault();const open=!el.open;$('#app').querySelectorAll('details[open]').forEach(x=>x.open=false);el.open=open;expandedPlan=open?el.dataset.planId:'';if(open){el.querySelector('.inside').animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1.15)'});toneAgenda(el);if(now().date!==current().date){const next=stops.find(s=>s.time>getPlace(expandedPlan).time&&!s.nightOnly);const pill=$('#app .next');if(next&&pill&&today.date===current().date){pill.dataset.placeFull=next.id;pill.querySelector('strong').textContent=next.name;}}}};});
 const observer=new IntersectionObserver(entries=>{const e=entries.find(x=>x.isIntersecting);if(e)toneAgenda(e.target);},{rootMargin:'-20% 0px -65% 0px'});$('#app').querySelectorAll('.entry').forEach(el=>observer.observe(el));
};
function toneAgenda(el){const hour=Number(el.querySelector('time')?.textContent.slice(0,2)||12);$('.itineraryPage')?.style.setProperty('--agenda-warmth',Math.max(0,Math.min(.4,(hour-12)/20)));}
function getPlace(id){return allStops().find(s=>s.id===id)||data.lightPoints?.find(s=>s.id===id);}
function closeMapStop(){
 shortSheet?.close();const host=$('#mapSheet');if(host)host.hidden=true;selected='';document.body.classList.remove('mapSheetOpen');if(map&&markers)drawMarkers();
}
showStop=function(id,fly=true){
 const s=getPlace(id);if(!s)return;selected=id;
 const el=$('#mapSheet');if(!el)return;
 const order=allStops().filter(s=>!s.nightOnly),index=order.findIndex(x=>x.id===s.id),detail=s.details||{};
 el.hidden=false;el.innerHTML='<div class="sheet-modal-inner"><div class="mapDrag" aria-hidden="true"><span></span></div><button class="circle mapSheetClose" aria-label="Cerrar ficha" data-map-close>'+icon('x')+'</button><h2>'+safe(s.name)+'</h2><p class="stopMeta">'+(index>=0?'Parada '+(index+1)+' de '+order.length+' � ':'')+safe(types[s.type][0])+' � '+safe(s.time)+' estimado</p><div class="placeChips">'+(detail.traits||[]).map(t=>'<span class="chip">'+safe(t)+'</span>').join('')+'</div><p class="shortDescription">'+safe(detail.summary)+'</p><button class="textMore" data-place-full="'+safe(s.id)+'">M�s informaci�n '+icon('chev')+'</button>'+placeLinks(s)+'</div>';
 document.body.classList.add('mapSheetOpen');
 prepareFrameworkSheet();
 if(!shortSheet&&frameworkApp)shortSheet=frameworkApp.sheet.create({el,backdrop:false,swipeToClose:true,swipeHandler:'.mapDrag',on:{closed(){selected='';el.hidden=true;document.body.classList.remove('mapSheetOpen');if(map&&markers)drawMarkers();}}});
 shortSheet?.open();
 let sy=null;el.querySelector('.mapDrag').onpointerdown=e=>{sy=e.clientY;e.target.setPointerCapture?.(e.pointerId);};el.querySelector('.mapDrag').onpointerup=e=>{if(sy!==null&&e.clientY-sy>50)closeMapStop();sy=null;};
 if(map){drawMarkers();if(fly){const zoom=Math.max(map.getZoom(),12);map.flyTo([s.lat,s.lng],zoom,{duration:.55});map.once('moveend',()=>{if(selected===id)map.panBy([0,el.getBoundingClientRect().height/3],{animate:true,duration:.3});});}}
};
drawMarkers=function(){
 if(!markers)return;markers.clearLayers();const collisions=new Map(),plans=allStops().filter(s=>!s.nightOnly&&s.type!=='luces'&&located(s));
 const stops=visibleMapStops().filter(s=>s.type!=='luces'&&(s.status==='plan'||suggestionSet().has(s.id)));
 if(lightsVisible){const routes=new Set(current().stops.filter(s=>s.type==='luces').map(s=>s.lightsRoute));stops.push(...(data.lightPoints||[]).filter(s=>routes.has(s.lightsRoute)));}
 for(const s of stops){const key=s.lat+','+s.lng,offset=collisions.get(key)||0;collisions.set(key,offset+1);const active=selected===s.id,light=s.type==='luces';const m=L.marker([s.lat,s.lng],{title:s.name,alt:s.name,zIndexOffset:active?1000:0,icon:L.divIcon({className:'',iconSize:[34,34],iconAnchor:[17-offset*19,17+offset*7],html:'<span class="pin '+(active?'selected ':'')+(light?'lightPin':'')+'">'+(light?'?':(plans.indexOf(s)+1||icon(types[s.type][1])))+'</span>'})});m.on('click',e=>{L.DomEvent.stopPropagation(e);showStop(s.id);});m.addTo(markers);}
};
function drawLightRoutes(){if(!map)return;lightLayer?.clearLayers();if(!lightsVisible)return;const routes=[...new Set(current().stops.filter(s=>s.type==='luces').map(s=>s.lightsRoute))];for(const route of routes){const pts=(data.lightPoints||[]).filter(p=>p.lightsRoute===route&&located(p));if(pts.length>1)L.polyline(pts.map(p=>[p.lat,p.lng]),{color:'#db9a19',weight:4,dashArray:'2 9',lineCap:'round'}).addTo(lightLayer);}}
let lightLayer=null;
fit=function(){if(map){const pts=visibleMapStops().map(s=>[s.lat,s.lng]);if(pts.length)map.fitBounds(pts,{paddingTopLeft:[32,140],paddingBottomRight:[32,120],maxZoom:13});}};
renderMap=function(){
 document.body.dataset.screen='map';document.body.classList.remove('mapSheetOpen');shortSheet?.destroy();shortSheet=null;
 const sequence=++mapSequence,rkey=routeKey();
 $('#app').innerHTML='<section class="mapView" aria-label="Mapa"><div id="mapCanvas" class="mapCanvas"></div><button class="mapPill glass" data-map-day aria-label="Elegir d�a del mapa">'+icon('pin')+' '+capitalize(dateName(current().date,{weekday:'long',day:'numeric'}))+' � '+current().stops.filter(s=>!s.nightOnly).length+' paradas <span class="downChevron">?</span></button><label class="lightsToggle glass">Luces de Navidad <input type="checkbox" id="lightsVisible" '+(lightsVisible?'checked':'')+'></label><div class="mapTools"><button class="circle glass" data-locate aria-label="Mi ubicaci�n">'+icon('pin')+'</button></div><p class="mapNote" id="routeNote" role="status">Calculando ruta.</p><div class="attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">� OpenStreetMap</a> � OSRM</div><section id="mapSheet" hidden class="sheet-modal stopSheet glass" aria-label="Detalle de la parada"></section></section>';
 if(window.L){map=L.map('mapCanvas',{zoomControl:false,attributionControl:false});L.tileLayer(TILE_URL,{maxZoom:19}).addTo(map);markers=L.layerGroup().addTo(map);path=L.layerGroup().addTo(map);lightLayer=L.layerGroup().addTo(map);fit();drawMarkers();drawLightRoutes();map.on('click',closeMapStop);}else{$('#routeNote').textContent='No se ha podido cargar el mapa. Revisa la conexi�n.';}
 $('#lightsVisible').onchange=e=>{lightsVisible=e.target.checked;drawMarkers();drawLightRoutes();};
 const paint=result=>{if(view!=='map'||sequence!==mapSequence||rkey!==routeKey())return;$('#routeNote').textContent=result?'':'Sin ruta por carretera disponible';$('#routeNote').hidden=!!result;if(map){path.clearLayers();if(result)L.polyline(result.coordinates,{color:'#0788ed',weight:4}).addTo(path);}};requestRoute().then(paint);
 if(selected&&getPlace(selected))showStop(selected,false);
};
function chooseMapDay(){prepareFrameworkSheet();if(!frameworkApp)return;frameworkApp.actions.create({buttons:[data.days.map((d,i)=>({text:capitalize(dateName(d.date,{weekday:'long',day:'numeric'}))+' � '+d.stops.filter(s=>!s.nightOnly).length+' paradas',bold:i===day,onClick(){closeMapStop();day=i;selected='';map?.remove();map=null;renderMap();}})),[{text:'Cancelar',color:'red'}]]}).open();}
function openPlace(id){
 const s=getPlace(id);if(!s)return;prepareFrameworkSheet();const d=s.details||{},stops=current().stops.filter(x=>!x.nightOnly),at=stops.findIndex(x=>x.id===id),near=stops.slice(Math.max(0,at-1),Math.max(0,at-1)+3);
 const facts=Object.entries(practicalLabels).filter(([k])=>d[k]||s[k]).map(([k,label])=>'<div><dt>'+label+'</dt><dd>'+safe(friendlyDate(d[k]||s[k]))+'</dd></div>').join('');
 const bullets=(d.todo||[]).map(t=>'<li>'+safe(friendlyDate(t))+'</li>').join('');
 const extra=(title,items)=>items?.length?'<h3 class="sectionLabel">'+title+'</h3><ul class="blueBullets">'+items.map(t=>'<li>'+safe(typeof t==='string'?t:t.name+(t.distance?' � '+t.distance:''))+'</li>').join('')+'</ul>':'';
 const html='<div class="popup placePopup"><div class="placeScroll"><div class="placeHero">'+(d.photos?.[0]?'<img class="heroPhoto" src="'+safe(d.photos[0].url)+'" alt="'+safe(d.photos[0].alt||s.name)+'">':'')+'<button class="circle placeClose" data-place-close aria-label="Cerrar informaci�n">'+icon('x')+'</button><div><h1>'+safe(s.name)+'</h1><p>'+safe(types[s.type][0])+(at>=0?' � parada '+(at+1)+' de '+stops.length:'')+'</p></div></div><article class="placeBody"><div class="placeChips">'+(d.traits||[]).map(t=>'<span class="chip">'+safe(t)+'</span>').join('')+'</div><ul class="blueBullets">'+bullets+'</ul><h3 class="sectionLabel">RUTA DEL D�A</h3><div class="routeDots">'+near.map(t=>'<span class="'+(t.id===s.id?'active':'')+'"><i></i>'+safe(t.name)+'</span>').join('')+'</div>'+miniatures(s,3)+placeLinks(s)+'<p class="placeSummary">'+safe(d.summary)+'</p>'+(facts?'<dl class="facts">'+facts+'</dl>':'')+extra('Cerca',d.nearby)+extra('Consejos',d.tips)+(d.photos?.length?'<p class="photoCredit">Foto: <a href="'+safe(d.photos[0].source)+'" target="_blank" rel="noopener">'+safe(d.photos[0].credit)+'</a> � <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">Licencia CC BY-SA</a></p>':'')+(d.source?'<p class="sub">Fuente: '+safe(d.source)+'</p>':'')+'</article></div></div>';
 placePopup?.destroy();placePopup=frameworkApp.popup.create({content:html,swipeToClose:'to-bottom',swipeHandler:'.placeHero',on:{closed(){placePopup?.destroy();placePopup=null;}}});placePopup.open();
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-map-close],[data-map-day],[data-place-full],[data-place-close]');if(!el)return;e.preventDefault();e.stopImmediatePropagation();if(el.hasAttribute('data-map-close'))closeMapStop();if(el.hasAttribute('data-map-day'))chooseMapDay();if(el.dataset.placeFull)openPlace(el.dataset.placeFull);if(el.hasAttribute('data-place-close'))placePopup?.close();},true);
const displayV2=display;display=function(next){if(view==='map')closeMapStop();document.body.dataset.screen=next;displayV2(next);};


function showIdeas(){
 const list=current().suggestions,chosen=suggestionSet();
 sheet('Ideas para '+capitalize(dateName(current().date,{weekday:'long',day:'numeric'})),
  '<p class="ideaIntro">Elige solo lo que os apetezca. Las sugerencias se a�aden al itinerario y al mapa de este dispositivo; el plan original sigue intacto.</p><div class="ideaList">'+list.map(x=>'<article class="ideaCard"><div><span class="suggestLabel">SUGERENCIA '+safe(x.group||'')+'</span><span class="ideaTime">'+safe(x.time)+'</span></div><h3>'+safe(x.name)+'</h3><p>'+safe(x.details?.summary)+'</p>'+(x.details?.verified===false?'<strong class="unverified">Por confirmar antes de ir</strong>':'')+(x.km!=null?'<small>'+safe(x.km)+' km'+(x.minFromPrevious!=null?' � '+safe(x.minFromPrevious)+' min':'')+' aprox.</small>':'')+'<button class="btn '+(chosen.has(x.id)?'primary':'')+'" data-idea-toggle="'+safe(x.id)+'">'+(chosen.has(x.id)?'V A�adida':'A�adir a mi ruta')+'</button></article>').join('')+'</div>');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ideas],[data-idea-toggle]');if(!b)return;if(b.hasAttribute('data-ideas')){showIdeas();return;}const set=suggestionSet(),id=b.dataset.ideaToggle;if(set.has(id))set.delete(id);else set.add(id);save('tenerife-route-suggestions',[...set]);showIdeas();},true);

init();

