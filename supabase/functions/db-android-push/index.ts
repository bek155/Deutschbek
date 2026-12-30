// Admin-only FCM HTTP v1 sender. Keep FCM_SERVICE_ACCOUNT_JSON in Edge secrets.
const base=Deno.env.get("SUPABASE_URL")!;
const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,apikey,content-type","Access-Control-Allow-Methods":"POST,OPTIONS"};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:cors});
const b64=(value:Uint8Array)=>btoa(String.fromCharCode(...value)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const json64=(value:unknown)=>b64(new TextEncoder().encode(JSON.stringify(value)));
async function oauth(sa:{client_email:string;private_key:string;project_id:string}){
 const now=Math.floor(Date.now()/1000);
 const unsigned=json64({alg:"RS256",typ:"JWT"})+"."+json64({iss:sa.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600});
 const pem=sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
 const key=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(unsigned));
 const res=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:unsigned+"."+b64(new Uint8Array(signature))})});
 if(!res.ok)throw Error("Google authorization failed");
 return (await res.json()).access_token;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return reply({message:"Method not allowed"},405);
 try{
 const authorization=req.headers.get("authorization")||"";
 if(!authorization.startsWith("Bearer "))return reply({message:"Kirish kerak"},401);
 const userHeaders={apikey:anon,Authorization:authorization,"Content-Type":"application/json"};
 const auth=await fetch(base+"/auth/v1/user",{headers:userHeaders});
 if(!auth.ok)return reply({message:"Kirish kerak"},401);
 const admin=await fetch(base+"/rest/v1/rpc/chat_is_admin",{method:"POST",headers:userHeaders,body:"{}"});
 if(!admin.ok||await admin.json()!==true)return reply({message:"Admin ruxsati kerak"},403);
 const content=await req.text();if(content.length>4096)return reply({message:"Xabar juda uzun"},400);
 let input;try{input=JSON.parse(content)}catch{return reply({message:"JSON xato"},400);}
 if(typeof input.title!=="string"||typeof input.body!=="string")return reply({message:"Sarlavha va matn kerak"},400);
 const title=input.title.trim(),body=input.body.trim(),target=input.target;
 if(!title||title.length>80||!body||body.length>300||typeof target!=="string"||(target!=="all"&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target)))return reply({message:"Maydonlarni tekshiring"},400);
 const secret=Deno.env.get("FCM_SERVICE_ACCOUNT_JSON");
 if(!secret)return reply({message:"Firebase server kaliti hali sozlanmagan"},503);
 const sa=JSON.parse(secret);
 if(!/^[a-z0-9-]+$/.test(sa.project_id))throw Error("Invalid project");
 const h={apikey:service,Authorization:"Bearer "+service};
 const cutoff=new Date(Date.now()-90*86400000).toISOString();
 const query=new URLSearchParams({select:"token",updated_at:"gte."+cutoff,limit:"501",order:"token"});
 if(target!=="all")query.set("user_id","eq."+target);
 const rows=await fetch(base+"/rest/v1/db_android_push_devices?"+query,{headers:h});
 if(!rows.ok)throw Error("Registry unavailable");
 const devices=await rows.json();
 if(devices.length>500)return reply({message:"500 dan ko‘p qurilma: guruhlarga bo‘lib yuboring"},409);
 if(!devices.length)return reply({sent:0,failed:0,devices:0});
 const access=await oauth(sa);
 let sent=0,failed=0;
 for(let i=0;i<devices.length;i+=20)await Promise.all(devices.slice(i,i+20).map(async(d:{token:string})=>{
   try{
   const r=await fetch("https://fcm.googleapis.com/v1/projects/"+sa.project_id+"/messages:send",{method:"POST",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json"},body:JSON.stringify({message:{token:d.token,notification:{title,body},android:{priority:"high",ttl:"3600s"}}})});
   if(r.ok){sent++;return;}
   failed++;
   const error=await r.json().catch(()=>null);
   if(error?.error?.details?.some((x:{errorCode?:string})=>x.errorCode==="UNREGISTERED"))await fetch(base+"/rest/v1/db_android_push_devices?"+new URLSearchParams({token:"eq."+d.token}),{method:"DELETE",headers:h});
   }catch{failed++;}
 }));
 return reply({sent,failed,devices:devices.length});
 }catch{return reply({message:"Bildirishnoma yuborilmadi. Server sozlamalarini tekshiring."},500);}
});
