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