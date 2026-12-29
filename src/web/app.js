import {t,locale,selectLanguage,localizeControls} from './i18n.js';
import {parse,outline,readPage,infer,reflow} from './books.js';
const $=id=>document.getElementById(id),host=window.chrome?.webview,send=s=>host?.postMessage(s);
const defaults={size:22,line:1,font:1,theme:0,animate:true};
const prefs={...defaults,...JSON.parse(localStorage.getItem('settings')||'{}')};
const colors=[['warm','#fffdf6','#e7e9e2','#2e3936','#30675b'],['white','#ffffff','#e9edf1','#232c34','#365d84'],['green','#e0eddf','#ceded3','#213f32','#26614c'],['tan','#f6e6c7','#e1d0b2','#483627','#8a492b'],['dark','#242627','#151717','#e5e6e4','#9bc6b3']];
let book=null,pos=0,total=1,zoom=100,turnNo=0,timer,resizeTimer,loading=false,gamepad=false,leaf;
const pause=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(r=>requestAnimationFrame(r));
const el=(tag,cls,t)=>{let n=document.createElement(tag);n.className=cls||'';if(t!=null)n.textContent=t;return n};
const clamp=(n,a,b)=>Math.min(Math.max(n,a),b);
const fixed=()=>!!book?.pdf&&!book.flow;
const short=name=>name.replace(/\.[^.]+$/,'').replace(/\s*[\[(（](?:z-?lib|zlibrary|1lib).*$/i,'').trim();
const pages=[$('left'),$('right')],areas=pages.map(p=>p.firstElementChild);
function toast(msg,delay=2100){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,delay)}
function busy(msg=''){loading=!!msg;$('busy').hidden=!msg;$('busy').textContent=msg}
function closePanel(){$('mask').hidden=$('panel').hidden=true;document.activeElement.blur()}
function panel(id,title){
 $('panel').classList.toggle('langPanel',id==='languages');
 $('panel').classList.toggle('leftPanel',id==='chapters');$('heading').textContent=title;
 for(let k of ['chapters','prefs','controller','jump','languages'])$(k).hidden=k!==id;
 $('mask').hidden=$('panel').hidden=false;
}
let shelfFiles=[],shelfFolder='';
function displayShelf(files,folder){
 shelfFiles=files;shelfFolder=folder;
 $('folder').textContent=folder+'　/　'+(files.length===1?t('oneBook'):t('bookCount',files.length));
 let list=$('books');list.replaceChildren();
 let progress=JSON.parse(localStorage.getItem('recent')||'{}');
 const names=files.map((name,i)=>({name,i,when:progress[name]?.when||0})).sort((a,b)=>b.when-a.when);
 for(let {name,i} of names){
  let b=el('button','item'),format=name.split('.').pop().toUpperCase(),spine=el('div','spine',format.slice(0,4)),meta=el('div','meta');
  spine.style.background=['#487467','#b47855','#586e84','#957659','#72658a'][i%5];
  let label=short(name),author=label.match(/^(.{1,46}?)\s+[（(](.{1,56})[）)]$/);
  let info=progress[name];
  meta.append(el('span','',author?.[1]||label),el('small','',info?t('progress',info.percent):author?.[2]||t('document',format)));
  b.title=name;b.append(spine,meta);b.insertAdjacentHTML('beforeend',icon('next'));b.onclick=()=>send('open:'+i);list.append(b)
 }
 if(!files.length)list.append(el('p','note',t('empty')));
 $('choose').lastChild.textContent=files.length?t('choose'):t('chooseFirst')
}
function store(){
 if(!book||!total||!book.key)return;
 let loc=anchor(),percent=Math.round(Math.min(pos+2,total)/total*100);
 localStorage.setItem(book.key,JSON.stringify({loc,src:original(),flow:!!book.pdf&&!!book.flow,zoom}));
 let rec=JSON.parse(localStorage.getItem('recent')||'{}');
 rec[book.name]={when:Date.now(),percent};
 localStorage.setItem('recent',JSON.stringify(Object.fromEntries(Object.entries(rec).sort((a,b)=>b[1].when-a[1].when).slice(0,160))))
}
function dispose(){
 ++turnNo;leaf?.remove();document.querySelectorAll('.under').forEach(u=>u.remove());$('measurer').replaceChildren();areas.forEach(a=>a.replaceChildren());
 if(book){book.pdf?.destroy().catch(()=>{});book.urls.forEach(p=>URL.revokeObjectURL(p))}
 book=null;pos=0;zoom=100;total=1;$('title').textContent='';$('mode').hidden=true;
 document.body.classList.remove('reading','fixed','zoom');closePanel()
}
function home(){dispose();send('shelf')}
async function openBook(file){
 if(loading)return;busy(t('opening'));closePanel();
 try{
  let name=file.name,ext=name.split('.').pop().toLowerCase();
  if(!/^(epub|edub|pdf|txt|md|markdown|htm|html|docx|fb2)$/.test(ext))throw Error(t('unsupported'));
  if(file.url){let res=await fetch(file.url);if(!res.ok)throw Error(t('unreadable'));file=await res.blob()}
  let data=new Uint8Array(await file.arrayBuffer()),key='pos:'+name+':'+data.length,save=JSON.parse(localStorage.getItem(key)||'{}');
  let next={name,key,urls:[],title:short(name),cache:new Map()};
  if(ext==='pdf'){
   const pdfjs=await import('./pdf.js');
   pdfjs.GlobalWorkerOptions.workerSrc='./pdf.worker.js';
   const url=s=>new URL(s,location.href).href;
   const task=pdfjs.getDocument({data,cMapUrl:url('cmaps/'),cMapPacked:true,standardFontDataUrl:url('standard_fonts/'),wasmUrl:url('wasm/'),iccUrl:url('iccs/'),isEvalSupported:false});
   let cancel;
   const cancelled=new Promise((_,reject)=>cancel=()=>reject(Error(t('cancelled'))));
   task.onPassword=(submit,reason)=>{let p=prompt(reason===1?t('password'):t('retry'));if(p!==null)submit(p);else{cancel();task.destroy()}};
   next.pdf=await Promise.race([task.promise,cancelled]);
   next.chapters=[];next.source='readMarks';
  }else{
   next.flow=parse(data,ext,next.urls);
   if(next.flow.title)next.title=next.flow.title;
  }
  dispose();book=next;$('title').textContent=book.title;$('title').title=book.name;
  document.body.classList.add('reading');$('mode').hidden=!book.pdf;$('mode').textContent=t('reflow');
  if(book.pdf){
   zoom=clamp(save.zoom||100,100,300);
   layout();await show(save.src||0);
   scan(book);
   if(save.flow){busy();await switchMode(save.loc);return}
  }else{await prepare(book.flow);layout();await show(locate(save.loc))}
 }catch(e){console.warn(e);toast(t('failed')+(e.message||t('check')),5000);if(!total)home()}
 finally{busy()}
}
async function scan(b){
 let entries=await outline(b.pdf).catch(()=>[]);
 if(book!==b)return;
 if(entries.length){b.chapters=entries;b.source='bookmarks';updateChapters();return}
 b.source='scanning';updateChapters();
 let seen=new Set();
 for(let i=0;i<b.pdf.numPages&&book===b;i++){
  let lines=await getLines(b,i);
  if(book!==b)return;
  let entry=infer(lines,i);
  if(entry&&!seen.has(entry.title)){b.chapters.push(entry);seen.add(entry.title)}
  if(i%12===0){b.source='scanProgress';b.scanned=i+1;updateChapters();await pause(16)}
 }
 b.source=b.chapters.length?'pdfDetected':'noBookmarks';
 if(book===b)updateChapters()
}
function getLines(b,i){
 if(!b.cache.has(i))b.cache.set(i,readPage(b.pdf,i).catch(()=>[]));
 return b.cache.get(i)
}
function updateChapters(){if(!book)return;footer();if(!$('panel').hidden&&!$('chapters').hidden)drawChapters()}
async function switchMode(saved){
 if(loading||!book?.pdf)return;
 let src=original(),b=book;
 if(b.flow){b.flow=null;layout();await show(src);$('mode').textContent=t('reflow');return}
 busy(t('extract'));
 try{
  if(!b.reflowed){
   let pages=[];
   for(let i=0;i<b.pdf.numPages;i++){
    if(i%10===0){busy(t('extracting',i+1,b.pdf.numPages));await pause(0)}
    pages.push(await getLines(b,i))
   }
   b.reflowed=reflow(pages,b.chapters);await prepare(b.reflowed)
  }
  b.flow=b.reflowed;layout();$('mode').textContent=t('original');
  let at=b.flow.sections.flatMap((s,sec)=>s.blocks.map((bl,index)=>({sec,index,src:bl.src}))).find(e=>e.src>=src);
  await show(locate(saved||at));toast(t('textOnly'),3300)
 }catch(e){toast(e.message,4000)}finally{busy()}
}
async function prepare(flow){
 let images=[];
 for(let s of flow.sections){
  let d=el('div','flow');
  for(let b of s.blocks){
   if(b.img){let img=el('img');img.src=b.img;images.push(img.decode().catch(()=>{}));d.append(img)}
   else d.append(el(b.h?'h2':'p','',b.t))
  }
  s.node=d
 }
 await Promise.all(images);await document.fonts.ready
}
let width,height,step;
function layout(){
 if(!book)return;
 let fix=fixed();document.body.classList.toggle('fixed',fix);document.body.classList.toggle('zoom',fix&&zoom>100);
 if(fix){total=book.pdf.numPages;return}
 let m=$('measurer');m.replaceChildren();
 width=areas[0].clientWidth;height=areas[0].clientHeight;step=width+40;
 for(let s of book.flow.sections){
  Object.assign(s.node.style,{width:width+'px',height:height+'px',columnWidth:width+'px',fontSize:prefs.size+'px',fontFamily:['var(--serif)','var(--sans)','KaiTi,STKaiti,var(--serif)'][prefs.font],lineHeight:[1.52,1.8,2.06][prefs.line]});
  m.append(s.node)
 }
 total=0;
 for(let s of book.flow.sections){
  s.start=total;s.count=Math.max(1,Math.round((s.node.scrollWidth+40)/step));total+=s.count
 }
 for(let c of book.flow.chapters)c.at=book.flow.sections[c.sec].start
}
function sectionAt(n){
 let list=book.flow.sections,idx=list.findLastIndex(s=>s.start<=n);return [list[idx],idx]
}
function col(s,index,offset=0){
 let p=s.node.children[index];if(!p)return 0;
 let r=document.createRange();
 if(p.firstChild?.nodeType===3){
  let node=p.firstChild;r.setStart(node,Math.min(node.length-1,offset));r.setEnd(node,Math.min(node.length,offset+1))
 }else r.selectNode(p);
 return Math.max(0,Math.floor((r.getBoundingClientRect().left-s.node.getBoundingClientRect().left+1)/step))
}
function anchor(){
 if(!book?.flow)return {page:pos};
 let [s,sec]=sectionAt(pos),target=pos-s.start;
 if(target===0)return {sec,index:0,offset:0};
 let lo=0,hi=s.blocks.length;
 while(lo+1<hi){let i=(lo+hi)>>1;if(col(s,i)<=target)lo=i;else hi=i}
 let index=lo;
 while(index>0&&col(s,index)>=target)index--;
 let len=s.node.children[index]?.textContent.length||0;
 if(col(s,index,Math.max(0,len-1))<target&&index<s.blocks.length-1)return {sec,index:index+1,offset:0};
 lo=0;hi=len;
 while(lo<hi){let i=(lo+hi)>>1;if(col(s,index,i)<target)lo=i+1;else hi=i}
 return {sec,index,offset:lo}
}
function original(){
 if(!book?.flow)return pos;
 let a=anchor();return book.flow.sections[a.sec]?.blocks[a.index]?.src??0
}
function locate(a){
 if(!a)return 0;
 if(fixed())return a.page||0;
 let s=book.flow.sections[a.sec];return s?s.start+col(s,a.index,a.offset):0
}
function relayout(){
 if(!book||loading||!areas[0].clientWidth||!areas[0].clientHeight)return;
 let a=anchor();layout();show(locate(a))
}
async function build(n,area){
 if(n>=total)return null;
 if(!fixed()){
  let [s]=sectionAt(n),d=s.node.cloneNode(true);
  d.style.transform='translateX('+(-(n-s.start)*step)+'px)';return d
 }
 let b=book,z=zoom/100;
 let p=await b.pdf.getPage(n+1),v=p.getViewport({scale:1});
 let scale=Math.min(area.clientWidth/v.width,area.clientHeight/v.height)*z;
 let ratio=Math.min(2.2,Math.max(devicePixelRatio,1.55),Math.sqrt(12500000/(v.width*v.height))/scale);
 let viewport=p.getViewport({scale:scale*ratio}),canvas=el('canvas');
 canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);canvas.style.width=Math.floor(v.width*scale)+'px';canvas.style.height=Math.floor(v.height*scale)+'px';
 await p.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;
 return canvas
}
function copyPage(idx){
 let p=pages[idx],copy=p.cloneNode(true);copy.removeAttribute('id');copy.classList.add(idx?'right':'left');
 let canvas=copy.querySelector('canvas');
 if(canvas)canvas.getContext('2d').drawImage(p.querySelector('canvas'),0,0);
 return copy
}
function flip(direction,front,under){
 leaf?.remove();let now=leaf=el('div','leaf');
 let forward=direction>0;now.style.left=forward?'50%':'0';now.style.transformOrigin=forward?'left center':'right center';
 now.append(front,copyPage(forward?0:1));under.classList.add('under');$('spread').append(under,now);
 let anim=now.animate([{transform:'rotateY(0)'},{transform:'rotateY('+(forward?-86:86)+'deg)',offset:.48},{transform:'rotateY('+(forward?-180:180)+'deg)'}],{duration:365,easing:'cubic-bezier(.3,.12,.23,1)'});
 anim.onfinish=()=>{now.remove();under.remove()}
}
async function show(n,direction=0){
 if(!book||!total)return;
 let serial=++turnNo;
 pos=Math.floor(clamp(n,0,total-1)/2)*2;
 let at=pos,animate=direction&&prefs.animate&&(!fixed()||zoom===100);
 let result=await Promise.all(areas.map((a,i)=>build(at+i,a).catch(e=>{console.warn(e);return el('p','',t('renderError'))})));
 if(serial!==turnNo)return;
 document.querySelectorAll('.under').forEach(u=>u.remove());let front=animate&&copyPage(direction>0?1:0),under=animate&&copyPage(direction>0?0:1);
 areas.forEach((a,i)=>{
  a.replaceChildren(...(result[i]?[result[i]]:[]));a.scrollTop=0;a.scrollLeft=fixed()&&zoom>100?Math.max(0,(a.scrollWidth-a.clientWidth)/2):0;
  pages[i].lastElementChild.textContent=at+i<total?(at+i+1)+' / '+total:''
 });
 if(animate)flip(direction,front,under);else leaf?.remove();
 footer();store()
}
function turn(dir){
 if(!book||loading||!$('panel').hidden)return;
 let to=pos+dir*2;
 if(to<0||to>=total){toast(dir<0?t('start'):t('end'),1100);return}
 show(to,dir)
}
function chapterList(){return book.flow?.chapters||book.chapters||[]}
function currentChapter(){return chapterList().findLast(c=>(c.at??c.src)<=pos+1)}
function footer(){
 let c=currentChapter();$('chapter').textContent=c?.title||t('contents');$('chapter').title=c?.title||t('contents');
 $('pages').textContent=(pos+1)+(pos+1<total?' – '+(pos+2):'')+'  /  '+total;
 $('range').max=total;$('range').value=pos+2>=total?total:pos+1;$('range').style.setProperty('--pos',(($('range').value-1)/Math.max(1,total-1)*100)+'%');
 $('back').disabled=pos<2;$('next').disabled=pos+2>=total;
}
function drawChapters(){
 let q=$('filter').value.toLowerCase(),list=$('items'),current=currentChapter();list.replaceChildren();
 $('source').textContent=t((book.flow||book).source,book.scanned,book.pdf?.numPages)+' · '+(chapterList().length===1?t('oneEntry'):t('count',chapterList().length));
 for(let c of chapterList()){
  if(!c.title.toLowerCase().includes(q))continue;
  let b=el('button',current===c?'active':'');b.append(el('span','',c.title),el('small','',(c.at??c.src)+1));
  b.style.paddingLeft=12+Math.min(4,c.depth||0)*16+'px';b.onclick=()=>{closePanel();show(c.at??c.src)};list.append(b)
 }
}
function toc(){if(!book)return;panel('chapters',t('contents'));$('filter').value='';drawChapters();$('items').querySelector('.active')?.scrollIntoView({block:'center'})}

function apply(){
 const [label,paper,bg,ink,accent]=colors[prefs.theme];
 for(let [k,v] of Object.entries({paper,bg,ink,accent}))document.documentElement.style.setProperty('--'+k,v);
 document.body.classList.toggle('dark',prefs.theme===4);
 $('animate').checked=prefs.animate;
 $('fontLabel').textContent=fixed()?t('pdfZoom'):t('fontSize');
 $('size').textContent=fixed()?zoom+'%':prefs.size+' px';$('typography').hidden=fixed();
 $('plus').disabled=fixed()?zoom>=300:prefs.size>=48;
 $('minus').disabled=fixed()?zoom<=100:prefs.size<=14;
 for(let [id,key] of [['themes','theme'],['lines','line'],['family','font']])
  Array.from($(id).children).forEach((b,i)=>{b.classList.toggle('active',prefs[key]===i);b.onclick=()=>{prefs[key]=i;apply();if(key!=='theme')relayout()}});
 localStorage.setItem('settings',JSON.stringify(prefs))
}
function sizeChange(delta){
 if(fixed())zoom=clamp(zoom+delta*25,100,300);else prefs.size=clamp(prefs.size+delta*2,14,48);
 apply();relayout()
}
for(let [label,paper,bg,ink] of colors){
 let b=el('button');b.dataset.label=label;b.style.background=paper;b.style.color=ink;$('themes').append(b)
}
$('reset').onclick=()=>{Object.assign(prefs,defaults);zoom=100;apply();relayout()};
$('animate').onchange=()=>{prefs.animate=$('animate').checked;apply()};
$('settings').onclick=()=>{apply();panel('prefs',t('settings'))};
$('minus').onclick=()=>sizeChange(-1);$('plus').onclick=()=>sizeChange(1);
$('mask').onclick=$('close').onclick=closePanel;
$('home').onclick=home;
$('mode').onclick=()=>switchMode();
$('open').onclick=$('choose').onclick=()=>{$('file').value='';$('file').click()};
$('file').onchange=e=>{if(e.target.files[0])openBook(e.target.files[0])};
$('reload').onclick=()=>{send('shelf');toast(t('refreshed'),1000)};
$('filter').oninput=drawChapters;
$('chapter').onclick=$('toc').onclick=toc;
$('pages').onclick=()=>{panel('jump',t('jumpTitle',total));$('number').value=pos+1;$('number').max=total;$('number').select()};
$('jump').onsubmit=e=>{e.preventDefault();closePanel();show(+$('number').value-1)};
$('range').oninput=e=>{$('pages').textContent=e.target.value+' / '+total};
$('range').onchange=e=>{show(+e.target.value-1);e.target.blur()};
$('back').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
$('full').onclick=()=>{if(host)send('full');else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()};
// Keep cursor visibility local to the reader. Page turns from keys and XInput
// intentionally do not restart the timer or reveal the cursor.
const cursorIdleMs=2000;
let isFullscreen=false,cursorTimer;
function revealCursor(){
 clearTimeout(cursorTimer);
 document.documentElement.classList.remove('cursor-hidden');
}
function pointerActivity(event){
 if(!isFullscreen)return;
 revealCursor();
 if(event?.buttons)return;
 cursorTimer=setTimeout(()=>document.documentElement.classList.add('cursor-hidden'),cursorIdleMs);
}
function setFullscreen(active){
 $('full').dataset.hint=active?'exit':'full';
 isFullscreen=active;
 if(active)pointerActivity();else revealCursor();
 $('full').innerHTML=icon(active?'less':'full');
 $('full').title=active?t('exit'):t('full');
 $('full').setAttribute('aria-label',$('full').title);
}
for(const type of ['pointermove','pointerdown','pointerup','pointercancel','wheel'])
 window.addEventListener(type,pointerActivity,{capture:true,passive:true});
window.addEventListener('blur',revealCursor);
window.addEventListener('focus',pointerActivity);
if(!host)document.addEventListener('fullscreenchange',()=>setFullscreen(!!document.fullscreenElement));
function status(){$('pad').classList.toggle('connected',gamepad);$('status').textContent=gamepad?t('connected'):t('noPad')}
$('pad').onclick=()=>{status();panel('controller',t('pad'))};
let last=-Infinity;
function trigger(d){
 let now=performance.now();if(now-last<115)return;last=now;turn(d)
}
for(let [i,p] of pages.entries()){
 let dragged=false,pan;
 let a=areas[i];
 p.addEventListener('click',()=>{if(!dragged)trigger(i?1:-1);dragged=false});
 p.onpointerdown=e=>{
  dragged=false;
  if(fixed()&&zoom>100){p.setPointerCapture(e.pointerId);pan={x:e.clientX,y:e.clientY,l:a.scrollLeft,t:a.scrollTop}}
 };
 p.onpointermove=e=>{
  if(!pan)return;let dx=e.clientX-pan.x,dy=e.clientY-pan.y;
  if(dragged||Math.hypot(dx,dy)>7){dragged=true;a.scrollTop=pan.t-dy;a.scrollLeft=pan.l-dx}
 };
 p.onpointerup=p.onpointercancel=()=>pan=null
}
document.addEventListener('keydown',e=>{
 if(loading)return;
 let key=e.key;
 if(key==='Escape'){if(!$('panel').hidden)closePanel();else send('esc');return}
 if(key==='F11'||key==='f'&&e.target.tagName!=='INPUT'){e.preventDefault();if(!e.repeat)$('full').click();return}
 if(!$('panel').hidden)return;
 if(e.ctrlKey&&key.toLowerCase()==='o'){e.preventDefault();$('open').click();return}
 if(!book)return;
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(['ArrowRight','ArrowDown','PageDown',' ','ArrowLeft','ArrowUp','PageUp'].includes(key)){
  e.preventDefault();if(!e.repeat)turn(['ArrowLeft','ArrowUp','PageUp'].includes(key)||e.shiftKey?-1:1)
 }else if(key==='Home')show(0);else if(key==='End')show(total-1);
 else if(key==='t'||key==='T')toc();else if(key==='+'||key==='=')sizeChange(1);else if(key==='-')sizeChange(-1)
});
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();let f=e.dataTransfer.files[0];if(f)openBook(f)});
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(relayout,175)});
host?.addEventListener('message',({data:m})=>{
 if(m.shelf)displayShelf(m.shelf,m.folder);
 if(m.url)openBook(m);
 if('connected' in m){gamepad=m.connected;status()}
 if(m.turn)trigger(m.turn);
 if('full' in m)setFullscreen(m.full);
});
// Switching the UI must not reopen the file or recalculate book pagination.
function renderLanguage(){
 localizeControls();
 send('language:'+locale);
 for(const option of $('languages').children){
  const active=option.dataset.lang===locale;
  option.classList.toggle('active',active);
  option.setAttribute('aria-pressed',String(active));
 }
 apply();status();
 if(book){
  $('mode').textContent=t(fixed()?'reflow':'original');
  footer();
 }else displayShelf(shelfFiles,shelfFolder);
}
$('language').onclick=()=>{
 panel('languages',t('language'));
 $('languages').querySelector('.active').focus({preventScroll:true});
};
for(const option of $('languages').children){
 option.onclick=()=>{
  selectLanguage(option.dataset.lang);
  closePanel();
  $('toast').hidden=true;
  renderLanguage();
  $('language').focus({preventScroll:true});
 };
}
renderLanguage();send('ready');

