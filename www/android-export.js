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
