/* Deutschbek automatic updates: only switch versions at a safe screen. */
(function(root){
  'use strict';
  var PERIOD=5*60*1000, RETRY=2*60*1000;
  var RELEASE='https://api.github.com/repos/bek155/Deutschbek/releases/tags/android-web-updates';
  function publishedVersion(release){
    if(!release || release.draft || !Array.isArray(release.assets)) return 0;
    var ready=release.assets.filter(function(a){return a.state==='uploaded' && a.size>0 && Number.isFinite(Date.parse(a.updated_at));});
    var meta=ready.find(function(a){return a.name==='web-version.json';});
    if(!meta) return 0;
    return ready.reduce(function(v,a){
      var m=/^Deutschbek-web-(\d+)\.zip$/.exec(a.name);
      return m && Date.parse(a.updated_at)<=Date.parse(meta.updated_at)?Math.max(v,Number(m[1])):v;
    },0);
  }
  function pageVersion(html){
    var m=/var APP_VERSION = (\d+);/.exec(html);
    return m && html.indexOf('</html>')!==-1?Number(m[1]):0;
  }
  function workerVersion(worker){
    if(!worker || !root.MessageChannel) return Promise.resolve(0);
    return new Promise(function(resolve){
      var ch=new root.MessageChannel(), timer=root.setTimeout(function(){finish(0);},1500);
      function finish(v){root.clearTimeout(timer);ch.port1.close();resolve(Number(v)||0);}
      ch.port1.onmessage=function(e){finish(e.data&&e.data.version);};
      try{worker.postMessage({type:'DEUTSCHBEK_GET_VERSION'},[ch.port2]);}catch(e){finish(0);}
    });
  }
  function mount(o){
    var nav=root.navigator, doc=root.document, native=!!o.native, version=Number(o.version);
    var sw=nav.serviceWorker, pending=0, checking=null, registration=null, registrationPromise=null,
      applying=false, manual=false, lastCheck=0, lastAttempt=0, attemptVersion=0;
    function online(){return nav.onLine!==false;}
    function visible(){return doc.visibilityState!=='hidden';}
    function notify(msg){if(o.notify) o.notify(msg);}
    function remember(v){
      if(Number.isSafeInteger(v)&&v>version&&v>pending){
        pending=v;
        notify(v+'-versiya tayyor. Xavfsiz vaqtda avtomatik yangilanadi.');
      }
    }
    function readAttempt(){
      try {
        var saved=JSON.parse(root.sessionStorage.getItem('deutschbek-update-attempt')||'null');
        if(saved&&saved.version>version&&saved.at>lastAttempt){lastAttempt=saved.at;attemptVersion=saved.version;}
      } catch(e){}
    }
    function markAttempt(v){
      lastAttempt=Date.now();attemptVersion=v;
      try{root.sessionStorage.setItem('deutschbek-update-attempt',JSON.stringify({version:v,at:lastAttempt}));}catch(e){}
    }
    function safe(){return online()&&visible()&&o.safe(manual);}
    async function tryApply(){
      if(applying||!pending||pending<=version||!safe()) return false;
      readAttempt();
      if(attemptVersion===pending&&Date.now()-lastAttempt<RETRY) return false;
      applying=true;
      try{
        // Persist any outstanding cloud progress before navigating; local drafts stay intact.
        if(o.flush){
          var timer;
          try{await Promise.race([Promise.resolve().then(o.flush),new Promise(function(resolve){timer=root.setTimeout(resolve,4000);})]);}
          catch(e){}finally{root.clearTimeout(timer);}
        }
        if(!safe()) return false;
        markAttempt(pending);
        manual=false;
        notify(pending+'-versiya o‘rnatilmoqda…');
        o.apply(native);
        return true;
      } catch(e){return false;}
      finally{
        // If the native host returns to the same page, the retry cooldown still applies.
        root.setTimeout(function(){applying=false;},3000);
      }
    }
    function inspectWorker(){
      return workerVersion(sw&&sw.controller).then(function(v){remember(v);return v;});
    }
    function register(){
      if(!sw) return Promise.resolve(null);
      if(registration) return Promise.resolve(registration);
      if(!registrationPromise){
        registrationPromise=sw.register('sw.js',{updateViaCache:'none'}).then(function(r){
          registration=r;return r;
        }).catch(function(){return null;}).finally(function(){registrationPromise=null;});
      }
      return registrationPromise;
    }
    async function inspectRelease(){
      var response=await root.fetch(RELEASE,{cache:'no-store',headers:{Accept:'application/vnd.github+json'}});
      if(!response.ok) throw new Error('Release unavailable');
      var v=publishedVersion(await response.json());
      if(!v) throw new Error('Release not ready');
      return v;
    }
    async function inspectPage(){
      var url=new URL(o.updateUrl,root.location.href);
      url.searchParams.set('release-check',String(Date.now()));
      var response=await root.fetch(url.href,{cache:'no-store'});
      if(!response.ok) throw new Error('Page unavailable');
      var v=pageVersion(await response.text());
      if(!v) throw new Error('Invalid page');
      return v;
    }
    function check(byUser,force){
      if(byUser) manual=true;
      if(!online()) return Promise.resolve('offline');
      if(checking) return checking;
      if(!byUser&&!force&&Date.now()-lastCheck<PERIOD) return Promise.resolve('waiting');
      lastCheck=Date.now();
      checking=(async function(){
        try{
          var v;
          if(native){v=await inspectRelease();}
          else if(sw){
            var reg=await register();
            if(!reg) return 'failed';
            await reg.update();
            v=await inspectWorker();
            if(pending>version){await tryApply();return 'ready';}
            // The new worker may still be downloading. Do not say the app is current.
            if(reg.installing||reg.waiting||!v) return 'waiting';
          }else{v=await inspectPage();}
          remember(v);
          if(pending>version){await tryApply();return 'ready';}
          manual=false;
          return 'current';
        }catch(e){
          // Preserve the APK's existing manual update entry point when API checks fail.
          if(native&&byUser&&safe()){
            manual=false;
            o.apply(true);
            return 'waiting';
          }
          manual=false;
          return 'failed';
        }finally{checking=null;}
      })();
      return checking;
    }
    function start(){
      if(sw){
        if(!native) sw.addEventListener('controllerchange',function(){inspectWorker().then(tryApply);});
        // Native bundles still use the worker for downloadable offline audio.
        if(native) register();
      }
      root.addEventListener('online',function(){check(false,true).then(tryApply);});
      root.addEventListener('focus',function(){if(visible()){check(false,false);tryApply();}});
      doc.addEventListener('visibilitychange',function(){if(visible()){check(false,false);tryApply();}});
      root.setInterval(function(){if(visible()&&online())check(false,false);},PERIOD);
      root.setInterval(function(){if(pending>version)tryApply();},2000);
      check(false,true);
    }
    return {start:start,check:check,tryApply:tryApply};
  }
  var api={mount:mount,publishedVersion:publishedVersion,pageVersion:pageVersion};
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.DeutschbekAutoUpdate=api;
})(typeof window!=='undefined'?window:globalThis);
