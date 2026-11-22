/* v0.7 - editor de informe enriquecido. Conserva datos del registro y borradores anteriores. */
const R62_KEY='industec_os_v062_documents';
const r62All=()=>{try{return JSON.parse(localStorage.getItem(R62_KEY)||'{}')}catch(e){return {}}};
const r62Esc=s=>safe(String(s??''));
const r62Para=s=>r62Esc(s).replace(/\n/g,'<br>');
const r62BG='assets/plantilla-informe.png';
let r62LastRange=null,r62Current=null,r62Timer=null,r62Scale=.8;
function r62Initial(r){const d=reportData(r),x=extra()[r.id]||{},t=getTasks().find(v=>v.id===r.programacionId),obs=linkedObs(r),pics=photos().filter(p=>String(p.registroId)===String(r.id));
 let html=`<h1>${r62Para(d.numero)}</h1><table class="r62-meta"><tbody><tr><th>Para:</th><td>${r62Para(d.para)}</td></tr><tr><th>De:</th><td>${r62Para(d.de)}</td></tr><tr><th>Asunto:</th><td>${r62Para(d.asunto)}</td></tr><tr><th>Fecha:</th><td>${r62Para(d.fecha)}</td></tr></tbody></table><p>${r62Para(d.saludo)}</p>`;
 for(const [label,k] of [['UBICACIÓN','ubicacion'],['OBJETIVO','objetivo']])if(d[k])html+=`<h2>${label}</h2><p>${r62Para(d[k])}</p>`;
 if(d.procedimientos)html+=`<h2>DESCRIPCIÓN DEL TRABAJO REALIZADO</h2><p>${r62Para(d.procedimientos)}</p>`;
 if(d.resultados)html+=`<h2>RESULTADOS</h2><p>${r62Para(d.resultados)}</p>`;
 if((x.mediciones||[]).length)html+=`<h2>MEDICIONES TÉCNICAS</h2><table><thead><tr><th>Magnitud</th><th>Valor</th><th>Unidad</th></tr></thead><tbody>${x.mediciones.map(m=>`<tr><td>${r62Esc(m.name)}</td><td>${r62Esc(m.value)}</td><td>${r62Esc(m.unit)}</td></tr>`).join('')}</tbody></table>`;
 if((t?.preguntas||[]).length)html+=`<h2>VERIFICACIONES</h2><table><tr><th>Pregunta</th><th>Respuesta</th></tr>${t.preguntas.map(q=>`<tr><td>${r62Esc(q.text)}</td><td>${r62Esc(x.respuestas?.[q.id]||'Pendiente')}</td></tr>`).join('')}</table>`;
 if(obs.length)html+=`<h2>OBSERVACIONES Y SOLUCIONES</h2>${obs.map(o=>`<h3>${r62Esc(o.categoria||'Observación')}</h3><p>${r62Para(o.detalle)}</p><p><b>Acción correctiva:</b> ${r62Para(o.solucion||'Pendiente')}</p>`).join('')}`;
 if(pics.length)html+=`<h2>REPORTE FOTOGRÁFICO</h2>${pics.map(p=>`<figure class="r62-photo"><img src="${p.data}" alt="Fotografía del servicio"><figcaption>${r62Esc(p.nota||'Evidencia fotográfica')}</figcaption></figure>`).join('')}`;
 html+=`<h2>CONCLUSIONES Y RECOMENDACIONES</h2><p>${r62Para(d.conclusiones||'Escriba aquí las conclusiones del servicio.')}</p><p>${r62Para(d.recomendaciones||'Escriba aquí las recomendaciones correspondientes.')}</p>`;
 return html;
}
function r62Store(){const editor=document.getElementById('r62-editor');if(!editor||!r62Current)return false;const all=r62All();all[r62Current.id]=editor.innerHTML;try{localStorage.setItem(R62_KEY,JSON.stringify(all));document.getElementById('r62-status').textContent='Guardado en este dispositivo';return true}catch(e){document.getElementById('r62-status').textContent='No se pudo guardar: almacenamiento lleno';return false}}
function r62Focus(){const el=document.getElementById('r62-editor');el.focus();if(r62LastRange){const s=window.getSelection();s.removeAllRanges();s.addRange(r62LastRange)}}
function r62Insert(html){r62Focus();document.execCommand('insertHTML',false,html);r62Refresh()}
function r62Refresh(){clearTimeout(r62Timer);r62Timer=setTimeout(()=>{r62Store();r62Preview()},350)}
function r62Preview(){
 const src=document.getElementById('r62-editor'),target=document.getElementById('r62-pages');
 if(!src||!target)return;
 target.innerHTML='';
 let body;
 const fits=()=>body.scrollHeight<=body.clientHeight+2;
 function newPage(){
  const sheet=document.createElement('div');sheet.className='r62-sheet';
  body=document.createElement('div');body.className='r62-sheet-body';
  sheet.appendChild(body);target.appendChild(sheet);
 }
 function plainBlock(node){
  const tag=/^(H1|H2|H3|P|BLOCKQUOTE|LI)$/.test(node.tagName)?node.tagName.toLowerCase():'p';
  const text=(node.textContent||'').replace(/\\s+/g,' ').trim();
  if(!text){const empty=node.cloneNode(false);body.appendChild(empty);if(!fits()){body.removeChild(empty);newPage();body.appendChild(empty)}return}
  const words=text.split(' ');let current='',part=node.cloneNode(false);
  part.removeAttribute('contenteditable');
  for(const word of words){
   const next=current?current+' '+word:word;
   part.textContent=next;body.appendChild(part);
   if(fits()){current=next;continue}
   body.removeChild(part);
   if(current){
    part.textContent=current;body.appendChild(part);
    newPage();part=node.cloneNode(false);part.removeAttribute('contenteditable');
    part.textContent=word;body.appendChild(part);current=word;
   }else{
    newPage();part=node.cloneNode(false);part.removeAttribute('contenteditable');
    part.textContent=word;body.appendChild(part);current=word;
   }
   if(!fits())part.classList.add('r62-overflow');
  }
 }
 function tableBlock(node){
  let whole=node.cloneNode(true);whole.removeAttribute('contenteditable');body.appendChild(whole);
  if(fits())return;
  body.removeChild(whole);
  if(body.children.length)newPage();
  whole=node.cloneNode(true);whole.removeAttribute('contenteditable');body.appendChild(whole);
  if(fits())return;
  body.removeChild(whole);
  const rows=Array.from(node.rows||[]);
  const header=rows[0]?.querySelector('th')?rows[0].cloneNode(true):null;
  let table,tbody,dataRows=0;
  function startTable(){
   table=node.cloneNode(false);table.removeAttribute('contenteditable');
   tbody=document.createElement('tbody');table.appendChild(tbody);body.appendChild(table);
   if(header)tbody.appendChild(header.cloneNode(true));
   dataRows=0;
  }
  startTable();
  for(const row of rows.slice(header?1:0)){
   const copy=row.cloneNode(true);tbody.appendChild(copy);
   if(!fits()){
    tbody.removeChild(copy);
    if(dataRows>0){
     newPage();startTable();tbody.appendChild(copy);
    }else{
     copy.querySelectorAll('td,th').forEach(cell=>{cell.style.fontSize='8pt';cell.style.padding='3px'});
     tbody.appendChild(copy);
    }
   }
   dataRows++;
   if(!fits())copy.classList.add('r62-overflow');
  }
 }
 function appendNode(node){
  if(node.classList?.contains('r62-manual-break')){if(body.children.length)newPage();return}
  const tag=node.tagName?.toUpperCase();
  if(tag==='DIV'&&Array.from(node.children).some(x=>/^(P|H[1-3]|TABLE|FIGURE|IMG|UL|OL|DIV)$/.test(x.tagName))){
   for(const child of Array.from(node.children))appendNode(child);
   return;
  }
  if(tag==='TABLE'){tableBlock(node);return}
  const clone=node.cloneNode(true);clone.removeAttribute('contenteditable');body.appendChild(clone);
  if(fits())return;
  body.removeChild(clone);
  if(body.children.length)newPage();
  if(/^(P|H1|H2|H3|BLOCKQUOTE|LI)$/.test(tag||'')&&!node.querySelector('img')){plainBlock(node);return}
  body.appendChild(clone);
  if(!fits()){
   clone.querySelectorAll('img').forEach(img=>{img.style.maxHeight='150px';img.style.width='auto';img.style.maxWidth='100%'});
   if(!fits())clone.classList.add('r62-overflow');
  }
 }
 newPage();
 for(const node of Array.from(src.children))appendNode(node);
 document.getElementById('r62-count').textContent=target.children.length+' pág.';
 r62Zoom(r62Scale);
}
function r62Zoom(v){r62Scale=Math.max(.45,Math.min(1.1,v));const el=document.getElementById('r62-pages');if(el)el.style.zoom=String(r62Scale);const label=document.getElementById('r62-zoom-label');if(label)label.textContent=Math.round(r62Scale*100)+'%'}
function r62PrintHtml(){let css=document.getElementById('r62-print-style').textContent;if(window.INDUSTEC_TEMPLATE_BASE64)css=css.replaceAll('assets/plantilla-informe.png','data:image/png;base64,'+window.INDUSTEC_TEMPLATE_BASE64);return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe técnico</title><style>${css}</style></head><body>${document.getElementById('r62-pages').innerHTML}</body></html>`}
async function r62ExportWord(){
 if(!window.INDUSTEC_DOCX_BLOB)throw Error('Motor DOCX no disponible');
 const blob=await window.INDUSTEC_DOCX_BLOB(document.getElementById('r62-editor'));
 await window.INDUSTEC_SAVE_BLOB(blob,`Informe_${r62Current.codigo}.docx`,r62Current.id);
}
function report(){const items=getItems(),r=items.find(x=>String(x.id)===String(activeReport))||items[0];if(!r){shell(`${heading('Informe técnico','Crea un registro técnico para redactar el informe.')}<section class="panel">Sin registros.</section>`);return}activeReport=r.id;r62Current=r;
 const drafts=r62All(),content=drafts[r.id]||r62Initial(r);
 shell(`${heading('Informe técnico','Editor de documento · INDUSTEC OS v0.7.0')}<section class="panel r62-workspace"><div class="r62-head"><label>Trabajo / registro<select id="r62-pick">${items.map(v=>`<option value="${r62Esc(v.id)}" ${String(v.id)===String(r.id)?'selected':''}>${r62Esc(v.codigo)} · ${r62Esc(v.cliente)}</option>`).join('')}</select></label><div class="r62-head-actions"><button class="btn secondary" id="r62-save">Guardar</button><button class="btn secondary" id="r62-template" title="Restaurar la plantilla universal para este registro">Plantilla universal</button><button class="btn secondary" id="r62-print">Guardar PDF</button><button class="btn secondary" id="r62-word">Word (.docx)</button></div></div><div class="r62-note">Edita directamente el documento, como en un procesador de texto. Puedes agregar títulos, tablas, fotografías y apartados en cualquier orden. La vista de la derecha muestra las páginas A4 con el membrete.</div><div class="r62-toolbar" id="r62-toolbar"><button type="button" data-cmd="bold" title="Negrita"><b>B</b></button><button type="button" data-cmd="italic" title="Cursiva"><i>I</i></button><button type="button" data-cmd="underline" title="Subrayado"><u>U</u></button><button type="button" data-cmd="justifyLeft" title="Izquierda">≡</button><button type="button" data-cmd="justifyCenter" title="Centrar">☷</button><button type="button" data-cmd="justifyFull" title="Justificar">▤</button><button type="button" data-cmd="insertUnorderedList" title="Viñetas">• ≡</button><button type="button" data-cmd="insertOrderedList" title="Numeración">1. ≡</button><select id="r62-style" aria-label="Estilo"><option value="p">Párrafo</option><option value="h1">Título principal</option><option value="h2">Título de sección</option><option value="h3">Subtítulo</option></select><select id="r62-size" aria-label="Tamaño de fuente"><option value="3">11 pt</option><option value="2">10 pt</option><option value="4">14 pt</option><option value="5">18 pt</option></select><button type="button" id="r62-table">+ Tabla</button><button type="button" id="r62-section">+ Sección</button><button type="button" id="r62-photo">+ Foto</button><button type="button" id="r62-pagebreak">+ Salto</button><input type="file" id="r62-file" accept="image/*" hidden></div><div class="r62-layout"><section class="r62-write"><div class="r62-pane-title"><b>Redactar y dar formato</b><span id="r62-status">Borrador local</span></div><div id="r62-editor" class="r62-editor" contenteditable="true" spellcheck="true">${content}</div><div class="r62-help">Puedes seleccionar texto para ponerlo en negrita, modificar títulos, editar tablas y cambiar el orden de los apartados. Los cambios se guardan automáticamente.</div></section><section class="r62-preview-pane"><div class="r62-pane-title"><b>Vista previa de impresión</b><span><span id="r62-count"></span> <button id="r62-less" class="r62-zoom">−</button> <span id="r62-zoom-label">80%</span> <button id="r62-more" class="r62-zoom">+</button></span></div><div id="r62-pages" class="r62-pages"></div></section></div></section>`);
 document.getElementById('r62-template').onclick=()=>{if(!confirm('¿Cargar la plantilla universal? Se reemplazará el contenido editable de este informe. Antes de continuar puedes guardar una copia DOCX.'))return;const el=document.getElementById('r62-editor');el.innerHTML=r62Initial(r62Current);r62LastRange=null;r62Refresh();el.querySelectorAll('img').forEach(img=>img.addEventListener('load',r62Preview));};
 document.getElementById('r62-pick').onchange=e=>{if(String(r62Current?.id)===String(e.target.value))return;r62Store();activeReport=String(e.target.value);r62LastRange=null;report()};const editor=document.getElementById('r62-editor');editor.addEventListener('input',r62Refresh);editor.querySelectorAll('img').forEach(img=>img.addEventListener('load',r62Preview));editor.addEventListener('keyup',()=>{const s=window.getSelection();if(s.rangeCount)r62LastRange=s.getRangeAt(0).cloneRange()});editor.addEventListener('mouseup',()=>{const s=window.getSelection();if(s.rangeCount)r62LastRange=s.getRangeAt(0).cloneRange()});
 document.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{r62Focus();document.execCommand(b.dataset.cmd,false,null);r62Refresh()});document.getElementById('r62-style').onchange=e=>{r62Focus();document.execCommand('formatBlock',false,e.target.value);r62Refresh()};document.getElementById('r62-size').onchange=e=>{r62Focus();document.execCommand('fontSize',false,e.target.value);r62Refresh()};
 document.getElementById('r62-table').onclick=()=>{const rows=Math.max(1,Math.min(15,Number(prompt('¿Cuántas filas?','4'))||4)),cols=Math.max(1,Math.min(8,Number(prompt('¿Cuántas columnas?','3'))||3));r62Insert('<table><tbody>'+Array.from({length:rows},(_,i)=>'<tr>'+Array.from({length:cols},()=>i===0?'<th>Encabezado</th>':'<td>Dato</td>').join('')+'</tr>').join('')+'</tbody></table><p><br></p>')};
 document.getElementById('r62-section').onclick=()=>{const name=prompt('Título del apartado (por ejemplo: MANTENIMIENTO PANEL CENTRALIZADO)','PROCEDIMIENTOS');if(name)r62Insert(`<h2>${r62Esc(name)}</h2><p>Escribe aquí...</p>`)};
 document.getElementById('r62-pagebreak').onclick=()=>r62Insert('<div class="r62-manual-break" contenteditable="false">SALTO DE PÁGINA</div><p><br></p>');
 document.getElementById('r62-photo').onclick=()=>document.getElementById('r62-file').click();document.getElementById('r62-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=await compressPhoto(file);r62Insert(`<figure class="r62-photo"><img src="${data}" alt="Foto del trabajo"><figcaption>Escribe la descripción de esta fotografía</figcaption></figure><p><br></p>`)}catch(err){alert('No se pudo agregar la imagen.')}e.target.value=''};
 document.getElementById('r62-save').onclick=async()=>{if(!r62Store())return;const label=document.getElementById('r62-status');if(window.OS08_CLOUD?.hasSession()&&window.OS09_SYNC?.syncAfterSave){if(label)label.textContent='Guardado local · sincronizando…';await window.OS09_SYNC.syncAfterSave();if(label)label.textContent='Guardado local · sincronización solicitada';}else if(label)label.textContent='Guardado local · inicia sesión para sincronizar';};document.getElementById('r62-less').onclick=()=>r62Zoom(r62Scale-.1);document.getElementById('r62-more').onclick=()=>r62Zoom(r62Scale+.1);
 document.getElementById('r62-print').onclick=async()=>{if(!r62Store())return;r62Preview();const btn=document.getElementById('r62-print');btn.disabled=true;btn.textContent='Generando PDF…';try{await window.INDUSTEC_SAVE_PDF_TEXT(document.getElementById('r62-editor'),`Informe_${r62Current.codigo}.pdf`,r62Current.id)}catch(e){alert('No se pudo crear el PDF: '+e.message)}finally{btn.disabled=false;btn.textContent='Guardar PDF'}};
 document.getElementById('r62-word').onclick=()=>{if(r62Store())r62ExportWord().catch(e=>alert('No se pudo exportar Word: '+e.message))};r62Preview();
}

/* INDUSTEC OS 0.6.3 — cinta de edición enriquecida, sin dependencias externas. */
(function(){
 'use strict';
 let savedRange=null;
 const $=id=>document.getElementById(id);
 const ed=()=>$('r62-editor');
 function remember(){const s=window.getSelection();if(s&&s.rangeCount&&ed()?.contains(s.anchorNode))savedRange=s.getRangeAt(0).cloneRange()}
 function restore(){ed()?.focus();if(savedRange&&ed()?.contains(savedRange.commonAncestorContainer)){const s=window.getSelection();s.removeAllRanges();s.addRange(savedRange)}}
 function cmd(name,value){restore();document.execCommand(name,false,value??null);remember();r62Refresh()}
 function insertion(html){restore();document.execCommand('insertHTML',false,html);remember();r62Refresh()}
 function button(label,tip,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.title=tip;b.setAttribute('aria-label',tip);b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=fn;return b}
 function selector(label,items,fn){const s=document.createElement('select');s.title=label;s.setAttribute('aria-label',label);for(const [v,t] of items){const o=document.createElement('option');o.value=v;o.textContent=t;s.appendChild(o)}s.onchange=()=>{fn(s.value);s.selectedIndex=0};return s}
 function color(title,action,initial){const wrap=document.createElement('label');wrap.className='v63-color';wrap.title=title;wrap.textContent=title+' ';const input=document.createElement('input');input.type='color';input.value=initial;input.addEventListener('pointerdown',remember);input.oninput=()=>cmd(action,input.value);wrap.appendChild(input);return wrap}
 function tableAction(action){restore();const s=window.getSelection(),node=s?.anchorNode,el=node?.nodeType===1?node:node?.parentElement,cell=el?.closest('td,th');if(!cell||!ed().contains(cell)){alert('Selecciona una celda de la tabla.');return}const row=cell.parentElement,table=row.closest('table'),col=[...row.children].indexOf(cell);if(action==='row+'){const tr=row.cloneNode(true);tr.querySelectorAll('td,th').forEach(c=>c.textContent='');row.after(tr)}if(action==='row-'){if(table.rows.length===1)table.remove();else row.remove()}if(action==='col+'){[...table.rows].forEach((tr,i)=>{const c=document.createElement(i?'td':'th');c.textContent='';tr.children[col]?.after(c)||tr.appendChild(c)})}if(action==='col-'){[...table.rows].forEach(tr=>tr.children[col]?.remove());if(!table.querySelector('td,th'))table.remove()}r62Refresh()}
 function findReplace(replace){const find=prompt('Texto a buscar:');if(!find)return;const editor=ed();const walker=document.createTreeWalker(editor,NodeFilter.SHOW_TEXT);let node,found=0;const nodes=[];while(node=walker.nextNode())nodes.push(node);if(replace){const value=prompt('Reemplazar por:','');if(value===null)return;for(const n of nodes){const re=new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi');n.nodeValue=n.nodeValue.replace(re,()=>{found++;return value})}r62Refresh();alert(found+' coincidencia(s) reemplazadas.')}else{for(const n of nodes){const at=n.nodeValue.toLowerCase().indexOf(find.toLowerCase());if(at>=0){const range=document.createRange();range.setStart(n,at);range.setEnd(n,at+find.length);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);n.parentElement.scrollIntoView({block:'center'});found=1;break}}if(!found)alert('No se encontró el texto.')}}
 function spacing(v){restore();const s=window.getSelection(),n=s?.anchorNode,e=n?.nodeType===1?n:n?.parentElement,block=e?.closest('p,h1,h2,h3,li,div');if(block&&ed().contains(block)){block.style.lineHeight=v;r62Refresh()}}
 function setView(v){const work=document.querySelector('.r62-workspace');if(!work)return;work.dataset.view=v;localStorage.setItem('industec_v063_view',v);setTimeout(()=>r62Preview(),50)}
 function addRibbon(){if(!ed()||$('v63-ribbon'))return;const old=$('r62-toolbar');const ribbon=document.createElement('section');ribbon.id='v63-ribbon';ribbon.className='v63-ribbon';ribbon.innerHTML='<div class="v63-tabs" role="tablist"></div><div class="v63-tools"></div>';
 old.parentNode.insertBefore(ribbon,old);old.classList.add('v63-legacy');
 const tabs=ribbon.querySelector('.v63-tabs'),tools=ribbon.querySelector('.v63-tools');
 const groups={
 'Archivo':()=>[
 button('Guardar','Guardar documento',()=>r62Store()),button('Imprimir / PDF','Abrir impresión',()=>$('r62-print').click()),button('Word (.docx)','Exportar documento compatible',()=>$('r62-word').click()),button('Nueva copia','Duplicar contenido en el portapapeles',async()=>{try{await navigator.clipboard.writeText(ed().innerText);alert('Texto copiado.')}catch(e){alert('Selecciona el texto para copiarlo.')}})],
 'Inicio':()=>[
 selector('Fuente',[['','Fuente'],...['Arial','Calibri','Times New Roman','Georgia','Verdana','Tahoma'].map(x=>[x,x])],v=>v&&cmd('fontName',v)),
 selector('Tamaño',[['','Tamaño'],...['8','9','10','11','12','14','16','18','20','24','28','36'].map((x,i)=>[String(Math.max(1,Math.min(7,Math.round(Number(x)/5)))),x+' pt'])],v=>v&&cmd('fontSize',v)),
 button('B','Negrita',()=>cmd('bold')),button('I','Cursiva',()=>cmd('italic')),button('U','Subrayado',()=>cmd('underline')),button('S̶','Tachado',()=>cmd('strikeThrough')),
 color('Texto','foreColor','#1d2939'),color('Resaltar','hiliteColor','#fff2a8'),
 button('≡','Alinear izquierda',()=>cmd('justifyLeft')),button('☷','Centrar',()=>cmd('justifyCenter')),button('☰','Justificar',()=>cmd('justifyFull')),
 button('• Lista','Viñetas',()=>cmd('insertUnorderedList')),button('1. Lista','Numeración',()=>cmd('insertOrderedList')),
 button('↶','Deshacer',()=>cmd('undo')),button('↷','Rehacer',()=>cmd('redo')),
 button('Limpiar formato','Quitar formato',()=>cmd('removeFormat'))],
 'Insertar':()=>[
 button('+ Tabla','Insertar tabla',()=>$('r62-table').click()),button('+ Foto','Agregar imagen',()=>$('r62-photo').click()),button('+ Apartado','Insertar sección',()=>$('r62-section').click()),
 button('Salto de página','Insertar salto',()=>$('r62-pagebreak').click()),button('Línea','Separador horizontal',()=>insertion('<hr><p><br></p>')),
 button('Lista de control','Checklist',()=>insertion('<p>☐ Verificación pendiente</p><p>☐ Verificación pendiente</p>')),
 button('Firma','Bloque de firma',()=>insertion('<div style="text-align:center;margin-top:28px"><p>__________________________</p><p><b>Responsable técnico</b></p><p>Nombre y cargo</p></div><p><br></p>')),
 button('Enlace','Insertar hipervínculo',()=>{const u=prompt('Enlace HTTPS:');if(!u)return;try{const url=new URL(u);if(!['https:','http:'].includes(url.protocol))throw 0;cmd('createLink',url.href)}catch(e){alert('Enlace inválido.')}})],
 'Disposición':()=>[
 selector('Interlineado',[['','Interlineado'],['1','1.0'],['1.15','1.15'],['1.5','1.5'],['2','2.0']],v=>v&&spacing(v)),
 selector('Estilos',[['','Estilo'],['P','Párrafo'],['H1','Título'],['H2','Sección'],['H3','Subtítulo']],v=>v&&cmd('formatBlock',v)),
 button('Sangría +','Aumentar sangría',()=>cmd('indent')),button('Sangría −','Reducir sangría',()=>cmd('outdent')),
 button('A4 · membrete','Información de página',()=>alert('Formato A4 con membrete oficial. Márgenes reservados para cabecera y pie.'))],
 'Tabla':()=>[
 button('+ Fila','Agregar fila',()=>tableAction('row+')),button('− Fila','Eliminar fila',()=>tableAction('row-')),
 button('+ Columna','Agregar columna',()=>tableAction('col+')),button('− Columna','Eliminar columna',()=>tableAction('col-'))],
 'Revisión':()=>[button('Buscar','Buscar en documento',()=>findReplace(false)),button('Reemplazar','Reemplazar coincidencias',()=>findReplace(true)),button('Palabras','Contar palabras',()=>{const s=ed().innerText.trim();alert((s?s.split(/\s+/).length:0)+' palabras · '+s.length+' caracteres')}),button('Ortografía','Revisión del navegador',()=>{ed().spellcheck=true;ed().focus();alert('Revisión ortográfica del navegador activada.')})],
 'Vista':()=>[
 button('Edición + vista','Dos paneles',()=>setView('split')),button('Solo documento','Edición ampliada',()=>setView('write')),button('Solo impresión','Vista de páginas',()=>setView('preview')),
 button('− Zoom','Alejar',()=>$('r62-less').click()),button('+ Zoom','Acercar',()=>$('r62-more').click()),button('Actualizar páginas','Actualizar previsualización',()=>r62Preview())]
 };
 function show(name){tabs.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.textContent===name);b.setAttribute('aria-selected',String(b.textContent===name))});tools.replaceChildren(...groups[name]())}
 Object.keys(groups).forEach(name=>{const b=button(name,name,()=>show(name));b.setAttribute('role','tab');tabs.appendChild(b)});show('Inicio');
 const pane=document.querySelector('.r62-preview-pane');if(pane){const note=document.createElement('p');note.className='v63-print-note';note.textContent='Previsualización A4 · Comprueba los elementos marcados antes de imprimir.';pane.appendChild(note)}
 const status=$('r62-status');if(status)status.title='Los borradores se guardan en este navegador; no se sincronizan con otros dispositivos.';
 ed().addEventListener('keyup',remember);ed().addEventListener('mouseup',remember);ed().addEventListener('touchend',remember);
 ed().addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();r62Store()}});
 setView(localStorage.getItem('industec_v063_view')||'split');
 }
 function install(){if(window.INDUSTEC_NEW_STUDIO)return;if(typeof report!=='function')return;const original=report;report=function(...args){const result=original.apply(this,args);addRibbon();return result};if(ed())addRibbon()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();

/* INDUSTEC OS v0.7.0 — controles extra para la vista de informes */
(function(){
'use strict';
function enhance(){
 const editor=document.getElementById('r62-editor');if(!editor||document.getElementById('v07-report-warning'))return;
 const pane=document.querySelector('.r62-preview-pane');if(!pane)return;
 const warn=document.createElement('div');warn.id='v07-report-warning';warn.className='v07-report-warning';warn.textContent='Vista A4: comprueba que no aparezcan bordes naranjas en el contenido antes de exportar. Los bloques extensos aún pueden requerir un salto manual.';
 pane.appendChild(warn);
 const ribbon=document.getElementById('v63-ribbon');if(ribbon){const tab=ribbon.querySelector('.v63-tabs');if(tab&&!tab.querySelector('[data-v07-refresh]')){const b=document.createElement('button');b.type='button';b.dataset.v07Refresh='1';b.textContent='↻ Vista A4';b.title='Actualizar previsualización';b.onclick=()=>r62Preview();tab.appendChild(b)}}
 const imgs=editor.querySelectorAll('img');imgs.forEach(im=>{if(!im.complete)im.addEventListener('load',()=>r62Preview(),{once:true})});
}
function install(){if(window.INDUSTEC_NEW_STUDIO)return;if(typeof report!=='function')return;const old=report;report=function(...args){const result=old.apply(this,args);enhance();return result};enhance()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();
