/* Exportación de documentos desde WebView Android y navegador. */
window.INDUSTEC_SAVE_WORD=async function(html,filename){
 const plugins=window.Capacitor?.Plugins;
 if(window.Capacitor?.isNativePlatform?.() && plugins?.Filesystem && plugins?.Share){
  const utf8=new TextEncoder().encode(html);
  let binary='';for(let i=0;i<utf8.length;i+=8192)binary+=String.fromCharCode(...utf8.subarray(i,i+8192));
  const result=await plugins.Filesystem.writeFile({path:filename,data:btoa(binary),directory:'CACHE'});
  await plugins.Share.share({title:'Informe técnico INDUSTEC OS',text:'Informe Word',url:result.uri,dialogTitle:'Guardar o compartir informe'});
  return;
 }
 const blob=new Blob([html],{type:'application/msword'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},10000);
};

/* PDF A4 sin ventanas emergentes: genera el archivo dentro de la app. */
window.INDUSTEC_SAVE_PDF=async function(pages,filename,recordId){
 if(typeof window.html2pdf!=='function')throw Error('El generador PDF no está disponible en esta compilación.');
 const root=document.createElement('div');
 root.style.cssText='position:fixed;left:-20000px;top:0;width:794px;background:white;z-index:-1;';
 const style=document.createElement('style');
 let css=document.getElementById('r62-print-style')?.textContent||'';
 if(window.INDUSTEC_TEMPLATE_BASE64)css=css.replaceAll('assets/plantilla-informe.png','data:image/png;base64,'+window.INDUSTEC_TEMPLATE_BASE64);
 style.textContent=css+' .r62-sheet{width:794px!important;height:1123px!important;break-after:page!important;page-break-after:always!important;} .r62-sheet:last-child{break-after:auto!important;}';
 root.appendChild(style);
 const clone=pages.cloneNode(true);clone.style.cssText='width:794px;display:block;zoom:1;';root.appendChild(clone);document.body.appendChild(root);
 try{
  await Promise.all(Array.from(root.querySelectorAll('img')).map(img=>img.complete?Promise.resolve():new Promise(done=>{img.onload=done;img.onerror=done})));
  const blob=await window.html2pdf().set({margin:0,filename,image:{type:'jpeg',quality:.92},html2canvas:{scale:1.5,useCORS:true,backgroundColor:'#ffffff',scrollX:0,scrollY:0},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy']}}).from(clone).outputPdf('blob');
  if(!blob||!blob.size)throw Error('No se pudo generar el archivo PDF.');
  if(recordId&&window.OS09_SYNC?.uploadGeneratedReportDocument&&window.OS08_CLOUD?.hasSession()){
   try{await window.OS09_SYNC.uploadGeneratedReportDocument(recordId,blob,filename)}catch(e){console.warn('PDF guardado; subida pendiente:',e);alert('PDF generado. La subida a Supabase quedó pendiente: '+e.message)}
  }
  const plugins=window.Capacitor?.Plugins;
  if(window.Capacitor?.isNativePlatform?.()&&plugins?.Filesystem&&plugins?.Share){
   const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';
   for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
   const file=await plugins.Filesystem.writeFile({path:filename,data:btoa(binary),directory:'CACHE'});
   await plugins.Share.share({title:'Informe técnico INDUSTEC OS',url:file.uri,dialogTitle:'Guardar o compartir PDF'});
  }else{
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},10000);
  }
 }finally{root.remove()}
};


/* Guardado de documentos Office Open XML y PDF con tipo MIME correcto. */
window.INDUSTEC_SAVE_BLOB=async function(blob,filename,recordId){
 if(!blob?.size)throw Error('El documento generado está vacío');
 const type=filename.toLowerCase().endsWith('.docx')?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/pdf';
 const data=new Blob([blob],{type});
 if(recordId&&window.OS09_SYNC?.uploadGeneratedReportDocument&&window.OS08_CLOUD?.hasSession()){
  try{await window.OS09_SYNC.uploadGeneratedReportDocument(recordId,data,filename)}catch(e){console.warn('Sincronización de documento pendiente:',e)}
 }
 const plugins=window.Capacitor?.Plugins;
 if(window.Capacitor?.isNativePlatform?.()&&plugins?.Filesystem&&plugins?.Share){
  const bytes=new Uint8Array(await data.arrayBuffer());let binary='';
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const saved=await plugins.Filesystem.writeFile({path:filename,data:btoa(binary),directory:'CACHE',recursive:true});
  await plugins.Share.share({title:filename,url:saved.uri,dialogTitle:'Guardar o compartir '+filename});
 }else{
  const url=URL.createObjectURL(data),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},15000);
 }
};
window.INDUSTEC_SAVE_PDF_TEXT=async function(editor,filename,recordId){
 if(!window.INDUSTEC_PDF_TEXT_BLOB)throw Error('Motor PDF no disponible');
 const blob=await window.INDUSTEC_PDF_TEXT_BLOB(editor);
 await window.INDUSTEC_SAVE_BLOB(blob,filename,recordId);
};
