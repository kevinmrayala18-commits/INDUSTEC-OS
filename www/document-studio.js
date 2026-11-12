/* INDUSTEC Document Studio 1.0: editor único estilo Word/Docs.
   Conserva borradores de INDUSTEC OS; no elimina el editor anterior del repositorio. */
(()=>{
'use strict';
window.INDUSTEC_NEW_STUDIO=true;
const $=id=>document.getElementById(id);
let timer=null,lastSelection=null,saving=false;
function selection(){
 const e=$('r62-editor'),sel=window.getSelection();
 if(e&&sel?.rangeCount&&e.contains(sel.anchorNode))lastSelection=sel.getRangeAt(0).cloneRange();
}
function focus(){
 const e=$('r62-editor');if(!e)return;
 e.focus();
 if(lastSelection&&e.contains(lastSelection.commonAncestorContainer)){
  try{const sel=window.getSelection();sel.removeAllRanges();sel.addRange(lastSelection)}catch{}
 }
}
function localSave(){
 if(!r62Current||!$('r62-editor'))return false;
 const selectionMarks=[...$('r62-editor').querySelectorAll('.ds-img-selected')];
 selectionMarks.forEach(x=>x.classList.remove('ds-img-selected'));
 let ok=false;
 try{ok=r62Store()}finally{selectionMarks.forEach(x=>x.classList.add('ds-img-selected'))}
 if(ok){const s=$('ds-status');if(s)s.textContent='Guardado en dispositivo';}
 return ok;
}
function mark(){const s=$('ds-status');if(s)s.textContent='Cambios sin guardar';clearTimeout(timer);timer=setTimeout(localSave,900);requestAnimationFrame(refreshPages)}
function insert(html){
 focus();
 document.execCommand('insertHTML',false,html);
 selection();mark();
}
function command(cmd,value){
 focus();
 document.execCommand(cmd,false,value===undefined?null:value);
 selection();mark();
}
function findText(replace=false){
 const str=prompt('Texto a buscar:');if(!str)return;
 const root=$('r62-editor'),walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let node,found=0,rep=null;
 if(replace){rep=prompt('Reemplazar por:','');if(rep===null)return}
 while(node=walker.nextNode()){
  const content=node.nodeValue,at=content.toLowerCase().indexOf(str.toLowerCase());
  if(at<0)continue;
  if(replace){node.nodeValue=content.split(str).join(rep);found++;continue}
  const range=document.createRange();range.setStart(node,at);range.setEnd(node,at+str.length);
  const s=window.getSelection();s.removeAllRanges();s.addRange(range);node.parentElement.scrollIntoView({block:'center'});found++;break;
 }
 if(replace&&found)mark();
 if(!found)alert('No se encontró el texto.');
}

function pageHeight(){return window.matchMedia('(max-width:900px)').matches?1000:1123}
function refreshPages(){
 const editor=$('r62-editor');if(!editor)return;
 const h=pageHeight(),topPadding=window.matchMedia('(max-width:900px)').matches?editor.clientWidth*.255:202;
 for(const spacer of editor.querySelectorAll('.r62-manual-break')){
  spacer.style.height='0px';
  const y=spacer.getBoundingClientRect().top-editor.getBoundingClientRect().top;
  const target=(Math.floor((y+2)/h)+1)*h+topPadding;
  spacer.style.height=Math.max(24,Math.ceil(target-y))+'px';
 }
 const count=$('ds-page-count');if(count)count.textContent=String(Math.max(1,Math.ceil(editor.scrollHeight/h)));
}
function insertPage(){
 const html='<div class="r62-manual-break" contenteditable="false" data-page-break="true"></div><p><br></p>';
 insert(html);
 requestAnimationFrame(refreshPages);
}
function importMode(){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='ds-import-dialog';
  dialog.innerHTML='<h3>Abrir un documento Word</h3><p>¿Qué deseas hacer con el DOCX? El informe actual se conserva como respaldo antes de realizar cambios.</p><div class="ds-import-choices"><button type="button" data-choice="append">Añadir al final</button><button type="button" data-choice="replace">Reemplazar contenido</button><button type="button" data-choice="cancel">Cancelar</button></div><small>Las fotografías, tablas y párrafos se importan. Los encabezados especiales y algunos diseños avanzados de Word pueden variar.</small>';
  document.body.appendChild(dialog);
  const finish=choice=>{try{dialog.close()}catch{}dialog.remove();resolve(choice)};
  dialog.addEventListener('click',e=>{const button=e.target.closest('button[data-choice]');if(button)finish(button.dataset.choice)});
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish('cancel')});
  dialog.showModal();
 });
}
async function importDocx(file){
 if(!file)return;
 const status=$('ds-status');status.textContent='Abriendo documento Word…';
 try{
  const result=await window.INDUSTEC_IMPORT_DOCX(file);
  const choice=await importMode();
  if(choice==='cancel'){status.textContent='Importación cancelada';return}
  const editor=$('r62-editor');
  const previous=editor.innerHTML;
  // Guardar una copia ANTES de importar para no perder el borrador del trabajo.
  if(!localSave())throw new Error('No se pudo guardar el informe anterior. Importación cancelada.');
  try{localStorage.setItem('industec_studio_backup_'+r62Current.id,previous)}
  catch(e){throw new Error('No hay espacio para el respaldo local. Importación cancelada.')}
  if(choice==='replace')editor.innerHTML=result.html;
  else editor.insertAdjacentHTML('beforeend','<div class="r62-manual-break" contenteditable="false" data-page-break="true"></div><p><br></p>'+result.html);
  mark();refreshPages();
  if(!localSave()){
   editor.innerHTML=previous;localSave();
   throw new Error('No se pudo guardar el documento importado. Se restauró el borrador anterior.');
  }
  status.textContent='DOCX abierto · '+result.photos+' fotografía(s) · guardado local';
  if(result.warnings.length)console.warn('Conversión DOCX, ajustes posibles:',result.warnings);
 }catch(err){
  status.textContent='Importación no completada';
  alert('No se pudo abrir el DOCX: '+(err?.message||err));
 }
}

function toolbar(){
 const group=$('ds-tools');if(!group)return;
 const tabs={
  'Inicio':[['Fuente','font',null],['Tamaño','size',null],['B','bold'],['I','italic'],['U','underline'],['• Lista','insertUnorderedList'],['1. Lista','insertOrderedList'],['Izquierda','justifyLeft'],['Centrar','justifyCenter'],['Justificar','justifyFull'],['↶','undo'],['↷','redo']],
  'Insertar':[['Fotografías del trabajo','evidence'],['Añadir imagen','photo'],['Tabla','table'],['Título','heading'],['Apartado','section'],['Nueva hoja','break'],['Línea','rule']],
  'Formato':[['Párrafo','p'],['Título 1','h1'],['Título 2','h2'],['Subtítulo','h3'],['Interlineado','spacing'],['Limpiar formato','removeFormat']],
  'Revisar':[['Buscar','find'],['Reemplazar','replace'],['Contar palabras','count']],
  'Archivo':[['Guardar','save'],['Abrir DOCX','import'],['Nueva hoja','break'],['Word .docx','word'],['PDF','pdf'],['Restaurar plantilla','template'],['Recuperar respaldo','backup']]
 };
 const button=(name,action)=>{
  const b=document.createElement('button');b.type='button';b.className='ds-tool';b.textContent=name;
  b.setAttribute('aria-label',name);b.addEventListener('pointerdown',e=>e.preventDefault());
  b.onclick=()=>{
   if(['bold','italic','underline','justifyLeft','justifyCenter','justifyFull','insertUnorderedList','insertOrderedList','undo','redo','removeFormat'].includes(action))command(action);
   else if(['p','h1','h2','h3'].includes(action))command('formatBlock',action);
   else if(action==='heading'||action==='section'){const name=prompt('Título del apartado:',action==='heading'?'INFORME TÉCNICO':'PROCEDIMIENTOS');if(name)insert('<h2>'+safe(name)+'</h2><p>Escribe aquí...</p>')}
   else if(action==='photo')$('ds-file').click();
   else if(action==='evidence')addEvidence();
   else if(action==='table'){const n=Math.max(1,Math.min(15,Number(prompt('Filas:','4'))||4)),c=Math.max(1,Math.min(8,Number(prompt('Columnas:','3'))||3));insert('<table><tbody>'+Array.from({length:n},(_,i)=>'<tr>'+Array.from({length:c},()=>i===0?'<th>Encabezado</th>':'<td>Dato</td>').join('')+'</tr>').join('')+'</tbody></table><p><br></p>')}
   else if(action==='break')insertPage();
   else if(action==='import')$('ds-import').click();
   else if(action==='rule')insert('<hr><p><br></p>');
   else if(action==='save')void saveCloud();
   else if(action==='word')void exportDocument('word');
   else if(action==='pdf')void exportDocument('pdf');
   else if(action==='template')restoreTemplate();
   else if(action==='backup')restoreImportBackup();
   else if(action==='find')findText();
   else if(action==='replace')findText(true);
   else if(action==='count'){const t=$('r62-editor').innerText.trim();alert((t?t.split(/\s+/).length:0)+' palabras')}
   else if(action==='spacing'){const n=prompt('Interlineado (1, 1.15, 1.5 o 2):','1.5');if(n&&['1','1.15','1.5','2'].includes(n)){focus();document.execCommand('lineHeight',false,n);const sel=window.getSelection();const el=sel.anchorNode?.parentElement?.closest('p,h1,h2,h3');if(el)el.style.lineHeight=n;mark()}}
  };
  return b;
 };
 function draw(tab){
  group.replaceChildren();
  for(const [label,action] of tabs[tab]){
   if(action==='font'){
    const select=document.createElement('select');select.className='ds-select';select.setAttribute('aria-label','Fuente');
    for(const name of ['Fuente','Arial','Calibri','Times New Roman','Georgia']){const op=document.createElement('option');op.value=name==='Fuente'?'':name;op.textContent=name;select.appendChild(op)}
    select.onchange=()=>{if(select.value)command('fontName',select.value);select.selectedIndex=0};group.appendChild(select);
   }else if(action==='size'){
    const select=document.createElement('select');select.className='ds-select';select.setAttribute('aria-label','Tamaño');
    for(const name of ['Tamaño','10','11','12','14','16','18','24']){const op=document.createElement('option');op.value=name==='Tamaño'?'':name;op.textContent=name;select.appendChild(op)}
    select.onchange=()=>{if(select.value)command('fontSize',String(Math.min(7,Math.max(2,Math.round(+select.value/4)))));select.selectedIndex=0};group.appendChild(select);
   }else group.appendChild(button(label,action));
  }
  document.querySelectorAll('.ds-tab').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on))});
 }
 document.querySelectorAll('.ds-tab').forEach(b=>b.onclick=()=>draw(b.dataset.tab));
 draw('Inicio');
}
function addEvidence(){
 const list=photos().filter(p=>String(p.registroId)===String(r62Current?.id));
 const editor=$('r62-editor'),existing=new Set(Array.from(editor.querySelectorAll('img')).map(img=>img.getAttribute('src')));
 const pending=list.filter(p=>p.data&&!existing.has(p.data));
 if(!pending.length){alert(list.length?'Las fotografías del trabajo ya están incluidas.':'Este trabajo todavía no tiene fotografías registradas.');return}
 const items=pending.map(p=>'<figure class="r62-photo"><img src="'+p.data+'" alt="Evidencia del servicio"><figcaption>'+safe(p.nota||'Fotografía del servicio')+'</figcaption></figure>').join('');
 insert('<h2>FOTOGRAFÍAS ADICIONALES</h2>'+items+'<p><br></p>');
}
function restoreImportBackup(){
 if(!r62Current)return;
 const key='industec_studio_backup_'+r62Current.id;
 const backup=localStorage.getItem(key);
 if(!backup){alert('No existe un respaldo anterior de este informe.');return}
 if(!confirm('¿Recuperar el contenido anterior a la importación? Se intercambiará con el borrador actual para poder deshacer.'))return;
 const editor=$('r62-editor'),current=editor.innerHTML;
 try{localStorage.setItem(key,current)}catch(e){alert('No hay espacio para conservar el borrador actual.');return}
 editor.innerHTML=backup;mark();localSave();refreshPages();
}
function restoreTemplate(){
 if(!r62Current)return;
 if(!confirm('¿Restaurar la plantilla universal? Se reemplazará el texto de este borrador. Los trabajos y fotos originales no se eliminan.'))return;
 const old=$('r62-editor').innerHTML;
 try{localStorage.setItem('industec_studio_backup_'+r62Current.id,old)}catch{}
 $('r62-editor').innerHTML=r62Initial(r62Current);
 mark();setTimeout(localSave,50);
}
async function saveCloud(){
 if(saving||!localSave())return;
 saving=true;const s=$('ds-status');
 try{
  if(window.OS08_CLOUD?.hasSession()&&window.OS09_SYNC?.syncAfterSave){s.textContent='Sincronizando con Supabase…';await window.OS09_SYNC.syncAfterSave();s.textContent='Guardado en dispositivo · sincronización enviada';}
  else s.textContent='Guardado en dispositivo · nube no conectada';
 }catch(e){s.textContent='Guardado local · nube pendiente';console.warn('Informe local guardado; nube pendiente',e)}
 finally{saving=false}
}
async function exportDocument(format){
 if(!localSave())return;
 const editor=$('r62-editor'),code=String(r62Current?.codigo||'informe').replace(/[^a-zA-Z0-9_-]/g,'_');
 const s=$('ds-status');s.textContent='Preparando '+(format==='pdf'?'PDF':'Word')+'…';
 try{
  if(format==='pdf'){
   if(!window.INDUSTEC_SAVE_PDF_TEXT)throw Error('Motor PDF no disponible');
   await window.INDUSTEC_SAVE_PDF_TEXT(editor,'Informe_'+code+'.pdf',r62Current.id);
  }else{
   if(!window.INDUSTEC_DOCX_BLOB||!window.INDUSTEC_SAVE_BLOB)throw Error('Motor DOCX no disponible');
   const blob=await window.INDUSTEC_DOCX_BLOB(editor);
   await window.INDUSTEC_SAVE_BLOB(blob,'Informe_'+code+'.docx',r62Current.id);
  }
  s.textContent='Documento generado · borrador conservado';
 }catch(e){s.textContent='Guardado local · error en exportación';alert('No se pudo exportar el documento: '+e.message)}
}
function studio(){
 clearTimeout(timer);lastSelection=null;
 const items=getItems(),r=items.find(x=>String(x.id)===String(activeReport))||items[0];
 if(!r){shell(heading('Informe técnico','Crea primero un registro técnico para redactar el informe.'));return}
 r62Current=r;activeReport=r.id;
 const drafts=r62All(),initial=drafts[r.id]||r62Initial(r);
 shell('<div class="ds-app"><section class="ds-top"><div class="ds-title"><div><span class="ds-overline">INDUSTEC DOCUMENT STUDIO</span><h2>Informe técnico</h2><span class="ds-subtitle">Editor único · Documento A4 institucional</span></div><span id="ds-status" class="ds-save-state" role="status">Borrador local</span></div><div class="ds-toolbar-head"><label class="ds-job">Trabajo asociado<select id="ds-pick">'+items.map(v=>'<option value="'+safe(v.id)+'" '+(String(v.id)===String(r.id)?'selected':'')+'>'+safe(v.codigo)+' · '+safe(v.cliente)+'</option>').join('')+'</select></label><div class="ds-action-row"><button type="button" class="ds-button" id="ds-import-open">Abrir DOCX</button><button type="button" class="ds-button" id="ds-add-page">+ Nueva hoja</button><button type="button" class="ds-button ds-primary" id="ds-save">Guardar</button><button type="button" class="ds-button" id="ds-word">Word .docx</button><button type="button" class="ds-button" id="ds-pdf">PDF</button></div></div><div class="ds-tabs" role="tablist">'+['Archivo','Inicio','Insertar','Formato','Revisar'].map(name=>'<button type="button" class="ds-tab" role="tab" data-tab="'+name+'">'+name+'</button>').join('')+'</div><div class="ds-tools" id="ds-tools"></div></section><div class="ds-workspace"><div class="ds-surface"><div class="ds-paper-head"><span>FORMATO A4 · INDUSTEC AJ</span><span>Edición directa · <span id="ds-page-count">1</span> hoja(s)</span></div><article id="r62-editor" class="ds-paper r62-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Contenido editable del informe técnico" spellcheck="true">'+initial+'</article><div class="ds-paper-foot">Tus cambios se guardan localmente. El archivo Word/PDF se genera desde este documento.</div></div></div><input type="file" id="ds-file" accept="image/*" hidden><input type="file" id="ds-import" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden><span id="r62-status" hidden></span></div>');
 const editor=$('r62-editor');editor.addEventListener('input',mark);editor.addEventListener('keyup',selection);editor.addEventListener('mouseup',selection);editor.addEventListener('touchend',selection);editor.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();void saveCloud()}});
 $('ds-pick').onchange=e=>{localSave();activeReport=e.target.value;studio()};
 $('ds-add-page').onclick=insertPage; $('ds-import-open').onclick=()=>$('ds-import').click();
 $('ds-import').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(file)await importDocx(file)};
 $('ds-save').onclick=()=>void saveCloud();$('ds-word').onclick=()=>void exportDocument('word');$('ds-pdf').onclick=()=>void exportDocument('pdf');
 $('ds-file').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const src=await compressPhoto(file);insert('<figure class="r62-photo"><img src="'+src+'" alt="Foto del trabajo"><figcaption>Escribe la descripción de esta fotografía</figcaption></figure><p><br></p>')}catch(err){alert('No se pudo insertar la fotografía.')}e.target.value=''};
 editor.querySelectorAll('img').forEach(img=>img.addEventListener('load',()=>{}, {once:true}));
 toolbar();
 window.INDUSTEC_IMAGE_LAYOUT?.mount?.();
 requestAnimationFrame(refreshPages);
}
report=studio;
window.INDUSTEC_DOCUMENT_STUDIO={open:studio,save:localSave};
document.addEventListener('click',e=>{if(e.target.closest('[data-page],#v07-logout,#v07-settings')){clearTimeout(timer);if($('r62-editor'))localSave()}},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&$('r62-editor'))localSave()});
window.addEventListener('pagehide',()=>{if($('r62-editor'))localSave()});
})();