// Deutschbek's original Goethe-format practice exams.
function runGoetheExam(item, skill, key, back) {
  var practice=EX.mode==="practice";
  var objective=skill==="lesen"||skill==="hoeren";
  var speaking=skill==="sprechen";
  var questions=[], tracks=[];
  var view=$("#view");
  var open=true, finished=false, preparing=speaking, timer, playback, recorder, stream, micPending=false;
  var recordingUrls=[];
  var draftKey=gmK("exdraft:"+key);
  var drafts=store.get(draftKey)||[];
  var resultKey="exdone:"+key;

  function picture(icon,label){
    return '<span role="img" aria-label="'+esc(label)+'">'+esc(icon)+'</span>';
  }

  function questionHtml(question, dropdown, unique, visualBank) {
    var i=questions.push(question)-1;
    var label=(i+1)+". "+esc(question.text);
    if(dropdown) {
      return '<div class="exq" data-answer="'+i+'"><label for="goethe-answer-'+i+'"><b>'+label+'</b></label>'+
        '<select id="goethe-answer-'+i+'" class="sel" '+(unique?'data-unique ':'')+'><option value="">Bitte wählen</option>'+
        question.options.map(function(option,j){
          return '<option value="'+j+'"'+(option.startsWith("0 ·")||option.startsWith("X ·")?' data-repeatable':'')+
            (visualBank?' aria-label="'+esc(option)+'"':'')+'>'+esc(visualBank?option[0]:option)+'</option>';
        }).join("")+'</select></div>';
    }
    return '<fieldset class="exq goethe-question" data-answer="'+i+'"><legend><b>'+label+'</b></legend>'+
      (question.pictures?'<div class="goethe-pictures">':'')+
      question.options.map(function(option,j){
        if(question.pictures){
          return '<label class="goethe-picture"><b>'+"ABC"[j]+'</b>'+
            picture(question.pictures[j],option)+'<input type="radio" name="goethe-'+i+'" value="'+j+'"></label>';
        }
        var text=question.options.length===3&&!/^[ABC] · /.test(option)?"ABC"[j]+" · "+option:option;
        return '<label><input type="radio" name="goethe-'+i+'" value="'+j+'"> <span>'+esc(text)+'</span></label>';
      }).join("")+(question.pictures?'</div>':'')+'</fieldset>';
  }

  function trackButton(track, label) {
    var index=tracks.push({path:track.audio, remaining:practice||!track.plays?Infinity:track.plays})-1;
    return '<button type="button" class="btn alt" data-track="'+index+'">'+esc(label)+'</button>'+
      '<p class="m goethe-count" data-track-count="'+index+'"></p>';
  }

  function objectiveHtml() {
    return item.parts.map(function(part,index){
      var body='<h3 id="goethe-part-'+index+'">'+esc(part.title)+'</h3><p>'+esc(part.instruction)+'</p>';
      if(part.text)body+='<div class="goethe-text">'+esc(part.text)+'</div>';
      if(part.visualBank){
        body+='<div class="goethe-pictures">'+part.visualBank.map(function(choice){
          return '<div class="goethe-picture"><b>'+esc(choice.letter)+'</b>'+picture(choice.icon,choice.label)+'</div>';
        }).join("")+'</div>';
      }
      if(part.tracks){
        body+=part.tracks.map(function(track,j){
          return trackButton(track,"🔊 Hörtext"+(part.tracks.length>1?" "+(j+1):""))+
            track.questions.map(function(question){
              return questionHtml(question,question.dropdown,question.unique,part.visualBank);
            }).join("");
        }).join("");
      }else{
        body+=part.questions.map(function(question){return questionHtml(question,part.unique,part.unique)}).join("");
      }
      return '<section class="card goethe-part" lang="de">'+body+'</section>';
    }).join("");
  }

  function writingHtml() {
    return item.tasks.map(function(task,index){
      return '<section class="card goethe-part"><h3 lang="de">'+esc(task.title)+'</h3>'+
        '<p class="m">Tavsiya: '+task.minutes+' daqiqa · taxminan '+task.words+' so‘z</p>'+
        '<p class="goethe-text" lang="de">'+esc(task.prompt)+'</p>'+
        '<label for="goethe-draft-'+index+'">Javobingiz</label>'+
        '<textarea id="goethe-draft-'+index+'" data-draft="'+index+'" lang="de" rows="8" spellcheck="'+(practice?"true":"false")+'">'+esc(drafts[index]||"")+'</textarea>'+
        '<small class="m" data-word-count="'+index+'"></small></section>';
    }).join("");
  }

  function speakingHtml() {
    return item.tasks.map(function(task,index){
      var body='<h3 lang="de">'+esc(task.title)+'</h3><p class="goethe-text" lang="de">'+esc(task.prompt)+'</p>';
      if(task.topics){
        body+='<fieldset class="goethe-question" lang="de"><legend>Thema wählen</legend>'+
          Object.keys(task.topics).map(function(topic){
            return '<label><input type="radio" name="goethe-topic" value="'+topic+'"'+(topic==="A"?" checked":"")+
              '> <span>'+topic+' · '+esc(task.topics[topic])+'</span></label>';
          }).join("")+'</fieldset>';
      }
      if(task.cue)body+='<p lang="de">'+esc(task.cue)+'</p>'+trackButton({audio:task.cueAudio},"🔊 Suhbatdoshni tinglash");
      if(task.partnerQuestions){
        body+=task.partnerQuestions.map(function(question,i){
          var label="🔊 Suhbatdosh savoli "+(i+1);
          return trackButton(question,label)+(practice?'<p lang="de">'+esc(question.text)+'</p>':'');
        }).join("");
      }
      if(task.cues){
        body+=Object.keys(task.cues).map(function(topic){
          return '<div data-cue="'+topic+'"'+(topic==="A"?"":" hidden")+'>'+
            '<p lang="de">'+esc(task.cues[topic])+'</p>'+trackButton({audio:task.cueAudio[topic]},"🔊 Suhbatdosh savoli")+'</div>';
        }).join("");
      }
      return '<section class="card goethe-part">'+body+'</section>';
    }).join("");
  }

  view.innerHTML='<section id="goethe-run">'+
    '<button type="button" class="back" id="goethe-back">‹ Variantlar</button><div class="mt"><h2 lang="de">'+esc(item.title)+'</h2>'+
    '<b class="extm" id="goethe-time"></b></div><p class="m">'+(practice?"Mashq rejimi":"Imtihon rejimi")+'</p>'+
    (speaking?'<div class="card"><p id="goethe-prep"></p><button type="button" class="btn alt" id="goethe-speak">Gapirishni boshlash</button></div>':'')+
    (objective?objectiveHtml():speaking?speakingHtml():writingHtml())+
    (speaking?'<div class="card"><button type="button" class="btn alt" id="goethe-record" disabled>🎙️ Yozishni boshlash</button>'+
      '<p id="goethe-mic" class="msg" role="status"></p><div id="goethe-recordings"></div></div>':'')+
    '<p id="goethe-status" class="m" role="status"></p><button type="button" class="btn" id="goethe-submit">'+
    (objective?"Natijani tekshirish":"Tugatish va namunani ko‘rish")+'</button><div id="goethe-result"></div></section>';

  var root=$("#goethe-run");
  function find(selector){return root.querySelector(selector)}
  function all(selector){return Array.from(root.querySelectorAll(selector))}
  function topic(){var chosen=find('input[name="goethe-topic"]:checked');return chosen?chosen.value:"A"}

  function clock(minutes, countdown, onEnd) {
    clearInterval(timer);
    var started=Date.now();
    function tick(){
      var elapsed=Date.now()-started;
      var seconds=countdown?Math.max(0,Math.ceil((minutes*60000-elapsed)/1000)):Math.floor(elapsed/1000);
      find("#goethe-time").textContent=fmt(seconds);
      if(countdown&&seconds===0){
        clearInterval(timer);
        onEnd();
      }
    }
    tick();
    timer=setInterval(tick,250);
  }

  function updateTracks() {
    all("[data-track]").forEach(function(button){
      var index=Number(button.dataset.track), track=tracks[index];
      button.disabled=finished||preparing||!!playback||track.remaining===0;
      find('[data-track-count="'+index+'"]').textContent=Number.isFinite(track.remaining)?"Qolgan tinglash: "+track.remaining:"";
    });
  }

  function stopPlayback() {
    if(!playback)return;
    var audio=playback;
    playback=null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }

  function playTrack(button) {
    var track=tracks[Number(button.dataset.track)];
    if(finished||preparing||playback||track.remaining===0)return;
    var audio=new Audio(track.path);
    playback=audio;
    updateTracks();
    function settle(message){
      if(playback!==audio)return;
      playback=null;
      if(!open)return;
      if(message)find("#goethe-status").textContent=message;
      updateTracks();
    }
    audio.onended=function(){settle()};
    audio.onerror=function(){settle("Audio yuklanmadi. Qayta urinib ko‘ring.")};
    audio.play().then(function(){
      if(playback!==audio)return;
      if(Number.isFinite(track.remaining))track.remaining--;
      find("#goethe-status").textContent="";
      updateTracks();
    }).catch(function(){settle("Audio ijro etilmadi. Qayta urinib ko‘ring.")});
  }

  function updateAnswers() {
    var fields=all("[data-unique]");
    var names=new Set(fields.filter(function(field){
      return field.value!==""&&!field.selectedOptions[0].hasAttribute("data-repeatable");
    }).map(function(field){return field.value}));
    fields.forEach(function(field){
      Array.from(field.options).forEach(function(option){option.disabled=option.value!==field.value&&names.has(option.value)});
    });
    var answered=all("[data-answer]").filter(function(block){
      var input=block.querySelector("select, input:checked");
      return input&&input.value!=="";
    }).length;
    find("#goethe-status").textContent="Belgilangan javoblar: "+answered+" / "+questions.length;
  }

  function updateDrafts() {
    drafts=all("[data-draft]").map(function(input,index){
      var count=(input.value.trim().match(/\S+/g)||[]).length;
      find('[data-word-count="'+index+'"]').textContent=count+" so‘z";
      return input.value;
    });
    store.set(draftKey,drafts);
  }

  function stopRecording(){
    if(recorder&&recorder.state==="recording")recorder.stop();
    if(!recorder&&stream)stream.getTracks().forEach(function(track){track.stop()});
  }

  function record(){
    if(micPending||finished||preparing)return;
    if(recorder){stopRecording();return;}
    var control=find("#goethe-record"), status=find("#goethe-mic");
    if(!navigator.mediaDevices||!window.MediaRecorder){
      status.textContent="Bu brauzerda ovoz yozish mavjud emas.";
      return;
    }
    micPending=true;
    control.disabled=true;
    navigator.mediaDevices.getUserMedia({audio:true}).then(function(input){
      if(!open||finished){input.getTracks().forEach(function(track){track.stop()});return;}
      stream=input;
      var chunks=[];
      var current=new MediaRecorder(input);
      recorder=current;
      current.ondataavailable=function(event){if(event.data.size)chunks.push(event.data)};
      current.onerror=function(){if(open)status.textContent="Ovoz yozishda xatolik yuz berdi.";};
      current.onstop=function(){
        input.getTracks().forEach(function(track){track.stop()});
        if(recorder===current){recorder=null;stream=null;}
        if(!open)return;
        control.textContent="🎙️ Yana yozish";
        control.disabled=finished;
        if(!chunks.length)return;
        var url=URL.createObjectURL(new Blob(chunks,{type:current.mimeType}));
        recordingUrls.push(url);
        var clip=document.createElement("audio");
        clip.controls=true;
        clip.src=url;
        clip.setAttribute("aria-label","Yozuv "+recordingUrls.length);
        find("#goethe-recordings").appendChild(clip);
        status.textContent="Yozuv tayyor. Uni shu yerda qayta tinglashingiz mumkin.";
      };
      current.start();
      control.textContent="⏹ Yozishni to‘xtatish";
      status.textContent="Yozilmoqda…";
    }).catch(function(){
      if(stream){stream.getTracks().forEach(function(track){track.stop()});stream=null;}
      recorder=null;
      if(open)status.textContent="Mikrofonni ochib bo‘lmadi. Brauzer ruxsatini tekshiring.";
    }).finally(function(){
      micPending=false;
      if(open)control.disabled=finished;
    });
  }

  function startSpeaking(){
    if(!preparing||finished)return;
    preparing=false;
    find("#goethe-prep").textContent="Gapirish boshlandi. Uch qismni ketma-ket bajaring.";
    find("#goethe-speak").hidden=true;
    find("#goethe-record").disabled=false;
    find("#goethe-submit").disabled=false;
    updateTracks();
    clock(item.mins,!practice,function(){finish(true)});
  }

  function finish(timedOut){
    if(finished)return;
    finished=true;
    clearInterval(timer);
    stopPlayback();
    stopRecording();
    updateTracks();
    find("#goethe-submit").hidden=true;
    var result=find("#goethe-result");
    if(timedOut)find("#goethe-status").textContent="Vaqt tugadi.";
    if(objective){
      var correct=0;
      all("[data-answer]").forEach(function(block,i){
        var input=block.querySelector("select, input:checked"), question=questions[i];
        var right=input&&input.value!==""&&Number(input.value)===question.answer;
        if(right)correct++;
        block.querySelectorAll("input, select").forEach(function(el){el.disabled=true});
        var note=document.createElement("p");
        note.className="msg "+(right?"goethe-right":"goethe-wrong");
        note.textContent=(right?"✓ ":"✗ ")+question.options[question.answer]+" · "+question.clue;
        block.appendChild(note);
      });
      var score=Math.round(100*correct/questions.length);
      store.set(resultKey,correct);
      var scoreNote=item.format==="goethe-a2"?
        "Ushbu bo‘lim bo‘yicha "+String(25*correct/questions.length).replace(".",",")+" / 25 ball.":
        "Mashq chegarasi: 60 ball / 100.";
      result.innerHTML='<section class="card"><h3>Natija: '+correct+' / '+questions.length+' · '+score+'%</h3>'+
        '<p class="m">'+esc(scoreNote)+'</p></section>';
      if(skill==="hoeren"){
        result.innerHTML+=item.parts.map(function(part){
          return '<details class="card"><summary>'+esc(part.title)+' · Transkript</summary>'+
            part.tracks.map(function(track){
              return '<p class="goethe-text" lang="de">'+esc(track.transcript)+'</p>';
            }).join("")+'</details>';
        }).join("");
      }
    }else{
      if(speaking){
        find("#goethe-speak").hidden=true;
        find("#goethe-record").disabled=true;
        all('input[name="goethe-topic"]').forEach(function(input){input.disabled=true});
        store.set(resultKey,1);
      }else{
        updateDrafts();
        all("[data-draft]").forEach(function(input){input.readOnly=true});
        store.set(resultKey,drafts.filter(function(draft){return draft.trim()}).length);
      }
      result.innerHTML='<h3>Namunaviy javoblar va o‘zini tekshirish</h3><p class="m">Javobingizni namuna va mezonlar bilan solishtiring.</p>'+
        item.tasks.map(function(task){
          return '<section class="card"><h4 lang="de">'+esc(task.title)+'</h4><p class="goethe-text" lang="de">'+
            esc(task.models?task.models[topic()]:task.model)+'</p>'+
            task.checks.map(function(check){return '<label class="goethe-check"><input type="checkbox"> '+esc(check)+'</label>'}).join("")+'</section>';
        }).join("");
    }
    result.scrollIntoView({block:"start"});
  }

  EX.variantCleanup=function(){
    open=false;
    clearInterval(timer);
    stopPlayback();
    stopRecording();
    recordingUrls.forEach(function(url){URL.revokeObjectURL(url)});
  };
  find("#goethe-back").onclick=back;
  find("#goethe-submit").onclick=function(){finish(false)};
  all("[data-track]").forEach(function(button){button.onclick=function(){playTrack(button)}});
  if(speaking){
    find("#goethe-speak").onclick=startSpeaking;
    find("#goethe-record").onclick=record;
    all('input[name="goethe-topic"]').forEach(function(input){input.onchange=function(){
      stopPlayback();
      all("[data-cue]").forEach(function(cue){cue.hidden=cue.dataset.cue!==topic()});
      updateTracks();
    }});
    find("#goethe-prep").textContent=practice?"Topshiriqlarni o‘qing, so‘ng gapirishni boshlang.":"Tayyorgarlik · "+item.prep+" daqiqa";
    find("#goethe-submit").disabled=true;
    if(practice)find("#goethe-time").textContent=fmt((item.prep||0)*60);
    else if(item.prep)clock(item.prep,true,startSpeaking);
    else startSpeaking();
  }else{
    if(objective){
      root.addEventListener("change",updateAnswers);
      updateAnswers();
    }else{
      root.addEventListener("input",updateDrafts);
      updateDrafts();
    }
    clock(item.mins,!practice,function(){finish(true)});
  }
  updateTracks();
  window.scrollTo(0,0);
}
