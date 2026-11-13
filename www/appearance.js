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