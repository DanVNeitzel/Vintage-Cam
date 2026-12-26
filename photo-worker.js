import {canvas,encodeJpegs,noteFonts,render} from './render.js';

const loadedFonts=new Map();
function loadNoteFont(index){
 if(!loadedFonts.has(index)){
  const {family,weight,file}=noteFonts[index];
  const url=new URL('fonts/'+file,import.meta.url);
  const font=new FontFace(family,`url(${url.href})`,{weight});
  loadedFonts.set(index,font.load().then(loaded=>self.fonts.add(loaded)));
 }
 return loadedFonts.get(index);
}

let preview;
self.onmessage=async({data:{id,kind,frame,state,limit,seed}})=>{
 let target;
 try{
  try{
   if(state.frame&&state.note.text)await loadNoteFont(state.note.font);
   target=kind==='preview'?(preview??=canvas()):canvas();
   render(target,frame,state,limit,seed,kind==='preview');
  }finally{frame.close()}
  if(kind==='preview'){
   const bitmap=target.transferToImageBitmap();
   self.postMessage({id,bitmap},[bitmap]);
  }else{
   const photos=await encodeJpegs(target);
   self.postMessage({id,photos});
  }
 }catch(error){
  self.postMessage({id,error:error.message||'Falha ao processar a imagem.'});
 }finally{
  if(target&&kind==='photo')target.width=target.height=1;
 }
};
