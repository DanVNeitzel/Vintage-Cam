// A prévia e a exportação usam o mesmo pipeline. As coordenadas são relativas
// ao tamanho do quadro para preservar posição e intensidade dos efeitos.
export const canvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
export function asBlob(c,quality=.95){
 if(c.convertToBlob)return c.convertToBlob({type:'image/jpeg',quality});
 return new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error('Sem memória para gerar o JPEG.')),'image/jpeg',quality));
}
const scale=canvas();
export const noteFonts=[
 {family:'Hand',weight:'400',file:'Caveat_400Regular.woff',size:1},
 {family:'Fraunces',weight:'700',file:'Fraunces_700Bold.woff',size:.78},
 {family:'Hand',weight:'700',file:'Caveat_700Bold.woff',size:1}
];
function seeded(seed){
 let n=seed;
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
function light(g,w,h,p){
 if(!p.leak)return;
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=p.leak/100;
 function fill(gr,stops){
  stops.forEach(([x,c])=>gr.addColorStop(x,c));
  g.fillStyle=gr;g.fillRect(0,0,w,h);
 }
 switch(p.lightStyle){
 case 0:fill(g.createRadialGradient(0,h*.92,0,0,h*.92,w*.65),[[0,'#ff782c88'],[.42,'#e84a231f'],[1,'#9c211000']]);break;
 case 1:fill(g.createLinearGradient(0,0,w,0),[[0,'#e8340000'],[.66,'#dd360000'],[.93,'#ff680095'],[.96,'#ffb142'],[1,'#bd11007e']]);break;
 case 2:fill(g.createLinearGradient(0,0,0,h),[[0,'#ff8a09ed'],[.5,'#e7a31550'],[1,'#fd9e0000']]);break;
 case 3:fill(g.createLinearGradient(0,h,0,h*.57),[[0,'#ff945d'],[.14,'#45f1efab'],[.52,'#407bcc60'],[1,'#00000000']]);break;
 case 4:fill(g.createLinearGradient(0,0,w,0),[[0,'#56438733'],[.065,'#d8c0ff'],[.16,'#ab8dfa00'],[.84,'#ff336600'],[.95,'#ffacbf'],[1,'#d302480f']]);
 }
 g.restore();
}
function particles(g,w,h,p){
 if(!p.dust)return;
 let rand=seeded(86+p.dustStyle),k=p.dustStyle,u=Math.min(w,h)/620;
 g.save();g.globalAlpha=p.dust/100;
 for(let i=0;i<[0,480,2200,140,900,1400][k];i++){
  let x=rand()*w,y=rand()*h;
  if(k===2)y=h*(1-(1-y/h)**2);
  g.fillStyle=(k===4||rand()<.23)?'#241b12b0':'#fff6e9c0';
  const r=(.35+rand()**5*(k===5?3:1.6))*u;
  g.fillRect(x,y,r,r*(.4+rand()*1.3));
 }
 if(k===3||k===5){
  g.strokeStyle='#f7ebd678';g.lineWidth=.7*u;
  for(let i=0;i<(k===3?35:6);i++){
   let x=rand()*w,y=rand()*h,d=rand()*h*.24;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+d*.1,y+d*.5,x+d*(k===3?.35:.02),y+d);g.stroke();
  }
 }
 g.restore();
}
let dustLayer,dustKey;
function previewParticles(g,w,h,p){
 if(!p.dust)return;
 const key=`${w}/${h}/${p.dustStyle}/${p.dust}`;
 if(key!==dustKey){
  dustLayer??=canvas();dustLayer.width=w;dustLayer.height=h;
  particles(dustLayer.getContext('2d'),w,h,p);dustKey=key;
 }
 g.drawImage(dustLayer,0,0);
}
const grains=Float32Array.from({length:65536},(r=>()=>r()+r()+r()-1.5)(seeded(35)));
let rowDistances;
function* develop(g,x,y,w,h,p,seed,strip){
 const {ev,brightness,contrast,noise,vignette,sat,warm,tint,fade,amber}=p;
 if(!amber&&!ev&&!brightness&&contrast===100&&!noise&&!vignette&&sat===100&&!warm&&!tint&&!fade)return;
 const gain=2**ev*contrast/100,offset=(1-contrast/100)*127.5+brightness*2.05;
 const chromaGain=sat/100*gain,grain=noise*.58,v=vignette*.0075;
 const redTone=warm+tint*.46,greenTone=warm*.19-tint*.65,blueTone=tint*.35-warm*1.13;
 if(rowDistances?.length!==w){
  rowDistances=new Float32Array(w);
  for(let i=0;i<w;i++)rowDistances[i]=(2*i/w-1)**2*.5;
 }
 const rx=rowDistances;
 // Faixas limitam o consumo de memória em telefones.
 for(let row=0;row<h;row+=strip){
  let rows=Math.min(strip,h-row),im=g.getImageData(x,y+row,w,rows),a=im.data;
  for(let j=0,m=0;j<rows;j++){
   const ry=(2*(row+j)/h-1)**2*.5;
   for(let i=0;i<w;i++,m+=4){
    let r=a[m],b=a[m+2],green=a[m+1],l=r*.299+green*.587+b*.114;
    let d=ry+rx[i], dark=1-v*d*(.55+1.35*d);
    let val=l*gain+offset,base=(val+fade*(1-val/255))*dark+grain*grains[(seed++)&65535];
    if(amber){
     let on=base>120;
     a[m]=on?246:52;a[m+1]=on?176:39;a[m+2]=on?70:22;
    }else{
     let q=chromaGain*dark,t=.38+Math.min(l,255-l)*.005;
     a[m]=base+(r-l)*q+redTone*t;
     a[m+1]=base+(green-l)*q+greenTone*t;
     a[m+2]=base+(b-l)*q+blueTone*t;
    }
   }
  }
  g.putImageData(im,x,y+row);
  yield;
 }
}
function* draw(target,src,state,limit,seed,strip,preview){
 let {params:p,ratio,mirror,frame,note}=state;
 let sw=src.videoWidth||src.displayWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.displayHeight||src.naturalHeight||src.height;
 if(!sw||!sh)return;
 let [a,b]=ratio.split(':').map(Number),aspect=a/b||sw/sh;
 let cw=Math.min(sw,sh*aspect),ch=cw/aspect;
 let k=Math.min(1,limit/Math.max(cw,ch),Math.sqrt((frame?9500000:12000000)/(cw*ch)));
 let w=Math.max(1,Math.round(cw*k)),h=Math.max(1,Math.round(ch*k));
 let pad=frame?Math.round(w*.045):0,foot=frame?Math.round(w*.235):0;
 let W=w+2*pad,H=h+pad+foot;
 if(target.width!==W||target.height!==H){target.width=W;target.height=H}
 let g=target.getContext('2d',{willReadFrequently:true,alpha:false});
 const opaque=src.videoWidth||src.displayWidth;
 if(frame||!opaque){g.fillStyle='#f8f3e9';g.fillRect(0,0,W,H)}
 g.save();g.translate(pad,pad);
 if(mirror){g.translate(w,0);g.scale(-1,1)}
 if(p.blur){
  let size=1+p.blur*.00029*Math.min(w,h);
  const width=Math.max(1,Math.round(w/size)),height=Math.max(1,Math.round(h/size));
  const layer=width*height>1000000?canvas():scale;
  if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
  else if(!opaque)layer.getContext('2d').clearRect(0,0,width,height);
  layer.getContext('2d').drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,width,height);
  g.imageSmoothingEnabled=true;g.drawImage(layer,0,0,w,h);
  if(layer!==scale)layer.width=layer.height=1;
 }else g.drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,w,h);
 g.restore();
 yield* develop(g,pad,pad,w,h,p,seed,strip);
 if(p.leak||p.dust){
  g.save();g.translate(pad,pad);light(g,w,h,p);
  if(preview)previewParticles(g,w,h,p);else particles(g,w,h,p);
  g.restore();
 }
 if(frame&&note.text){
  let px=w*(.035+note.size*.00115);
  const {family,weight,size}=noteFonts[note.font];
  g.font=`${weight} ${px*size}px ${family},${note.font===1?'serif':'cursive'}`;
  g.fillStyle=['#53463f','#263c52','#945567'][note.ink];g.textAlign='center';g.textBaseline='middle';
  let tw=Math.min(w,g.measureText(note.text).width);
  let nx=Math.min(W-pad-tw/2,Math.max(tw/2+pad,W*note.x/100));
  g.fillText(note.text,nx,pad+h+px/2+note.y/100*(foot-px),w);
 }
}
export function render(target,src,state,limit,seed=0,preview=false){
 for(const strip of draw(target,src,state,limit,seed,256,preview)){/* Renderiza no mesmo quadro. */}
}
export async function renderInBatches(target,src,state,limit){
 let start=performance.now();
 for(const strip of draw(target,src,state,limit,0,64,false)){
  if(performance.now()-start>=8){
   await new Promise(resolve=>setTimeout(resolve,0));
   start=performance.now();
  }
 }
}
export async function encodeJpegs(image){
 const thumb=canvas(),scale=Math.min(1,420/Math.max(image.width,image.height));
 thumb.width=Math.max(1,Math.floor(image.width*scale));thumb.height=Math.max(1,Math.floor(image.height*scale));
 thumb.getContext('2d').drawImage(image,0,0,thumb.width,thumb.height);
 try{
  const [blob,thumbnail]=await Promise.all([asBlob(image),asBlob(thumb,.82)]);
  if(blob.type!=='image/jpeg'||thumbnail.type!=='image/jpeg')throw Error('Não foi possível gerar o JPEG.');
  return {blob,thumb:thumbnail};
 }finally{thumb.width=thumb.height=1}
}
