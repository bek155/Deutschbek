// Export every original Kapitel 1 item that has a listening button.
global.window = {};
require('../course/c1-kapitel2.js');
require('../course/c1-kapitel1.js');
const chapter=Number(process.argv[2]||1);
if(![1,2].includes(chapter))throw Error('Invalid chapter');
const { lessons, grammar, essays } = window['C1Kapitel'+chapter+'Content'];
const items = {};
const pad=n=>String(n+1).padStart(2,'0');
function add(id,text){if(typeof text!=='string'||!text.trim())throw Error('Missing text: '+id);items[id]=text.trim();}
lessons.forEach((l,i)=>{
  const n=pad(i);
  add('text-'+n,l.text);
  add('opinion-'+n,l.opinion);
  l.words.forEach((w,j)=>add('word-'+n+'-'+pad(j),w[0]));
  l.ex.forEach((x,j)=>add('answer-'+n+'-'+pad(j),x[2]));
});
grammar.forEach((g,i)=>g.examples.forEach((r,j)=>add('grammar-'+pad(i)+'-'+pad(j),r[0])));
essays.forEach((a,i)=>add('essay-'+pad(i),a[3]));
if(Object.keys(items).length!==(chapter===1?388:274))throw Error('Unexpected audio count: '+Object.keys(items).length);
console.log(JSON.stringify(items));
