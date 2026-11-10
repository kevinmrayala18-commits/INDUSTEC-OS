/* INDUSTEC OS 0.8: cliente Supabase REST/Auth sin bibliotecas externas.
   La clave publishable es pública; NUNCA usar service_role/secret aquí.
   Esta integración es optativa y NO sincroniza aún los módulos antiguos. */
(()=>{'use strict';
const SETTINGS='industec_os_v08_settings';let session=null;
const cfg=()=>{let x={};try{x=JSON.parse(localStorage.getItem(SETTINGS)||'{}')}catch{};return {url:'https://icfqepuureyxsaxtvgok.supabase.co',key:'sb_publishable_yv4-0Q_3ELo48Wg_8a-7cw_5rSnpq49'}};
function base(){const c=cfg();if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url)||!c.key)throw Error('Configura la URL y la clave pública en Almacenamiento.');if(/service_role|sb_secret_/i.test(c.key))throw Error('No uses claves privadas en el navegador.');return c}
async function request(path,{method='GET',body,token,headers={}}={}){const c=base();const res=await fetch(c.url+path,{method,headers:{apikey:c.key,Authorization:'Bearer '+(token||session?.access_token||c.key),'Content-Type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body)});const raw=await res.text();let obj;try{obj=raw?JSON.parse(raw):null}catch{obj=raw}if(!res.ok)throw Error(obj?.msg||obj?.message||obj?.error_description||'Error Supabase '+res.status);return obj}
async function signIn(email,password){const s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(!s.access_token)throw Error('No se recibió una sesión válida');session=s;return s}
function signOut(){session=null}
async function profile(){if(!session)throw Error('Inicia sesión en Supabase primero');const rows=await request('/rest/v1/profiles?select=organization_id,role,active&id=eq.'+encodeURIComponent(session.user.id));const p=rows?.[0];if(!p?.active||!p.organization_id)throw Error('El usuario aún no tiene un perfil activo vinculado a una organización.');return p}
async function test(){const p=await profile();return 'Conectado a Supabase · Rol: '+p.role}
async function listProviders(){const p=await profile();return request('/rest/v1/suppliers?select=*&organization_id=eq.'+encodeURIComponent(p.organization_id)+'&order=created_at.desc')}
async function addProvider(values){const p=await profile();if(p.role!=='Administrador')throw Error('Solo el administrador puede registrar proveedores');const v={...values,organization_id:p.organization_id,created_by:session.user.id};for(const k of Object.keys(v))if(v[k]==='')v[k]=null;if(v.website&&!/^https?:\/\//i.test(v.website))throw Error('El enlace debe empezar con https://');return request('/rest/v1/suppliers',{method:'POST',headers:{Prefer:'return=representation'},body:v})}
async function deleteProvider(id){const p=await profile();if(p.role!=='Administrador')throw Error('Acceso no autorizado');return request('/rest/v1/suppliers?id=eq.'+encodeURIComponent(id)+'&organization_id=eq.'+encodeURIComponent(p.organization_id),{method:'DELETE'})}
window.OS08_CLOUD={signIn,signOut,hasSession:()=>!!session,userId:()=>session?.user?.id,profile,db:(path,opts)=>request('/rest/v1'+path,opts),test,listProviders,addProvider,deleteProvider};
})();
