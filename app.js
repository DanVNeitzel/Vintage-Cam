import {cameras,cameraById,catalogCameras,originalPresetId} from './presets.js';
import {icon} from './icons.js';
import {canvas,render} from './render.js';
import {encodePhoto,filterVideoFrame,preparePhotoWorker} from './photo.js';
import * as devices from './devices.js';
const $=id=>document.getElementById(id),content=$('content'),sheet=$('sheet'),studio=$('studio'),screen=$('screen'),video=$('video');
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('vc-'+key))??fallback}catch{return fallback}};
function set(key,value){try{localStorage.setItem('vc-'+key,JSON.stringify(value))}catch{}}
const button=(id,i,txt='',cls='pill',label='')=>`<button id="${id}" class="${cls}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${icon(i)}${txt}</button>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
let toastTimer;
function toast(text){
 clearTimeout(toastTimer);$('toast').textContent=text;$('toast').classList.add('show');
 toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3200);
}
let detailUrl,dialogVersion=0;
function releaseDetail(){
 if(detailUrl)URL.revokeObjectURL(detailUrl);
 detailUrl=null;
}
function close(){
 dialogVersion++;releaseDetail();
 if(sheet.open)sheet.close();
}
function modal(title,body){
 dialogVersion++;releaseDetail();
 sheet.innerHTML=`<div class="dialogHead"><h2>${title}</h2>${button('close','x','','circle','Fechar')}</div>${body}`;
 $('close').onclick=close;if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
}
sheet.onclick=e=>{if(e.target===sheet){let r=sheet.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close()}};
sheet.addEventListener('cancel',e=>{e.preventDefault();close()});
document.addEventListener('touchmove',e=>{
 if(e.touches.length>1&&e.cancelable)e.preventDefault();
},{passive:false});
// O Safari também pode tratar a pinça como um gesto próprio.
for(const type of ['gesturestart','gesturechange']){
 document.addEventListener(type,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
}
let last=get('model',0),favorites=get('likes',[]),liked=false,page='catalog',selecting=false;
if(!cameraById.has(last)||last===originalPresetId)last=catalogCameras[0].id;
let selected=new Set(),grid=get('grid',3),newest=get('newest',true),generation=0,thumbnailObserver;
const galleryUrls=new Set();
function pageStart(name){
 if(!studio.hidden)exitStudio();
 close();page=name;generation++;
 thumbnailObserver?.disconnect();thumbnailObserver=null;
 galleryUrls.forEach(URL.revokeObjectURL);galleryUrls.clear();
 for(let el of ['catalog','gallery']){$(el).classList.toggle('active',el===page);$(el).setAttribute('aria-pressed',el===page)}
 $('fab').hidden=page==='gallery'&&selecting;
}
function catalog(){
 pageStart('catalog');
 const items=catalogCameras.filter(c=>!liked||favorites.includes(c.id));
 content.innerHTML=`<div class="tools"><div class="row"><h1>Coleção de câmeras</h1><span class="count">${items.length}</span></div>
 ${button('filter','heart','<span>Favoritas</span>','pill'+(liked?' active':''),'Favoritas')}</div>
 <div id="cards">${items.map(c=>`<article class="card">
 <button class="cameraCard" data-id="${c.id}" title="${c.look}"><span class="picture" style="--tint:${c.color}"><img alt="" src="${c.src}"><img alt="" src="${c.src}"></span>
 <span class="caption"><span class="row"><b>${c.name}</b><span class="year">${c.year}</span></span><span class="sub">${c.desc}</span></span></button>
 <button class="favorite ${favorites.includes(c.id)?'on':''}" aria-label="Favoritar ${c.name}" aria-pressed="${favorites.includes(c.id)}" data-like="${c.id}">${icon('heart')}</button></article>`).join('')}</div>
 ${items.length?'':'<div class="empty">Selecione o coração em uma câmera para adicioná-la aqui.<br><br><button class="primary" id="all">Ver todas</button></div>'}`;
 $('filter').setAttribute('aria-pressed',liked);
 $('filter').onclick=()=>{liked=!liked;catalog()};if($('all'))$('all').onclick=$('filter').onclick;
 $('cards').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.dataset.like!=null){
   const n=+btn.dataset.like,yes=!favorites.includes(n);
   favorites=yes?[...favorites,n]:favorites.filter(v=>v!==n);set('likes',favorites);
   if(liked)catalog();else{btn.classList.toggle('on',yes);btn.setAttribute('aria-pressed',yes)}
  }else openStudio(+btn.dataset.id);
 };
}
$('brand').onclick=$('catalog').onclick=()=>{liked=false;catalog();window.scrollTo(0,0)};
$('gallery').onclick=()=>{selecting=false;selected.clear();gallery();window.scrollTo(0,0)};
$('fab').onclick=()=>openStudio(last);
$('import').onclick=$('custom').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 let file=e.target.files[0];e.target.value='';if(!file)return;
 try{await importPhoto(file,studio.hidden?originalPresetId:state.id)}catch{toast('Não foi possível abrir a imagem. Tente um JPEG ou PNG.')}
};
async function importPhoto(blob,id=originalPresetId){
 let url=URL.createObjectURL(blob),img=new Image();
 try{img.src=url;await img.decode();await openStudio(id,img)}finally{URL.revokeObjectURL(url)}
}
const roll='vintage-photos-v1-'+new URL('./',location.href).pathname,local=new Map();
const photoName=id=>cameraById.get(Number(id.split('-')[1]))?.name||'Foto';
const keyOf=(id,thumb=false)=>new URL('./'+(thumb?'mini':'foto')+'/'+id+'.jpg',location.href).href;
const storage=async()=>{try{return await caches.open(roll)}catch{return null}};
async function readPhoto(id,small=false){
 if(local.has(id))return local.get(id)[small?'thumb':'blob'];
 const cache=await storage();let r=await cache?.match(keyOf(id,small));
 if(!r&&small)r=await cache?.match(keyOf(id));
 if(!r)throw Error('Foto indisponível');return r.blob();
}
async function savePhoto({blob,thumb},id){
 const key=Date.now()+'-'+id;
 try{
  const cache=await storage();
  await cache.put(keyOf(key),new Response(blob));
  await cache.put(keyOf(key,true),new Response(thumb)).catch(()=>{});
  toast('Foto salva na galeria');
 }catch{
  local.set(key,{blob,thumb});download(blob,key);toast('Sem armazenamento local. Baixe a foto antes de sair.');
 }
 return key;
}
function download(blob,id){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='VintageCam-'+id+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
async function remove(ids){
 const cache=await storage();
 for(let id of ids){
  local.delete(id);if(cache)await Promise.all([cache.delete(keyOf(id)),cache.delete(keyOf(id,true))]);
 }
}
function confirmDelete(ids){
 modal(ids.length===1?'Excluir esta foto?':'Excluir '+ids.length+' fotos?',`<p>Esta ação remove as fotos da galeria do Vintage Cam de forma permanente.</p><div class="row end">${button('cancel','','Cancelar')}${button('yes','delete','Excluir','danger')}</div>`);
 $('cancel').onclick=close;$('yes').onclick=async()=>{try{await remove(ids);close();$('gallery').click()}catch{toast('Não foi possível excluir.')}};
}
async function gallery(){
 pageStart('gallery');const gen=generation,cache=await storage();
 const files=(await cache?.keys()||[]).map(r=>r.url.match(/\/foto\/(\d+-\d+)\.jpg$/)?.[1]).filter(Boolean);
 files.push(...local.keys());files.sort();if(newest)files.reverse();if(gen!==generation)return;
 content.innerHTML=`<div class="tools"><div class="row"><h1 id="gh">Galeria</h1><span class="count">${files.length}</span></div>
 ${files.length?button('select',selecting?'x':'ok',selecting?'Concluir':'Selecionar'):''}</div>
 ${files.length?`<div class="row wraprow">${button('sort','sort',newest?'Recentes':'Antigas')}${button('cols','grid',grid+' colunas')}
 ${selecting?button('all','','Todas')+button('del','delete','Excluir','danger'):''}</div>
 <div id="photos" style="--cols:${grid}">${files.map(id=>`<button data-photo="${id}"><img decoding="async" alt="${photoName(id)}"><span>${new Date(+id.split('-')[0]).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}).replaceAll(' de ',' ')}</span></button>`).join('')}</div>`:
 `<div class="empty">${icon('gallery')}<h2>Sua galeria está vazia</h2><p>Fotografe ou importe uma foto para começar.</p>${button('addPhoto','add','Importar foto','primary')}</div>`}`;
 if(!files.length){$('addPhoto').onclick=$('import').onclick;return}
 $('sort').onclick=()=>{newest=!newest;set('newest',newest);gallery()};
 $('cols').onclick=()=>{grid=5-grid;set('grid',grid);gallery()};
 $('select').onclick=()=>{selecting=!selecting;selected.clear();gallery()};
 const photos=[...$('photos').children];
 function update(){
  $('gh').textContent=selecting?selected.size+' marcadas':'Galeria';
  if(selecting){$('del').disabled=!selected.size;$('all').textContent=selected.size===files.length?'Desmarcar':'Todas'}
  photos.forEach(b=>{b.classList.toggle('pick',selecting);b.classList.toggle('picked',selected.has(b.dataset.photo))});
 }
 if(selecting){
  $('all').onclick=()=>{selected=new Set(selected.size===files.length?[]:files);update()};
  $('del').onclick=()=>confirmDelete([...selected]);
 }
 update();
 async function loadThumbnail(b){
  try{
   const blob=await readPhoto(b.dataset.photo,true);if(gen!==generation)return;
   const url=URL.createObjectURL(blob);galleryUrls.add(url);b.firstChild.src=url;
  }catch{if(gen===generation)b.firstChild.alt='Arquivo indisponível'}
 }
 if('IntersectionObserver' in window){
  thumbnailObserver=new IntersectionObserver((entries,observer)=>{
   if(gen!==generation)return;
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    observer.unobserve(entry.target);loadThumbnail(entry.target);
   }
  },{rootMargin:'350px'});
 }
 for(const b of photos){
  const id=b.dataset.photo;
  b.onclick=()=>{if(!selecting)return inspect(id);if(selected.has(id))selected.delete(id);else selected.add(id);update()};
  if(thumbnailObserver)thumbnailObserver.observe(b);else loadThumbnail(b);
 }
}
async function inspect(id){
 const version=++dialogVersion;
 try{
  const blob=await readPhoto(id);
  if(version!==dialogVersion)return;
  const file=new File([blob],'VintageCam.jpg',{type:'image/jpeg'});
  modal(photoName(id),`<div class="photoPreview"><img class="full" alt="Foto selecionada" draggable="false"></div><div class="row wraprow">
  ${button('save','down','Baixar','primary')}${button('edit','edit','Editar')}${navigator.canShare?.({files:[file]})?button('share','share','','circle','Compartilhar'):''}${button('erase','delete','','circle','Excluir')}</div>`);
  const image=sheet.querySelector('.full');
  detailUrl=URL.createObjectURL(blob);image.src=detailUrl;
  zoomPhoto(image.parentElement,image);
  $('save').onclick=()=>download(blob,id);$('erase').onclick=()=>confirmDelete([id]);
  $('edit').onclick=()=>importPhoto(blob);if($('share'))$('share').onclick=()=>navigator.share({files:[file]}).catch(()=>{});
 }catch{toast('Não foi possível abrir a foto.')}
}
function zoomPhoto(view,image){
 const touches=new Map();
 const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
 let scale=1,left=0,top=0,anchor;
 function gesture(){
  const [a,b]=touches.values();
  if(!a)return null;
  if(!b)return {x:a.clientX,y:a.clientY,distance:0};
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
   distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
 }
 function rebase(){
  const center=gesture();
  anchor=center&&{...center,scale,left,top};
 }
 view.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||touches.size===2)return;
  touches.set(e.pointerId,e);
  view.setPointerCapture(e.pointerId);rebase();
 });
 view.addEventListener('pointermove',e=>{
  const last=touches.get(e.pointerId);
  if(!last)return;
  touches.set(e.pointerId,e);
  const point=gesture();
  if(!point.distance&&scale===1){
   sheet.scrollTop-=e.clientY-last.clientY;
   return;
  }
  scale=point.distance?clamp(anchor.scale*point.distance/anchor.distance,1,4):anchor.scale;
  const rect=view.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  const ratio=scale/anchor.scale;
  const maxX=Math.max(0,(image.offsetWidth*scale-view.clientWidth)/2);
  const maxY=Math.max(0,(image.offsetHeight*scale-view.clientHeight)/2);
  left=clamp(point.x-cx-(anchor.x-cx-anchor.left)*ratio,-maxX,maxX);
  top=clamp(point.y-cy-(anchor.y-cy-anchor.top)*ratio,-maxY,maxY);
  image.style.transform=`translate(${left}px,${top}px) scale(${scale})`;
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  view.addEventListener(type,e=>{if(touches.delete(e.pointerId))rebase()});
 }
}
async function demo(id){
 const img=new Image();img.src='./images/demo.jpg';
 try{await img.decode();await openStudio(id,img)}catch{toast('A foto de demonstração não está disponível.')}
}
let state,source,active='',facing='environment',session=0,busy=false,flash=false,timer=0,lastShotUrl;
let previewFrame,videoFrame,editorSettle,lastPreviewTime=-Infinity,lastVideoTime=-1;
let previewPending=false,previewRevision=0,workerPreview=true;
const captureStatus=$('captureStatus');
const previewSizes=[320,400,480,560,640,760];
const initialPreviewQuality=matchMedia('(pointer:coarse)').matches?2:4;
let previewQuality=initialPreviewQuality,previewCost=0,slowFrames=0,fastFrames=0;
const videoCallbacks=typeof video.requestVideoFrameCallback==='function';
const editing=()=>!!source;
const effects={noise:['Grão','noise'],tone:['Tons','tone'],vignette:['Vinheta','vignette'],leak:['Vazamento de luz','leak'],blur:['Desfoque','blur'],dust:['Poeira','dust'],undo:['Restaurar preset','undo']};
const settings={noise:['Grão'],ev:['Exposição',-3,3,.1],brightness:['Brilho',-20,20],contrast:['Contraste',60,220],vignette:['Vinheta'],leak:['Vazamento de luz'],blur:['Desfoque'],dust:['Poeira'],size:['Tamanho'],x:['Horizontal'],y:['Vertical']};
const noteDefaults={text:'',font:0,ink:0,size:42,x:50,y:54};
let previousScroll=0;
async function openStudio(id,img=null){
 close();if(studio.hidden)previousScroll=window.scrollY;
 releaseLastShot();devices.stop();stopPreview();session++;busy=false;active='';source=img;
 state={id,ratio:img?'Original':'9:16',mirror:false,frame:false,note:{...noteDefaults}};
 flash=false;timer=0;screen.hidden=!img;$('countdown').textContent='';$('message').hidden=true;
 captureStatus.hidden=true;document.body.classList.remove('flashing');
 studio.hidden=false;document.body.classList.add('shooting');selectCamera(id);
 preparePhotoWorker();
 if(!img)await connect();
}
function exitStudio(){
 $('message').innerHTML='';screen.width=screen.height=1;
 close();session++;devices.stop();stopPreview();releaseLastShot();studio.hidden=true;source=null;busy=false;
 document.body.classList.remove('shooting','flashing');window.scrollTo(0,previousScroll);
}
function back(){
 exitStudio();if(page==='gallery')gallery();
}
$('back').onclick=back;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.open&&!studio.hidden)back()});
function selectCamera(id){
 const c=cameraById.get(id);state.id=id;state.params={...c.params};
 if(id!==originalPresetId){last=id;set('model',id)}
 $('model').innerHTML=c.name+icon('more');active='';controls();redraw();
}
function message(html){
 $('message').hidden=!html;$('message').innerHTML=html;screen.hidden=!!html;
}
async function connect(manual=null,strict=false){
 let token=++session;stopPreview();busy=false;flash=false;$('countdown').textContent='';
 captureStatus.hidden=true;document.body.classList.remove('flashing');
 message('<p>Conectando à câmera…</p>');controls();
 try{
  let direction=await devices.start(facing,manual,strict);
  if(token!==session||!direction)return;
  facing=direction;state.mirror=direction==='user';message('');controls();startPreview();
 }catch(e){
  if(token!==session)return;
  devices.stop();
  if(strict||manual){facing=facing==='user'?'environment':'user';toast('Lente indisponível. Usando a câmera padrão.');return connect()}
  const text=e.name==='NotAllowedError'?'Permita o acesso à câmera nas configurações do navegador.':e.name==='NotReadableError'?'A câmera está em uso. Feche outros aplicativos e tente novamente.':!navigator.mediaDevices?'Abra o aplicativo em HTTPS para usar a câmera.':'Nenhuma câmera disponível neste navegador.';
  message(`${icon('camera')}<p>${text}</p>${button('retry','','Tentar novamente','soft')}${button('fallback','add','Importar foto','primary')}${button('demo','gallery','Usar foto de demonstração','soft')}`);
  $('demo').onclick=()=>demo(state.id);$('retry').onclick=()=>connect();$('fallback').onclick=$('import').onclick;controls();
 }
}
document.addEventListener('visibilitychange',()=>{
 if(studio.hidden||editing())return;
 if(document.hidden){session++;devices.stop();stopPreview();busy=false;document.body.classList.remove('flashing')}
 else if(!devices.current())connect();
});
function stopPreview(){
 clearTimeout(editorSettle);editorSettle=null;
 if(previewFrame!=null)cancelAnimationFrame(previewFrame);
 if(videoFrame!=null){
  if(videoCallbacks)video.cancelVideoFrameCallback(videoFrame);
  else cancelAnimationFrame(videoFrame);
 }
 previewFrame=videoFrame=null;
}
function startPreview(){
 previewQuality=initialPreviewQuality;previewCost=0;slowFrames=fastFrames=0;
 lastPreviewTime=-Infinity;lastVideoTime=-1;redraw();
 function watch(time){
  // Reserva tempo para a interface e a decodificação do vídeo.
  const interval=Math.max(1000/(captureStatus.hidden?24:15),Math.min(1000/12,previewCost*2));
  if(!sheet.open&&time-lastPreviewTime>=interval&&(videoCallbacks||video.currentTime!==lastVideoTime))schedulePreview();
  videoFrame=videoCallbacks?video.requestVideoFrameCallback(watch):requestAnimationFrame(watch);
 }
 videoFrame=videoCallbacks?video.requestVideoFrameCallback(watch):requestAnimationFrame(watch);
}
function redraw(){
 previewRevision++;schedulePreview();
}
function schedulePreview(){
 if(previewFrame==null&&(editing()?captureStatus.hidden:!previewPending))previewFrame=requestAnimationFrame(renderPreview);
}
function adjustPreview(){
 if(editing()){
  clearTimeout(editorSettle);
  editorSettle=setTimeout(()=>{editorSettle=null;redraw()},150);
 }
 redraw();
}
async function renderPreview(time){
 previewFrame=null;
 if(studio.hidden||(source?!captureStatus.hidden:screen.hidden||video.readyState<2))return;
 const ed=editing(),width=screen.width,height=screen.height,start=performance.now();
 const processing=!captureStatus.hidden;
 const limit=ed?(editorSettle==null?1080:640):Math.min(previewSizes[previewQuality],processing?400:760);
 const seed=ed?0:Math.floor(time*9),videoTime=video.currentTime;
 const frame=!ed&&workerPreview?filterVideoFrame(video,state,limit,seed):null;
 if(frame){
  const token=session,revision=previewRevision;
  previewPending=true;
  let bitmap;
  try{
   bitmap=await frame;
   if(token!==session||revision!==previewRevision)return;
   if(screen.width!==bitmap.width||screen.height!==bitmap.height){
    screen.width=bitmap.width;screen.height=bitmap.height;
   }
   screen.getContext('2d',{alpha:false,willReadFrequently:true}).drawImage(bitmap,0,0);
  }catch{workerPreview=false;return}
  finally{
   bitmap?.close();previewPending=false;
   if(!workerPreview||token!==session||revision!==previewRevision)schedulePreview();
  }
 }else{
  if(!ed)workerPreview=false;
  render(screen,source||video,state,limit,seed,!ed);
 }
 if(!ed){
  lastPreviewTime=time;lastVideoTime=videoTime;
  previewCost=previewCost*.8+(performance.now()-start)*.2;
  if(captureStatus.hidden){
   slowFrames=previewCost>16?slowFrames+1:0;
   fastFrames=previewCost<7?fastFrames+1:0;
   if(slowFrames>=3&&previewQuality>0){previewQuality--;slowFrames=0}
   if(fastFrames>=60&&previewQuality<previewSizes.length-1){previewQuality++;fastFrames=0}
  }
 }
 if(width!==screen.width||height!==screen.height)fit();
}
function fit(){
 const v=$('view');let k=Math.min((v.clientWidth-12)/screen.width,(v.clientHeight-12)/screen.height);
 screen.style.width=Math.max(1,screen.width*k)+'px';screen.style.height=Math.max(1,screen.height*k)+'px';
}
new ResizeObserver(fit).observe($('view'));
$('model').onclick=choose;
function choose(){
 modal('Escolher câmera',`<p>Toque para aplicar um preset.</p><div class="choices">${cameras.map(c=>`<button class="choice ${state.id===c.id?'chosen':''}" data-n="${c.id}"><img src="${c.src}" alt=""><span>${c.name}<small>${c.year?c.year+' · ':''}${c.type}</small><small>${c.look}</small></span>${state.id===c.id?icon('ok'):''}</button>`).join('')}</div>`);
 sheet.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{selectCamera(+b.dataset.n);close()});
 sheet.querySelector('.chosen')?.scrollIntoView({block:'nearest'});
}
function hold(el,fn,normal){
 let t,done=false;
 el.oncontextmenu=e=>e.preventDefault();
 el.onpointerdown=e=>{done=false;t=setTimeout(()=>{done=true;fn()},600)};
 el.onpointercancel=el.onpointerleave=el.onpointerup=()=>clearTimeout(t);
 el.onclick=()=>{if(!done)normal();done=false};
}
function format(name,v){
 if(name==='brightness'||name==='ev')return (v>0?'+':'')+v;
 return v+'%';
}
function range(name,obj){
 let [label,min=0,max=100,step=1]=settings[name],v=obj[name];
 return `<label class="slider"><span>${label}<output>${format(name,v)}</output></span><input type="range" aria-label="${label}" data-key="${name}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
}
function bindRanges(el,obj,cb){
 el.querySelectorAll('input[type=range]').forEach(input=>{
  input.oninput=()=>{
   const key=input.dataset.key;obj[key]=+input.value;input.previousElementSibling.lastChild.textContent=format(key,obj[key]);cb();
  };
 });
}
function updatePanel(){
 const el=$('panel'),p=state.params;
 el.hidden=!active;el.innerHTML='';if(!active)return;
 el.innerHTML=(active==='tone'?['ev','brightness','contrast']:[active]).map(n=>range(n,p)).join('');
 if(['leak','dust'].includes(active)){
  let leaks=active==='leak',prop=leaks?'lightStyle':'dustStyle';
  el.innerHTML+=`<div class="patterns">${Array.from({length:5},(_,i)=>{
   let n=leaks?i:i+1;
   return `<button class="pattern ${p[prop]===n?'chosen':''}" data-style="${n}"><i class="${active}${n}"></i>${n||'Base'}</button>`
  }).join('')}</div>`;
  el.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>{p[prop]=+b.dataset.style;if(!p[active])p[active]=40;updatePanel();redraw()});
 }
 bindRanges(el,p,adjustPreview);
}
function controls(){
 const ed=editing(),blocked=screen.hidden&&!ed;
 $('effects').innerHTML=Object.entries(effects).map(([key,[label,i]])=>button('e'+key,i,'',active===key?'lit':'',label)).join('');
 for(let key in effects){
  const normal=()=>{
   if(key==='undo'){state.params={...cameraById.get(state.id).params};state.frame=false;active='';toast('Preset restaurado')}
   else active=active===key?'':key;
   controls();redraw();
  };
  if(['leak','dust'].includes(key))hold($('e'+key),()=>{state.params[key]=0;controls();redraw();toast(effects[key][0]+' desativado')},normal);
  else $('e'+key).onclick=normal;
 }
 updatePanel();
 $('options').innerHTML=(ed?'':button('flash',flash?'flash':'off','',flash?'lit':'','Flash')+button('timer',timer?timer+'s':'timer','',timer?'lit':'','Temporizador'))+
 button('ratio',state.ratio==='Original'?'Orig.':state.ratio,'','','Proporção')+
 button('flip','flip','',ed&&state.mirror?'lit':'',ed?'Espelhar':'Alternar câmera')+
 button('note','Tt','',state.frame&&state.note.text?'lit':'','Nota Polaroid')+
 button('frame','frame','',state.frame?'lit':'','Moldura Polaroid')+(ed?'':button('lens','settings','','','Escolher lente'));
 $('ratio').onclick=()=>{
  let arr=['9:16','3:4','1:1','4:3','16:9','Original'];state.ratio=arr[(arr.indexOf(state.ratio)+1)%arr.length];controls();redraw();
 };
 $('note').onclick=notes;
 hold($('frame'),()=>{state.frame=false;controls();redraw()},()=>{state.frame=!state.frame;controls();redraw()});
 $('flip').onclick=()=>{
  if(ed){state.mirror=!state.mirror;controls();redraw()}
  else{facing=facing==='user'?'environment':'user';connect(null,true)}
 };
 if(!ed){
  $('flash').onclick=()=>{flash=!flash;controls();toast(flash?(devices.current()?.getCapabilities?.().torch?'Flash ativado':'Flash de tela ativado'):'Flash desativado')};
  $('timer').onclick=()=>{timer=({0:3,3:5,5:10,10:0})[timer];controls();toast(timer?timer+' segundos':'Temporizador desativado')};
  $('lens').onclick=lenses;
 }
 $('film').hidden=!ed;
 if(ed){
  const film=$('film');
  if(!film.firstChild){
   film.innerHTML=[cameraById.get(originalPresetId),...catalogCameras].map(c=>`<button data-preset="${c.id}"><img src="${c.src}" alt="">${c.name}<small>${c.year||'Original'}</small></button>`).join('');
   film.onclick=e=>{const b=e.target.closest('[data-preset]');if(b)selectCamera(+b.dataset.preset)};
  }
  const sel=film.querySelector(`[data-preset="${state.id}"]`);
  if(!sel.classList.contains('chosen')){
   film.querySelector('.chosen')?.classList.remove('chosen');
   sel.classList.add('chosen');
   film.scrollLeft=sel.offsetLeft-film.clientWidth/2+sel.offsetWidth/2;
  }
 }
 $('triggers').innerHTML=ed?button('another','add','Importar')+button('snap','down','Salvar cópia','primary'):
 button('roll',lastShotUrl?'':'gallery',lastShotUrl?`<img alt="" src="${lastShotUrl}">`:'','circle','Galeria')+button('snap','','','','Fotografar')+button('switch','',`<img alt="" src="${cameraById.get(state.id).src}">`,'circle','Trocar preset');
 if(ed)$('another').onclick=$('import').onclick;
 else{$('roll').onclick=()=>$('gallery').click();$('switch').onclick=choose}
 $('snap').disabled=blocked||busy;$('snap').onclick=capture;
}
async function lenses(){
 let items=await devices.list().catch(()=>[]),track=devices.current()?.getSettings();
 modal('Lente do aparelho',`<p>${track?track.width+' × '+track.height+' px · ':''}A seleção automática prioriza a maior resolução disponível do lado escolhido.</p><div class="choices" id="lenses"></div>`);
 for(const d of [null,...items]){
  let b=document.createElement('button');b.className='choice';b.textContent=d?d.label||'Câmera '+(items.indexOf(d)+1):'Seleção automática';
  if(d&&d.deviceId===track?.deviceId)b.classList.add('chosen');
  b.onclick=()=>{close();connect(d?.deviceId)};$('lenses').append(b);
 }
}
function notes(){
 const n={...state.note};
 const fonts=Promise.all([document.fonts.load('400 28px Hand'),document.fonts.load('700 28px Hand')]);
 modal('Nota Polaroid',`<canvas id="sample"></canvas><label class="text">Legenda<input id="noteText" maxlength="80" placeholder="Escreva uma lembrança…"></label>
 <b>Fonte</b><div class="row samples" id="fonts"></div><b>Cor da tinta</b><div class="row samples" id="inks"></div>
 ${['size','x','y'].map(k=>range(k,n)).join('')}<div class="row end">${button('clear','','Desativar')}${button('apply','ok','Aplicar','primary')}</div>`);
 const sample=$('sample'),src=source||video,still=canvas();
 if(source||video.readyState>=2){
  let w=src.naturalWidth||video.videoWidth,h=src.naturalHeight||video.videoHeight,k=840/Math.max(w,h);
  still.width=w*k;still.height=h*k;still.getContext('2d').drawImage(src,0,0,still.width,still.height);
 }else{
  still.width=360;still.height=450;let g=still.getContext('2d'),gr=g.createLinearGradient(0,0,0,450);
  gr.addColorStop(0,'#e7d3bb');gr.addColorStop(1,'#77564b');g.fillStyle=gr;g.fillRect(0,0,360,450);
 }
 const preview=()=>render(sample,still,{...state,frame:true,note:{...n,text:n.text||'Vintage Cam'}},640);
 $('noteText').value=n.text;$('noteText').oninput=e=>{n.text=e.target.value;preview()};
 function options(el,key,labels){
  $(el).innerHTML=labels.map((s,i)=>`<button class="${n[key]===i?'chosen':''}">${s}</button>`).join('');
  [...$(el).children].forEach((b,i)=>b.onclick=()=>{n[key]=i;options(el,key,labels);preview()});
 }
 options('fonts','font',['Pencil','Alpha','Gauchiasse']);options('inks','ink',['Carvão','Tinta','Rosa']);
 bindRanges(sheet,n,preview);preview();fonts.then(preview).catch(()=>{});
 $('clear').onclick=()=>{state.frame=false;state.note={...noteDefaults};close();controls();redraw()};
 $('apply').onclick=()=>{state.frame=true;state.note=n;close();controls();redraw()};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function releaseLastShot(){
 if(lastShotUrl)URL.revokeObjectURL(lastShotUrl);
 lastShotUrl=null;
}
async function capture(){
 if(busy)return;
 let token=session,ed=editing(),track=devices.current(),torch=false;
 busy=true;$('snap').disabled=true;
 try{
  if(!ed){
   for(let i=timer;i>0;i--){$('countdown').textContent=i;await sleep(1000);if(token!==session)return}
   $('countdown').textContent='';
   if(flash){
    if(track?.getCapabilities?.().torch)try{await track.applyConstraints({advanced:[{torch:true}]});torch=true}catch{}
    if(!torch)document.body.classList.add('flashing');
    await sleep(310);if(token!==session)return;
   }
  }
  if(token!==session)return;
  if(!ed&&video.readyState<2)throw Error('A câmera ainda não está pronta.');
  captureStatus.hidden=false;
  const capturedId=state.id;
  const encoded=encodePhoto(source||video,{...state,params:{...state.params},note:{...state.note}});
  document.body.classList.remove('flashing');
  if(torch){track.applyConstraints({advanced:[{torch:false}]}).catch(()=>{});torch=false}
  screen.animate?.([{opacity:.5},{opacity:1}],{duration:140});
  const photos=await encoded;
  const key=await savePhoto(photos,capturedId);
  if(token===session&&ed){$('gallery').click();await inspect(key)}
  else if(token===session){
   releaseLastShot();lastShotUrl=URL.createObjectURL(photos.thumb);
   $('roll').innerHTML=`<img alt="" src="${lastShotUrl}">`;
  }
 }catch(e){toast(e.message||'Não foi possível salvar a imagem.')}
 finally{
  if(torch)track.applyConstraints({advanced:[{torch:false}]}).catch(()=>{});
  if(token===session){
   document.body.classList.remove('flashing');captureStatus.hidden=true;
   busy=false;$('snap').disabled=false;$('countdown').textContent='';redraw();
  }
 }
}
const ua=navigator.userAgent;
const appleMobile=/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1);
const android=/Android/i.test(ua);
const mobile=appleMobile||android||navigator.userAgentData?.mobile;
const standalone=matchMedia('(display-mode: standalone)');
const appWindow=()=>standalone.matches||navigator.standalone===true;
let installEvent,dismissedInstall=get('install-dismissed',false),installed=get('installed',false);
let offline='Preparando os arquivos para uso offline…';
function updateInstallBanner(){
 $('installBanner').hidden=!(isSecureContext&&mobile&&!appWindow()&&!installed&&!dismissedInstall);
 $('installAction').textContent=installEvent?'Instalar':'Como instalar';
}
function markInstalled(){
 installed=true;installEvent=null;set('installed',true);updateInstallBanner();
}
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();installEvent=e;
 installed=false;set('installed',false);updateInstallBanner();
});
window.addEventListener('appinstalled',markInstalled);
standalone.addEventListener?.('change',updateInstallBanner);
$('dismissInstall').onclick=()=>{
 dismissedInstall=true;set('install-dismissed',true);updateInstallBanner();
};
$('installAction').onclick=openInstall;
updateInstallBanner();
async function openInstall(){
 if(appWindow()){modal('Uso offline',`<p id="status">${offline}</p>`);return}
 if(installEvent){
  const event=installEvent,version=dialogVersion;
  installEvent=null;updateInstallBanner();
  try{
   const choice=await event.prompt();
   if(choice?.outcome==='accepted'){
    markInstalled();
    if(version===dialogVersion)close();
   }
   return;
  }catch{
   if(version!==dialogVersion)return;
  }
 }
 const appleHelp='<p><b>iPhone ou iPad</b><br>No Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”. Se aparecer “Abrir como App da Web”, deixe essa opção ativada e toque em Adicionar.</p>';
 const androidHelp='<p><b>Android</b><br>No Chrome, abra o menu ⋮, toque em “Instalar app” ou “Adicionar à tela inicial” e confirme.</p>';
 const help=appleMobile?appleHelp:android?androidHelp:androidHelp+appleHelp;
 modal('Instalar Vintage Cam',`${help}<p id="status">${offline}</p>`);
}
function status(s){offline=s;if($('status'))$('status').textContent=s}
async function setupUpdates(){
 const workers=navigator.serviceWorker;
 const banner=$('updateBanner'),apply=$('applyUpdate'),watched=new WeakSet();
 let registration,checking=false,changed=false,activationTimer;
 let controller=workers.controller;
 const waiting=()=>registration?.waiting?.state==='installed'&&registration.active?registration.waiting:null;
 function showUpdate(){
  const available=!!(waiting()||changed||activationTimer);
  if(available&&banner.hidden&&!studio.hidden)toast('Nova versão disponível ao sair do visor.');
  banner.hidden=!available;
  apply.disabled=!!activationTimer;
  apply.textContent=activationTimer?'Atualizando…':'Atualizar agora';
 }
 workers.addEventListener('controllerchange',()=>{
  const next=workers.controller;
  if(!next||next===controller)return;
  changed=changed||!!controller;
  controller=next;
  if(activationTimer){clearTimeout(activationTimer);location.reload();return}
  showUpdate();
 });
 apply.onclick=()=>{
  const worker=waiting();
  if(!worker){if(changed)location.reload();return}
  function retry(){
   clearTimeout(activationTimer);activationTimer=null;showUpdate();
   toast('A atualização demorou. Tente novamente.');
  }
  activationTimer=setTimeout(retry,10000);
  showUpdate();
  try{worker.postMessage('ACTIVATE_UPDATE')}catch{retry()}
 };
 try{
  registration=await workers.register('./sw.js',{updateViaCache:'none'});
 }catch{
  status('Cache offline indisponível. Abra pelo HTTPS em uma aba própria.');
  return;
 }
 function watchInstall(){
  const worker=registration.installing;
  if(!worker||watched.has(worker))return;
  watched.add(worker);
  worker.addEventListener('statechange',()=>{
   if(worker.state==='redundant'&&!registration.active)status('Falha no cache. Reabra o app com internet.');
   showUpdate();
  });
 }
 async function checkUpdate(){
  if(checking||document.hidden||navigator.onLine===false)return;
  checking=true;
  try{await registration.update()}catch{
   // Uma falha de rede ou de instalação mantém a versão disponível.
  }finally{
   checking=false;watchInstall();showUpdate();
  }
 }
 registration.addEventListener('updatefound',watchInstall);
 watchInstall();showUpdate();checkUpdate();
 document.addEventListener('visibilitychange',checkUpdate);
 window.addEventListener('focus',checkUpdate);
 window.addEventListener('online',checkUpdate);
 window.addEventListener('pageshow',event=>{if(event.persisted)checkUpdate()});
 setInterval(checkUpdate,60000);
 workers.ready.then(()=>status('Pronto para usar offline neste navegador.'));
}
if('serviceWorker' in navigator)setupUpdates();
else status('Este navegador não oferece suporte ao modo offline.');
$('settings').onclick=()=>{
 modal('Configurações',`<div class="choices">
 <button class="choice" id="try">${icon('add')}<span>Testar uma foto<small>Importe uma imagem e compare os presets.</small></span></button>
 <button class="choice" id="demoSettings">${icon('camera')}<span>Foto de demonstração<small>Compare os 26 estilos em uma imagem de exemplo.</small></span></button>
 <button class="choice" id="guide">${icon('help')}<span>Guia rápido<small>Conheça o visor e os ajustes.</small></span></button>
 <button class="choice" id="rate">${icon('star')}<span>Avaliar o aplicativo<small>Nota pessoal salva neste dispositivo.</small></span></button>
 <button class="choice" id="install">${icon('down')}<span>${appWindow()?'Uso offline':'Instalar Vintage Cam'}<small id="status">${offline}</small></span></button>
 <button class="choice" id="about">${icon('info')}<span>Sobre</span></button>
 </div><p>As fotos ficam neste navegador. Baixe as que quiser guardar antes de limpar os dados do site ou desinstalar o app.</p>`);
 $('try').onclick=()=>{close();$('file').click()};
 $('demoSettings').onclick=()=>demo(last);
 $('guide').onclick=()=>guide(0);
 $('rate').onclick=()=>{
  modal('Avaliar o aplicativo','<div class="row stars"></div><p>Esta avaliação fica apenas neste dispositivo.</p>');
  const stars=sheet.querySelector('.stars');
  for(let i=1;i<=5;i++){
   stars.insertAdjacentHTML('beforeend',button('star'+i,'star','','circle'+(get('rating',0)>=i?' on':''),i+' de 5'));
   stars.lastChild.onclick=()=>{set('rating',i);close();toast('Sua nota foi salva: '+i+' de 5')};
  }
 };
 $('install').onclick=openInstall;
 $('about').onclick=()=>modal('Sobre o Vintage Cam',`<p>Criado por <strong>Daniel Neitzel</strong> em <time datetime="2026">2026</time>.</p><p>Todos os direitos reservados.</p>`);
};
function guide(step){
 const steps=[['Escolha sua câmera','Toque em uma miniatura e permita o acesso à câmera. O coração marca seus modelos preferidos. O botão laranja abre o último modelo usado.'],['Ajuste a imagem','Na primeira fileira, ajuste grão, tons, vinheta, luz, desfoque e poeira. Mantenha o dedo em luz ou poeira para zerar o efeito. A seta circular restaura o preset.'],['Prepare o disparo','Na segunda fileira, escolha flash, temporizador, proporção, câmera frontal ou traseira, legenda, moldura e lente. Mantenha a moldura pressionada para desativá-la. O flash usa a tela quando o LED não está disponível.'],['Guarde suas fotos','O disparador salva na galeria local. Abra uma foto para baixar, compartilhar quando disponível ou editar uma cópia. Os presets são interpretações digitais dos estilos de referência.']];
 modal(steps[step][0],`<p>${steps[step][1]}</p><div class="row end">${step?button('prev','','Anterior'):''}${button('next','',step===3?'Concluir':'Próximo','primary')}</div>`);
 if(step)$('prev').onclick=()=>guide(step-1);
 $('next').onclick=()=>step===3?close():guide(step+1);
}
catalog();
