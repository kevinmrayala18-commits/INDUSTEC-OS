/* INDUSTEC OS v0.9: Supabase Auth REST con sesión renovable cifrada en Android.
   No almacenar claves de usuario, access tokens ni refresh tokens en localStorage. */
(()=>{'use strict';
const SETTINGS='industec_os_v08_settings';
const SECURE_KEY='industec_os_supabase_refresh_v1';
let session=null,expiresAt=0,refreshTask=null,restoreTask=null,persistenceWarning='';
const cfg=()=>({url:'https://icfqepuureyxsaxtvgok.supabase.co',key:'sb_publishable_yv4-0Q_3ELo48Wg_8a-7cw_5rSnpq49'});
function base(){const c=cfg();if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url)||!c.key)throw Error('Configuración de Supabase inválida');if(/service_role|sb_secret_/i.test(c.key))throw Error('No se permiten claves privadas en la aplicación');return c}
function nativeStore(){return window.Capacitor?.isNativePlatform?.()?window.INDUSTEC_SECURE_STORAGE:null}
async function storeRefresh(token){
 const secure=nativeStore();
 if(!secure){persistenceWarning='La sesión automática requiere la APK con almacenamiento seguro.';return false}
 try{
  await secure.set({key:SECURE_KEY,value:token});
  persistenceWarning='';return true;
 }catch(e){persistenceWarning='No se pudo guardar la sesión cifrada en este dispositivo.';return false}
}
async function clearStoredRefresh(){
 const secure=nativeStore();if(secure)try{await secure.remove({key:SECURE_KEY})}catch(e){console.warn('INDUSTEC: no se pudo borrar la sesión almacenada')}
}
function saveSession(s){
 if(!s?.access_token||!s?.refresh_token||!s?.user?.id)throw Error('El servidor no devolvió una sesión válida');
 session=s;
 expiresAt=s.expires_at?Number(s.expires_at)*1000:Date.now()+Number(s.expires_in||3600)*1000;
 return s;
}
async function refreshToken(refresh){
 const c=base();
 const response=await fetch(c.url+'/auth/v1/token?grant_type=refresh_token',{
  method:'POST',headers:{apikey:c.key,'Content-Type':'application/json'},
  body:JSON.stringify({refresh_token:refresh})
 });
 let data={};try{data=await response.json()}catch{}
 if(!response.ok){
  const msg=data?.error_description||data?.msg||data?.message||'No fue posible renovar la sesión';
  const e=new Error(msg);e.status=response.status;
  throw e;
 }
 saveSession(data);
 await storeRefresh(data.refresh_token);
 return session;
}
async function renew(refresh){
 if(!refreshTask)refreshTask=refreshToken(refresh).catch(async err=>{if(err.status===400||err.status===401){session=null;expiresAt=0;await clearStoredRefresh()}throw err}).finally(()=>{refreshTask=null});
 return refreshTask;
}
async function restoreSession(){
 if(session)return true;
 if(restoreTask)return restoreTask;
 restoreTask=(async()=>{
  const secure=nativeStore();
  if(!secure)return false;
  let token;
  try{token=(await secure.get({key:SECURE_KEY}))?.value}catch{return false}
  if(!token)return false;
  try{await renew(token);return true}
  catch(err){
   // No destruir sesiones ante cortes de conexión o errores temporales.
   if(err.status===400||err.status===401){await clearStoredRefresh();session=null;expiresAt=0}
   return false;
  }
 })().finally(()=>{restoreTask=null});
 return restoreTask;
}
async function ensureSession(){
 const local=window.INDUSTEC_AUTH?.getUser?.();
 if(local&&session&&local.id!==session.user.id&&local.role!=='Administrador')throw Error('La cuenta local no coincide con la sesión remota. Cierra sesión y entra con tu correo de empresa.');
 if(!session)await restoreSession();
 if(!session)throw Error('Inicia sesión en Supabase desde Almacenamiento.');
 if(Date.now()>=expiresAt-60000)await renew(session.refresh_token);
 return session;
}
async function request(path,{method='GET',body,token,headers={}}={}){
 const c=base(),authPath=path.startsWith('/auth/v1/token');
 if(!authPath&&!token)await ensureSession();
 const execute=async bearer=>{
  const res=await fetch(c.url+path,{method,headers:{apikey:c.key,Authorization:'Bearer '+bearer,'Content-Type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body)});
  const raw=await res.text();let obj;try{obj=raw?JSON.parse(raw):null}catch{obj=raw}
  return {res,obj};
 };
 let {res,obj}=await execute(authPath?c.key:(token||session?.access_token||c.key));
 if(res.status===401&&!authPath&&!token&&session?.refresh_token){
  await renew(session.refresh_token);
  ({res,obj}=await execute(session.access_token));
 }
 if(!res.ok)throw Error(obj?.msg||obj?.message||obj?.error_description||'Error Supabase '+res.status);
 return obj;
}
async function signIn(identifier,password){
 if(restoreTask)await restoreTask;
 const login=String(identifier||'').trim().toLowerCase();
 let result;
 if(login.endsWith('@industec.com')){
  // La clave se verifica en Supabase Auth; el identificador no es un correo real.
  const c=base();
  const response=await fetch(c.url+'/functions/v1/industec-login',{
   method:'POST',headers:{apikey:c.key,'Content-Type':'application/json'},
   body:JSON.stringify({identifier:login,password})
  });
  result=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(result?.error||'No se pudo iniciar sesión');
 }else{
  result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:login,password}});
 }
 saveSession(result);
 await storeRefresh(result.refresh_token);
 return {user:result.user};
}
async function signOut(){
 const old=session;
 session=null;expiresAt=0;
 await clearStoredRefresh();
 if(old?.access_token){
  const c=base();
  try{await fetch(c.url+'/auth/v1/logout',{method:'POST',headers:{apikey:c.key,Authorization:'Bearer '+old.access_token}})}catch(e){console.warn('Sesión local cerrada; sin conexión para invalidar sesión remota')}
 }
}
async function profile(){await ensureSession();const rows=await request('/rest/v1/profiles?select=id,organization_id,full_name,role,active&id=eq.'+encodeURIComponent(session.user.id));const p=rows?.[0];if(!p?.active||!p.organization_id)throw Error('Tu cuenta no tiene un perfil activo vinculado a la empresa.');return p}
async function team(action,payload={}){
 await ensureSession();
 const c=base();
 const res=await fetch(c.url+'/functions/v1/industec-team',{
  method:'POST',headers:{apikey:c.key,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
  body:JSON.stringify({action,...payload})
 });
 let body={};try{body=await res.json()}catch{}
 if(!res.ok)throw Error(body.error||'No fue posible actualizar los usuarios de la empresa');
 return body;
}
async function sendPasswordRecovery(email){
 const c=base();
 const res=await fetch(c.url+'/functions/v1/industec-recovery',{
  method:'POST',
  headers:{apikey:c.key,'Content-Type':'application/json'},
  body:JSON.stringify({email:String(email).trim().toLowerCase()})
 });
 let data={};try{data=await res.json()}catch{}
 if(!res.ok)throw Error(data.error||'No se pudo enviar la solicitud. Revisa tu conexión.');
 return data;
}
async function updatePassword(newPassword){
 const s=await ensureSession();const c=base();
 if(String(newPassword).length<10)throw Error('La contraseña debe tener por lo menos 10 caracteres');
 const res=await fetch(c.url+'/auth/v1/user',{method:'PUT',
 headers:{apikey:c.key,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},
 body:JSON.stringify({password:newPassword})});
 if(!res.ok)throw Error('No se pudo actualizar la contraseña');
 return true;
}
async function updateEmail(nextEmail){
 const current=await ensureSession(),c=base();
 const email=String(nextEmail||'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.endsWith('@industec.com'))throw Error('Escribe un correo electrónico real para recuperación. @industec.com solo se usa como identificador interno.');
 const res=await fetch(c.url+'/auth/v1/user',{method:'PUT',
  headers:{apikey:c.key,Authorization:'Bearer '+current.access_token,'Content-Type':'application/json'},
  body:JSON.stringify({email})});
 if(!res.ok){
  let data={};try{data=await res.json()}catch{}
  throw Error(data.msg||data.message||'No se pudo solicitar el cambio de correo');
 }
 return true;
}
async function test(){const p=await profile();return 'Conectado a Supabase · Rol: '+p.role}
async function listProviders(){const p=await profile();return request('/rest/v1/suppliers?select=*&organization_id=eq.'+encodeURIComponent(p.organization_id)+'&order=created_at.desc')}
async function addProvider(values){const p=await profile();if(p.role!=='Administrador')throw Error('Solo el administrador puede registrar proveedores');const v={...values,organization_id:p.organization_id,created_by:session.user.id};for(const k of Object.keys(v))if(v[k]==='')v[k]=null;if(v.website&&!/^https?:\/\//i.test(v.website))throw Error('El enlace debe empezar con https://');return request('/rest/v1/suppliers',{method:'POST',headers:{Prefer:'return=representation'},body:v})}
async function deleteProvider(id){const p=await profile();if(p.role!=='Administrador')throw Error('Acceso no autorizado');return request('/rest/v1/suppliers?id=eq.'+encodeURIComponent(id)+'&organization_id=eq.'+encodeURIComponent(p.organization_id),{method:'DELETE'})}
async function uploadFile(bucket,path,blob){
 await ensureSession();const c=base();
 const upload=async()=>fetch(c.url+'/storage/v1/object/'+encodeURIComponent(bucket)+'/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{apikey:c.key,Authorization:'Bearer '+session.access_token,'Content-Type':blob.type||'application/octet-stream','x-upsert':'false'},body:blob});
 let res=await upload();
 if(res.status===401){await renew(session.refresh_token);res=await upload()}
 if(!res.ok)throw Error('No se pudo subir archivo: '+(await res.text()).slice(0,300));
 return res.json();
}
async function downloadFile(bucket,path){
 await ensureSession();const c=base();
 const load=async()=>fetch(c.url+'/storage/v1/object/authenticated/'+encodeURIComponent(bucket)+'/'+path.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:c.key,Authorization:'Bearer '+session.access_token}});
 let res=await load();if(res.status===401){await renew(session.refresh_token);res=await load()}
 if(!res.ok)throw Error('No se pudo recuperar archivo ('+res.status+'): '+(await res.text()).slice(0,180));
 return res.blob();
}
window.OS08_CLOUD={team,sendPasswordRecovery,updatePassword,updateEmail,currentEmail:()=>session?.user?.email||'',downloadFile,uploadFile,signIn,signOut,restoreSession,hasSession:()=>!!session,
 userId:()=>session?.user?.id,profile,db:(path,opts)=>request('/rest/v1'+path,opts),test,listProviders,addProvider,deleteProvider,
 persistenceWarning:()=>persistenceWarning,secureStorageAvailable:()=>!!nativeStore()};
void restoreSession();
})();