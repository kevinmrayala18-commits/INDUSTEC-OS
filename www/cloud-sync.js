/* INDUSTEC OS v0.9 Beta: sincronización manual no destructiva de programación y registros.
   Fotos e informes siguen locales hasta la siguiente fase. */
(()=>{'use strict';
const TASK='industec_os_v02_tareas',REG='industec_os_v01_inspecciones';
const mapKey='industec_os_v09_cloud_ids';
const local=k=>{try{const a=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(a)?a:[]}catch{return []}};
const mapping=()=>{try{return JSON.parse(localStorage.getItem(mapKey)||'{}')}catch{return {}}};
const saveMap=m=>localStorage.setItem(mapKey,JSON.stringify(m));
const uuid=()=>crypto.randomUUID();
async function upload(){const api=window.OS08_CLOUD;if(!api?.hasSession())throw Error('Primero inicia sesión remota en Almacenamiento.');
 const p=await api.profile(),m=mapping(),tasks=local(TASK),regs=local(REG);if(p.role!=='Administrador')throw Error('La creación de trabajos en la nube requiere rol Administrador.');
 let jobs=0,entries=0;
 for(const t of tasks){if(!t.id)continue;let cloudId=m['task:'+t.id];if(!cloudId){
   const result=await api.db('/jobs',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,code:t.codigo||'PRG-'+String(t.id).slice(0,24),title:t.cliente||'Trabajo',service_type:t.tipo||'General',status:t.estado||'Programada',created_by:api.userId()}});
   cloudId=result?.[0]?.id;if(!cloudId)throw Error('No se recibió ID del trabajo');m['task:'+t.id]=cloudId;saveMap(m);jobs++;
 }
 const entryKey='task-entry:'+t.id;
 if(!m[entryKey]){const x=await api.db('/job_entries',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,job_id:cloudId,stage:'programacion',description:t.instruccion||'',payload:{kind:'programacion',localId:t.id,data:t},created_by:api.userId()}});m[entryKey]=x?.[0]?.id;saveMap(m);entries++}
 }
 for(const r of regs){if(!r.id||m['reg-entry:'+r.id])continue;
 let jobId=r.programacionId?m['task:'+r.programacionId]:null;
 if(!jobId){const job=await api.db('/jobs',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,code:r.codigo||'RT-'+String(r.id).slice(0,24),title:r.cliente||'Registro independiente',service_type:r.tipo||'General',status:r.estado||'Registrado',created_by:api.userId()}});jobId=job?.[0]?.id;if(!jobId)throw Error('No se pudo crear trabajo independiente');jobs++}
 const x=await api.db('/job_entries',{method:'POST',headers:{Prefer:'return=representation'},body:{organization_id:p.organization_id,job_id:jobId,stage:'registro',description:r.descripcion||'',payload:{kind:'registro',localId:r.id,data:r},created_by:api.userId()}});m['reg-entry:'+r.id]=x?.[0]?.id;saveMap(m);entries++;
 }
 return `Enviados: ${jobs} trabajos nuevos y ${entries} registros de etapa. Los existentes no se duplicaron desde este navegador.`;
}
async function download(){const api=window.OS08_CLOUD;if(!api?.hasSession())throw Error('Primero inicia sesión remota.');const p=await api.profile();
 const rows=await api.db('/job_entries?select=id,job_id,stage,payload&organization_id=eq.'+encodeURIComponent(p.organization_id)+'&order=created_at.asc&limit=1000');
 const m=mapping();let added=0;
 for(const [kind,key] of [['programacion',TASK],['registro',REG]]){const a=local(key),seen=new Set(a.map(x=>String(x.id)));
 for(const e of rows){const v=e.payload;if(v?.kind!==kind||!v.data||!v.localId)continue;
 const lid=String(v.localId);if(!seen.has(lid)){a.push(v.data);seen.add(lid);added++}
 if(kind==='programacion'){m['task:'+lid]=e.job_id;m['task-entry:'+lid]=e.id}else m['reg-entry:'+lid]=e.id;
 }
 localStorage.setItem(key,JSON.stringify(a));
 }
 saveMap(m);return `Recuperados ${added} registros nuevos. No se reemplazaron registros locales existentes.`;
}
window.OS09_SYNC={upload,download};
})();
