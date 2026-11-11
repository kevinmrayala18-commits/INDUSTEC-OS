import {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ImageRun,HeadingLevel,AlignmentType,Header,HorizontalPositionRelativeFrom,VerticalPositionRelativeFrom} from 'docx';
import {jsPDF} from 'jspdf';
const text=n=>n?.textContent||'';
async function templatePage(){
 const img=new Image();img.src='assets/plantilla-informe.png';
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});
 const canvas=document.createElement('canvas');canvas.width=794;canvas.height=1123;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,794,1123);
 ctx.drawImage(img,0,0,794,1123);
 return canvas.toDataURL('image/png');
}
async function templateHeader(){
 const img=new Image();img.src=await templatePage();
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=310;
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,794,292,0,0,1200,310);
 return canvas.toDataURL('image/png');
}

const dataBytes=async src=>new Uint8Array(await(await fetch(src)).arrayBuffer());
function runs(node,style={}){
 if(node.nodeType===3)return [new TextRun({text:node.nodeValue||'',...style})];
 if(node.nodeType!==1)return [];
 const tag=node.tagName.toLowerCase();
 if(tag==='br')return [new TextRun({break:1})];
 const next={...style,bold:style.bold||tag==='b'||tag==='strong',italics:style.italics||tag==='i'||tag==='em',underline:style.underline||tag==='u'?{}:undefined};
 return [...node.childNodes].flatMap(n=>runs(n,next));
}
async function blocks(root){
 const out=[];
 for(const el of root.children){
  const tag=el.tagName.toLowerCase();
  if(tag==='table'){
   const rows=[...el.querySelectorAll('tr')].map(tr=>new TableRow({children:[...tr.children].map(cell=>new TableCell({children:[new Paragraph({children:runs(cell)})]}) )}));
   if(rows.length)out.push(new Table({rows,width:{size:100,type:WidthType.PERCENTAGE}}));
  }else if(tag==='figure'||tag==='img'){
   const img=tag==='img'?el:el.querySelector('img');
   if(img){try{const bytes=await dataBytes(img.src);out.push(new Paragraph({children:[new ImageRun({data:bytes,transformation:{width:360,height:240},type:img.src.includes('png')?'png':'jpg'})]}))}catch(e){out.push(new Paragraph('[Imagen no disponible]'))}}
   if(tag==='figure')out.push(new Paragraph(text(el.querySelector('figcaption'))));
  }else if(tag==='ul'||tag==='ol'){
   for(const li of el.querySelectorAll(':scope > li'))out.push(new Paragraph({children:runs(li),bullet:tag==='ul'?{level:0}:undefined,numbering:undefined}));
  }else if(tag==='div'&&el.classList.contains('r62-manual-break')){
   out.push(new Paragraph({pageBreakBefore:true}));
  }else if(['p','h1','h2','h3','div','blockquote'].includes(tag)){
   out.push(new Paragraph({children:runs(el),heading:tag==='h1'?HeadingLevel.HEADING_1:tag==='h2'?HeadingLevel.HEADING_2:tag==='h3'?HeadingLevel.HEADING_3:undefined,spacing:{after:130}}));
  }
 }
 return out;
}
window.INDUSTEC_DOCX_BLOB=async function(editor){
 const children=await blocks(editor);
 let header;
 try{
  const data=await dataBytes(await templatePage());
  header=new Header({children:[new Paragraph({children:[new ImageRun({
   data,type:'png',transformation:{width:794,height:1123},
   floating:{horizontalPosition:{relative:HorizontalPositionRelativeFrom.PAGE,offset:0},verticalPosition:{relative:VerticalPositionRelativeFrom.PAGE,offset:0},behindDocument:true,allowOverlap:true,lockAnchor:true}
  })]})]});
 }catch(e){console.warn('Plantilla de fondo no disponible',e)}
 const doc=new Document({sections:[{headers:header?{default:header}:undefined,properties:{page:{size:{width:11906,height:16838},margin:{top:3100,right:1530,bottom:1740,left:1530,header:0}}},children:children.length?children:[new Paragraph('Informe técnico')]}]});
 return Packer.toBlob(doc);
};
window.INDUSTEC_PDF_TEXT_BLOB=async function(editor){
 const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
 let y=57;const left=26,maxWidth=158;const pageBottom=267;let pageBackground;try{pageBackground=await templatePage()}catch(e){console.warn('Plantilla de fondo no disponible',e)}const drawHeader=()=>{if(pageBackground)pdf.addImage(pageBackground,'PNG',0,0,210,297,undefined,'FAST')};drawHeader();
 const addPage=()=>{pdf.addPage();drawHeader();y=57};
 const put=(str,size=10,bold=false)=>{
  pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);
  for(const line of pdf.splitTextToSize(String(str||' '),maxWidth)){
   if(y>pageBottom)addPage();pdf.text(line,left,y);y+=size*.43+1.4;
  }y+=2;
 };
 for(const el of editor.children){
  const tag=el.tagName.toLowerCase();
  if(el.classList.contains('r62-manual-break')){addPage();continue}
  if(tag==='figure'||tag==='img'){
   const img=tag==='img'?el:el.querySelector('img');
   if(img){try{if(y>205)addPage();const src=img.src;pdf.addImage(src,src.includes('png')?'PNG':'JPEG',left,y,76,53,undefined,'FAST');y+=56}catch(e){put('[Fotografía no disponible]')}}
   if(tag==='figure')put(text(el.querySelector('figcaption')),9);continue;
  }
  if(tag==='table'){
   for(const row of el.querySelectorAll('tr'))put([...row.children].map(text).join('   |   '),9);
   continue;
  }
  if(tag==='ul'||tag==='ol'){for(const li of el.querySelectorAll('li'))put('• '+text(li));continue}
  put(text(el),tag==='h1'?14:tag==='h2'?12:10,['h1','h2','h3'].includes(tag));
 }
 return pdf.output('blob');
};
