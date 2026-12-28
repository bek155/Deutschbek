// Server-only Web Push dispatcher. Cron authenticates with a random Vault secret.
// No private key, service key, learner name or task title is sent to the browser.
import webpush from "npm:web-push@3.6.7";
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const modern = Deno.env.get("SUPABASE_SECRET_KEYS");
const key = legacy || (modern ? JSON.parse(modern).default : "");
const headers = {apikey:key,"Content-Type":"application/json",...(legacy?{Authorization:"Bearer "+legacy}:{})};
async function rpc(name:string,body:Record<string,unknown>={}) {
 const res=await fetch(URL_BASE+"/rest/v1/rpc/"+name,{method:"POST",headers,body:JSON.stringify(body)});
 if(!res.ok)throw new Error("RPC "+name+" "+res.status);
 const text=await res.text();return text?JSON.parse(text):null;
}
function same(a:string,b:string){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let n=x.length^y.length;for(let i=0;i<Math.max(x.length,y.length);i++)n|=(x[i]||0)^(y[i]||0);return n===0;}
function allowed(endpoint:string){
 try{const u=new URL(endpoint);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&/^(fcm\.googleapis\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|([a-z0-9-]+\.)?notify\.windows\.com)$/.test(u.hostname);}catch{return false;}
}
const titles:Record<string,string>={assigned:"Yangi vazifa berildi",due_soon:"Vazifa muddati yaqinlashdi",overdue:"Vazifa muddati tugadi",completed:"O‘quvchi vazifani tugatdi",writing_submitted:"Yangi Schreiben yuborildi",writing_reviewed:"Schreiben tekshirildi"};
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const supplied=req.headers.get("x-db-task-dispatch")||"";
 if(supplied.length!==43||!key)return new Response("Forbidden",{status:403});
 try{
   const cfg=await rpc("db_task_push_config");
   if(!cfg?.db_task_dispatch_secret||!same(supplied,cfg.db_task_dispatch_secret))return new Response("Forbidden",{status:403});
   webpush.setVapidDetails("https://bek155.github.io/Deutschbek/",cfg.db_task_vapid_public,cfg.db_task_vapid_private);
   const jobs=await rpc("db_task_push_claim")||[];
   let sent=0,failed=0;
   for(let i=0;i<jobs.length;i+=10)await Promise.all(jobs.slice(i,i+10).map(async(j:Record<string,unknown>)=>{
     let status=500;
     if(!allowed(String(j.endpoint)))status=410;
     else try{
       const payload=JSON.stringify({title:titles[String(j.kind)]||"Deutschbek",body:"Vazifalar bo‘limini oching.",tag:"deutschbek-task-"+j.notice_id,url:"./?tasks=1"});
       const r=await webpush.sendNotification({endpoint:String(j.endpoint),keys:{p256dh:String(j.p256dh),auth:String(j.auth)}},payload,{TTL:86400,timeout:10000});
       status=r.statusCode;
     }catch(err){status=Number((err as {statusCode?:number}).statusCode)||500;}
     if(status>=200&&status<300)sent++;else failed++;
     await rpc("db_task_push_finish",{p_notice:j.notice_id,p_subscription:j.subscription_id,p_status:status});
   }));
   return Response.json({claimed:jobs.length,sent,failed});
 }catch{return Response.json({error:"Dispatch failed"},{status:500});}
});
