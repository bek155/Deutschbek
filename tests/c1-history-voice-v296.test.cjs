const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('course/c1-history.js','utf8');
const source=src.slice(src.indexOf('  const voiceId'),src.indexOf('  function refreshVoiceOptions'));
const ctx=vm.createContext({});
vm.runInContext(source+'\nthis.chooseVoice=chooseVoice;',ctx);
const defaultVoice={name:'Telefon ovozi',voiceURI:'device',default:true,localService:true,lang:'de-DE'};
const other={name:'Boshqa ovoz',voiceURI:'other',localService:true,lang:'de-DE'};
const remote={name:'Network voice',voiceURI:'remote',localService:false,lang:'de-DE'};
test('voice follows German device default, and explicit selection persists',()=>{
  assert.equal(ctx.chooseVoice([other,defaultVoice,remote],'',false),defaultVoice);
  assert.equal(ctx.chooseVoice([other,defaultVoice,remote],'other',false),other);
});
test('offline selection always favors available local speech',()=>{
  assert.equal(ctx.chooseVoice([remote,defaultVoice],'remote',true),defaultVoice);
  assert.equal(ctx.chooseVoice([remote], 'remote',true),undefined);
});
test('history voice not overridden by pre-recorded flashcard clips',()=>{
  assert.match(src,/play:text=>speak\(\[text\],false\)/);
  assert.match(src,/saveVoice\(e.target.value\)/);
  assert.match(src,/u.lang=chosen\?\.lang\|\|'de-DE'/);
});
