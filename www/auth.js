/* INDUSTEC OS v0.7 - usuarios locales demostrativos. NO seguridad de producción. */
(function(){
'use strict';
const USER_KEY='industec_os_v07_users';
const SESSION_KEY='industec_os_v07_session';
const REMEMBER_KEY='industec_os_remember_email_v09';
const ROLE_PRESETS={
 'Administrador':['usuarios','programacion','asignar','registros','observaciones','historial','informes','aprobar','costos','respaldo'],
 'Supervisor':['asignar','registros','observaciones','historial','informes','revisar'],
 'Técnico':['registros','observaciones','historial','informes']
};
const labels={usuarios:'Administrar usuarios',programacion:'Crear programaciones',asignar:'Asignar trabajos',registros:'Registro técnico',observaciones:'Observaciones y soluciones',historial:'Historial',informes:'Informe técnico',aprobar:'Aprobar informes',costos:'Ver costos',respaldo:'Respaldo local',revisar:'Revisar informes'};
const ALL=Object.keys(labels);
let current=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=()=>{try{const x=JSON.parse(localStorage.getItem(USER_KEY)||'[]');return Array.isArray(x)?x:[]}catch{return []}};
const save=x=>{try{localStorage.setItem(USER_KEY,JSON.stringify(x));return true}catch{alert('No se pudo guardar usuarios.');return false}};
const can=p=>!!current&&(current.role==='Administrador'||current.permissions.includes(p));
function initialUsers(){if(load().length)return;save([{id:'admin',name:'Administrador',login:'admin',pin:'1234',role:'Administrador',permissions:[...ROLE_PRESETS.Administrador],active:true}]);}
function login(){
 document.getElementById('v07-login')?.remove();
 const root=document.createElement('div');root.id='v07-login';root.className='v07-login';
 root.innerHTML=`<form id="v07-login-form" class="v07-login-card"><img src="assets/isotipo.jpg" alt="Logo"><h2>Acceso a INDUSTEC OS</h2><p>Automatización y Electricidad Industrial</p><p>INDUSTRIAL TECHNOLOGY AJ E.I.R.L.</p><label>Usuario INDUSTEC o correo del administrador<input id="v07-login-name" autocomplete="username" required placeholder="usuario@industec.com"></label><label>Contraseña<input id="v07-pin" type="password" autocomplete="current-password" required placeholder="Contraseña"></label><label class="industec-remember"><input id="v07-remember" type="checkbox"> Recordar mi usuario en este dispositivo</label><button class="btn" type="submit">Ingresar</button><p id="v07-login-msg" role="status"></p><div class="industec-access-links"><button type="button" id="v07-recover">Recuperar contraseña</button><button type="button" id="v07-request">Solicitar cuenta técnica</button></div><p class="small">Los usuarios @industec.com son identificadores internos, no buzones de correo. Las cuentas autorizadas comparten trabajos entre dispositivos; admin local es demostrativo.</p></form>`;
 document.body.appendChild(root);
 const remembered=localStorage.getItem(REMEMBER_KEY)||'';
 if(remembered.includes('@')){
  root.querySelector('#v07-login-name').value=remembered;
  root.querySelector('#v07-remember').checked=true;
 }
 root.querySelector('form').onsubmit=async e=>{
 e.preventDefault();
 const loginName=root.querySelector('#v07-login-name').value.trim().toLowerCase();
 const password=root.querySelector('#v07-pin').value;
 const btn=e.target.querySelector('button[type=submit]');btn.disabled=true;
 const status=root.querySelector('#v07-login-msg');status.textContent='Validando acceso…';
 try{
  let u;
  if(loginName.includes('@')){
   if(!window.OS08_CLOUD)throw Error('Supabase no está disponible.');
   await window.OS08_CLOUD.signIn(loginName,password);
   let p;
   try{p=await window.OS08_CLOUD.profile()}catch(err){await window.OS08_CLOUD.signOut();throw err}
   if(!ROLE_PRESETS[p.role])throw Error('Rol de empresa no habilitado');
   u={id:p.id,login:loginName,name:p.full_name||loginName,role:p.role,permissions:[...ROLE_PRESETS[p.role]],active:true,remote:true};
  }else{
   u=load().find(x=>x.active!==false&&x.login.toLowerCase()===loginName&&x.pin===password);
   if(!u)throw Error('Usuario o contraseña incorrectos en este dispositivo');
  }
  const remember=root.querySelector('#v07-remember').checked;
  if(remember&&loginName.includes('@'))localStorage.setItem(REMEMBER_KEY,loginName);
  else localStorage.removeItem(REMEMBER_KEY);
  current=u;sessionStorage.setItem(SESSION_KEY,u.id);root.remove();
  opened=true;entering=false;page='inicio';render();welcome(u);
  if(u.remote&&window.OS09_SYNC?.download){
   void window.OS09_SYNC.download().then(()=>{if(current?.id===u.id)render()})
    .catch(err=>console.warn('No se recuperaron aún los trabajos remotos:',err));
  }
 }catch(err){status.textContent=err.message||'No se pudo ingresar'}
 finally{btn.disabled=false}
};
root.querySelector('#v07-recover').onclick=async()=>{
 const email=root.querySelector('#v07-login-name').value.trim();
 const out=root.querySelector('#v07-login-msg');
 if(!email.includes('@')){out.textContent='Escribe tu usuario interno o el correo real de la cuenta para solicitar recuperación.';return}
 try{const result=await window.OS08_CLOUD.sendPasswordRecovery(email);out.textContent=result?.message||'Si existe la cuenta recibirás instrucciones. Después de tres solicitudes, el administrador debe autorizar nuevas recuperaciones.'}
 catch(err){out.textContent='No se pudo enviar la recuperación; comprueba tu conexión.'}
};
root.querySelector('#v07-request').onclick=()=>{root.querySelector('#v07-login-msg').textContent='Pide al administrador que cree tu identificador @industec.com, vinculado a un correo real de recuperación, en Configuración → Usuarios.'};
}
function welcome(user){
 const name=String(user.name||user.login||'').trim();
 if(!name)return;
 const overlay=document.createElement('div');overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(5,32,53,.94);display:flex;align-items:center;justify-content:center;color:white;text-align:center;animation:industecFadeIn .35s ease';
 const card=document.createElement('div');card.style.cssText='padding:32px;max-width:85vw';
 const img=document.createElement('img');img.src='assets/isotipo.jpg';img.alt='INDUSTEC OS';img.style.cssText='width:100px;height:100px;object-fit:contain;border-radius:22px;margin:0 auto 20px;display:block';
 const title=document.createElement('h2');title.textContent='¡Bienvenido, '+name+'!';title.style.cssText='font-size:clamp(23px,4vw,36px);margin:0 0 10px';
 const subtitle=document.createElement('p');subtitle.textContent='INDUSTEC OS · Gestión técnica';subtitle.style.cssText='opacity:.8';
 card.append(img,title,subtitle);overlay.append(card);document.body.append(overlay);
 const style=document.createElement('style');style.textContent='@keyframes industecFadeIn{from{opacity:0;transform:scale(1.02)}to{opacity:1;transform:scale(1)}}';overlay.append(style);
 setTimeout(()=>overlay.remove(),1900);
}
function showSettings(html){
 let modal=document.getElementById('v07-settings-modal');if(modal)modal.remove();
 modal=document.createElement('div');modal.id='v07-settings-modal';modal.className='v07-settings-modal';
 modal.innerHTML='<div class="v07-settings-dialog" role="dialog" aria-modal="true" aria-label="Configuración"><header class="v07-settings-header"><strong>⚙ Configuración del sistema</strong><button type="button" id="v07-settings-close" aria-label="Cerrar">✕</button></header><div class="v07-settings-content">'+html+'</div></div>';
 document.body.appendChild(modal);modal.querySelector('#v07-settings-close').onclick=()=>modal.remove();
 modal.addEventListener('click',e=>{if(e.target===modal)modal.remove()});
}
window.INDUSTEC_SHOW_SETTINGS=showSettings;
function userPanel(){if(!can('usuarios')){alert('Acceso no autorizado.');return}
 const users=load();showSettings(`${window.OS08_SETTINGS_TABS||''}${heading('Usuarios y permisos','El administrador crea cuentas y define su nivel de autoridad.')}<section class="panel"><h2>Crear usuario</h2><form id="v07-user-form"><div class="formgrid"><label>Nombre<input name="name" required maxlength="80"></label><label>Usuario de ingreso<input name="login" required maxlength="30" pattern="[A-Za-z0-9._-]+"></label><label>Contraseña temporal<input name="pin" type="password" required minlength="4"></label><label>Nivel de autoridad<select name="role"><option>Administrador</option><option>Supervisor</option><option selected>Técnico</option></select></label></div><details><summary>Personalizar permisos (opcional)</summary><div id="v07-perms" class="v07-perms"></div></details><button class="btn">Crear usuario</button></form></section><section class="panel"><h2>Usuarios registrados</h2>${users.map(u=>`<article class="row"><div><b>${esc(u.name)}</b><small>${esc(u.login)} · ${esc(u.role)} · ${u.active===false?'Inactivo':'Activo'}</small></div><div class="actions"><button class="btn secondary" data-v07-reset="${esc(u.id)}">Cambiar clave</button>${u.id!=='admin'?`<button class="btn secondary" data-v07-toggle="${esc(u.id)}">${u.active===false?'Activar':'Desactivar'}</button>`:''}</div></article>`).join('')}</section>`);
 const form=document.getElementById('v07-user-form');const role=form.elements.role;const perms=document.getElementById('v07-perms');
 function updatePerms(){perms.innerHTML=ALL.map(p=>`<label class="v07-perm"><input type="checkbox" name="perm" value="${p}" ${ROLE_PRESETS[role.value].includes(p)?'checked':''}> ${labels[p]}</label>`).join('')};role.onchange=updatePerms;updatePerms();
 form.onsubmit=e=>{e.preventDefault();const data=new FormData(form);const login=String(data.get('login')).trim().toLowerCase();const all=load();if(all.some(u=>u.login.toLowerCase()===login)){alert('Este nombre de usuario ya existe');return}all.push({id:'u'+Date.now(),name:String(data.get('name')).trim(),login,pin:String(data.get('pin')),role:role.value,permissions:role.value==='Administrador'?[...ROLE_PRESETS.Administrador]:data.getAll('perm'),active:true});if(save(all))userPanel()};
 document.querySelectorAll('[data-v07-reset]').forEach(b=>b.onclick=()=>{const next=prompt('Nueva contraseña (mínimo 4 caracteres):');if(next===null)return;if(next.length<4){alert('Mínimo 4 caracteres');return}const all=load(),u=all.find(x=>x.id===b.dataset.v07Reset);if(!u)return;u.pin=next;if(save(all))alert('Contraseña actualizada')});
 document.querySelectorAll('[data-v07-toggle]').forEach(b=>b.onclick=()=>{const all=load(),u=all.find(x=>x.id===b.dataset.v07Toggle);if(!u)return;u.active=u.active===false?true:false;if(save(all))userPanel()});
 window.INDUSTEC_TEAM_PANEL?.mount?.();
}
function enhanceSelects(){
 // Permite escribir libremente en campos de tipo de servicio y modalidad,
 // conservando el name y el valor enviado por el formulario.
 document.querySelectorAll('select[name="tipo"],select[name="modalidad"]').forEach((select,i)=>{
  if(select.dataset.freeText==='1')return;
  const input=document.createElement('input');input.name=select.name;input.value=select.value;input.placeholder='Escribe o elige una opción';input.setAttribute('list','v07-options-'+i);
  const list=document.createElement('datalist');list.id='v07-options-'+i;list.innerHTML=Array.from(select.options).map(o=>`<option value="${esc(o.value||o.textContent)}"></option>`).join('');
  select.removeAttribute('name');select.style.display='none';select.dataset.freeText='1';select.after(input,list);
 });
}
function enhanceShell(){const shellEl=document.querySelector('.shell');if(!shellEl||!current)return;
 const top=shellEl.querySelector('.top');if(top){const item=document.createElement('div');item.className='v07-account';item.innerHTML=`<span>👤 ${esc(current.name)}</span> <button type="button" class="v07-settings-btn" id="v07-settings" aria-label="Configuración" title="Configuración y usuarios">⚙</button> <button type="button" class="btn secondary" id="v07-logout">Salir</button>`;top.appendChild(item);item.querySelector('#v07-settings').onclick=()=>{if(window.OS08_OPEN_SETTINGS)window.OS08_OPEN_SETTINGS();else userPanel()};item.querySelector('#v07-logout').onclick=()=>{void window.OS08_CLOUD?.signOut?.();current=null;sessionStorage.removeItem(SESSION_KEY);opened=false;page='inicio';login()}}
 const nav=shellEl.querySelector('.nav');if(nav){nav.querySelectorAll('[data-page]').forEach(b=>{const p=b.dataset.page;const perm=p==='programacion'?'programacion':p==='informe'?'informes':p==='historial'?'historial':p==='registros'?'registros':p==='observaciones'||p==='pendientes'?'observaciones':null;if(perm&&!can(perm))b.hidden=true})}
 if(!can('programacion'))document.querySelectorAll('#newtask').forEach(b=>{b.disabled=true;b.hidden=true});
 enhanceSelects();
}
function install(){initialUsers();
 enter=function(){login()};
 const oldShell=shell;shell=function(...args){const result=oldShell.apply(this,args);enhanceShell();return result};
 const oldGo=go;go=function(p){if(!current){login();return}if(p==='usuarios'){userPanel();return}const perm=p==='programacion'?'programacion':p==='informe'?'informes':p==='historial'?'historial':p==='registros'||p==='nuevo'?'registros':p==='observaciones'||p==='pendientes'?'observaciones':null;if(perm&&!can(perm)){alert('No tienes permiso para esta sección.');return}return oldGo(p)};
 const oldRender=render;render=function(){if(!opened)return splash();return oldRender()};
 const u=load().find(x=>x.id===sessionStorage.getItem(SESSION_KEY)&&x.active!==false);if(u){current=u;opened=true;page='inicio';render()}
 else{
  opened=false;page='inicio';login();
  // Al reabrir Android se reutiliza la sesión remota protegida en Keystore.
  void window.OS08_CLOUD?.restoreSession?.().then(async ready=>{
   if(!ready||current)return;
   try{
    const profile=await window.OS08_CLOUD.profile();
    if(!ROLE_PRESETS[profile.role])return;
    const remote={id:profile.id,name:profile.full_name||'Personal INDUSTEC',role:profile.role,
     permissions:[...ROLE_PRESETS[profile.role]],remote:true,active:true};
    current=remote;sessionStorage.setItem(SESSION_KEY,remote.id);
    document.getElementById('v07-login')?.remove();
    opened=true;page='inicio';render();
    void window.OS09_SYNC?.download?.().then(()=>{if(current?.id===remote.id)render()})
     .catch(error=>console.warn('Recuperación de trabajos pendiente',error));
   }catch(error){console.warn('La sesión remota todavía no se pudo activar',error)}
  }).catch(()=>{});
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.INDUSTEC_AUTH={openUsers:userPanel,getUser:()=>current?{id:current.id,name:current.name,role:current.role}:null,can};
})();