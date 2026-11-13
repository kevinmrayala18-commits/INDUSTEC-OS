/* INDUSTEC OS v0.8: panel de configuración y preparación de nube. No sustituye todavía el login local. */
(function(){'use strict';
const SETTINGS='industec_os_v08_settings';
const defaults={company:'INDUSTRIAL TECHNOLOGY AJ E.I.R.L.',brand:'INDUSTEC AJ',phone:'',email:'',address:'',description:'Automatización y Electricidad Industrial',supabaseUrl:'https://icfqepuureyxsaxtvgok.supabase.co',supabaseAnonKey:'sb_publishable_yv4-0Q_3ELo48Wg_8a-7cw_5rSnpq49',animation:true};
const read=()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(SETTINGS)||'{}'),supabaseUrl:defaults.supabaseUrl,supabaseAnonKey:defaults.supabaseAnonKey}}catch{return {...defaults}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function pane(id,title,html){return `<section class="os08-pane" id="os08-${id}"><h2>${title}</h2>${html}</section>`}
function open(){
 const data=read();const tabs=[['empresa','Empresa'],['usuarios','Usuarios'],['preferencias','Preferencias'],['nube','Almacenamiento'],['proveedores','Proveedores']];
 const html=`<h1>Configuración de INDUSTEC OS</h1><p class="os08-help">v0.9 · Configuración central sin modificar los registros técnicos existentes.</p><nav class="os08-tabs">${tabs.map(([id,t])=>`<button type="button" data-tab="${id}">${t}</button>`).join('')}</nav>`+
 pane('empresa','Datos de la empresa',`<form id="os08-company"><div class="os08-fields">${[['company','Razón social'],['brand','Nombre comercial'],['phone','Teléfono'],['email','Correo electrónico'],['address','Dirección'],['description','Especialidad']].map(([k,l])=>`<label>${l}<input name="${k}" value="${esc(data[k])}" ${k==='email'?'type="email"':''}></label>`).join('')}</div><p><button class="btn">Guardar datos</button></p></form>`)+
 pane('usuarios','Usuarios y niveles de autoridad',`<p>Administración de usuarios, perfiles y permisos predeterminados.</p><button type="button" class="btn" id="os08-users">Abrir administración de usuarios</button><p class="os08-help">Las cuentas de empresa de Técnicos y Supervisores se crean desde Usuarios con una sesión remota de Administrador. Las antiguas cuentas locales no se comparten.</p>`)+
 pane('preferencias','Preferencias',`<label><input type="checkbox" id="os08-animation" ${data.animation?'checked':''}> Animación breve de inicio</label><p><button type="button" class="btn" id="os08-save-pref">Guardar preferencias</button></p>`)+
 pane('proveedores','Proveedores y enlaces de compra',`<p class="os08-help">Registra proveedores, tiendas y enlaces de compra. Los datos se almacenan en Supabase cuando hay una sesión remota activa.</p><p id="os08-provider-state"></p><form id="os08-provider-form"><div class="os08-fields"><label>Proveedor o tienda<input name="name" required maxlength="120"></label><label>Categoría<input name="category" list="os08-categories" placeholder="Escribe una categoría"><datalist id="os08-categories"><option>Materiales eléctricos</option><option>Maquinaria industrial</option><option>CCTV</option><option>Contra incendios</option></datalist></label><label>Teléfono<input name="phone" type="tel"></label><label>Correo<input name="email" type="email"></label><label>Enlace de compra<input name="website" type="url" placeholder="https://..."></label><label>RUC (opcional)<input name="tax_id"></label></div><label>Productos, máquinas y observaciones<textarea name="notes" rows="3"></textarea></label><p><button class="btn">Guardar proveedor</button></p></form><div id="os08-provider-list"></div>`)+
 pane('nube','Supabase y copias de seguridad',`<section class="panel"><h3>Pruebas de sincronización v0.9</h3><p class="os08-help">Sincroniza trabajos, registros, fotografías e informes editables (HTML). Al guardar un informe con sesión remota activa también se intenta sincronizar automáticamente. Los PDF y DOCX se pueden almacenar en Supabase Storage al exportarlos o adjuntarlos con sesión remota activa. Verifica la confirmación de subida. Antes de probar, exporta un respaldo local.</p><button type="button" class="btn secondary" id="os09-push">Enviar trabajos a Supabase</button> <button type="button" class="btn secondary" id="os09-pull">Recuperar trabajos de Supabase</button><p id="os09-result" role="status"></p></section>`+`<p class="os08-status" id="os08-cloud-status">Supabase no conectado. Los datos permanecen en este dispositivo.</p><p class="os08-help">Servidor INDUSTEC OS configurado. Solo necesitas iniciar sesión con tu cuenta autorizada.</p><div class="os08-cloud-login"><h3>Acceso a Supabase Auth</h3><form id="os08-remote-login"><label>Correo<input type="email" name="email" required></label><label>Contraseña<input type="password" name="password" required></label><button class="btn">Conectar cuenta</button></form><p><button type="button" class="btn secondary" id="os08-remote-logout">Cerrar sesión remota</button> <button type="button" class="btn secondary" id="os08-test">Probar conexión</button></p><p id="os08-remote-state"></p></div><p><button type="button" class="btn secondary" id="os08-export">Exportar información del dispositivo (JSON)</button></p><p class="os08-help">Para compartir trabajos entre Windows y Android utiliza cuentas de empresa. La información local anterior no se sube ni se borra automáticamente al cambiar de usuario.</p>`);
 if(typeof window.INDUSTEC_SHOW_SETTINGS==='function'){window.INDUSTEC_SHOW_SETTINGS(html)}else{alert('No se pudo abrir la configuración. Comprueba que auth.js esté cargado.');return}
 const modal=document.getElementById('v07-settings-modal');if(!modal)return;
 const switchTab=id=>{modal.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));modal.querySelectorAll('.os08-pane').forEach(p=>p.classList.toggle('active',p.id==='os08-'+id))};
 modal.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));switchTab('empresa');
 modal.querySelector('#os08-company').onsubmit=e=>{e.preventDefault();const d=read();new FormData(e.target).forEach((v,k)=>d[k]=String(v));localStorage.setItem(SETTINGS,JSON.stringify(d));alert('Datos de la empresa guardados')};
 modal.querySelector('#os08-save-pref').onclick=()=>{const d=read();d.animation=modal.querySelector('#os08-animation').checked;localStorage.setItem(SETTINGS,JSON.stringify(d));alert('Preferencias guardadas')};
 modal.querySelector('#os08-users').onclick=()=>window.INDUSTEC_AUTH?.openUsers?.();

 async function refreshRemoteStatus(tryRestore=true){
  const status=modal.querySelector('#os08-cloud-status'),detail=modal.querySelector('#os08-remote-state'),form=modal.querySelector('#os08-remote-login');
  if(tryRestore&&!window.OS08_CLOUD?.hasSession()){
   status.textContent='Comprobando sesión de Supabase…';
   await window.OS08_CLOUD?.restoreSession?.();
  }
  if(window.OS08_CLOUD?.hasSession()){
   form.hidden=true;
   status.textContent='Sesión de Supabase recuperada. Comprobando acceso…';
   try{
    const p=await window.OS08_CLOUD.profile();
    status.textContent='Supabase conectado · '+p.role+'. Los datos remotos están disponibles.';
    const warn=window.OS08_CLOUD.persistenceWarning?.();
    detail.textContent=warn||'Sesión remota activa: se renovará automáticamente al usar la aplicación.';
   }catch(err){
    status.textContent='Sesión guardada · no se pudo verificar la conexión.';
    detail.textContent=err.message;
   }
  }else{
   form.hidden=false;
   status.textContent='Supabase desconectado. Los registros locales se conservan.';
   detail.textContent='Inicia sesión una vez en esta APK para habilitar la reconexión automática.';
  }
 }
 modal.querySelector('[data-tab="nube"]').addEventListener('click',()=>{void refreshRemoteStatus()});
 void refreshRemoteStatus();
 modal.querySelector('#os08-remote-login').onsubmit=async e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
  const btn=e.target.querySelector('button[type="submit"],button:not([type])');
  if(btn)btn.disabled=true;
  try{
   await window.OS08_CLOUD.signIn(d.email,d.password);
   e.target.reset();
   await refreshRemoteStatus(false);
  }catch(err){modal.querySelector('#os08-remote-state').textContent=err.message}
  finally{if(btn)btn.disabled=false}
 };
 modal.querySelector('#os08-remote-logout').onclick=async()=>{
  await window.OS08_CLOUD.signOut();
  await refreshRemoteStatus(false);
  modal.querySelector('#os08-remote-state').textContent='Sesión remota cerrada. Para reconectar necesitarás iniciar sesión otra vez.';
 };
 modal.querySelector('#os08-test').onclick=async()=>{
  try{const result=await window.OS08_CLOUD.test();await refreshRemoteStatus(false);modal.querySelector('#os08-remote-state').textContent=result}
  catch(err){modal.querySelector('#os08-remote-state').textContent=err.message}
 };
 modal.querySelector('#os08-provider-form').onsubmit=async e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.target));try{await window.OS08_CLOUD.addProvider(values);e.target.reset();await refreshProviders()}catch(err){alert(err.message)}};
 async function refreshProviders(){const target=modal.querySelector('#os08-provider-list'),status=modal.querySelector('#os08-provider-state');if(!window.OS08_CLOUD?.hasSession()){status.textContent='Inicia sesión en Supabase desde Almacenamiento para gestionar proveedores en la nube.';target.textContent='';return}try{const rows=await window.OS08_CLOUD.listProviders();status.textContent=rows.length+' proveedores registrados';target.innerHTML=rows.map(x=>`<article class="panel"><strong>${esc(x.name)}</strong> · ${esc(x.category||'Sin categoría')}<p>${esc(x.phone||'')} ${esc(x.email||'')}</p><p>${/^https?:\/\//i.test(x.website||'')?`<a href="${esc(x.website)}" target="_blank" rel="noopener noreferrer">Abrir catálogo o tienda</a>`:''}</p><p>${esc(x.notes||'')}</p><button type="button" class="btn secondary" data-del-provider="${esc(x.id)}">Eliminar</button></article>`).join('');target.querySelectorAll('[data-del-provider]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Eliminar este proveedor?'))return;try{await window.OS08_CLOUD.deleteProvider(b.dataset.delProvider);refreshProviders()}catch(err){alert(err.message)}})}catch(err){status.textContent=err.message}}
 modal.querySelector('[data-tab="proveedores"]').addEventListener('click',refreshProviders);
 for(const [id,action] of [['os09-push','upload'],['os09-pull','download']]){const b=modal.querySelector('#'+id);b.onclick=async()=>{if(!window.OS09_SYNC){alert('No se cargó el módulo de sincronización');return}if(action==='download'&&!confirm('Se añadirán los trabajos de Supabase que falten en este navegador. ¿Continuar?'))return;b.disabled=true;const status=modal.querySelector('#os09-result');status.textContent='Procesando...';try{status.textContent=await window.OS09_SYNC[action]()}catch(err){status.textContent='Error: '+err.message}finally{b.disabled=false}}}
 modal.querySelector('#os08-export').onclick=()=>{const out={app:'INDUSTEC OS',version:'0.9.0',createdAt:new Date().toISOString(),scope:'Datos locales del dispositivo; no incluye archivos remotos de Supabase ni contraseñas',localStorage:{}};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('industec_')&&!k.includes('users')&&!k.includes('session')&&!k.includes('settings'))out.localStorage[k]=localStorage.getItem(k)}const blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='INDUSTEC_OS_respaldo_'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},10000)};
}
window.OS08_OPEN_SETTINGS=open;
})();
