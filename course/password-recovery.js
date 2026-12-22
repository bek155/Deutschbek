(function(root){
  'use strict';
  // Supabase recovery credentials must never enter the regular app session or localStorage.
  function mount(options){
    var doc=options.document||root.document;
    function el(id){return doc.getElementById(id);}
    var normal=el('loginNormal'), panel=el('recoveryPanel'), email=el('recoveryEmail'),
      send=el('recoverySend'), requestForm=el('recoveryRequestForm'), updateForm=el('recoveryUpdateForm'),
      status=el('recoveryStatus'), retry=el('recoveryRetry'), back=el('recoveryBack'),
      password=el('recoveryPassword'), confirm=el('recoveryConfirm'), update=el('recoveryUpdate'),
      heading=el('recoveryTitle'), hint=el('recoveryHint'), accountText=el('recoveryAccount'),
      token=null, tokenHash=null, account=null, opened=false, generation=0, busy=false, cooldownUntil=0, timer=null;
    function visible(node,on){node.classList.toggle('hide',!on);}
    function say(message,error){status.textContent=message||'';status.classList.toggle('recovery-error',!!error);}
    function focus(node){if(node&&node.focus)node.focus();}
    function clearPasswords(){password.value='';confirm.value='';}
    function clearCredential(){token=null;tokenHash=null;account=null;accountText.textContent='';clearPasswords();}
    function requestStage(message,error){
      heading.textContent='Parolni tiklash';
      hint.textContent='Hisobingizga bog‘langan email manzilini kiriting. Bir martalik havola orqali yangi parol o‘rnating.';
      visible(requestForm,true);visible(updateForm,false);visible(retry,false);
      say(message,error);refreshSend();focus(email);
    }
    function checkingStage(message,canRetry){
      heading.textContent='Havola tekshirilmoqda';
      hint.textContent='Havola hisobingizga tegishli ekanini server tekshiradi.';
      visible(requestForm,false);visible(updateForm,false);visible(retry,!!canRetry);
      say(message,!!canRetry);
    }
    function updateStage(){
      heading.textContent='Yangi parol yarating';
      hint.textContent='Kamida 8 belgili yangi parolni ikki marta kiriting.';
      accountText.textContent=account&&account.email?'Hisob: '+account.email:'Email tasdiqlandi.';
      visible(requestForm,false);visible(retry,false);visible(updateForm,true);
      say('',false);clearPasswords();focus(password);
    }
    function refreshSend(){
      var remaining=Math.max(0,Math.ceil((cooldownUntil-Date.now())/1000));
      send.disabled=busy||remaining>0;
      send.textContent=remaining>0?'Qayta yuborish ('+remaining+' s)':cooldownUntil?'Havolani qayta yuborish':'Tiklash havolasini yuborish';
    }
    function setBusy(value){
      busy=value;update.disabled=value;retry.disabled=value;back.disabled=value&&!!account;
      refreshSend();
    }
    function open(){
      generation++;opened=true;setBusy(false);
      visible(normal,false);visible(panel,true);
      if(!timer)timer=root.setInterval(refreshSend,1000);
    }
    async function auth(method,path,body,bearer){
      var headers={apikey:options.key,'Content-Type':'application/json'};
      if(bearer)headers.Authorization='Bearer '+bearer;
      var response=await options.fetch(options.url+'/auth/v1'+path,{method:method,headers:headers,
        body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
      if(response.ok){
        if(response.status===204)return {};
        return response.json().catch(function(){return {}});
      }
      var result=await response.json().catch(function(){return {}});
      var error=new Error('Auth request failed');error.status=response.status;error.code=result.code||result.error_code||'';
      throw error;
    }
    function logout(bearer,scope){
      if(!bearer)return Promise.resolve();
      return auth('POST','/logout?scope='+scope,undefined,bearer).catch(function(){});
    }
    function cancel(message){
      var old=token;
      generation++;opened=false;clearCredential();setBusy(false);
      if(timer){root.clearInterval(timer);timer=null;}
      visible(panel,false);visible(normal,true);say('',false);
      // Only the recovery session is discarded, never a normal unrelated session.
      if(old)logout(old,'local');
      if(options.onBack)options.onBack(message||'',email.value);
    }
    function openRequest(){
      clearCredential();open();
      email.value=String(el('ce').value||'').trim();
      requestStage('',false);
    }
    async function validate(){
      if(!opened||busy||(!token&&!tokenHash))return;
      var run=generation;setBusy(true);checkingStage('Kuting…',false);
      try{
        if(!token&&tokenHash){
          var verified=await auth('POST','/verify',{token_hash:tokenHash,type:'recovery'});
          if(!opened||generation!==run){if(verified.access_token)logout(verified.access_token,'local');return;}
          if(!verified.access_token)throw Object.assign(new Error('Invalid link'),{status:401});
          token=verified.access_token;tokenHash=null;
        }
        var result=await auth('GET','/user',undefined,token);
        if(!opened||generation!==run)return;
        if(!result||!result.id)throw Object.assign(new Error('Invalid session'),{status:401});
        account=result;updateStage();
      }catch(error){
        if(!opened||generation!==run)return;
        if(error.status&&error.status<500&&error.status!==429){
          clearCredential();requestStage('Havola eskirgan, ishlatilgan yoki yaroqsiz. Yangi havola so‘rang.',true);
        }else checkingStage('Serverga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.',true);
      }finally{if(opened&&generation===run)setBusy(false);}
    }
    function openIntent(intent){
      if(!intent)return false;
      var old=token;if(old)logout(old,'local');
      clearCredential();
      // The regular session is cleared before validating a separate recovery session.
      if(options.onRecoveryStart)options.onRecoveryStart();
      open();email.value='';
      if(intent.error||(!intent.accessToken&&!intent.tokenHash)){
        requestStage('Havola eskirgan yoki yaroqsiz. Yangi havola so‘rang.',true);return true;
      }
      token=intent.accessToken||null;tokenHash=intent.tokenHash||null;
      validate();return true;
    }
    el('forgotPassword').onclick=function(){openRequest();};
    back.onclick=function(){if(!busy||!account)cancel();};
    retry.onclick=function(){validate();};
    requestForm.onsubmit=async function(event){
      event.preventDefault();if(!opened||busy||Date.now()<cooldownUntil)return;
      var address=email.value.trim().toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)){say('Email manzilini to‘g‘ri kiriting.',true);focus(email);return;}
      if(!options.online()){say('Tiklash havolasi uchun internetga ulaning.',true);return;}
      var run=generation;setBusy(true);say('Havola yuborilmoqda…',false);
      try{
        await auth('POST','/recover?redirect_to='+encodeURIComponent(options.redirect),{email:address});
        if(!opened||generation!==run)return;
        cooldownUntil=Date.now()+60000;
        say('Agar bu emailda hisob mavjud bo‘lsa, tiklash havolasi yuborildi. Kiruvchi va Spam xatlarini tekshiring.',false);
      }catch(error){
        if(!opened||generation!==run)return;
        if(error.status===429||/rate_limit/.test(error.code||'')){
          cooldownUntil=Date.now()+60000;say('So‘rovlar soni cheklandi. Bir daqiqadan keyin qayta urinib ko‘ring.',true);
        }else if(error.code==='user_not_found'||error.code==='email_not_found'){
          cooldownUntil=Date.now()+60000;say('Agar bu emailda hisob mavjud bo‘lsa, tiklash havolasi yuborildi. Kiruvchi va Spam xatlarini tekshiring.',false);
        }else say('Havolani yuborib bo‘lmadi. Internet yoki email xizmati bilan muammo bo‘lishi mumkin. Keyinroq qayta urinib ko‘ring.',true);
      }finally{if(opened&&generation===run)setBusy(false);}
    };
    updateForm.onsubmit=async function(event){
      event.preventDefault();if(!opened||busy||!token||!account)return;
      var value=password.value;
      if(value.length<8){say('Yangi parol kamida 8 belgidan iborat bo‘lishi kerak.',true);focus(password);return;}
      if(value!==confirm.value){say('Parollar bir xil emas.',true);focus(confirm);return;}
      if(!options.online()){say('Parolni yangilash uchun internetga ulaning.',true);return;}
      var run=generation, bearer=token, address=account.email||'';
      setBusy(true);say('Parol yangilanmoqda…',false);
      try{
        await auth('PUT','/user',{password:value},bearer);
        if(!opened||generation!==run)return;
        // A successful update is followed by revocation of refresh sessions. Never log in with the recovery token.
        token=null;clearPasswords();email.value=address;
        logout(bearer,'global');
        cancel('Parolingiz yangilandi. Yangi parol bilan kiring.');
      }catch(error){
        if(!opened||generation!==run)return;
        if(error.status===401||error.status===403||/session_not_found|jwt_expired/.test(error.code||'')){
          clearCredential();requestStage('Tiklash seansi tugadi. Emailga yangi havola yuboring.',true);
        }else if(error.code==='reauthentication_needed'||error.code==='reauthentication_not_valid'){
          clearCredential();requestStage('Server yangi tasdiqlash havolasini talab qildi. Yana havola yuboring.',true);
        }else if(error.code==='same_password'){
          say('Yangi parol oldingi paroldan farqli bo‘lishi kerak.',true);
        }else if(error.code==='weak_password'||error.status===422){
          say('Parol xavfsizlik talablariga mos emas. Uzunroq va kuchliroq parol tanlang.',true);
        }else say('Parolni yangilab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.',true);
      }finally{if(opened&&generation===run)setBusy(false);}
    };
    return {openIntent:openIntent,isOpen:function(){return opened;}};
  }
  root.DeutschbekPasswordRecovery={mount:mount};
})(window);
