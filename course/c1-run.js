// The first C1 section loads its reading collection on demand.
var c1Collection;
var c1Loading;
var C1_COLLECTION_URL="./course/c1-lesen.json?v=253";

function c1Home(){
  exStop();
  const chapters=[
    ['Alltägliches','Kundalik hayot'],
    ['Hast du Worte?','Til va muloqot'],
    ['An die Arbeit!','Mehnat va kasb'],
    ['Wirtschaftsgipfel','Iqtisodiyot'],
    ['Ziele','Maqsadlar'],
    ['Gesund und munter','Salomatlik'],
    ['Recht so!','Huquq va adolat'],
    ['Du bist, was du bist','Shaxsiyat va qobiliyat'],
    ['Die schöne Welt der Künste','San’at olami'],
    ['Erinnerungen','Xotiralar']
  ];
  $("#view").innerHTML='<button class="back" id="bk">‹ Darajalar</button><h2>C1 darajasi</h2><p class="m">Aspekte neu C1 mavzulari asosidagi kurs</p>'+
    '<section class="asaka-group"><h3>Kapitel 1–10</h3>'+chapters.map(function(ch,k){
      const content=window['C1Kapitel'+(k+1)+'Content'];const available=typeof window['c1Kapitel'+(k+1)+'Home']==='function'&&!!content, info=available?content.lessons.length+' dars · '+content.lessons.reduce((n,l)=>n+l.words.length,0)+' so‘z':'Tayyorlanmoqda';
      return '<button type="button" class="lv" data-c1-chapter="'+(k+1)+'"'+(available?'':' aria-disabled="true"')+'><i>'+(k+1)+'</i><div><span lang="de" translate="no">Kapitel '+(k+1)+' · '+esc(ch[0])+'</span><small>'+esc(ch[1])+' · '+info+'</small></div></button>';
    }).join('')+'</section><h3 class="db-home-section">Tarixiy o‘qish</h3>'+
    '<button class="lv" id="c1-history"><i>🏛️</i><div><span lang="de" translate="no">Historische Geschichten</span><small>70 ta mavzu · 700–900 so‘z · C1</small></div></button>'+
    '<h3 class="db-home-section">Avvalgi C1 materiallari</h3>'+
    '<button class="lv" id="c1-artikel"><i>📖</i><div><span lang="de" translate="no">Artikel lesen</span><small>70 ta mavzu</small></div></button>'+
    '<button class="lv" id="c1-hoeren"><i>🎧</i><div><span lang="de" translate="no">Hören</span><small>1 / 70 ta mavzu tayyor</small></div></button>';
  $("#bk").onclick=home;
  document.querySelectorAll('[data-c1-chapter]').forEach(function(b){
    b.onclick=function(){const n=Number(b.dataset.c1Chapter);const open=window['c1Kapitel'+n+'Home'];if(typeof open==='function')open();else toast('Kurs yuklanmadi. Ilovani yangilang.');};
  });
  $("#c1-history").onclick=function(){if(typeof window.c1HistoryHome==="function")window.c1HistoryHome();else toast("Tarixiy darslar yuklanmadi. Ilovani yangilang.");};
  $("#c1-artikel").onclick=c1Topics;
  $("#c1-hoeren").onclick=c1HoerenTopics;
  window.scrollTo(0,0);
}

function c1Topics(){
  exStop();
  var view=$("#view");
  view.innerHTML='<button class="back" id="bk">‹ C1</button><h2 lang="de">Artikel lesen</h2>'+
    '<p class="m" id="c1-status" role="status"></p>';
  $("#bk").onclick=c1Home;
  var marker=$("#c1-status");
  if(c1Collection){
    var list='<div class="grid" data-level="C1" data-plan="'+currentPlan()+'">';
    c1Collection.forEach(function(item,i){
      var done=store.get(lessonProgressKey("done","C1",i,"f"))!=null, locked=isLocked("C1",i);
      list+='<button class="tp'+(done?' done':'')+(locked?' lk':'')+'" type="button" data-c1-topic="'+i+
        '" data-i="'+i+'" aria-label="'+(i+1)+'-mavzu">'+(locked?'💎<small>'+(i+1)+'</small>':i+1)+'</button>';
    });
    marker.insertAdjacentHTML("beforebegin",'<p class="m">💎 Sizda <b id="gbal">'+gmBal()+'</b></p>');
    // Keep the unlock prompt above the list, where both mouse and keyboard users can reach it.
    marker.id="tm";
    marker.insertAdjacentHTML("afterend",list+'</div>');
    mountOfflinePronunciation(view,c1Collection,"C1",marker.nextElementSibling);
    view.querySelectorAll("[data-c1-topic]").forEach(function(button){
      button.onclick=function(){
        var i=Number(button.dataset.c1Topic);
        if(isLocked("C1",i)){
          lockAsk("C1",i,function(){c1Lesson(i);});
          if(marker.textContent)marker.scrollIntoView({block:"nearest"});
          return;
        }
        c1Lesson(i);
      };
    });
    return;
  }
  marker.textContent="Maqolalar yuklanmoqda…";
  if(!c1Loading){
    c1Loading=fetch(C1_COLLECTION_URL).then(function(response){
      if(!response.ok)throw new Error("C1 collection unavailable");
      return response.json();
    }).then(function(articles){
      if(!Array.isArray(articles)||articles.length!==70||!articles.every(function(article){
        return article.title&&article.audio&&article.paras.length&&article.words.length===50&&article.grammar.length===2&&article.quiz.length===10;
      }))throw new Error("Unexpected C1 collection");
      c1Collection=articles;
    }).finally(function(){c1Loading=null;});
  }
  c1Loading.then(function(){
    if(marker.isConnected)c1Topics();
  }).catch(function(){
    if(!marker.isConnected)return;
    marker.textContent="Maqolalarni yuklab bo‘lmadi.";
    marker.insertAdjacentHTML("afterend",'<button class="btn alt" id="c1-retry">Qayta yuklash</button>');
    $("#c1-retry").onclick=c1Topics;
  });
}

function c1Source(article){
  if(!article.source)return '<p class="m">Deutschbek uchun yozilgan maqola.</p>';
  return '<p class="m">Qisqartirilgan matn. Mualliflar — Wikipedia ishtirokchilari. <a href="'+esc(article.source)+
    '" target="_blank" rel="noopener noreferrer">'+esc(article.sourceTitle)+'</a> · '+
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></p>';
}

function c1Lesson(i){
  exStop();
  var article=c1Collection[i];
  var sections=[
    ["📖 1. Mavzuni o‘qish","r",function(){c1Read(i);}],
    ["📝 2. Mavzu testi ("+article.quiz.length+" savol)","x",function(){c1TopicTest(i);}],
    ["🔤 3. Mavzudagi so‘zlar ("+article.words.length+" ta)","w",function(){c1Words(i);}],
    ["✍️ 4. Mavzudagi so‘zlar testi","words",function(){c1WordTest(i);}],
    ["🏆 5. Umumiy test (30 savol)","f",function(){c1FinalTest(i);}]
  ];
  $("#view").innerHTML='<button class="back" id="bk">‹ Artikel lesen</button><h2>'+(i+1)+'-mavzu: <span lang="de">'+
    esc(article.title)+'</span></h2>'+sections.map(function(section,k){
      var done=store.get(lessonProgressKey("done","C1",i,section[1]))!=null;
      return '<button class="btn'+(k?' alt':'')+'" id="a'+k+'">'+section[0]+(done?' ✓':'')+'</button>';
    }).join("");
  mountOfflinePronunciation($("#view"),[article]);
  $("#bk").onclick=c1Topics;
  sections.forEach(function(section,k){$("#a"+k).onclick=section[2];});
  window.scrollTo(0,0);
}

function c1Read(i){
  exStop();
  var article=c1Collection[i];
  $("#view").innerHTML='<button class="back" id="bk">‹ '+(i+1)+'-mavzu</button><h2 lang="de">'+esc(article.title)+'</h2>'+
    '<button class="btn alt" id="c1-listen" type="button">🔊 Butun maqolani tinglash</button>'+
    '<audio id="c1-article-audio" preload="none" controls hidden aria-label="Nemischa maqola"></audio>'+
    '<button class="btn alt" id="c1-offline" type="button">Audioni oflayn uchun yuklash</button>'+
    '<p class="m" id="c1-audio-status" role="status"></p>'+
    '<p class="m">'+article.length+' so‘z</p><article lang="de" id="c1-text">'+
    article.paras.map(function(text){return '<p class="art">'+esc(text)+'</p>';}).join("")+'</article>'+
    c1Source(article)+'<h3>Matnning o‘zbekcha tahlili</h3><p class="dp">'+esc(article.analysis)+'</p>'+
    '<h3>Grammatika va qo‘llanish</h3>'+article.grammar.map(function(rule){
      return '<section class="card"><h4>'+esc(rule.title)+'</h4><p>'+esc(rule.note)+'</p><p lang="de">'+esc(rule.example)+
        '</p><p>'+esc(rule.detail)+'</p><ul>'+rule.examples.map(function(example){
          return '<li><b lang="de">'+esc(example[0])+'</b><br>'+esc(example[1])+'</li>';
        }).join("")+'</ul><p class="m">'+esc(rule.use)+'</p></section>';
    }).join("")+'<h3>Mustaqil mashq</h3><p class="dp">'+esc(article.practice)+'</p>'+
    '<button class="btn" id="go">Mavzu testiga o‘tish</button>';
  store.set(lessonProgressKey("done","C1",i,"r"),1);
  $("#bk").onclick=function(){c1Lesson(i);};
  $("#go").onclick=function(){c1TopicTest(i);};
  c1Listen(article.audio,$("#c1-listen"),$("#c1-article-audio"),$("#c1-offline"),$("#c1-audio-status"));
  window.scrollTo(0,0);
}

function c1Listen(url,button,audio,download,status){
  var cacheName="deutschbek-offline-audio";
  audio.src=url;
  audio.style.width="100%";
  button.onclick=function(){
    if(!audio.paused){audio.pause();return;}
    audio.hidden=false;
    audio.play().catch(function(error){
      if(error.name!=="AbortError"&&audio.isConnected)status.textContent="Audio ijro etilmadi. Internetni tekshirib, qayta urinib ko‘ring.";
    });
  };
  function updateButton(){button.textContent=audio.paused?"🔊 Butun maqolani tinglash":"⏸ Tinglashni to‘xtatib turish";}
  audio.onplay=audio.onpause=audio.onended=updateButton;
  audio.onplaying=function(){status.textContent="Nemischa maqola sun’iy ovozda o‘qilmoqda."};
  function markDownloaded(){
    download.textContent="Audio oflayn uchun yuklangan ✓";
    download.disabled=true;
  }
  if(!window.caches){download.hidden=true;}
  else{
    caches.open(cacheName).then(function(cache){return cache.match(url);}).then(function(response){
      if(response)markDownloaded();
    }).catch(function(){});
    download.onclick=async function(){
      download.disabled=true;
      status.textContent="Audio yuklanmoqda…";
      try{
        var cache=await caches.open(cacheName);
        await cache.add(url);
        markDownloaded();
        status.textContent="";
      }catch(error){
        download.disabled=false;
        status.textContent="Yuklash amalga oshmadi. Internetni tekshirib, qayta urinib ko‘ring.";
      }
    };
  }
  EX.variantCleanup=function(){audio.pause();};
}

function c1Words(i){
  exStop();
  var article=c1Collection[i];
  wview("C1",i,{
    title:article.title,
    words:article.words.map(function(row){return row.slice(0,2);}),
    onBack:function(){c1Lesson(i);}
  },"words","Mavzudagi so‘zlar","w");
}

function c1WordQuestions(words){
  return shuf(words.map(function(row){
    var deToUz=Math.random()<.5, side=deToUz?1:0;
    var wrong=shuf(words.filter(function(other){return other!==row;})).slice(0,3).map(function(other){return other[side];});
    return {
      q:"„"+row[1-side]+"“ — "+(deToUz?"o‘zbekcha ma’nosi?":"nemischasi?"),
      o:[row[side]].concat(wrong), example:row[3], optionLang:deToUz?"uz":"de", noSpeech:true
    };
  }));
}

function c1TopicQuestions(article){
  return article.quiz.map(function(row){
    return {q:row[0],o:row[1],e:row[2],example:row[3],lang:"de",noSpeech:true};
  });
}

function c1Quiz(i,questions,key,reading){
  exStop();
  quiz("C1",i,{quiz:questions,key:key,reading:reading,onBack:function(){c1Lesson(i);}});
  window.scrollTo(0,0);
}

function c1TopicTest(i){
  var article=c1Collection[i];
  c1Quiz(i,c1TopicQuestions(article),"x",article.paras);
}

function c1WordTest(i){
  c1Quiz(i,c1WordQuestions(c1Collection[i].words),"words");
}

function c1FinalTest(i){
  var article=c1Collection[i], questions=c1TopicQuestions(article);
  finalIntro("C1",i,{
    final:questions.concat(c1WordQuestions(article.words).slice(0,30-questions.length)),
    onBack:function(){c1Lesson(i);}
  });
}

