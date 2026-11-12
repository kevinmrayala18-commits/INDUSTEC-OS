/* INDUSTEC OS - importación local y segura de Word (.docx). */
(()=>{
'use strict';
const permitted=new Set(['DIV','P','H1','H2','H3','BR','STRONG','B','EM','I','U','S','SPAN','UL','OL','LI','TABLE','THEAD','TBODY','TFOOT','TR','TH','TD','FIGURE','FIGCAPTION','IMG','HR','BLOCKQUOTE']);
const discarded=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','FORM','INPUT','LINK','META','BASE','VIDEO','AUDIO']);
function clean(html){
 const parsed=new DOMParser().parseFromString('<section>'+html+'</section>','text/html');
 const out=document.createElement('div');
 const allowedStyle=new Set(['text-align','font-weight','font-style','text-decoration','color','font-family','font-size','background-color']);
 function append(from,to){
  if(from.nodeType===Node.TEXT_NODE){to.appendChild(document.createTextNode(from.nodeValue||''));return}
  if(from.nodeType!==Node.ELEMENT_NODE)return;
  const tag=from.tagName.toUpperCase();
  if(discarded.has(tag))return;
  const target=permitted.has(tag)?document.createElement(tag.toLowerCase()):to;
  if(target!==to){
   if(tag==='IMG'){
    const src=from.getAttribute('src')||'';
    if(!/^data:image\/(?:png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(src))return;
    target.setAttribute('src',src);
    target.setAttribute('alt',(from.getAttribute('alt')||'Fotografía del documento').slice(0,160));
   }
   if(['TH','TD'].includes(tag)){
    for(const a of ['colspan','rowspan']){const n=Number(from.getAttribute(a));if(Number.isInteger(n)&&n>=1&&n<=12)target.setAttribute(a,String(n))}
   }
   if(from.hasAttribute('style')){
    const allowed=[];
    for(const declaration of from.style){
     const prop=declaration.toLowerCase(),value=from.style.getPropertyValue(declaration).trim();
     if(allowedStyle.has(prop)&&value.length<=90&&!/[<>\\{};]/.test(value)&&!/url\s*\(|expression\s*\(/i.test(value))allowed.push(prop+':'+value);
    }
    if(allowed.length)target.setAttribute('style',allowed.join(';'));
   }
   to.appendChild(target);
  }
  if(tag==='IMG')return;
  for(const child of from.childNodes)append(child,target);
 }
 for(const child of parsed.body.firstElementChild?.childNodes||[])append(child,out);
 return out;
}
function imageReady(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('Fotografía no compatible'));i.src=src})}
async function optimizeImage(img){
 try{
  const bitmap=await imageReady(img.src);
  const factor=Math.min(1,1100/bitmap.width,800/bitmap.height);
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*factor));
  canvas.height=Math.max(1,Math.round(bitmap.height*factor));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  img.src=canvas.toDataURL('image/jpeg',.82);
  img.setAttribute('width',String(canvas.width));
  img.setAttribute('height',String(canvas.height));
 }catch(e){img.remove();return}
 // El motor DOCX trabaja con fotos en figure para conservarlas en la exportación.
 const p=img.closest('p');
 if(p&&!p.closest('table')){
  const figure=document.createElement('figure');figure.className='r62-photo';
  const caption=document.createElement('figcaption');caption.textContent=img.getAttribute('alt')||'Fotografía';
  figure.appendChild(img);figure.appendChild(caption);
  if(!p.textContent.trim()&&p.querySelectorAll('img').length===0)p.replaceWith(figure);
  else p.after(figure);
 }
}
window.INDUSTEC_IMPORT_DOCX=async function(file){
 if(!file||!(/\.docx$/i.test(file.name)))throw new Error('Selecciona un archivo Word .docx (no .doc antiguo).');
 if(file.size>15*1024*1024)throw new Error('El DOCX supera 15 MB. Reduce las imágenes y vuelve a intentarlo.');
 if(typeof window.mammoth?.convertToHtml!=='function')throw new Error('El importador Word no está disponible en esta APK.');
 const result=await window.mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()},{ignoreEmptyParagraphs:false,includeEmbeddedStyleMap:false});
 const content=clean(result.value||'');
 const images=Array.from(content.querySelectorAll('img'));
 for(const img of images)await optimizeImage(img);
 if(!content.textContent.trim()&&!content.querySelector('img'))throw new Error('El documento no contiene contenido editable compatible.');
 return {html:content.innerHTML,photos:content.querySelectorAll('img').length,warnings:(result.messages||[]).filter(x=>x.type==='warning').map(x=>x.message).slice(0,4)};
};
})();