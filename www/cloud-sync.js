/* INDUSTEC OS v0.9 Beta: sincronización manual no destructiva de programación y registros.
   Incluye fotografías e informes HTML; archivos PDF/DOCX requieren exportación independiente. */
(()=>{'use strict';
const TASK='industec_os_v02_tareas',REG='industec_os_v01_inspecciones',PHOTO='industec_os_v05_fotos',DOC='industec_os_v062_documents',OBS='industec_os_v04_observaciones';
const mapKey='industec_os_v09_cloud_ids';
const local=k=>{try{const a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a:[]}catch{return []}};
const mapping=()=>{try{return JSON.parse(localStorage.getItem(mapKey)||'{}')}catch{return {}}};
const saveMap=m=>localStorage.setItem(mapKey,JSON.stringify(m));
const uuid=()=>crypto.randomUUID();
async function upload(){const api=window.OS08_CLOUD;if(!api?.hasSession())throw Error('Primero inicia sesión remota en Almacenamiento.');
 const p=await api.profile(),m=mapping(),tasks=local(TASK),regs=local(REG);const canCreateJobs=p.role==='Administrador';
 let jobs=0,entries=0,images=0,reports=0;
 for(const t of tasks){if(!t.id)continue;let cloudId=m['task:'+t.id];if(!cloudId&&!canCreateJobs)continue;if(!cloudId){
   const result=await api.db('/jobs',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,code:t.codigo||'PRG-'+String(t.id).slice(0,24),title:t.cliente||'Trabajo',service_type:t.tipo||'General',status:t.estado||'Programada',created_by:api.userId()}});
   cloudId=result?.[0]?.id;if(!cloudId)throw Error('No se recibió ID del trabajo');m['task:'+t.id]=cloudId;saveMap(m);jobs++;
 }
 const entryKey='task-entry:'+t.id;
 if(!m[entryKey]){const x=await api.db('/job_entries',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,job_id:cloudId,stage:'programacion',description:t.instruccion||'',payload:{kind:'programacion',localId:t.id,data:t},created_by:api.userId()}});m[entryKey]=x?.[0]?.id;saveMap(m);entries++}
 }
 for(const r of regs){if(!r.id||m['reg-entry:'+r.id])continue;
 let jobId=r.programacionId?m['task:'+r.programacionId]:null;
 if(!jobId&&!canCreateJobs)continue; // No subir registros anteriores o independientes sin una programación remota.
 if(!jobId){const job=await api.db('/jobs',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,code:r.codigo||'RT-'+String(r.id).slice(0,24),title:r.cliente||'Registro independiente',service_type:r.tipo||'General',status:r.estado||'Registrado',created_by:api.userId()}});jobId=job?.[0]?.id;if(!jobId)throw Error('No se pudo crear trabajo independiente');jobs++}
 const x=await api.db('/job_entries',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,job_id:jobId,stage:'registro',description:r.descripcion||'',payload:{kind:'registro',localId:r.id,data:r},created_by:api.userId()}});m['reg-entry:'+r.id]=x?.[0]?.id;m['reg-job:'+r.id]=jobId;saveMap(m);entries++;
 }
 
 // Las observaciones y sus soluciones se guardan como etapas separadas.
 // Así un técnico distinto al creador puede documentar el cierre sin modificar una fila ajena.
 for(const o of local(OBS)){
  if(!o.id||!o.registroId)continue;
  const jobId=m['reg-job:'+o.registroId]||m['task:'+regs.find(r=>String(r.id)===String(o.registroId))?.programacionId];
  if(!jobId)continue;
  const body={organization_id:p.organization_id,job_id:jobId,stage:'observacion',
   description:o.detalle||'',payload:{kind:'observacion',localId:o.id,data:o},
   created_by:api.userId()};
  if(!m['observation-entry:'+o.id]){
   const created=await api.db('/job_entries',{method:'POST',headers:{Prefer:'return=representation'},body});
   if(created?.[0]?.id){m['observation-entry:'+o.id]=created[0].id;m['observation-own:'+o.id]=api.userId();saveMap(m);entries++}
  }else if(m['observation-own:'+o.id]===api.userId()){
   await api.db('/job_entries?id=eq.'+encodeURIComponent(m['observation-entry:'+o.id]),{
    method:'PATCH',body:{payload:body.payload,description:body.description}});
  }
  if(o.estado==='Resuelta'&&o.solucion){
   const solutionKey='solution-entry:'+o.id+':'+api.userId();
   const solutionBody={organization_id:p.organization_id,job_id:jobId,stage:'solucion',
    description:o.solucion,payload:{kind:'solucion',localId:o.id,data:o},
    created_by:api.userId()};
   if(!m[solutionKey]){
    const created=await api.db('/job_entries',{method:'POST',headers:{Prefer:'return=representation'},body:solutionBody});
    if(created?.[0]?.id){m[solutionKey]=created[0].id;saveMap(m);entries++}
   }else{
    await api.db('/job_entries?id=eq.'+encodeURIComponent(m[solutionKey]),{
     method:'PATCH',body:{payload:solutionBody.payload,description:solutionBody.description}});
   }
  }
 }

 const pics=local(PHOTO);
 for(const pic of pics){
  if(!pic.id||m['photo:'+pic.id]||!pic.data?.startsWith('data:image/'))continue;
  const jobId=m['reg-job:'+pic.registroId]||m['task:'+regs.find(r=>String(r.id)===String(pic.registroId))?.programacionId];
  if(!jobId)continue;
  const match=pic.data.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s);
  if(!match)continue;
  const bin=atob(match[2]);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const ext=match[1]==='image/png'?'png':match[1]==='image/webp'?'webp':'jpg';
  const path=p.organization_id+'/'+jobId+'/'+pic.id+'.'+ext;
  await api.uploadFile('industec-evidencias',path,new Blob([bytes],{type:match[1]}));
  const photoRef=String(pic.observacionId||'');
  const observationId=photoRef.startsWith('solucion:')?photoRef.slice(9):photoRef;
  const entryId=photoRef.startsWith('solucion:')
   ?(m['solution-entry:'+observationId]||m['observation-entry:'+observationId]||m['reg-entry:'+pic.registroId]||null)
   :photoRef?(m['observation-entry:'+observationId]||m['reg-entry:'+pic.registroId]||null)
   :(m['reg-entry:'+pic.registroId]||null);
  const saved=await api.db('/evidence',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,job_id:jobId,entry_id:entryId,storage_path:path,caption:pic.nota||'',created_by:api.userId()}});
  if(saved?.[0]?.id){m['photo:'+pic.id]=saved[0].id;saveMap(m);images++;}
 }
 const drafts=(()=>{try{return JSON.parse(localStorage.getItem(DOC)||'{}')}catch{return {}}})();
 for(const r of regs){if(!drafts[r.id])continue;const jobId=m['reg-job:'+r.id]||m['task:'+r.programacionId];if(!jobId)continue;
  const content={html:drafts[r.id],localRecordId:r.id,code:r.codigo||''};
  if(m['report:'+r.id]){const old=await api.db('/technical_reports?id=eq.'+encodeURIComponent(m['report:'+r.id])+'&select=content');const files=old?.[0]?.content?.files||[];await api.db('/technical_reports?id=eq.'+encodeURIComponent(m['report:'+r.id]),{method:'PATCH',body:{content:{...content,files}}});}
  else {const saved=await api.db('/technical_reports',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,job_id:jobId,content,status:'borrador',created_by:api.userId()}});if(saved?.[0]?.id){m['report:'+r.id]=saved[0].id;saveMap(m);reports++;}}
 }
 return `Enviados: ${jobs} trabajos, ${entries} etapas, ${images} fotografías y ${reports} informes nuevos. Los informes existentes se actualizaron.`;
}
async function blobDataURL(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})}
async function download(){
 const api=window.OS08_CLOUD;if(!api?.hasSession())throw Error('Primero inicia sesión remota.');
 const p=await api.profile(),org=encodeURIComponent(p.organization_id);
 const rows=await api.db('/job_entries?select=id,job_id,stage,payload,created_by&organization_id=eq.'+org+'&order=created_at.asc&limit=1000');
 const m=mapping();let added=0,restoredPhotos=0,restoredReports=0,failedPhotos=0;
 const entryToLocal=new Map(),jobToLocal=new Map();
 for(const [kind,key] of [['programacion',TASK],['registro',REG]]){
  const a=local(key),seen=new Set(a.map(x=>String(x.id)));
  for(const e of rows){const v=e.payload;if(v?.kind!==kind||!v.data||v.localId==null)continue;
   const lid=String(v.localId);if(!seen.has(lid)){a.push(v.data);seen.add(lid);added++}
   if(kind==='programacion'){m['task:'+lid]=e.job_id;m['task-entry:'+lid]=e.id}
   else {m['reg-entry:'+lid]=e.id;m['reg-job:'+lid]=e.job_id;entryToLocal.set(String(e.id),lid);jobToLocal.set(String(e.job_id),lid)}
  }
  localStorage.setItem(key,JSON.stringify(a));
 }
 const localObs=local(OBS),knownObs=new Set(localObs.map(o=>String(o.id))),entryPhotoRef=new Map();
 for(const e of rows){
  if(e.payload?.kind!=='observacion'||!e.payload.data||!e.payload.localId)continue;
  const lid=String(e.payload.localId);
  if(!knownObs.has(lid)){localObs.push(e.payload.data);knownObs.add(lid);added++}
  else{
   const existing=localObs.find(x=>String(x.id)===lid);
   if(existing&&e.payload.data?.estado==='Resuelta'&&existing.estado!=='Resuelta')Object.assign(existing,e.payload.data);
  }
  m['observation-entry:'+lid]=e.id;
  if(e.payload.data?.registroId)entryToLocal.set(String(e.id),String(e.payload.data.registroId));
  entryPhotoRef.set(String(e.id),lid);
 }
 // Aplicar las soluciones posteriores a la observación original. La etapa solucion
 // puede haber sido creada por otro técnico, sin exigir que sea dueño de la observación.
 for(const e of rows){
  if(e.payload?.kind!=='solucion'||!e.payload.data||!e.payload.localId)continue;
  const lid=String(e.payload.localId),solution=e.payload.data;
  let existing=localObs.find(o=>String(o.id)===lid);
  if(!existing){localObs.push(solution);knownObs.add(lid);added++}
  else if(solution.estado==='Resuelta'&&(!existing.resueltoEn||String(solution.resueltoEn||'')>=String(existing.resueltoEn||''))){
   Object.assign(existing,solution);
  }
  m['solution-entry:'+lid]=e.id;
  if(solution.registroId)entryToLocal.set(String(e.id),String(solution.registroId));
  entryPhotoRef.set(String(e.id),'solucion:'+lid);
 }
 localStorage.setItem(OBS,JSON.stringify(localObs));
 // Las fotos se descargan del bucket privado, no solo de la tabla.
 const pics=local(PHOTO),known=new Set(pics.map(x=>String(x.id)));
 const evidence=await api.db('/evidence?select=id,job_id,entry_id,storage_path,caption,created_at&organization_id=eq.'+org+'&order=created_at.asc&limit=1000');
 for(const ev of evidence){
  if(!ev.storage_path)continue;
  const recordId=entryToLocal.get(String(ev.entry_id))||jobToLocal.get(String(ev.job_id));
  if(!recordId)continue;
  const photoId='cloud-'+ev.id;
  if(known.has(photoId)||Object.values(m).some(v=>String(v)===String(ev.id)&&pics.some(pic=>m['photo:'+pic.id]===ev.id)))continue;
  try{
   const blob=await api.downloadFile('industec-evidencias',ev.storage_path);
   if(!blob.type.startsWith('image/'))throw Error('Archivo no es imagen');
   const data=await blobDataURL(blob);
   pics.push({id:photoId,registroId:recordId,observacionId:entryPhotoRef.get(String(ev.entry_id))||'',data,nota:ev.caption||'',creadoEn:ev.created_at||new Date().toISOString()});
   known.add(photoId);m['photo:'+photoId]=ev.id;restoredPhotos++;
  }catch(err){failedPhotos++;console.warn('No se pudo recuperar evidencia',ev.id,err)}
 }
 localStorage.setItem(PHOTO,JSON.stringify(pics));
 const drafts=(()=>{try{return JSON.parse(localStorage.getItem(DOC)||'{}')}catch{return {}}})();
 const reports=await api.db('/technical_reports?select=id,job_id,content&organization_id=eq.'+org+'&order=updated_at.desc&limit=1000');
 for(const report of reports){
  const rid=String(report.content?.localRecordId??jobToLocal.get(String(report.job_id))??'');
  if(!rid||!local(REG).some(x=>String(x.id)===rid))continue;
  m['report:'+rid]=report.id;
  if(typeof report.content?.html==='string'&&report.content.html&&!drafts[rid]){
   drafts[rid]=report.content.html;restoredReports++;
  }
 }
 localStorage.setItem(DOC,JSON.stringify(drafts));
 saveMap(m);
 return 'Recuperados '+added+' registros, '+restoredPhotos+' fotografías y '+restoredReports+' informes editables. '+(failedPhotos?'No se pudieron descargar '+failedPhotos+' fotografías; revisa la conexión y permisos de Storage. ':'')+'Los datos locales existentes se conservaron. Los archivos PDF/DOCX adjuntos siguen en Storage y no se descargan automáticamente.';
}
// Sincronización del informe tras guardarlo localmente: conserva el borrador si no hay red.
let saving=false;
async function syncAfterSave(){
 if(saving||!window.OS08_CLOUD?.hasSession())return;
 saving=true;
 const status=document.getElementById('report-save-status');
 if(status)status.textContent='Guardado local · sincronizando…';
 try{
  await upload();
  if(status)status.textContent='Guardado local y sincronizado en Supabase';
 }catch(err){
  if(status)status.textContent='Guardado local · nube pendiente';
  console.warn('INDUSTEC OS: sincronización pendiente',err);
 }finally{saving=false}
}
document.addEventListener('click',e=>{
 const btn=e.target.closest?.('#report-save');
 if(btn)setTimeout(syncAfterSave,150);
});

async function uploadReportDocument(recordId,file){
 const api=window.OS08_CLOUD;
 if(!api?.hasSession())throw Error('Inicia sesión remota primero');
 const ext=(file.name.split('.').pop()||'').toLowerCase();
 if(!['pdf','docx'].includes(ext))throw Error('Selecciona un PDF o DOCX auténtico.');
 if(file.size>20*1024*1024)throw Error('El archivo supera 20 MB.');
 const p=await api.profile(),m=mapping(),regs=local(REG);
 const r=regs.find(x=>String(x.id)===String(recordId));
 if(!r)throw Error('Registro local no encontrado');
 // Ensure the report and job are mapped before uploading its binary file.
 await upload();
 const current=mapping(),jobId=current['reg-job:'+r.id]||current['task:'+r.programacionId];
 const reportId=current['report:'+r.id];
 if(!jobId||!reportId)throw Error('Guarda el informe y sincronízalo antes de adjuntar documentos.');
 const path=[p.organization_id,jobId,reportId,Date.now()+'-'+crypto.randomUUID()+'.'+ext].join('/');
 const mime=ext==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
 await api.uploadFile('industec-informes',path,new Blob([file],{type:mime}));
 const rows=await api.db('/technical_reports?id=eq.'+encodeURIComponent(reportId)+'&select=content');
 const content=rows?.[0]?.content||{};
 const files=Array.isArray(content.files)?content.files:[];
 files.push({path,format:ext,name:file.name,size:file.size,uploadedAt:new Date().toISOString()});
 await api.db('/technical_reports?id=eq.'+encodeURIComponent(reportId),{method:'PATCH',body:{content:{...content,files}}});
 return 'Documento '+file.name+' almacenado en Supabase Storage.';
}
async function uploadGeneratedReportDocument(recordId,blob,name){
 const file=new File([blob],name,{type:'application/pdf'});
 return uploadReportDocument(recordId,file);
}
// Guardado local primero, envío remoto posteriormente: no se interrumpe el trabajo sin conexión.
let autoInFlight=false,autoAgain=false;
async function autoSync(){
 if(!window.OS08_CLOUD?.hasSession())return;
 if(autoInFlight){autoAgain=true;return}
 autoInFlight=true;
 try{
  const message=await upload();
  document.dispatchEvent(new CustomEvent('industec:sync-status',{detail:{ok:true,message}}));
 }catch(err){
  console.warn('INDUSTEC: envío remoto pendiente',err);
  document.dispatchEvent(new CustomEvent('industec:sync-status',{detail:{ok:false,message:err.message}}));
 }finally{
  autoInFlight=false;
  if(autoAgain){autoAgain=false;setTimeout(autoSync,600)}
 }
}
document.addEventListener('click',event=>{
 if(!event.target?.closest?.('[data-resolve],[data-complete],[data-solve]'))return;
 if(!window.OS08_CLOUD?.hasSession())return;
 setTimeout(autoSync,900);
});
document.addEventListener('submit',event=>{
 if(!event.target?.matches?.('#task-form,#record-form,#observation-form,.resolve-form'))return;
 if(!window.OS08_CLOUD?.hasSession())return;
 setTimeout(autoSync,750);
});
// También permite al usuario consultar el estado desde el botón Sincronizar.
window.OS09_AUTO_SYNC=autoSync;

window.OS09_SYNC={upload,download,syncAfterSave,uploadReportDocument,uploadGeneratedReportDocument};
})();
