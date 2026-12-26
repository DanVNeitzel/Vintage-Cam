import {canvas,encodeJpegs,noteFonts,renderInBatches} from './render.js';

function pipeline(kind){
 let worker,unavailable=false,sequence=0;
 const jobs=new Map();
 function stop(){
  unavailable=true;worker?.terminate();worker=null;
  for(const {reject,timer} of jobs.values()){
   clearTimeout(timer);reject(Error('Processamento em segundo plano indisponível.'));
  }
  jobs.clear();
 }
 function start(){
  if(unavailable||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return false;
  if(worker)return true;
  try{
   worker=new Worker(new URL('./photo-worker.js',import.meta.url),{type:'module'});
   worker.onmessage=({data:{id,bitmap,photos,error}})=>{
    const job=jobs.get(id);
    if(!job){bitmap?.close();return}
    jobs.delete(id);clearTimeout(job.timer);
    if(error)job.reject(Error(error));else job.resolve(bitmap||photos);
   };
   worker.onerror=e=>{e.preventDefault();stop()};
   worker.onmessageerror=stop;
   return true;
  }catch{stop();return false}
 }
 function run(frame,state,limit,seed,transfer){
  if(!worker){
   if(transfer.length)frame.close();
   return Promise.reject(Error('Processamento em segundo plano indisponível.'));
  }
  return new Promise((resolve,reject)=>{
   const id=++sequence,timer=setTimeout(stop,kind==='photo'?15000:2500);
   jobs.set(id,{resolve,reject,timer});
   try{worker.postMessage({id,kind,frame,state,limit,seed},transfer)}
   catch(error){
    jobs.delete(id);clearTimeout(timer);
    if(transfer.length)frame.close();
    reject(error);
   }
  });
 }
 return {start,run};
}
const previews=pipeline('preview'),photos=pipeline('photo');
export const preparePhotoWorker=photos.start;
function videoFrame(video){
 if(typeof VideoFrame==='undefined')return null;
 try{return new VideoFrame(video,{timestamp:0})}catch{return null}
}
export function filterVideoFrame(video,state,limit,seed){
 if(typeof VideoFrame==='undefined'||!previews.start())return null;
 const frame=videoFrame(video);
 return frame?previews.run(frame,state,limit,seed,[frame]):null;
}
async function captureFrame(src){
 const frame=videoFrame(src);
 if(frame)return frame;
 try{return await createImageBitmap(src)}catch{
  const still=canvas();still.width=src.videoWidth;still.height=src.videoHeight;
  still.getContext('2d').drawImage(src,0,0);
  return still;
 }
}
export async function encodePhoto(src,state){
 const background=preparePhotoWorker();
 const frame=src.videoWidth?await captureFrame(src):null;
 try{
  if(background){
   try{
    // Preserva o quadro original caso o worker precise recorrer ao Canvas local.
    const input=frame?.clone?frame.clone():frame||await createImageBitmap(src);
    if(input.close)return await photos.run(input,state,4096,0,input===frame?[]:[input]);
   }catch{/* O caminho local processa o mesmo quadro. */}
  }
  if(state.frame&&state.note.text){
   const {family,weight}=noteFonts[state.note.font];
   await document.fonts.load(`${weight} 28px ${family}`,state.note.text).catch(()=>{});
  }
  const out=canvas();
  try{
   await renderInBatches(out,frame||src,state,4096);
   return await encodeJpegs(out);
  }finally{out.width=out.height=1}
 }finally{
  if(frame?.close)frame.close();
  else if(frame)frame.width=frame.height=1;
 }
}
