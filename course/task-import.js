/* Files are parsed on-device, then previewed; no original document upload. */
(function(w){
 'use strict';
 const C=w.DBTaskCore, LIMIT=8*1024*1024;
 const scriptLoads={};
 function script(url,global){
   if(w[global])return Promise.resolve(w[global]);
   if(!scriptLoads[url])scriptLoads[url]=new Promise((ok,no)=>{
     const s=document.createElement('script');s.src=url;s.async=true;
     s.onload=()=>w[global]?ok(w[global]):no(Error('Fayl o‘qigich ochilmadi.'));
     s.onerror=()=>no(Error('Fayl o‘qigich yuklanmadi. Internetni tekshiring.'));
     document.head.appendChild(s);
   }).catch(e=>{delete scriptLoads[url];throw e;});
   return scriptLoads[url];
 }
 function xml(text){
   const d=new DOMParser().parseFromString(text,'application/xml');
   if(d.getElementsByTagName('parsererror').length)throw Error('Excel fayli shikastlangan.');
   return d;
 }
 function nodes(el,k){return [...el.getElementsByTagNameNS('*',k)];}
 function cellIndex(ref){let i=0;for(const ch of (ref.match(/^[A-Z]+/)||['A'])[0])i=i*26+ch.charCodeAt(0)-64;return i-1;}
 async function readXlsx(buf){
   const Zip=await script('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js','JSZip');
   const z=await Zip.loadAsync(buf);
   let unpacked=0;
   async function read(path){
     const f=z.file(path);if(!f)return null;
     const size=f._data?.uncompressedSize;
     if(size>4*1024*1024||(unpacked+=size||0)>16*1024*1024)throw Error('Excel ichidagi matn juda katta.');
     const s=await f.async('string');if(s.length>4000000)throw Error('Excel juda katta.');return xml(s);
   }
   const wb=await read('xl/workbook.xml'),rel=await read('xl/_rels/workbook.xml.rels'),ss=await read('xl/sharedStrings.xml');
   if(!wb||!rel)throw Error('Excel (.xlsx) tuzilmasi topilmadi.');
   const strings=ss?nodes(ss,'si').map(si=>nodes(si,'t').map(t=>t.textContent).join('')):[];
   const links=new Map(nodes(rel,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
   const out=[];
   for(const sheet of nodes(wb,'sheet').slice(0,30)){
     const rid=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheet.getAttribute('r:id');
     const target=links.get(rid);if(!target)continue;
     const path=target.startsWith('/')?target.slice(1):'xl/'+target;
     if(!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path))continue;
     const doc=await read(path);if(!doc)continue;
     const name=sheet.getAttribute('name')||'';
     if(C.section(name))out.push('['+name+']');
     for(const row of nodes(doc,'row')){
       const values=[];
       for(const c of nodes(row,'c')){
         const idx=cellIndex(c.getAttribute('r')||'A');if(idx>20)continue;
         const v=nodes(c,'v')[0]?.textContent||'', t=c.getAttribute('t');
         values[idx]=t==='s'?(strings[+v]||''):t==='inlineStr'?nodes(c,'t').map(n=>n.textContent).join(''):v;
       }
       if(values.some(Boolean))out.push(values.join(' | ').replace(/(?:\s*\|\s*)+$/,''));
       if(out.length>5000)throw Error('Excel 5 000 qatordan katta.');
     }
   }
   return out.join('\n');
 }
 async function readPdf(buf){
   const base='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
   const pdfjs=await import(base+'pdf.min.mjs');
   pdfjs.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
   const job=pdfjs.getDocument({data:new Uint8Array(buf),isEvalSupported:false,disableFontFace:true,useSystemFonts:true});
   let pdf;
   try{
     pdf=await job.promise;if(pdf.numPages>100)throw Error('PDF 100 sahifadan katta.');
     const lines=[];
     for(let i=1;i<=pdf.numPages;i++){
       const page=await pdf.getPage(i), content=await page.getTextContent();let line='',y=null;
       for(const item of content.items){
         if(typeof item.str!=='string')continue;
         const iy=item.transform?.[5];
         if(line&&y!==null&&Math.abs(iy-y)>3){lines.push(line);line='';}
         if(item.str)line+=(line?' ':'')+item.str;y=iy;
         if(item.hasEOL){lines.push(line);line='';y=null;}
       }
       if(line)lines.push(line);page.cleanup();
     }
     const result=lines.join('\n');
     if(!result.trim())throw Error('PDF skanerlangan rasm bo‘lishi mumkin. Matnli PDF yoki Word fayl yuboring.');
     return result;
   }finally{if(pdf)await pdf.destroy();else await job.destroy();}
 }
 async function fileText(file){
   if(!file||!file.size)throw Error('Fayl bo‘sh.');
   if(file.size>LIMIT)throw Error('Fayl hajmi 8 MB dan oshmasin.');
   const ext=file.name.split('.').pop().toLowerCase();
   if(ext==='txt'||ext==='csv'){
     const text=await file.text();return ext==='csv'?C.csvText(text):text;
   }
   const buf=await file.arrayBuffer();
   if(ext==='docx'){
     const m=await loadMammoth(), res=await m.convertToHtml({arrayBuffer:buf},{convertImage:m.images.imgElement(()=>Promise.resolve({src:''}))});
     const doc=new DOMParser().parseFromString('<html><body>'+res.value+'</body></html>','text/html');
     const lines=[];
     function plain(n){return [...n.childNodes].map(c=>c.nodeType===3?c.nodeValue:c.nodeType===1?(c.tagName.toLowerCase()==='br'?'\n':plain(c)):'').join('').replace(/\u00a0/g,' ').trim();}
     for(const el of doc.body.children){
       const tag=el.tagName.toLowerCase();
       if(tag==='table')for(const row of el.querySelectorAll('tr'))lines.push([...row.children].map(plain).join(' | ').replace(/(?:\s*\|\s*)+$/,''));
       else if(tag==='ul'||tag==='ol')for(const li of el.querySelectorAll('li'))lines.push(plain(li));
       else lines.push(plain(el));
     }
     return lines.join('\n');
   }
   if(ext==='xlsx')return readXlsx(buf);
   if(ext==='pdf')return readPdf(buf);
   throw Error('DOCX, XLSX, matnli PDF, CSV yoki TXT faylni tanlang.');
 }
 w.DBTaskImport={fileText,readXlsx,readPdf};
})(window);
