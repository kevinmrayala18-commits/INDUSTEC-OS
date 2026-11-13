/* Preferencias visuales por dispositivo. Ningún registro se modifica. */
(()=>{'use strict';
const KEY='industec_ui_preferences_v09';
const read=()=>{try{return {...{theme:'system',density:'comfortable',fontSize:'normal'},...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return {theme:'system',density:'comfortable',fontSize:'normal'}}};
function apply(settings=read()){
 const theme=settings.theme==='system'?(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'):settings.theme;
 document.documentElement.dataset.industecTheme=theme;
 document.documentElement.dataset.industecDensity=settings.density;
 document.documentElement.dataset.industecText=settings.fontSize;
}
function enhanceSettings(){
 const modal=document.querySelector('#v07-settings-modal');if(!modal)return;
 const providerTab=modal.querySelector('[data-tab="proveedores"]');
 const providerPane=modal.querySelector('#os08-proveedores');
 if(providerTab)providerTab.remove();
 if(providerPane)providerPane.remove();
 const pane=modal.querySelector('#os08-preferencias');
 if(!pane||pane.querySelector('#industec-appearance-form'))return;
 const value=read();
 const form=document.createElement('form');form.id='industec-appearance-form';
 form.className='industec-appearance';
 form.innerHTML='<h3>Apariencia de la aplicación</h3><p class="hint">Personaliza la vista de este equipo; la preferencia se guarda sin alterar los registros.</p>'+
 '<label>Tema<select name="theme"><option value="system">Automático (sistema)</option><option value="light">Claro</option><option value="dark">Oscuro</option></select></label>'+
 '<label>Espaciado<select name="density"><option value="comfortable">Cómodo</option><option value="compact">Compacto</option></select></label>'+
 '<label>Tamaño de lectura<select name="fontSize"><option value="normal">Normal</option><option value="large">Texto grande</option></select></label>'+
 '<button type="submit" class="btn">Guardar apariencia</button><p id="industec-appearance-status" role="status"></p>';
 pane.append(form);
 const current=window.INDUSTEC_AUTH?.getUser?.();
 if(current?.role!=='Administrador'){
  for(const tab of modal.querySelectorAll('[data-tab="empresa"],[data-tab="usuarios"]'))tab.hidden=true;
  for(const tab of modal.querySelectorAll('[data-tab="empresa"],[data-tab="usuarios"]'))tab.style.display='none';
  modal.querySelector('[data-tab="preferencias"]')?.click();
 }
 const account=document.createElement('section');account.className='industec-account-security';
 account.innerHTML='<h3>Mi cuenta y seguridad</h3><p class="hint">Actualiza el nombre visible, el correo de acceso y tu propia contraseña. Los cambios de correo requieren confirmación.</p>'+
 '<form id="industec-account-name"><label>Nombre visible<input name="name" required minlength="3"></label><button class="btn secondary">Cambiar nombre</button></form>'+
 '<form id="industec-account-email"><label>Correo de acceso<input name="email" type="email" required></label><button class="btn secondary">Solicitar cambio de correo</button></form>'+
 '<form id="industec-account-password"><label>Nueva contraseña<input name="password" type="password" minlength="10" required autocomplete="new-password"></label><button class="btn secondary">Cambiar contraseña</button></form>'+
 '<p id="industec-account-message" role="status"></p>';
 pane.append(account);
 const output=account.querySelector('#industec-account-message');
 const api=window.OS08_CLOUD;
 if(api?.hasSession()){
  account.querySelector('[name="email"]').value=api.currentEmail?.()||'';
  void api.profile().then(p=>{account.querySelector('[name="name"]').value=p.full_name||''}).catch(err=>output.textContent=err.message);
 }else{
  account.querySelectorAll('button,input').forEach(x=>x.disabled=true);
  output.textContent='Inicia sesión con tu correo de empresa para cambiar tus datos remotos. Las cuentas locales funcionan únicamente en este equipo.';
 }
 function wire(selector,handler){
  const form=account.querySelector(selector);form.onsubmit=async event=>{
   event.preventDefault();const button=form.querySelector('button');button.disabled=true;
   try{output.textContent=await handler(Object.fromEntries(new FormData(form)))}
   catch(err){output.textContent=err.message||'No se pudo actualizar el dato'}
   finally{button.disabled=false}
  };
 }
 wire('#industec-account-name',async data=>{
  await api.team('update_my_name',{name:data.name});
  return 'Nombre actualizado en Supabase. Se mostrará en el próximo inicio de sesión.';
 });
 wire('#industec-account-email',async data=>{
  await api.updateEmail(data.email);
  return 'Revisa tu correo para confirmar el cambio de dirección antes de utilizarlo para ingresar.';
 });
 wire('#industec-account-password',async data=>{
  await api.updatePassword(data.password);
  account.querySelector('#industec-account-password').reset();
  return 'Contraseña remota actualizada.';
 });
 for(const k of ['theme','density','fontSize'])form.elements[k].value=value[k];
 form.onsubmit=e=>{
  e.preventDefault();
  const next=Object.fromEntries(new FormData(form));
  try{localStorage.setItem(KEY,JSON.stringify(next));apply(next);form.querySelector('#industec-appearance-status').textContent='Preferencias aplicadas y guardadas.'}
  catch{form.querySelector('#industec-appearance-status').textContent='No se pudo guardar en este equipo.'}
 };
}
apply();
window.matchMedia?.('(prefers-color-scheme: dark)')?.addEventListener?.('change',()=>{if(read().theme==='system')apply()});
const old=window.OS08_OPEN_SETTINGS;
if(typeof old==='function'){
 window.OS08_OPEN_SETTINGS=function(...args){const result=old.apply(this,args);enhanceSettings();return result};
}
})();