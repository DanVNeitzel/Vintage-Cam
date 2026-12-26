let stream,serial=0;
const best={},video=document.getElementById('video');
export const current=()=>stream?.getVideoTracks()[0];
export const list=async()=> (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput');
export function stop(){
 serial++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
}
const side=label=>/frontal|front|face.?time|selfie|user/i.test(label)?'user':/back|rear|traseira|environment|world/i.test(label)?'environment':'';
export async function start(facing,manual,strict=false){
 stop();let ticket=serial;
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Abra em HTTPS num navegador com acesso à câmera.');
 const open=async(id,exact)=>{
  const sel=id?{deviceId:{exact:id}}:{facingMode:exact?{exact:facing}:{ideal:facing}};
  let s=await navigator.mediaDevices.getUserMedia({audio:false,video:{...sel,width:{ideal:4096},height:{ideal:3072},frameRate:{ideal:24},resizeMode:{ideal:'none'}}});
  if(ticket!==serial){s.getTracks().forEach(t=>t.stop());throw Error('Interrompido')}
  stream=s;return current();
 };
 let id=manual||best[facing],track;
 try{track=await open(id,strict)}catch(e){
  if(!id||manual||ticket!==serial||e.name==='NotAllowedError')throw e;
  delete best[facing];track=await open(null,strict);
 }
 if(!manual&&!best[facing]){
  // Só comparamos lentes do mesmo lado. Em caso de empate, mantemos a padrão.
  const initial=track.getSettings(),actual=initial.facingMode||side(track.label)||facing;
  let candidates=await list().catch(()=>[]);
  if(ticket!==serial)return;
  const score=t=>{const s=t.getSettings();return (s.width||0)*(s.height||0)};
  let winner=initial.deviceId,points=score(track);
  if(winner)for(const d of candidates){
   if(!d.deviceId||d.deviceId===initial.deviceId||side(d.label)!==actual)continue;
   track?.stop();track=null;
   try{
    track=await open(d.deviceId);
    if((track.getSettings().facingMode||actual)===actual&&score(track)>points){winner=d.deviceId;points=score(track)}
   }catch(e){if(ticket!==serial) return;}
  }
  if(!track||track.getSettings().deviceId!==winner){track?.stop();track=await open(winner)}
  if(winner)best[actual]=winner;
 }
 if(ticket!==serial)return;
 video.srcObject=stream;await video.play();
 return track.getSettings().facingMode||side(track.label)||facing;
}
