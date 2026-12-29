import {t} from './i18n.js';
import {unzipSync} from './fflate.js';
const clean=s=>(s||'').replace(/[\s\u200b\ufeff]+/g,' ').trim();
const n='[0-9０-９零〇一二三四五六七八九十百千万两壹贰叁肆伍陆柒捌玖拾廿卅]+';
const cn=new RegExp('^(?:第'+n+'[章节回卷部篇幕集话讲场节冊册]|[卷篇部章]'+n+'|[上中下][卷部篇])');
const cnShort=new RegExp('^'+n+'[、.．]\\s*[^。，！？]{1,30}$');
const en=/^(?:chapter|part|section|act|book|volume|vol\.?)\s*(?:[0-9]+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)(?=$|\b|[\u3400-\u9fff])/i;
const pre=/^(?:序|序言|序章|楔子|前言|引子|引言|后记|尾声|终章|番外(?:篇)?|附录|跋|致谢|结语|正文|prologue|epilogue|preface|introduction|acknowledg(?:e)?ments?|appendix)(?:$|[\s:：·—\-（(].{0,35}$)/i;
export function heading(raw){
 let s=clean(raw);
 if(!s||s.length>72||/[。；;，,]$|[.…·]{3,}\s*\d+$/.test(s))return false;
 let c=s.replace(/\s/g,'').replace(/^【(.*?)】/,'$1');
 let m=c.match(cn);
 if(m){
  const rest=c.slice(m[0].length);
  return rest.length<=32&&!/^(?:的|里|中|所述|介绍了|主要|我们|提到|讲述|是一个|将会|已经|中所|结束后|之后|以后)/.test(rest)&&!/[。，；]/.test(rest);
 }
 return en.test(s)&&!/[.!?]$/.test(s)||pre.test(s)||cnShort.test(s);
}
const smallNumber=s=>/^(?:[一二三四五六七八九十百零〇]{1,5}|\d{1,3}|[IVX]{1,6})$/.test(s);
function decode(bytes){
 if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes);
 if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{return new TextDecoder('gb18030').decode(bytes)}
}
const all=(xml,tag)=>[...xml.getElementsByTagNameNS('*',tag)];
function xml(text){return new DOMParser().parseFromString(text.replace(/&nbsp;/g,'&#160;').replace(/&shy;/g,''),'application/xml')}
function resolve(path,ref){
 try{return decodeURIComponent(new URL(ref,'https://books.invalid/'+path).pathname.slice(1))}catch{return ref}
}
function archive(data){
 let sum=0;
 return unzipSync(data,{filter:f=>{
   if(!/\.(xml|opf|ncx|x?html?|svg|png|jpe?g|gif|webp|bmp|avif)$/i.test(f.name))return false;
   sum+=f.originalSize;if(sum>450*1024*1024)throw Error(t('large'));return true;
 }});
}
function blocksToBook(blocks,source){
 let sections=[],cur,chapters=[];
 const bare=blocks.filter(b=>b.t&&smallNumber(b.t)).length>=3;
 function section(title,src){
  cur={blocks:[],title,src};sections.push(cur);
  if(title)chapters.push({title,sec:sections.length-1,src});
 }
 for(let b of blocks){
  let t=clean(b.t),h=b.title||((b.h||(!b.literal&&(heading(t)||bare&&smallNumber(t))))&&t.length<=105?t:'');
  if(h&&cur&&cur.title===h&&cur.blocks.length<=1&&!b.split&&cur.blocks[0]?.t===t&&cur.blocks[0]?.h)continue;
  if(!cur||h||b.split&&cur.blocks.length||cur.blocks.length>800)section(h,b.src);
  if(!t&&!b.img)continue;
  if(h&&t.length<=105&&(h===t||heading(t)||b.h))cur.blocks.push({t,h:true,src:b.src});
  else cur.blocks.push({...b,t,h:false});
 }
 if(!sections.length)throw Error(t('noText'));
 return {sections,chapters,source:chapters.length?source:'noHeadings'};
}
function textBook(data,md){
 let blocks=[],lines=decode(data).split(/\r\n?|\n/);
 for(let i=0;i<lines.length;i++){
  let t=clean(lines[i]);if(!t)continue;
  let h=md&&/^#{1,6}\s+/.test(t);
  if(h)t=t.replace(/^#{1,6}\s+|#+$/g,'');
  if(md&&/^[-=]{3,}$/.test(clean(lines[i+1]))){i++;h=true}
  if(md)t=t.replace(/!\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/(\*\*|__|~~)/g,'');
  if(t)blocks.push({t,h});
 }
 return blocksToBook(blocks,'textHeadings');
}
function htmlBlocks(doc,anchors={},image=()=>null){
 let blocks=[],pending='',text='',head=false;
 function flush(){
  let t=clean(text);text='';
  if(t){blocks.push({t,h:head,title:pending});pending=''}
 }
 function walk(el){
  if(el.nodeType===3){text+=el.data;return}
  if(el.nodeType!==1)return;
  let tag=el.localName.toLowerCase();
  if(/^(script|style|nav|head|noscript|iframe|object|audio|video|rt|binary|form)$/.test(tag)||el.hasAttribute('hidden')||el.getAttribute('aria-hidden')==='true')return;
  let id=el.id||el.getAttribute('name');
  if(id&&Object.hasOwn(anchors,id)){flush();pending=anchors[id]}
  let block=/^(div|p|section|article|li|tr|br|hr|h[1-6]|blockquote|title|figcaption|pre|v|subtitle|header)$/.test(tag);
  if(block)flush();
  if(tag==='img'||tag==='image'){
   flush();let src=el.getAttribute('src')||el.getAttribute('href')||el.getAttribute('xlink:href')||el.getAttribute('l:href');
   let img=src&&image(src);if(img){blocks.push({img,title:pending});pending=''}return;
  }
  let before=head;
  if(/^(h[1-6]|title)$/.test(tag)||/(?:^|[\s_-])(?:chaptertitle|heading|chapter-title|title)(?:$|\s)/i.test(el.getAttribute('class')||''))head=true;
  for(let c of el.childNodes)walk(c);
  if(tag==='td')text+=' ';
  if(block)flush();head=before;
 }
 walk(all(doc,'body')[0]||doc.documentElement);flush();return blocks;
}
function epub(data,urls){
 let files=archive(data);
 const read=p=>files[p]?decode(files[p]):'';
 const opf=all(xml(read('META-INF/container.xml')),'rootfile')[0]?.getAttribute('full-path')||Object.keys(files).find(p=>/\.opf$/i.test(p));
 if(!opf)throw Error(t('badEpub'));
 let pkg=xml(read(opf)),manifest=new Map(),nav,ncx;
 for(let it of all(pkg,'item')){
  let path=resolve(opf,it.getAttribute('href'));manifest.set(it.id,path);
  if(/\bnav\b/.test(it.getAttribute('properties')))nav=path;
  if(/\.ncx$/i.test(path))ncx=path;
 }
 let toc=new Map(),urlsByFile=new Map();
 function add(base,href,label){
  if(!href||!label)return;
  let [p,id='']=href.split('#');p=p?resolve(base,p):base;
  if(!toc.has(p))toc.set(p,Object.create(null));
  try{id=decodeURIComponent(id)}catch{}
  toc.get(p)[id]=clean(label);
 }
 if(nav){
  let doc=xml(read(nav)),t=all(doc,'nav').find(n=>n.getAttribute('epub:type')==='toc'||n.getAttribute('role')==='doc-toc')||all(doc,'nav')[0];
  if(t)for(let a of all(t,'a'))add(nav,a.getAttribute('href'),a.textContent)
 }
 if(!toc.size&&ncx)for(let n of all(xml(read(ncx)),'navPoint'))add(ncx,all(n,'content')[0]?.getAttribute('src'),all(n,'navLabel')[0]?.textContent);
 let blocks=[];
 for(let item of all(pkg,'itemref')){
  let p=manifest.get(item.getAttribute('idref'));if(!p||p===nav||!files[p])continue;
  let raw=read(p),doc=xml(raw);
  if(all(doc,'parsererror').length)doc=new DOMParser().parseFromString(raw,'text/html');
  let anchors=toc.get(p)||{};
  let arr=htmlBlocks(doc,anchors,src=>{
   let key=resolve(p,src);
   if(!files[key]||!/\.(?:png|gif|jpg|jpeg|bmp|webp|avif)$/i.test(key))return;
   if(!urlsByFile.has(key)){
    let url=URL.createObjectURL(new Blob([files[key]],{type:'image/'+key.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')}));
    urlsByFile.set(key,url);urls.push(url)
   }
   return urlsByFile.get(key)
  });
  if(!arr.length)continue;
  arr[0].split=true;
  if(anchors[''])arr[0].title=anchors[''];
  else if(!arr.some(b=>b.title)&&Object.keys(anchors).length)arr[0].title=Object.values(anchors)[0];
  if(toc.size&&Object.keys(anchors).length)for(let b of arr){
    if(!b.title){b.literal=true;if(!arr[0].title&&!Object.keys(anchors).length&&b.h&&b===arr[0])b.title=b.t;else b.h=false}
  }
  blocks.push(...arr);
 }
 let b=blocksToBook(blocks,toc.size?'epubContents':'epubHeadings');
 b.title=clean(all(pkg,'title')[0]?.textContent);return b;
}
function docx(data){
 let d=archive(data)['word/document.xml'];
 if(!d)throw Error(t('badDocx'));
 let doc=xml(decode(d)),blocks=[];
 for(let p of all(doc,'p')){
  let t=clean(all(p,'t').map(v=>v.textContent).join(''));if(!t)continue;
  let style=all(p,'pStyle')[0]?.getAttribute('w:val')||'';
  blocks.push({t,h:/^(heading|标题)?[1-6]$/i.test(style)||!!all(p,'outlineLvl').length});
 }
 return blocksToBook(blocks,'wordHeadings');
}
export function parse(data,ext,urls){
 if(ext==='epub'||ext==='edub')return epub(data,urls);
 if(ext==='docx')return docx(data);
 if(['html','htm','fb2'].includes(ext)){
  let doc=ext==='fb2'?xml(decode(data)):new DOMParser().parseFromString(decode(data),'text/html');
  return blocksToBook(htmlBlocks(doc),'docHeadings')
 }
 return textBook(data,ext!=='txt')
}
export async function outline(pdf){
 let list=[];
 async function walk(arr,depth){
  for(let b of arr||[]){
   try{
    let dest=typeof b.dest==='string'?await pdf.getDestination(b.dest):b.dest;
    if(dest){
     let src=typeof dest[0]==='number'?dest[0]:await pdf.getPageIndex(dest[0]);
     if(src>=0&&src<pdf.numPages)list.push({title:clean(b.title),src,depth});
    }
   }catch{}
   await walk(b.items,depth+1)
  }
 }
 await walk(await pdf.getOutline(),0);return list;
}
export async function readPage(pdf,i){
 let p=await pdf.getPage(i+1),content=await p.getTextContent(),lines=[],last;
 for(let it of content.items){
  if(!it.str)continue;
  let [a,b,c,d,x,y]=it.transform,h=Math.hypot(c,d)||it.height||12;
  if(last&&Math.abs(y-last.y)<h*.42&&x>=last.x-h*.7){
   if(x-last.end>h*.18)last.t+=' ';
   last.t+=it.str;last.end=x+it.width;last.h=Math.max(last.h,h);
  }else{last={t:it.str,x,y,end:x+it.width,h};lines.push(last)}
 }
 for(let r of lines)r.t=clean(r.t).replace(/(?<=[\u3000-\u9fff]) (?=[\u3000-\u9fff])/g,'');
 return lines.filter(r=>r.t);
}
export function infer(lines,i){
 let sizes=lines.map(r=>r.h).sort((a,b)=>a-b),median=sizes[sizes.length>>1]||12;
 let r=lines.slice(0,10).find((r,j)=>heading(r.t)&&(j<=3||r.h>median*1.12));
 if(!r)r=lines.slice(0,5).find(r=>r.h>median*1.4&&r.t.length<42&&!/^[\d\s]+$|[。，,;]$/.test(r.t));
 return r?{src:i,title:r.t}:null
}
export function reflow(pages,chapters){
 let blocks=[],at=new Map(chapters.map(c=>[c.src,c.title])),repeats=new Map();
 for(let lines of pages)for(let l of [lines[0],lines.at(-1)])if(l&&l.t.length<40)repeats.set(l.t,(repeats.get(l.t)||0)+1);
 for(let i=0;i<pages.length;i++){
  let lines=pages[i],prev,first=true;
  const width=Math.max(...lines.map(r=>r.end-r.x));
  for(let j=0;j<lines.length;j++){
   let r=lines[j],t=r.t;
   if((j===0||j===lines.length-1)&&(/^[—\-· ]*\d{1,5}[—\-· ]*$/.test(t)||repeats.get(t)>Math.max(3,pages.length*.18)))continue;
   let h=heading(t)||at.get(i)===t;
   if(prev&&!h&&!prev.hd&&Math.abs(r.y-prev.y)<r.h*1.65&&prev.end-prev.x>width*.82&&r.x-prev.x<r.h*1.3){
    let p=blocks.at(-1);p.t+=(/[\u3000-\u9fff]$/.test(p.t)||/^[\u3000-\u9fff]/.test(t)?'':' ')+t;
   }else blocks.push({t,src:i,h,title:first?at.get(i):null,literal:true});
   first=false;prev={...r,hd:h}
  }
 }
 if(!blocks.length||blocks.reduce((s,b)=>s+b.t.length,0)<10)throw Error(t('noReflow'));
 return blocksToBook(blocks,'pdfText')
}
