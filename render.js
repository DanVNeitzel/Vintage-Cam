// A prévia e a exportação usam o mesmo pipeline. As coordenadas são relativas
// ao tamanho do quadro para preservar posição e intensidade dos efeitos.
export const canvas=()=>document.createElement('canvas');
export const asBlob=(c,q=.95)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Sem memória para gerar o JPEG.')),'image/jpeg',q));
const scale=canvas();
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
const grains=Float32Array.from({length:65536},(r=>()=>r()+r()+r()-1.5)(seeded(35)));
let rowDistances;
function develop(g,x,y,w,h,p,seed){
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
 for(let row=0;row<h;row+=256){
  let rows=Math.min(256,h-row),im=g.getImageData(x,y+row,w,rows),a=im.data;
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
 }
}
export function render(target,src,state,limit,seed=0){
 let {params:p,ratio,mirror,frame,note}=state;
 let sw=src.videoWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.naturalHeight||src.height;
 if(!sw||!sh)return;
 let [a,b]=ratio.split(':').map(Number),aspect=a/b||sw/sh;
 let cw=Math.min(sw,sh*aspect),ch=cw/aspect;
 let k=Math.min(1,limit/Math.max(cw,ch),Math.sqrt((frame?9500000:12000000)/(cw*ch)));
 let w=Math.max(1,Math.round(cw*k)),h=Math.max(1,Math.round(ch*k));
 let pad=frame?Math.round(w*.045):0,foot=frame?Math.round(w*.235):0;
 let W=w+2*pad,H=h+pad+foot;
 if(target.width!==W||target.height!==H){target.width=W;target.height=H}
 let g=target.getContext('2d',{willReadFrequently:true,alpha:false});
 if(frame||!src.videoWidth){g.fillStyle='#f8f3e9';g.fillRect(0,0,W,H)}
 g.save();g.translate(pad,pad);
 if(mirror){g.translate(w,0);g.scale(-1,1)}
 if(p.blur){
  let size=1+p.blur*.00029*Math.min(w,h);
  const width=Math.max(1,Math.round(w/size)),height=Math.max(1,Math.round(h/size));
  if(scale.width!==width||scale.height!==height){scale.width=width;scale.height=height}
  else if(!src.videoWidth)scale.getContext('2d').clearRect(0,0,width,height);
  scale.getContext('2d').drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,scale.width,scale.height);
  g.imageSmoothingEnabled=true;g.drawImage(scale,0,0,w,h);
 }else g.drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,w,h);
 g.restore();
 develop(g,pad,pad,w,h,p,seed);
 if(p.leak||p.dust){g.save();g.translate(pad,pad);light(g,w,h,p);particles(g,w,h,p);g.restore()}
 if(frame&&note.text){
  let px=w*(.035+note.size*.00115);
  g.font=['400 '+px+'px Hand,cursive','700 '+px*.78+'px Fraunces,serif','700 '+px+'px Hand,cursive'][note.font];
  g.fillStyle=['#53463f','#263c52','#945567'][note.ink];g.textAlign='center';g.textBaseline='middle';
  let tw=Math.min(w,g.measureText(note.text).width);
  let nx=Math.min(W-pad-tw/2,Math.max(tw/2+pad,W*note.x/100));
  g.fillText(note.text,nx,pad+h+px/2+note.y/100*(foot-px),w);
 }
}
