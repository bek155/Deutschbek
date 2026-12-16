function c1HoerenTopics(){
  exStop();
  var sample=C1_HOEREN_SAMPLE;
  var done=store.get(lessonProgressKey("done","C1",0,"hoeren"))!=null||
    store.get(lessonProgressKey("done","C1",0,"hoerenRush"))!=null;
  var grid='<button class="tp'+(done?' done':'')+'" id="c1-hoeren-first" type="button" aria-label="1-mavzu: '+
    esc(sample.title)+'">1</button>';
  for(var n=2;n<=70;n++){
    grid+='<button class="tp" type="button" disabled aria-label="'+n+'-mavzu hali tayyor emas">'+n+'</button>';
  }
  $("#view").innerHTML='<button class="back" id="bk">‹ C1</button><h2 lang="de">Hören</h2>'+
    '<p class="m">1-mavzu tayyor. Qolgan mavzular keyin qo‘shiladi.</p><div class="grid c1-hoeren-grid">'+grid+'</div>';
  $("#bk").onclick=c1Home;
  $("#c1-hoeren-first").onclick=c1HoerenLesson;
  window.scrollTo(0,0);
}

function c1HoerenLesson(){
  exStop();
  var lesson=C1_HOEREN_SAMPLE;
  $("#view").innerHTML='<button class="back" id="bk">‹ Hören</button>'+
    '<h2>1-mavzu: <span lang="de">'+esc(lesson.title)+'</span></h2><p class="m">'+esc(lesson.description)+'</p>'+
    '<section class="card"><h3>Audioni tinglash</h3><audio id="c1-hoeren-audio" controls preload="metadata" src="'+esc(lesson.audio)+
    '"></audio><p class="m">Nemischa audio sun’iy ovozda.</p></section>'+
    '<details class="card" id="c1-hoeren-text"><summary>Nemischa transkript</summary>'+
    lesson.transcript.map(function(turn){
      return '<p lang="de"><b>'+esc(turn[0])+':</b> '+esc(turn[1])+'</p>';
    }).join("")+'</details>'+
    '<button class="btn" id="c1-hoeren-test">Izohli test · '+lesson.questions.length+' savol</button>'+
    '<button class="btn alt" id="c1-hoeren-rush">⚡ Tezkor test</button>'+
    '<p class="m">Har savolga 40 soniya. Ketma-ket to‘g‘ri javoblarni kuzating.</p>';
  var audio=$("#c1-hoeren-audio");
  EX.variantCleanup=function(){audio.pause();};
  $("#bk").onclick=c1HoerenTopics;
  $("#c1-hoeren-test").onclick=function(){
    exStop();
    var questions=lesson.questions.map(function(question){return Object.assign({lang:"de"},question);});
    quiz("C1",0,{quiz:questions,key:"hoeren",onBack:c1HoerenLesson});
    window.scrollTo(0,0);
  };
  $("#c1-hoeren-rush").onclick=c1HoerenRush;
  window.scrollTo(0,0);
}

function c1HoerenRush(){
  exStop();
  var lesson=C1_HOEREN_SAMPLE, questions=lesson.questions;
  var index=0, score=0, streak=0, bestStreak=0, timer;
  var seconds=40;

  function showScore(){
    var key=lessonProgressKey("done","C1",0,"hoerenRush");
    if(store.get(key)==null||store.get(key)<score)store.set(key,score);
    actAdd(1,0,0);
    sync();
    $("#view").innerHTML='<button class="back" id="bk">‹ Hören darsi</button>'+
      '<section class="c1-rush"><h2>Natija: '+score+' / '+questions.length+'</h2>'+
      '<p>Eng uzun ketma-ketlik: '+bestStreak+' ta to‘g‘ri javob</p>'+
      '<button class="btn" id="rush-again">Qayta urinish</button></section>';
    $("#bk").onclick=c1HoerenLesson;
    $("#rush-again").onclick=c1HoerenRush;
  }

  function showQuestion(){
    if(index===questions.length){showScore();return;}
    var q=questions[index], deadline=Date.now()+seconds*1000;
    var choices=shuf(q.o), answered=false;
    var markup='<button class="back" id="bk">‹ Hören darsi</button><section class="c1-rush">'+
      '<div class="c1-rush-meta"><span>Savol '+(index+1)+' / '+questions.length+'</span><span>Ketma-ket: '+streak+'</span></div>'+
      '<div class="c1-rush-time"><progress id="rush-progress" max="'+seconds+'" value="'+seconds+'" aria-label="Qolgan vaqt"></progress>'+
      '<span id="rush-time">'+seconds+' s</span></div>'+
      '<h2 lang="de">'+esc(q.q)+'</h2><div class="c1-rush-options">'+choices.map(function(choice,n){
        return '<button class="btn alt" type="button" data-rush-choice="'+n+'"><span aria-hidden="true">'+
          String.fromCharCode(65+n)+'</span><strong lang="de">'+esc(choice)+'</strong></button>';
      }).join("")+'</div><div id="rush-feedback" aria-live="polite"></div></section>';
    $("#view").innerHTML=markup;
    $("#bk").onclick=c1HoerenLesson;
    var options=Array.from(document.querySelectorAll("[data-rush-choice]"));
    var bar=$("#rush-progress"), time=$("#rush-time");
    function submit(choice,timedOut){
      if(answered)return;
      answered=true;
      clearInterval(timer);
      var correct=!timedOut&&choice===q.o[0];
      if(correct){score++;streak++;bestStreak=Math.max(streak,bestStreak);}
      else streak=0;
      options.forEach(function(button,n){
        button.disabled=true;
        if(choices[n]===q.o[0])button.classList.add("ok");
        else if(choices[n]===choice)button.classList.add("no");
      });
      $("#rush-feedback").innerHTML='<p><b>'+(timedOut?'Vaqt tugadi.':correct?'To‘g‘ri!':'Noto‘g‘ri.')+
        '</b> '+esc(q.e)+'</p><button type="button" class="btn" id="rush-next">'+
        (index+1===questions.length?'Natijani ko‘rish':'Keyingi savol')+'</button>';
      $("#rush-next").onclick=function(){index++;showQuestion();window.scrollTo(0,0);};
    }
    options.forEach(function(button,n){
      button.onclick=function(){submit(choices[n],Date.now()>=deadline);};
    });
    timer=setInterval(function(){
      var left=Math.max(0,(deadline-Date.now())/1000);
      bar.value=left;
      time.textContent=Math.ceil(left)+" s";
      if(!left)submit(null,true);
    },100);
  }
  EX.variantCleanup=function(){clearInterval(timer);};
  showQuestion();
  window.scrollTo(0,0);
}
