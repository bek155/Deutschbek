/* Deutschbek 314: coral-red ornamental USTOZ ring in profile and Marra. */
(function(w){
'use strict';
const uid=()=>typeof isCloud==='function'&&isCloud()&&user?.uid?user.uid:null;
const profile=()=>document.querySelector('#view .avw[data-plan]');
const badge=()=>document.getElementById('ustozProfileBadge');
const checkEvery=30000,cacheFor=45000;
let cache=null,pending=null;
function entitlement(data,now=Date.now()){
 const until=Date.parse(data?.valid_until);
 // Centers returned by overview are accessible only while their owner's USTOZ tariff is active.
 // Student memberships and invitations are not teacher entitlements.
 const inherited=Array.isArray(data?.centers)&&data.centers.some(c=>c?.owner===false);
 const own=data?.entitled===true&&Number.isFinite(until)&&until>now;
 return {active:own||inherited,expires:inherited?now+cacheFor:own?Math.min(until,now+cacheFor):now+cacheFor};
}
function ornament(){
 // No document-wide gradient IDs: many leaderboard avatars can appear together.
 const colors=['#ffe0ca','#ff9a80','#ff695e','#f44c50','#ff7560','#f54b45','#ffad88','#f44c50','#fa6a58','#ff886b','#ee4148','#ff785d'];
 const petals=Array.from({length:12},(_,i)=>'<g transform="rotate('+(i*30)+' 80 80)"><path d="M80 5 Q65 14 80 24 Q95 14 80 5Z" fill="none" stroke="'+colors[i]+'" stroke-width="2.7"/><path d="M80 10 L85 15 L80 20 L75 15Z" fill="'+colors[i]+'"/></g>').join('');
 return '<svg viewBox="0 0 160 160" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><circle cx="80" cy="80" r="75" stroke="#ff6557" stroke-width="2.2" fill="none"/><circle cx="80" cy="80" r="55" stroke="#ffac90" stroke-width="2.2" fill="none"/>'+petals+'</svg>';
}
const validId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
async function leaderboard(rows){
 if(!Array.isArray(rows))return rows;
 const cleared=rows.map(r=>({...r,ustoz314:false})),account=uid();
 if(!account||!navigator.onLine)return cleared;
 const ids=[...new Set(cleared.map(r=>r.id).filter(validId))],active=new Set();
 try{
  for(let i=0;i<ids.length;i+=300){
   const batch=ids.slice(i,i+300),res=await api('/rest/v1/rpc/ustoz_leaderboard_badges314','POST',{p_ids:batch});
   if(uid()!==account||!navigator.onLine)return cleared;
   if(Array.isArray(res))res.forEach(id=>{if(batch.includes(id))active.add(id);});
  }
  return cleared.map(r=>({...r,ustoz314:active.has(r.id)}));
 }catch(_){return cleared;}
}
function lbAvatar(markup,active,podium=false){
 const tag=podium?'div':'span';
 return active?'<'+tag+' class="ustoz-lb-avatar'+(podium?' ustoz-lb-podium':'')+'"><span class="ustoz-ring-ornament" aria-hidden="true">'+ornament()+'</span>'+markup+'</'+tag+'>':markup;
}
function lbBadge(active){return active?'<span class="ustoz-lb-badge">USTOZ</span>':'';}
function draw(active){
 const avatar=profile(),b=badge();if(!avatar||!b)return;
 avatar.classList.toggle('ustoz-ring-active',active);
 b.hidden=!active;
 const existing=avatar.querySelector('.ustoz-ring-ornament');
 if(active&&!existing){
  const ring=document.createElement('span');ring.className='ustoz-ring-ornament';ring.setAttribute('aria-hidden','true');ring.innerHTML=ornament();avatar.prepend(ring);
 }else if(!active&&existing)existing.remove();
}
function validCache(id,now){return cache?.id===id&&cache.expires>now;}
function refresh(force=false){
 const id=uid(),now=Date.now();
 if(!id||cache&&cache.id!==id)cache=null;
 if(!profile()||!badge())return Promise.resolve();
 // No entitlement is inferred from a local plan or a student membership.
 if(!id||!navigator.onLine){draw(false);return Promise.resolve();}
 draw(!!(validCache(id,now)&&cache.active));
 if(!force&&validCache(id,now))return Promise.resolve();
 if(pending?.id===id)return pending.promise;
 if(!w.DBUstoz?.rpc)return Promise.resolve();
 const request={id};
 request.promise=Promise.resolve().then(()=>w.DBUstoz.rpc('overview')).then(data=>{
  if(uid()!==id||pending!==request)return;
  cache={id,...entitlement(data)};
  draw(navigator.onLine&&cache.active);
 }).catch(()=>{
  if(uid()!==id||pending!==request)return;
  cache=null;draw(false);
 }).finally(()=>{if(pending===request)pending=null;});
 pending=request;
 return request.promise;
}
w.DBUstozRing313={mount:()=>refresh(),entitlement,ornament,leaderboard,lbAvatar,lbBadge};
w.addEventListener('online',()=>refresh(true));
w.addEventListener('offline',()=>{cache=null;draw(false);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh(true);});
// Recheck periodically only on the profile; existing tariff/account state is never modified.
setInterval(()=>{if(document.visibilityState==='visible'&&profile())refresh(true);},checkEvery);
// The script is loaded after the app; also initialize if the profile was already rendered.
refresh();
})(window);
