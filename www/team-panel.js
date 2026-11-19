/* Gestión de empleados que se sincronizan realmente entre PC y Android. */
(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
 const modal=document.getElementById('v07-settings-modal');if(!modal)return;
 const localForm=modal.querySelector('#v07-user-form');
 const localPanel=localForm?.closest('section.panel');
 if(!localPanel)return;
 localPanel.hidden=true;
 const usersPanel=localPanel.nextElementSibling;
 if(usersPanel){
  const heading=usersPanel.querySelector('h2');
  if(heading)heading.textContent='Usuarios locales anteriores (solo este equipo)';
  usersPanel.hidden=true; // Se conservan en almacenamiento; no mezclar cuentas locales con cuentas de empresa.
 }
 const section=document.createElement('section');section.className='panel industec-team-panel';
 section.innerHTML='<h2>Personal y cuentas de empresa</h2><p class="hint">El usuario @industec.com es un identificador interno, no un correo real. Registra también un correo verdadero para recuperar contraseñas. El Administrador principal puede crear Técnicos, Supervisores y otros Administradores con permisos completos. La cuenta principal se conserva como cuenta madre.</p>'+
 '<form id="team-create"><div class="formgrid">'+
 '<label>Nombre completo<input name="name" required minlength="3" maxlength="100"></label>'+
 '<label>Usuario interno para ingresar<input name="login_alias" required type="text" pattern="[A-Za-z][A-Za-z0-9._-]{2,31}@industec[.]com" placeholder="tecnico@industec.com" autocomplete="off"></label>'+
 '<label>Correo real para recuperación<input name="email" required type="email" placeholder="correo.personal@ejemplo.com"></label>'+
 '<label>Contraseña temporal (mínimo 10 caracteres)<input name="password" required minlength="10" type="password" autocomplete="new-password"></label>'+
 '<label>Nivel de autoridad<select name="role"><option>Técnico</option><option>Supervisor</option><option>Administrador</option></select></label></div>'+
 '<button class="btn" type="submit">Crear cuenta de empresa</button></form>'+
 '<p id="team-state" role="status"></p><div class="industec-team-list"><h3>Usuarios registrados en Supabase</h3>'+
 '<button type="button" class="btn secondary" id="team-refresh">Actualizar usuarios</button>'+
 '<div id="team-members">Verificando sesión remota…</div></div>'+
 '<div class="industec-team-list"><h3>Solicitudes de recuperación</h3><p class="hint">Cada persona puede solicitar hasta tres correos de recuperación. Desde la cuarta solicitud, el administrador debe autorizar nuevas recuperaciones. La cuenta no se desactiva automáticamente.</p><button type="button" class="btn secondary" id="team-recovery-refresh">Actualizar solicitudes</button><div id="team-recovery-list">Sin consultar</div></div>';
 localPanel.before(section);
 const state=section.querySelector('#team-state'),list=section.querySelector('#team-members');
 const recoverList=section.querySelector('#team-recovery-list');
 async function refreshRecovery(){
  if(!window.OS08_CLOUD?.hasSession()){recoverList.textContent='Inicia sesión con la cuenta principal de empresa.';return;}
  recoverList.textContent='Consultando solicitudes…';
  try{
   const result=await window.OS08_CLOUD.team('list_recovery');
   const requests=result.requests||[];
   recoverList.innerHTML=requests.length?requests.map(person=>
    '<article class="row"><div><strong>'+esc(person.name)+'</strong><small>'+
    esc(person.login_alias||person.email)+' · '+esc(person.role)+' · 3 recuperaciones usadas</small></div>'+
    '<button class="btn secondary" type="button" data-recovery-id="'+esc(person.id)+'">Autorizar recuperación</button></article>'
   ).join(''):'<p>No hay solicitudes pendientes.</p>';
   recoverList.querySelectorAll('[data-recovery-id]').forEach(button=>button.onclick=async()=>{
    if(!confirm('¿Permitir nuevamente tres solicitudes de recuperación a este empleado?'))return;
    button.disabled=true;
    try{await window.OS08_CLOUD.team('approve_recovery',{id:button.dataset.recoveryId});state.textContent='Se autorizó una nueva recuperación.';await refreshRecovery();}
    catch(err){state.textContent=err.message||'No se pudo autorizar';button.disabled=false;}
   });
  }catch(err){recoverList.textContent=err.message||'No se pudieron recuperar solicitudes';}
 }
 section.querySelector('#team-recovery-refresh').onclick=()=>void refreshRecovery();
 async function refresh(){
  if(!window.OS08_CLOUD?.hasSession()){
   list.textContent='Inicia sesión con el correo del Administrador principal para gestionar cuentas que funcionen en todos los dispositivos.';
   recoverList.textContent='Pendiente: conexión del administrador.';
   section.querySelector('#team-create button').disabled=true;return;
  }
  list.textContent='Consultando personal…';
  try{
   const result=await window.OS08_CLOUD.team('list');
   section.querySelector('#team-create button').disabled=false;
   const members=result.members||[];
   list.innerHTML=members.length?members.map(member=>{
    const name=esc(member.full_name||'Sin nombre'),role=esc(member.role),status=member.active?'Activo':'Inactivo';
    const action=member.role==='Administrador'?'':'<button class="btn secondary" type="button" data-team-id="'+esc(member.id)+'" data-team-active="'+(member.active?'1':'0')+'">'+(member.active?'Desactivar':'Activar')+'</button> <button class="btn secondary" type="button" data-team-reset="'+esc(member.id)+'">Nueva clave</button>';
    return '<article class="row"><div><strong>'+name+'</strong><small>Usuario: '+esc(member.login_alias||'Administrador principal')+' · Correo de recuperación: '+esc(member.email||'Sin correo')+' · '+role+' · '+status+'</small></div><div>'+action+'</div></article>';
   }).join(''):'<p>No hay personal registrado.</p>';
   list.querySelectorAll('[data-team-id]').forEach(button=>button.onclick=async()=>{
    if(!confirm('¿Cambiar el acceso de este usuario de empresa?'))return;
    button.disabled=true;
    try{await window.OS08_CLOUD.team('set_active',{id:button.dataset.teamId,active:button.dataset.teamActive==='0'});await refresh()}
    catch(error){state.textContent=error.message}finally{button.disabled=false}
   });
   void refreshRecovery();
   list.querySelectorAll('[data-team-reset]').forEach(button=>button.onclick=async()=>{
    const pass=prompt('Contraseña temporal nueva (al menos 10 caracteres). Entrégala de forma privada al usuario:');
    if(pass===null)return;
    if(pass.length<10){state.textContent='La clave debe tener al menos diez caracteres';return}
    button.disabled=true;
    try{await window.OS08_CLOUD.team('reset_password',{id:button.dataset.teamReset,password:pass});
      state.textContent='Clave temporal restablecida y contador de recuperación reiniciado. El usuario puede cambiarla desde Mi cuenta.';await refreshRecovery();}
    catch(error){state.textContent=error.message}finally{button.disabled=false}
   });
  }catch(error){
   list.textContent=error.message||'No se pudo obtener el personal';
   section.querySelector('#team-create button').disabled=true;
  }
 }
 section.querySelector('#team-refresh').onclick=()=>void refresh();
 section.querySelector('#team-create').onsubmit=async event=>{
  event.preventDefault();
  const form=event.target,button=form.querySelector('[type=submit]');
  button.disabled=true;state.textContent='Creando cuenta remota…';
  const data=Object.fromEntries(new FormData(form));
  try{
   const result=await window.OS08_CLOUD.team('create',data);
   state.textContent='Cuenta creada: '+result.user.full_name+' · Usuario: '+result.user.login_alias+'. Puede ingresar con ese identificador desde Windows y Android.';
   form.reset();await refresh();
  }catch(error){state.textContent='No se creó la cuenta: '+error.message}
  finally{button.disabled=false}
 };
 void refresh();
}
window.INDUSTEC_TEAM_PANEL={mount};
})();