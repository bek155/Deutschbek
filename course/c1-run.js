// The first C1 section loads its reading collection on demand.
var c1Collection;
var c1Loading;

function c1Home(){
  exStop();
  $("#view").innerHTML='<button class="back" id="bk">‹ Darajalar</button><h2>C1 darajasi</h2>'+
    '<button class="lv" id="c1-artikel"><i>📖</i><div><span lang="de">Artikel lesen</span><small>70 ta mavzu</small></div></button>';
  $("#bk").onclick=home;
  $("#c1-artikel").onclick=c1Topics;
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
    c1Loading=fetch("./course/c1-lesen.json?v=250").then(function(response){
      if(!response.ok)throw new Error("C1 collection unavailable");
      return response.json();
    }).then(function(articles){
      if(!Array.isArray(articles)||articles.length!==70||!articles.every(function(article){
        return article.title&&article.paras.length&&article.words.length===50&&article.grammar.length===2&&article.quiz.length===10;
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
  $("#bk").onclick=c1Topics;
  sections.forEach(function(section,k){$("#a"+k).onclick=section[2];});
  window.scrollTo(0,0);
}

function c1Read(i){
  exStop();
  var article=c1Collection[i];
  $("#view").innerHTML='<button class="back" id="bk">‹ '+(i+1)+'-mavzu</button><h2 lang="de">'+esc(article.title)+'</h2>'+
    '<button class="btn alt" id="c1-listen" type="button">🔊 Butun maqolani tinglash</button>'+
    '<p class="m" id="c1-audio-status" role="status"></p>'+
    '<p class="m">'+article.length+' so‘z</p><article lang="de" id="c1-text">'+
    article.paras.map(function(text){return '<p class="art">'+esc(text)+'</p>';}).join("")+'</article>'+
    c1Source(article)+'<h3>Matnning o‘zbekcha tahlili</h3><p class="dp">'+esc(article.analysis)+'</p>'+
    '<h3>Grammatika va qo‘llanish</h3>'+article.grammar.map(function(rule){
      return '<section class="card"><h4>'+esc(rule.title)+'</h4><p>'+esc(rule.note)+'</p><p lang="de">'+esc(rule.example)+
        '</p><p class="m">'+esc(rule.use)+'</p></section>';
    }).join("")+'<h3>Mustaqil mashq</h3><p class="dp">'+esc(article.practice)+'</p>'+
    '<button class="btn" id="go">Mavzu testiga o‘tish</button>';
  store.set(lessonProgressKey("done","C1",i,"r"),1);
  $("#bk").onclick=function(){c1Lesson(i);};
  $("#go").onclick=function(){c1TopicTest(i);};
  c1Listen(article,$("#c1-listen"),$("#c1-audio-status"));
  window.scrollTo(0,0);
}

function c1Listen(article,button,status){
  var speaking=false, run=0;
  var synth=window.speechSynthesis;
  function stop(){
    run++;
    speaking=false;
    if(synth)synth.cancel();
    button.textContent="🔊 Butun maqolani tinglash";
    status.textContent="";
  }
  button.onclick=function(){
    if(speaking){stop();return;}
    if(!synth||!window.SpeechSynthesisUtterance){
      status.textContent="Bu brauzerda maqolani ovozli o‘qish mavjud emas.";
      return;
    }
    var chunks=[];
    article.paras.forEach(function(paragraph){
      // Short utterances avoid the browser's long-utterance cutoff.
      var words=paragraph.split(/\s+/), part="";
      words.forEach(function(word){
        if(part.length+word.length>155){chunks.push(part);part="";}
        part+=(part?" ":"")+word;
      });
      if(part)chunks.push(part);
    });
    var current=++run;
    var voice=synth.getVoices().find(function(candidate){return /^de(?:[-_]|$)/i.test(candidate.lang);});
    if(synth.getVoices().length&&!voice){
      status.textContent="Qurilmangizda nemischa TTS ovozini yoqing.";
      return;
    }
    synth.cancel();
    speaking=true;
    button.textContent="⏹ Tinglashni to‘xtatish";
    status.textContent="Maqola o‘qilmoqda…";
    function next(index){
      if(current!==run||!button.isConnected)return;
      if(index===chunks.length){stop();status.textContent="Maqola tugadi.";return;}
      var utterance=new SpeechSynthesisUtterance(chunks[index]);
      utterance.lang="de-DE";
      if(voice)utterance.voice=voice;
      utterance.rate=.9;
      utterance.onend=function(){next(index+1);};
      utterance.onerror=function(){
        if(current!==run)return;
        stop();
        status.textContent="Ovoz ijro etilmadi. Nemischa TTS ovozini tekshiring.";
      };
      synth.speak(utterance);
    }
    next(0);
  };
  EX.variantCleanup=stop;
}

function c1Words(i){
  exStop();
  var article=c1Collection[i];
  store.set(lessonProgressKey("done","C1",i,"w"),1);
  $("#view").innerHTML='<button class="back" id="bk">‹ '+(i+1)+'-mavzu</button><h2>Mavzudagi so‘zlar ('+article.words.length+' ta)</h2>'+
    article.words.map(function(row){
      return '<div class="card"><b lang="de">'+esc(row[0])+'</b><p>'+esc(row[1])+'</p><p class="m" lang="de">'+esc(row[3])+'</p></div>';
    }).join("")+c1Source(article)+'<button class="btn" id="c1-test">So‘zlar testi</button>';
  $("#bk").onclick=function(){c1Lesson(i);};
  $("#c1-test").onclick=function(){c1WordTest(i);};
  window.scrollTo(0,0);
}

function c1WordQuestions(words){
  return shuf(words.map(function(row){
    var deToUz=Math.random()<.5, side=deToUz?1:0;
    var wrong=shuf(words.filter(function(other){return other!==row;})).slice(0,3).map(function(other){return other[side];});
    return {
      q:"„"+row[1-side]+"“ — "+(deToUz?"o‘zbekcha ma’nosi?":"nemischasi?"),
      o:[row[side]].concat(wrong), example:row[3], noSpeech:true
    };
  }));
}

function c1TopicQuestions(article){
  return article.quiz.map(function(row){
    return {q:row[0],o:row[1],e:row[2],example:row[3],noSpeech:true};
  });
}

function c1Quiz(i,questions,key){
  exStop();
  quiz("C1",i,{quiz:questions,key:key,onBack:function(){c1Lesson(i);}},0,0);
  window.scrollTo(0,0);
}

function c1TopicTest(i){
  c1Quiz(i,c1TopicQuestions(c1Collection[i]),"x");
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
