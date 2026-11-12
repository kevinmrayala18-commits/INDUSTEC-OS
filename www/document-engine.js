/* INDUSTEC OS: exportación OOXML / PDF A4, texto seleccionable y páginas nuevas. */
import {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ImageRun,HeadingLevel,AlignmentType,Header,HorizontalPositionRelativeFrom,VerticalPositionRelativeFrom,HorizontalPositionAlign,TextWrappingType,TextWrappingSide} from 'docx';
import {jsPDF} from 'jspdf';
const plain=node=>node?.textContent||'';
const blobBytes=async src=>new Uint8Array(await(await fetch(src)).arrayBuffer());
async function backgroundImage(){
 const img=new Image();
 await new Promise((yes,no)=>{img.onload=yes;img.onerror=no;img.src='assets/plantilla-informe.png'});
 const canvas=document.createElement('canvas');
 canvas.width=794;canvas.height=1123;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,794,1123);
 ctx.drawImage(img,0,0,794,1123);
 return canvas.toDataURL('image/png');
}
function hexColor(color){
 if(!color)return undefined;
 const hex=color.trim().replace('#','');
 if(/^[a-f0-9]{6}$/i.test(hex))return hex.toUpperCase();
 if(/^[a-f0-9]{3}$/i.test(hex))return hex.split('').map(x=>x+x).join('').toUpperCase();
 const match=color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
 return match?match.slice(1,4).map(x=>Math.min(255,+x).toString(16).padStart(2,'0')).join('').toUpperCase():undefined;
}
function runs(node,style={}){
 if(node.nodeType===3){
  const txt=node.nodeValue||'';
  return txt?[new TextRun({text:txt,font:style.font||'Arial',size:style.size||21,bold:!!style.bold,italics:!!style.italics,underline:style.underline||undefined,color:style.color||'1B2934'})]:[];
 }
 if(node.nodeType!==1)return [];
 const tag=node.tagName.toLowerCase();
 if(tag==='br')return [new TextRun({break:1})];
 if(tag==='img')return [];
 const css=node.style||{},face=node.getAttribute('face'),sizeAttribute=Number(node.getAttribute('size'));
 const size=css.fontSize?parseFloat(css.fontSize)*(css.fontSize.includes('px')?1.5:2):sizeAttribute?({1:16,2:20,3:24,4:28,5:36,6:48,7:72}[sizeAttribute]):undefined;
 const next={
  ...style,
  font:(face||css.fontFamily||style.font||'Arial').split(',')[0].replace(/["']/g,''),
  size:Number.isFinite(size)&&size>8&&size<110?Math.round(size):style.size||21,
  bold:!!(style.bold||tag==='b'||tag==='strong'||css.fontWeight==='bold'||Number(css.fontWeight)>=600),
  italics:!!(style.italics||tag==='i'||tag==='em'||css.fontStyle==='italic'),
  underline:(style.underline||tag==='u'||String(css.textDecoration).includes('underline'))?{}:undefined,
  color:hexColor(css.color||node.getAttribute('color'))||style.color||'1B2934'
 };
 return [...node.childNodes].flatMap(n=>runs(n,next));
}
function align(node){
 const a=node.style?.textAlign||node.getAttribute('align')||'';
 return a==='center'?AlignmentType.CENTER:a==='right'?AlignmentType.RIGHT:a==='justify'?AlignmentType.JUSTIFIED:AlignmentType.LEFT;
}
function paragraph(el,options={}){
 const tag=el.tagName.toLowerCase();
 return new Paragraph({
  children:runs(el),alignment:align(el),
  heading:tag==='h1'?HeadingLevel.HEADING_1:tag==='h2'?HeadingLevel.HEADING_2:tag==='h3'?HeadingLevel.HEADING_3:undefined,
  spacing:{after:tag.startsWith('h')?150:110},...options
 });
}
async function imageForExport(img){
 let src=img.src;
 if(!src)throw Error('Imagen sin datos');
 let kind=/^data:image\/png/i.test(src)||/\.png(?:\?|$)/i.test(src)?'png':'jpg';
 if(/image\/(?:webp|gif|svg)/i.test(src)){
  const photo=await new Promise((yes,no)=>{const source=new Image();source.onload=()=>yes(source);source.onerror=no;source.src=src});
  const canvas=document.createElement('canvas');canvas.width=Math.min(photo.naturalWidth,1200);canvas.height=Math.min(photo.naturalHeight,900);
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(photo,0,0,canvas.width,canvas.height);src=canvas.toDataURL('image/jpeg',.86);kind='jpg';
 }
 const data=await blobBytes(src);
 const naturalW=img.naturalWidth||+img.getAttribute('width')||600;
 const naturalH=img.naturalHeight||+img.getAttribute('height')||450;
 const factor=Math.min(1,460/naturalW,275/naturalH);
 return {data,kind,width:Math.max(24,Math.round(naturalW*factor)),height:Math.max(24,Math.round(naturalH*factor)),src};
}

/* Formatos de fotografía compatibles con OOXML de Word y WPS. */
function pictureSize(img,pic){
 const fig=img.closest('figure');
 const raw=Number(fig?.dataset.dsWidthMm);
 if(!Number.isFinite(raw)||raw<=0)return {width:pic.width,height:pic.height};
 const targetMm=Math.max(25,Math.min(165,raw));
 const width=Math.round(targetMm*96/25.4);
 return {width,height:Math.max(20,Math.round(width*pic.height/pic.width))};
}
function wordImageOptions(img,pic){
 const fig=img.closest('figure'),mode=fig?.dataset.dsLayout||'inline';
 const sz=pictureSize(img,pic);
 const options={data:pic.data,type:pic.kind,transformation:sz};
 const floating=['front','behind','square-left','square-right','tight-left','tight-right','through-left','through-right'].includes(mode);
 if(!floating)return options;
 if(mode==='front'||mode==='behind'){
  const widthMm=Number(fig?.dataset.dsWidthMm)||80;
  const x=Math.max(0,Math.min(210-widthMm,Number(fig?.dataset.dsX)||26));
  const y=Math.max(0,Math.min(297,Number(fig?.dataset.dsY)||70));
  options.floating={
   horizontalPosition:{relative:HorizontalPositionRelativeFrom.PAGE,offset:Math.round(x*36000)},
   verticalPosition:{relative:VerticalPositionRelativeFrom.PAGE,offset:Math.round(y*36000)},
   allowOverlap:true,lockAnchor:false,behindDocument:mode==='behind',
   wrap:{type:TextWrappingType.NONE},zIndex:mode==='behind'?1:100
  };
  return options;
 }
 const left=mode.endsWith('-left');
 const type=mode.startsWith('square')?TextWrappingType.SQUARE:mode.startsWith('tight')?TextWrappingType.TIGHT:TextWrappingType.THROUGH;
 options.floating={
  horizontalPosition:{relative:HorizontalPositionRelativeFrom.MARGIN,align:left?HorizontalPositionAlign.LEFT:HorizontalPositionAlign.RIGHT},
  verticalPosition:{relative:VerticalPositionRelativeFrom.PARAGRAPH,offset:0},
  wrap:{type,side:left?TextWrappingSide.RIGHT:TextWrappingSide.LEFT},
  margins:{top:36000,bottom:36000,left:72000,right:72000},
  allowOverlap:false,behindDocument:false
 };
 return options;
}

async function contentBlocks(root){
 const out=[];
 async function add(el){
  const tag=el.tagName?.toLowerCase();
  if(!tag)return;
  if(el.classList.contains('r62-manual-break')){out.push(new Paragraph({pageBreakBefore:true}));return}
  if(tag==='table'){
   const trs=[...el.querySelectorAll('tr')];
   if(trs.length){
    const rows=[];
    for(const tr of trs){
     const cells=[];
     for(const cell of [...tr.children].filter(x=>/^(TD|TH)$/.test(x.tagName))){
      const children=runs(cell,{bold:cell.tagName==='TH'});
      for(const image of cell.querySelectorAll('img'))try{
       const pic=await imageForExport(image);
       const factor=Math.min(1,120/pic.width,90/pic.height);
       children.push(new ImageRun({data:pic.data,type:pic.kind,transformation:{width:Math.round(pic.width*factor),height:Math.round(pic.height*factor)}}));
      }catch(e){children.push(new TextRun('[Fotografía no disponible]'))}
      cells.push(new TableCell({
       columnSpan:Math.max(1,Math.min(8,Number(cell.getAttribute('colspan'))||1)),
       children:[new Paragraph({children,spacing:{after:55}})]
      }));
     }
     if(cells.length)rows.push(new TableRow({children:cells}));
    }
    if(rows.length)out.push(new Table({rows,width:{size:100,type:WidthType.PERCENTAGE}}));
   }
   return;
  }
  if(tag==='figure'||tag==='img'){
   const image=tag==='img'?el:el.querySelector('img');
   if(image)try{
    const pic=await imageForExport(image);
    out.push(new Paragraph({children:[new ImageRun(wordImageOptions(image,pic))],alignment:AlignmentType.CENTER,spacing:{before:80,after:60}}));
   }catch(error){out.push(new Paragraph('Fotografía no disponible'))}
   if(tag==='figure'&&el.querySelector('figcaption'))out.push(new Paragraph({children:runs(el.querySelector('figcaption')),alignment:AlignmentType.CENTER,spacing:{after:130}}));
   return;
  }
  if(tag==='ul'||tag==='ol'){
   let i=0;
   for(const li of el.querySelectorAll(':scope > li')){
    i++;
    const items=runs(li);
    out.push(new Paragraph({children:tag==='ol'?[new TextRun(String(i)+'. '),...items]:items,bullet:tag==='ul'?{level:0}:undefined,spacing:{after:80}}));
   }
   return;
  }
  if(tag==='div'||tag==='section'){
   const kids=[...el.children];
   if(kids.length&&kids.some(x=>/^(P|H[1-3]|TABLE|FIGURE|IMG|UL|OL|DIV)$/i.test(x.tagName))){
    for(const k of kids)await add(k);return;
   }
   out.push(paragraph(el));return;
  }
  if(tag==='p'&&el.querySelector('img')){
   if(plain(el).trim())out.push(paragraph(el));
   for(const img of el.querySelectorAll('img'))await add(img);
   return;
  }
  if(['p','h1','h2','h3','blockquote'].includes(tag)){out.push(paragraph(el));return}
  if(tag==='hr'){out.push(new Paragraph({spacing:{after:160}}));return}
 }
 for(const el of root.children)await add(el);
 return out;
}
window.INDUSTEC_DOCX_BLOB=async function(editor){
 const children=await contentBlocks(editor);
 let header;
 try{
  const data=await blobBytes(await backgroundImage());
  header=new Header({children:[new Paragraph({children:[new ImageRun({
   data,type:'png',transformation:{width:794,height:1123},
   floating:{
    horizontalPosition:{relative:HorizontalPositionRelativeFrom.PAGE,offset:0},
    verticalPosition:{relative:VerticalPositionRelativeFrom.PAGE,offset:0},
    behindDocument:true,allowOverlap:true,lockAnchor:true
   }
  })]})]});
 }catch(e){console.warn('No se pudo añadir el fondo A4 al DOCX',e)}
 const doc=new Document({sections:[{
  headers:header?{default:header}:undefined,
  properties:{page:{size:{width:11906,height:16838},margin:{top:3100,right:1530,bottom:1740,left:1530,header:0}}},
  children:children.length?children:[new Paragraph('Informe técnico')]
 }]});
 return Packer.toBlob(doc);
};
window.INDUSTEC_PDF_TEXT_BLOB=async function(editor){
 const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
 const left=26,maxWidth=158,limit=267;
 let y=57,page=1,flowImage=null,pageBackground;
 try{pageBackground=await backgroundImage()}catch(e){console.warn('Fondo PDF no disponible',e)}
 const background=()=>{if(pageBackground)pdf.addImage(pageBackground,'PNG',0,0,210,297,undefined,'FAST')};
 background();
 function ensurePage(n){
  const target=Math.max(1,Math.floor(n));
  while(pdf.getNumberOfPages()<target){pdf.addPage();background()}
  pdf.setPage(target);
 }
 const addPage=()=>{page++;ensurePage(page);y=57;flowImage=null};
 const place=(fig)=>{
  const mode=fig?.dataset.dsLayout||'inline';
  return {mode,absolute:mode==='front'||mode==='behind',
    wrap:mode.startsWith('square')||mode.startsWith('tight')||mode.startsWith('through')};
 };
 function photoSize(img,fig,pic){
  let w=Number(fig?.dataset.dsWidthMm);
  if(!Number.isFinite(w)||w<=0)w=Math.min(118,pic.width*25.4/96);
  w=Math.min(160,Math.max(24,w));
  let h=w*pic.height/pic.width;
  if(h>120){w*=120/h;h=120}
  return {w,h};
 }
 const write=(value,size=10,bold=false,indent=0)=>{
  pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);
  let str=String(value||' ').replace(/\s+/g,' ').trim();
  if(!str){y+=4;return}
  const words=str.split(' ');
  let pos=0;
  while(pos<words.length){
   if(y>limit-5)addPage();
   const active=flowImage?.page===page&&y>=flowImage.top&&y<=flowImage.bottom?flowImage:null;
   const offset=active?.side==='left'?active.w+7:0;
   const room=Math.max(30,maxWidth-indent-(active?active.w+7:0));
   const x=left+indent+offset;
   let line='';
   while(pos<words.length){
    const next=line?line+' '+words[pos]:words[pos];
    if(line&&pdf.getTextWidth(next)>room)break;
    line=next;pos++;
    if(pdf.getTextWidth(line)>room)break;
   }
   pdf.text(line||' ',x,y);
   y+=Math.max(4.3,size*.42+1.2);
  }
  y+=2;
 };
 const table=(node)=>{
  if(flowImage?.page===page&&y<flowImage.bottom)y=flowImage.bottom+4;
  const rows=[...node.querySelectorAll('tr')];
  const cols=Math.max(1,...rows.map(row=>row.children.length));
  const width=maxWidth/cols,lh=4.6;
  for(const row of rows){
   const cells=[...row.children].map(cell=>pdf.splitTextToSize(plain(cell).trim()||' ',width-4));
   const maxLines=Math.max(1,...cells.map(x=>x.length));let offset=0;
   do{
    if(y>limit-9)addPage();
    const count=Math.min(maxLines-offset,Math.max(1,Math.floor((limit-y-3)/lh)));
    const height=count*lh+3;
    cells.forEach((lines,i)=>{
     const x=left+i*width;
     pdf.setDrawColor(125,146,162);pdf.rect(x,y,width,height);
     pdf.setFont('helvetica',row.querySelector('th')?'bold':'normal');pdf.setFontSize(9);
     lines.slice(offset,offset+count).forEach((line,j)=>pdf.text(line,x+2,y+3+j*lh));
    });
    y+=height;offset+=count;
   }while(offset<maxLines);
   y+=0.5;
  }y+=3;
 };
 async function paintAbsolute(fig){
  const img=fig.querySelector('img');if(!img)return;
  try{
   const pic=await imageForExport(img),sz=photoSize(img,fig,pic);
   const x=Math.max(0,Math.min(210-sz.w,Number(fig.dataset.dsX)||26));
   const target=Math.max(1,Math.floor(Number(fig.dataset.dsPage)||0)+1);
   const yp=Math.max(0,Math.min(297-sz.h,Number(fig.dataset.dsY)||70));
   ensurePage(target);
   pdf.addImage(pic.src,pic.kind==='png'?'PNG':'JPEG',x,yp,sz.w,sz.h,undefined,'FAST');
   const caption=plain(fig.querySelector('figcaption')).trim();
   if(caption){pdf.setFont('helvetica','normal');pdf.setFontSize(8);
    pdf.text(pdf.splitTextToSize(caption,Math.max(20,sz.w)),x,Math.min(290,yp+sz.h+3))}
  }catch(e){console.warn('Fotografía libre no disponible en PDF',e)}
 }
 async function picture(img,fig){
  try{
   const pic=await imageForExport(img),sz=photoSize(img,fig,pic);
   const layout=place(fig),w=Math.min(maxWidth,sz.w),h=sz.h*Math.min(1,maxWidth/sz.w);
   if(y+h+10>limit)addPage();
   if(layout.wrap){
    const onLeft=layout.mode.endsWith('-left');
    const x=onLeft?left:left+maxWidth-w;
    pdf.addImage(pic.src,pic.kind==='png'?'PNG':'JPEG',x,y,w,h,undefined,'FAST');
    const caption=plain(fig?.querySelector('figcaption')).trim();
    if(caption){pdf.setFontSize(8);pdf.setFont('helvetica','normal');
     pdf.text(pdf.splitTextToSize(caption,w),x,y+h+3)}
    flowImage={page,side:onLeft?'left':'right',w,top:y,bottom:y+h+10};
    return true;
   }
   pdf.addImage(pic.src,pic.kind==='png'?'PNG':'JPEG',left+(maxWidth-w)/2,y,w,h,undefined,'FAST');
   y+=h+3;
   return false;
  }catch(e){write('[Fotografía no disponible]',9);return false}
 }
 const absolute=[...editor.querySelectorAll('figure[data-ds-layout="behind"],figure[data-ds-layout="front"]')];
 for(const fig of absolute.filter(x=>x.dataset.dsLayout==='behind'))await paintAbsolute(fig);
 ensurePage(1);
 async function content(root){
  for(const el of root.children){
   const tag=el.tagName?.toLowerCase();
   if(el.classList.contains('r62-manual-break')){addPage();continue}
   if(tag==='figure'||tag==='img'){
    const fig=tag==='figure'?el:el.closest('figure');
    if(place(fig).absolute)continue;
    const img=tag==='img'?el:el.querySelector('img');
    const isWrap=img?await picture(img,fig):false;
    if(tag==='figure'&&!isWrap&&el.querySelector('figcaption'))write(plain(el.querySelector('figcaption')),9);
   }else if(tag==='table')table(el);
   else if(tag==='ul'||tag==='ol'){let n=0;for(const li of el.querySelectorAll(':scope > li'))write((tag==='ul'?'- ':++n+'. ')+plain(li))}
   else if(tag==='div'&&[...el.children].some(x=>/^(P|H[1-3]|TABLE|FIGURE|UL|OL|DIV)$/i.test(x.tagName)))await content(el);
   else if(tag==='p'&&el.querySelector('img')){if(plain(el).trim())write(plain(el));for(const img of el.querySelectorAll('img'))await picture(img,null)}
   else write(plain(el),tag==='h1'?14:tag==='h2'?12:tag==='h3'?11:10,['h1','h2','h3'].includes(tag));
  }
 }
 await content(editor);
 for(const fig of absolute.filter(x=>x.dataset.dsLayout==='front'))await paintAbsolute(fig);
 return pdf.output('blob');
};
