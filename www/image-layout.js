/* INDUSTEC Document Studio — edición contextual de imágenes y ajuste de texto.
   Las posiciones se guardan en milímetros A4 para poder exportarlas. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const MODES=[
 ['inline','En línea con el texto'],
 ['square-left','Cuadrado · izquierda'],
 ['square-right','Cuadrado · derecha'],
 ['tight-left','Estrecho · izquierda'],
 ['tight-right','Estrecho · derecha'],
 ['through-left','Transparente · izquierda'],
 ['through-right','Transparente · derecha'],
 ['top-bottom','Arriba y abajo'],
 ['behind','Detrás del texto'],
 ['front','Delante del texto']
];
const freeMode=mode=>mode==='front'||mode==='behind';
const clamp=(n,min,max)=>Math.min(max,Math.max(min,Number.isFinite(n)?n:min));
let selected=null,editor=null,imageTab=null,dragging=null;
function pagePixels(){return window.matchMedia('(max-width:900px)').matches?1000:1123}
function mm(n,fallback){const v=Number(n);return Number.isFinite(v)?v:fallback}
function dimensions(fig){
 const img=fig?.querySelector('img');if(!img)return {width:80,height:60};
 const nw=img.naturalWidth||800,nh=img.naturalHeight||600;
 const w=clamp(mm(fig.dataset.dsWidthMm,80),25,165);
 return {width:w,height:Math.min(260,w*nh/nw)};
}
function emitChange(){editor?.dispatchEvent(new Event('input',{bubbles:true}))}
function normalise(fig){
 if(!fig.dataset.dsLayout)fig.dataset.dsLayout='inline';
 if(!fig.dataset.dsWidthMm)fig.dataset.dsWidthMm='80';
 fig.classList.add('ds-editable-photo');
 return fig;
}
function setPresentation(fig){
 if(!fig||!editor)return;
 const mode=fig.dataset.dsLayout||'inline';
 const size=dimensions(fig);
 const floating=freeMode(mode);
 fig.classList.toggle('ds-img-floating',floating);
 fig.classList.toggle('ds-img-behind',mode==='behind');
 fig.classList.toggle('ds-img-square',mode.startsWith('square')||mode.startsWith('tight')||mode.startsWith('through'));
 fig.style.position=floating?'absolute':'';
 fig.style.boxSizing='border-box';
 fig.style.width=(size.width/210*100).toFixed(4)+'%';
 fig.style.maxWidth='none';
 fig.style.height='auto';
 fig.style.display=floating?'block':mode==='top-bottom'?'block':'';
 fig.style.float=(!floating&&mode.endsWith('-left'))?'left':(!floating&&mode.endsWith('-right'))?'right':'none';
 fig.style.clear=mode==='top-bottom'?'both':'none';
 fig.style.margin=floating?'0':mode==='top-bottom'?'14px auto':'8px';
 fig.style.marginLeft=(!floating&&mode.endsWith('-right'))?'14px':floating?'0':'';
 fig.style.marginRight=(!floating&&mode.endsWith('-left'))?'14px':floating?'0':'';
 fig.style.zIndex=floating?(mode==='behind'?'0':'5'):'';
 fig.style.left='';fig.style.top='';
 if(floating){
  const x=clamp(mm(fig.dataset.dsX,26),0,210-size.width);
  const page=Math.max(0,Math.floor(mm(fig.dataset.dsPage,0)));
  const y=clamp(mm(fig.dataset.dsY,70),0,297-size.height-6);
  fig.dataset.dsX=x.toFixed(2);
  fig.dataset.dsY=y.toFixed(2);
  fig.dataset.dsPage=String(page);
  fig.style.left=(x/210*100).toFixed(4)+'%';
  fig.style.top=(page*pagePixels()+y/297*pagePixels()).toFixed(2)+'px';
  editor.style.minHeight=Math.max(1123,(page+1)*pagePixels())+'px';
 }
}
function updateSelectedLabel(){
 const caption=$('ds-image-selected');
 if(caption&&selected){
  const txt=selected.querySelector('figcaption')?.textContent||selected.querySelector('img')?.alt||'Fotografía';
  caption.textContent='Seleccionada: '+txt.slice(0,56);
 }
}
function choose(fig){
 if(!editor||!fig||!editor.contains(fig))return;
 if(selected!==fig)selected?.classList.remove('ds-img-selected');
 selected=normalise(fig);
 selected.classList.add('ds-img-selected');
 setPresentation(selected);
 imageTab.hidden=false;
 updateSelectedLabel();
 imageTab.click();
}
function convertLegacy(img){
 if(!img||img.closest('table'))return null;
 let fig=img.closest('figure');
 if(fig)return normalise(fig);
 fig=document.createElement('figure');fig.className='r62-photo ds-editable-photo';
 const caption=document.createElement('figcaption');caption.textContent=img.alt||'Fotografía';
 img.before(fig);fig.append(img,caption);
 return normalise(fig);
}
function detachIntoDocument(fig){
 if(fig.parentElement===editor)return;
 let ancestor=fig;
 while(ancestor.parentElement!==editor&&ancestor.parentElement)ancestor=ancestor.parentElement;
 if(ancestor.parentElement===editor)ancestor.after(fig);
}
function applyMode(mode){
 if(!selected)return;
 const fig=selected,wasFree=freeMode(fig.dataset.dsLayout);
 if(freeMode(mode)&&!wasFree){
  const er=editor.getBoundingClientRect(),fr=fig.getBoundingClientRect();
  const position=(fr.top-er.top)/pagePixels();
  const page=Math.max(0,Math.floor(position));
  fig.dataset.dsPage=String(page);
  fig.dataset.dsX=String(clamp((fr.left-er.left)/Math.max(1,er.width)*210,0,210-dimensions(fig).width));
  fig.dataset.dsY=String(clamp((position-page)*297,0,297-dimensions(fig).height-6));
  detachIntoDocument(fig);
 }
 fig.dataset.dsLayout=mode;
 setPresentation(fig);
 if(![...editor.querySelectorAll('figure[data-ds-layout]')].some(x=>freeMode(x.dataset.dsLayout)))editor.style.minHeight='';
 drawToolbar();
 emitChange();
}
function setWidth(width){
 if(!selected)return;
 selected.dataset.dsWidthMm=String(clamp(Number(width),25,165));
 setPresentation(selected);drawToolbar();emitChange();
}
function setPosition(axis,value){
 if(!selected)return;
 if(!freeMode(selected.dataset.dsLayout))applyMode('front');
 const size=dimensions(selected);
 if(axis==='x')selected.dataset.dsX=String(clamp(Number(value),0,210-size.width));
 else if(axis==='y')selected.dataset.dsY=String(clamp(Number(value),0,297-size.height-6));
 else selected.dataset.dsPage=String(Math.max(0,Math.floor(Number(value)||1)-1));
 setPresentation(selected);drawToolbar();emitChange();
}
function element(tag,attrs={},txt){
 const el=document.createElement(tag);
 for(const [key,val] of Object.entries(attrs)){
  if(key==='className')el.className=val;
  else if(key==='type')el.type=val;
  else el.setAttribute(key,val);
 }
 if(txt!==undefined)el.textContent=txt;
 return el;
}

/* Transformaciones sobre la copia del informe; la evidencia original no se modifica. */
async function loadPicture(src){
 return new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo leer la fotografía'));img.src=src;
 });
}
function outputPicture(canvas,src){
 return canvas.toDataURL(/^data:image\/png/i.test(src)?'image/png':'image/jpeg',.89);
}
async function rotatePicture(){
 if(!selected)return;
 const img=selected.querySelector('img');
 try{
  const original=await loadPicture(img.src);
  const ratio=Math.min(1,1500/Math.max(original.naturalWidth,original.naturalHeight));
  const w=Math.round(original.naturalWidth*ratio),h=Math.round(original.naturalHeight*ratio);
  const canvas=document.createElement('canvas');canvas.width=h;canvas.height=w;
  const ctx=canvas.getContext('2d');ctx.translate(h,0);ctx.rotate(Math.PI/2);
  ctx.drawImage(original,0,0,w,h);
  img.src=outputPicture(canvas,img.src);
  const updated=selected;img.onload=()=>{if(updated?.isConnected){setPresentation(updated);emitChange()}};
 }catch(e){alert(e.message)}
}
async function cropPicture(){
 if(!selected)return;
 const img=selected.querySelector('img');let source;
 try{source=await loadPicture(img.src)}catch(e){alert(e.message);return}
 const dialog=element('dialog',{className:'ds-image-crop'});
 dialog.innerHTML='<h3>Recortar fotografía</h3><p>Ajusta cuánto deseas eliminar de cada borde. La foto original del registro se conserva.</p><canvas aria-label="Vista previa del recorte"></canvas><div class="ds-crop-controls"></div><div class="ds-crop-actions"><button type="button" data-crop="cancel">Cancelar</button><button type="button" data-crop="apply">Aplicar recorte</button></div>';
 document.body.append(dialog);
 const state={left:0,right:0,top:0,bottom:0};
 const fields=[['left','Izquierda'],['right','Derecha'],['top','Arriba'],['bottom','Abajo']];
 const container=dialog.querySelector('.ds-crop-controls'),preview=dialog.querySelector('canvas');
 function renderPreview(){
  const sw=source.naturalWidth,sh=source.naturalHeight;
  const sx=sw*state.left/100,sy=sh*state.top/100;
  const cw=sw*(100-state.left-state.right)/100,ch=sh*(100-state.top-state.bottom)/100;
  const zoom=Math.min(1,380/cw,250/ch);
  preview.width=Math.max(1,Math.round(cw*zoom));
  preview.height=Math.max(1,Math.round(ch*zoom));
  preview.getContext('2d').drawImage(source,sx,sy,cw,ch,0,0,preview.width,preview.height);
 }
 for(const [key,label] of fields){
  const line=element('label',{},label+' ');
  const value=element('span',{},'0 %');
  const slider=element('input',{type:'range',min:'0',max:'45',value:'0',step:'1'});
  slider.oninput=()=>{state[key]=Number(slider.value);value.textContent=slider.value+' %';renderPreview()};
  line.append(slider,value);container.append(line);
 }
 renderPreview();
 dialog.addEventListener('click',e=>{
  const action=e.target.closest('button[data-crop]')?.dataset.crop;
  if(!action)return;
  if(action==='apply'){
   const sw=source.naturalWidth,sh=source.naturalHeight;
   const sx=sw*state.left/100,sy=sh*state.top/100;
   const cw=sw*(100-state.left-state.right)/100,ch=sh*(100-state.top-state.bottom)/100;
   const factor=Math.min(1,1600/cw,1400/ch);
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(cw*factor));canvas.height=Math.max(1,Math.round(ch*factor));
   canvas.getContext('2d').drawImage(source,sx,sy,cw,ch,0,0,canvas.width,canvas.height);
   img.src=outputPicture(canvas,img.src);
   const updated=selected;img.onload=()=>{if(updated?.isConnected){setPresentation(updated);emitChange()}};
  }
  dialog.close();dialog.remove();
 });
 dialog.addEventListener('cancel',()=>dialog.remove());
 dialog.showModal();
}

function drawToolbar(){
 if(!selected||!editor?.contains(selected))return;
 const group=$('ds-tools');if(!group)return;
 const current=selected.dataset.dsLayout||'inline';
 for(const tab of document.querySelectorAll('.ds-tab')){
  const isImage=tab===imageTab;
  tab.classList.toggle('active',isImage);
  tab.setAttribute('aria-selected',String(isImage));
 }
 group.replaceChildren();
 const names=Array.from(editor.querySelectorAll('figure:has(img)'));
 const selector=element('select',{className:'ds-select ds-image-list','aria-label':'Seleccionar fotografía'});
 for(const [i,fig] of names.entries()){
  const title=(fig.querySelector('figcaption')?.textContent||'Fotografía '+(i+1)).slice(0,35);
  const opt=element('option',{value:String(i)},(i+1)+'. '+title);
  if(fig===selected)opt.selected=true;
  selector.append(opt);
 }
 selector.onchange=()=>choose(names[Number(selector.value)]);
 group.append(selector);
 const modes=element('select',{className:'ds-select ds-wrap-select','aria-label':'Ajustar texto'});
 for(const [id,label] of MODES){
  const opt=element('option',{value:id},label);
  if(current===id)opt.selected=true;
  modes.append(opt);
 }
 modes.onchange=()=>applyMode(modes.value);
 group.append(modes);
 const move=element('button',{type:'button',className:'ds-tool'},'Mover libremente');
 move.onclick=()=>applyMode('front');group.append(move);
 const crop=element('button',{type:'button',className:'ds-tool'},'Recortar');
 crop.onclick=()=>void cropPicture();group.append(crop);
 const rotate=element('button',{type:'button',className:'ds-tool'},'Girar 90°');
 rotate.onclick=()=>void rotatePicture();group.append(rotate);
 const label=element('label',{className:'ds-photo-size'},'Tamaño ');
 const input=element('input',{type:'range',min:'25',max:'165',step:'5','aria-label':'Ancho de la imagen'});
 input.value=String(dimensions(selected).width);
 input.oninput=()=>setWidth(input.value);
 label.append(input,element('span',{},Math.round(dimensions(selected).width)+' mm'));
 group.append(label);
 if(freeMode(current)){
  const fig=selected;
  const pos=element('span',{className:'ds-image-coordinates'},'Arrastra la foto por la hoja · Página ');
  const pg=element('input',{type:'number',min:'1',max:'50',step:'1','aria-label':'Página de la imagen'});
  pg.value=String(Number(fig.dataset.dsPage||0)+1);pg.onchange=()=>setPosition('page',pg.value);
  pos.append(pg);
  for(const [axis,label] of [['x','X mm'],['y','Y mm']]){
   pos.append(element('span',{},label));
   const n=element('input',{type:'number',min:'0',max:axis==='x'?'210':'297',step:'1','aria-label':label});
   n.value=String(Math.round(Number(fig.dataset[axis==='x'?'dsX':'dsY']||0)));
   n.onchange=()=>setPosition(axis,n.value);
   pos.append(n);
  }
  group.append(pos);
 }
 const notice=element('span',{id:'ds-image-selected',className:'ds-image-caption'});
 group.append(notice);
 updateSelectedLabel();
}
function startDrag(event,img){
 if(!editor||!selected||!freeMode(selected.dataset.dsLayout))return;
 if(event.pointerType==='mouse'&&event.button!==0)return;
 event.preventDefault();
 const fig=selected;
 const start={x:Number(fig.dataset.dsX||0),y:Number(fig.dataset.dsY||0),page:Number(fig.dataset.dsPage||0)};
 dragging={id:event.pointerId,fig,start,pointerX:event.clientX,pointerY:event.clientY};
 try{img.setPointerCapture(event.pointerId)}catch{}
 img.style.cursor='grabbing';
}
function drag(event){
 if(!dragging||dragging.id!==event.pointerId)return;
 event.preventDefault();
 const {fig,start,pointerX,pointerY}=dragging,size=dimensions(fig);
 const x=clamp(start.x+(event.clientX-pointerX)/Math.max(1,editor.clientWidth)*210,0,210-size.width);
 const pageY=start.page*297+start.y+(event.clientY-pointerY)/pagePixels()*297;
 const page=Math.max(0,Math.floor(Math.max(0,pageY)/297));
 const y=clamp(pageY-page*297,0,297-size.height-6);
 fig.dataset.dsX=x.toFixed(2);fig.dataset.dsY=y.toFixed(2);fig.dataset.dsPage=String(page);
 setPresentation(fig);
}
function stopDrag(event){
 if(!dragging||dragging.id!==event.pointerId)return;
 dragging.fig.querySelector('img').style.cursor='';
 dragging=null;drawToolbar();emitChange();
}
function mount(){
 const e=$('r62-editor');
 if(!e)return;
 selected=null;editor=e;
 const bar=document.querySelector('.ds-tabs');
 imageTab=element('button',{type:'button',className:'ds-tab ds-image-tab','data-tab':'Imagen',role:'tab'},'Imagen');
 imageTab.hidden=!e.querySelector('figure img');
 bar?.append(imageTab);
 imageTab.onclick=()=>{if(!selected){const first=e.querySelector('figure:has(img)');if(first)choose(first)}else drawToolbar()};
 e.addEventListener('pointerdown',ev=>{
  if(selected&&!ev.target.closest?.('figure img')){
   selected.classList.remove('ds-img-selected');
   selected=null;
  }
 });
 e.addEventListener('click',ev=>{
  const img=ev.target.closest?.('img');
  if(!img||!e.contains(img))return;
  const fig=convertLegacy(img);
  if(fig)choose(fig);
 });
 e.addEventListener('pointerdown',ev=>{
  const img=ev.target.closest?.('figure img');
  if(!img||!e.contains(img))return;
  const fig=convertLegacy(img);
  if(!fig)return;
  if(fig!==selected)choose(fig);
  if(freeMode(fig.dataset.dsLayout))startDrag(ev,img);
 });
 e.addEventListener('pointermove',drag,{passive:false});
 e.addEventListener('pointerup',stopDrag);
 e.addEventListener('pointercancel',stopDrag);
 for(const fig of e.querySelectorAll('figure:has(img)'))if(fig.dataset.dsLayout)setPresentation(fig);
 window.addEventListener('resize',()=>{
  if(!editor?.isConnected)return;
  for(const fig of editor.querySelectorAll('figure[data-ds-layout]'))setPresentation(fig);
 });
}
window.INDUSTEC_IMAGE_LAYOUT={mount};
})();