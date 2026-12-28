/* Deutschbek 313: ornamental profile ring, independent of Pro/Plus and all permissions. */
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
 const petals=Array.from({length:12},(_,i)=>'<g transform="rotate('+(i*30)+' 80 80)"><path d="M80 5 Q65 14 80 24 Q95 14 80 5Z" fill="none" stroke="url(#dbUstoz313Gradient)" stroke-width="2"/><path d="M80 10 L85 15 L80 20 L75 15Z" fill="#54cbff"/></g>').join('');
 return '<svg viewBox="0 0 160 160" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="dbUstoz313Gradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c2f5ff"/><stop offset=".45" stop-color="#3bbaff"/><stop offset="1" stop-color="#1255e5"/></linearGradient></defs><circle cx="80" cy="80" r="75" stroke="#309eff" stroke-width="1.5" fill="none"/><circle cx="80" cy="80" r="55" stroke="#78dfff" stroke-width="1.5" fill="none"/>'+petals+'</svg>';
}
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
w.DBUstozRing313={mount:()=>refresh(),entitlement,ornament};
w.addEventListener('online',()=>refresh(true));
w.addEventListener('offline',()=>{cache=null;draw(false);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh(true);});
// Recheck periodically only on the profile; existing tariff/account state is never modified.
setInterval(()=>{if(document.visibilityState==='visible'&&profile())refresh(true);},checkEvery);
// The script is loaded after the app; also initialize if the profile was already rendered.
refresh();
})(window);
