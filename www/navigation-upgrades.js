/* INDUSTEC OS - navegación simplificada sin eliminar módulos ni registros. */
(()=>{'use strict';
function attach(){
 const oldShell=shell;
 shell=function(...args){
  const output=oldShell.apply(this,args);
  upgradeShell();
  return output;
 };
 upgradeShell();
}
function upgradeShell(){
 const root=document.querySelector('.shell');if(!root)return;
 const nav=root.querySelector('.nav');if(!nav)return;
 const merged={
  observaciones:'Observaciones y soluciones',
  historial:'Historial y evidencias',
  informe:'Informe técnico'
 };
 const active=typeof page==='string'?page:(nav.querySelector('button.active')?.dataset.page||'');
 const navTarget=active==='pendientes'?'observaciones':active==='evidencias'?'historial':active==='nuevo'?'registros':active;
 for(const button of nav.querySelectorAll('button[data-page]')){
  const id=button.dataset.page;
  button.classList.toggle('active',id===navTarget);
  if(id==='pendientes'||id==='evidencias'){
   button.hidden=true;button.style.display='none';continue;
  }
  const label=button.querySelector('span');
  if(label&&merged[id])label.textContent=merged[id];
  if(id==='observaciones'&&active==='pendientes')button.classList.add('active');
  if(id==='historial'&&active==='evidencias')button.classList.add('active');
 }
 const main=root.querySelector('.main .content');
 if(main&&active==='inicio'){
  const hero=document.createElement('section');
  hero.className='industec-desktop-hero';
  const left=document.createElement('div'),actions=document.createElement('div');
  actions.className='industec-hero-actions';
  const eyebrow=document.createElement('small');eyebrow.textContent='INDUSTEC OS · OPERACIONES';
  const title=document.createElement('h2');title.textContent='Tu centro de trabajo';
  const subtitle=document.createElement('p');
  subtitle.textContent='Gestiona visitas, revisa evidencias y prepara informes técnicos desde un solo lugar.';
  const cloud=document.createElement('span');cloud.className='industec-hero-cloud';
  cloud.textContent=window.OS08_CLOUD?.hasSession()?'● Cuenta de empresa conectada':'○ Modo local · requiere sincronización';
  left.append(eyebrow,title,subtitle,cloud);
  const isAdmin=window.INDUSTEC_AUTH?.getUser?.()?.role==='Administrador';
  const links=isAdmin?[['programacion','+ Programar visita'],['registros','Registro técnico'],['informe','Preparar informe']]:[['registros','Registrar actividad'],['observaciones','Observaciones'],['historial','Consultar historial']];
  for(const [target,label] of links){
   const button=document.createElement('button');button.type='button';button.textContent=label;
   button.onclick=()=>go(target);actions.append(button);
  }
  hero.append(left,actions);main.prepend(hero);
 }
 if(main&&(active==='observaciones'||active==='pendientes'||active==='historial'||active==='evidencias')){
  const isObs=active==='observaciones'||active==='pendientes';
  const opts=isObs?[['observaciones','Registrar observaciones'],['pendientes','Resolver pendientes']]:[['historial','Trabajos e historial'],['evidencias','Galería de evidencias']];
  const tabs=document.createElement('nav');tabs.className='industec-module-tabs';
  tabs.setAttribute('aria-label',isObs?'Secciones de observaciones':'Secciones de historial');
  for(const [id,label] of opts){
   const button=document.createElement('button');button.type='button';
   button.textContent=label;
   button.className=id===active?'selected':'';
   button.setAttribute('aria-current',String(id===active));
   button.onclick=()=>go(id);
   tabs.append(button);
  }
  main.prepend(tabs);
 }
 document.title='INDUSTEC OS Beta · Gestión técnica';
 const top=root.querySelector('.top');
 if(top&&!top.querySelector('#industec-cloud-sync')){
  const wrap=document.createElement('div');wrap.className='industec-sync-top';
  const button=document.createElement('button');button.type='button';button.id='industec-cloud-sync';
  button.className='btn secondary';button.textContent='↻ Sincronizar';
  button.title='Enviar cambios y recuperar trabajos de Supabase';
  const status=document.createElement('span');status.id='industec-sync-msg';status.setAttribute('role','status');
  wrap.append(button,status);
  const account=top.querySelector('.v07-account');
  if(account)account.before(wrap);else top.append(wrap);
  if(!window.OS08_CLOUD?.hasSession()){
   button.textContent='☁ Conectar cuenta';button.onclick=()=>window.OS08_OPEN_SETTINGS?.();
  }else{
   button.onclick=async()=>{
    button.disabled=true;status.textContent='Sincronizando…';
    try{
     const sent=await window.OS09_SYNC.upload();
     const got=await window.OS09_SYNC.download();
     render();
     const next=document.getElementById('industec-sync-msg');if(next)next.textContent='✓ Actualizado';
     console.info('INDUSTEC sincronización',sent,got);
    }catch(err){status.textContent='Error: '+(err.message||err);button.disabled=false}
   };
  }
 }
}
document.addEventListener('industec:sync-status',event=>{
 const label=document.getElementById('industec-sync-msg');
 if(label)label.textContent=event.detail?.ok?'✓ Sincronizado':'Nube pendiente; los cambios siguen en este equipo';
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});
else attach();
})();