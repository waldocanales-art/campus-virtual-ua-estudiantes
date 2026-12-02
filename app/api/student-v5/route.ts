import {NextResponse} from 'next/server';
import {createHmac,timingSafeEqual} from 'node:crypto';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const VALIDAR='https://autonoma-del-peru.app.n8n.cloud/webhook/validar-credencial-carga-grupo-epg';
const COOKIE='hawks_v5_session';
const ttl=900;
const clean=(v:unknown)=>String(v??'').trim();
const norm=(v:unknown)=>clean(v).toLowerCase();
function reply(data:unknown,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}
function config(){const url=process.env.HAWKS_V5_WEBHOOK,secret=process.env.HAWKS_V5_WEBHOOK_SECRET,key=process.env.HAWKS_V5_SESSION_SECRET;
 if(process.env.HAWKS_V5_ENABLED!=='true'||!url||!secret||!key||secret.length<32||key.length<32||key===secret)return null;
 try{const u=new URL(url);if(u.protocol!=='https:'||u.hostname!=='autonoma-del-peru.app.n8n.cloud'||u.pathname!=='/webhook/hawks-student-v5-core'||u.search||u.hash)return null;}catch{return null;}return {url,secret,key};}
function sign(s:string,key:string){return createHmac('sha256',key).update(s).digest('base64url')}
function token(sheet:string,key:string){const p=Buffer.from(JSON.stringify({sheet,exp:Math.floor(Date.now()/1000)+ttl})).toString('base64url');return p+'.'+sign(p,key)}
function read(req:Request,key:string){try{const raw=req.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';const [p,s,...extra]=raw.split('.');if(!p||!s||extra.length)return null;const a=Buffer.from(s),b=Buffer.from(sign(p,key));if(a.length!==b.length||!timingSafeEqual(a,b))return null;const v=JSON.parse(Buffer.from(p,'base64url').toString());return typeof v.sheet==='string'&&v.sheet.length>0&&v.exp>Math.floor(Date.now()/1000)?v.sheet:null}catch{return null}}
function sameOrigin(req:Request){return req.headers.get('origin')===new URL(req.url).origin}
async function load(sheet:string,c:NonNullable<ReturnType<typeof config>>){
 const r=await fetch(c.url,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-HAWKS-Key':c.secret},body:JSON.stringify({sheet_id:sheet}),signal:AbortSignal.timeout(15000)});
 const j=await r.json();if(!r.ok||j?.ok!==true||clean(j.sheet_id)!==sheet)return reply({ok:false,message:'No se pudo verificar el expediente. Contacta a coordinación.'},502);
 const safe=(v:unknown,n=1000)=>typeof v==='string'?v.slice(0,n):'';
 const phase=/^F[1-6]$/.test(j.fase)?j.fase:'SIN_FASE';
 const events=(Array.isArray(j.events)?j.events:[]).filter((e:any)=>e&&typeof e.event_id==='string'&&typeof e.fecha==='string'&&Number.isFinite(Date.parse(e.fecha))).slice(0,100).map((e:any)=>({event_id:safe(e.event_id,200),fecha:safe(e.fecha,40),tipo:safe(e.tipo,80),fase:safe(e.fase,10),titulo:safe(e.titulo,160),resumen:safe(e.resumen,2000),fuente:safe(e.fuente,80)}));
 return reply({ok:true,sheet_id:sheet,grupo:safe(j.grupo,200),programa:safe(j.programa,200),fase:phase,subetapa:safe(j.subetapa,160),events,limited:j.limited===true,generated_at:safe(j.generated_at,40)});
}
export async function POST(req:Request){const c=config();if(!c)return reply({ok:false,message:'V5.0 aún no está habilitada.'},503);if(!sameOrigin(req))return reply({ok:false},403);
 try{const b=await req.json();if([b?.grupo,b?.usuario,b?.codigo].some(v=>typeof v!=='string'||!v.trim()||v.length>200))return reply({ok:false,message:'Completa las credenciales.'},400);
 const vr=await fetch(VALIDAR,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({usuario_carga:b.usuario.trim(),codigo_carga:b.codigo.trim()}),signal:AbortSignal.timeout(10000)});
 const v=await vr.json();const auth=v?.body||v;const sheet=clean(auth?.sheet_id);
 if(!vr.ok||auth?.ok!==true||!sheet||![norm(sheet),norm(auth.grupo)].includes(norm(b.grupo)))return reply({ok:false,message:'Credenciales incorrectas.'},401);
 const out=await load(sheet,c);if(out.ok)out.cookies.set(COOKIE,token(sheet,c.key),{httpOnly:true,secure:true,sameSite:'strict',path:'/api/student-v5',maxAge:ttl});return out;
 }catch{return reply({ok:false,message:'Servicio temporalmente no disponible.'},502)}}
export async function GET(req:Request){const c=config();if(!c)return reply({ok:false,message:'V5.0 aún no está habilitada.'},503);const sheet=read(req,c.key);if(!sheet)return reply({ok:false,message:'Inicia sesión nuevamente.'},401);try{return await load(sheet,c)}catch{return reply({ok:false,message:'Servicio temporalmente no disponible.'},502)}}
export async function DELETE(req:Request){if(!sameOrigin(req))return reply({ok:false},403);const r=reply({ok:true});r.cookies.set(COOKIE,'',{httpOnly:true,secure:true,sameSite:'strict',path:'/api/student-v5',maxAge:0});return r;}
