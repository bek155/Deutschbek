const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname,'..'), web = path.join(__dirname,'www');
fs.rmSync(web,{recursive:true,force:true}); fs.mkdirSync(web);
for(const name of ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','course','exam']){
  fs.cpSync(path.join(root,name),path.join(web,name),{recursive:true});
}
const index=path.join(web,'index.html');
let html=fs.readFileSync(index,'utf8');
function replace(old,next){if(!html.includes(old))throw new Error('Missing integration anchor: '+old);html=html.replace(old,next);}
const enabled=fs.existsSync(path.join(__dirname,'google-services.json'));
if(enabled){
 const config=JSON.parse(fs.readFileSync(path.join(__dirname,'google-services.json'),'utf8'));
 if(!config.client?.some(c=>c.client_info?.android_client_info?.package_name==='uz.deutschbek.app'))throw Error('Firebase package ID mismatch');
}
replace('var APP_VERSION =','window.DEUTSCHBEK_CAPACITOR = true; window.DEUTSCHBEK_FCM_CONFIGURED = '+enabled+';\nvar APP_VERSION =');
replace('if(window.DeutschbekAutoUpdate){','if(!window.DEUTSCHBEK_CAPACITOR && window.DeutschbekAutoUpdate){');
replace('}else if("serviceWorker" in navigator){','}else if(!window.DEUTSCHBEK_CAPACITOR && "serviceWorker" in navigator){');
replace('if(window.matchMedia&&matchMedia("(display-mode: standalone)").matches||navigator.standalone){ ih.textContent="Ilova o‘rnatilgan ✔"; }','if(true){ ih.textContent="Android APK · o‘rnatilgan ✔"; }');
fs.writeFileSync(index,html);
console.log('Prepared bundled Deutschbek; FCM:',enabled);
