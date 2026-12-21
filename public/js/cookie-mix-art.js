import {clampCookie} from './cookie-bake-model.js';
import {ellipse,ingredientArt,spoonArt} from './cookie-bake-art.js';

const CX=195,CY=405;
const ingredientSpots=[[154,404],[204,387],[232,416],[183,430]];
export const dropDuration=[.93,1.22,.86,.87];
export const eggSounds=[[.14,'knock'],[.34,'crack'],[.90,'egg-drop']];
const seeds=Array.from({length:48},(_,i)=>[Math.sin(i*126.77),Math.cos(i*29.17),(i*73%101)/101]);
function fill(c,color){c.fillStyle=color;c.fill();}
function butter(c,x,y,size,squash){
 c.save();c.translate(x,y);c.scale(1+squash*.22,1-squash*.35);
 ingredientArt(c,2,0,0,size);c.restore();
}
function eggWhite(c,x,y,s){
 c.beginPath();c.moveTo(x-38*s,y);
 c.bezierCurveTo(x-35*s,y-15*s,x-18*s,y-14*s,x-6*s,y-9*s);
 c.bezierCurveTo(x+21*s,y-23*s,x+48*s,y-5*s,x+31*s,y+8*s);
 c.bezierCurveTo(x+22*s,y+20*s,x-32*s,y+16*s,x-38*s,y);fill(c,'#fff8ddaf');
}
function yolk(c,x,y,s,stretch=1){
 const g=c.createRadialGradient(x-3*s,y-5*s,0,x,y,19*s);
 g.addColorStop(0,'#ffe176');g.addColorStop(.48,'#ffc448');g.addColorStop(1,'#e69b37');
 ellipse(c,x,y,17*s/stretch,11*s*stretch,g);
 ellipse(c,x-5*s,y-4*s,4*s/stretch,2.2*s*stretch,'#fff3a4a8');
}
function shells(c,x,y,split,crack){
 if(split===0){ingredientArt(c,1,x,y,.72,crack);return;}
 const left=new Path2D('M1-21C-12-24-23-6-20 8Q-19 18-5 20L1 12-5 6 4 0-2-5 3-10Z');
 const right=new Path2D('M1-21C11-22 22-8 22 6Q22 18-4 20L1 12-5 6 4 0-2-5 3-10Z');
 for(const [side,path] of [[-1,left],[1,right]]){
  c.save();c.translate(x+side*split*30,y-split*14);c.rotate(side*split*.44);
  c.fillStyle='#e9b78c';c.fill(path);ellipse(c,side*8,-5,3,8,'#f6d7b4');c.restore();
 }
}
function resting(c,i,x,y,visible,mix){
 if(visible<=0)return;
 c.save();c.globalAlpha=visible*(1-mix*.36);
 if(i===0){
  c.beginPath();c.moveTo(x-43,y+8);c.bezierCurveTo(x-26,y+1,x-33,y-13,x-9,y-19);
  c.bezierCurveTo(x+15,y-24,x+24,y-3,x+36,y+4);c.bezierCurveTo(x+32,y+14,x-24,y+22,x-43,y+8);fill(c,'#fff2d9');
  for(let k=0;k<31;k++){const [a,b]=seeds[k];ellipse(c,x+a*43,y+7+b*12,.65,1,'#f7dfb9');}
 }else if(i===1){eggWhite(c,x,y,.76);yolk(c,x+5,y-1,.86);}
 else if(i===2)butter(c,x,y,.62,.11);
 else {
  ellipse(c,x,y,26,8,'#fff7e7');
  for(let k=0;k<31;k++){const [a,b]=seeds[k];c.fillStyle=k%4?'#fffaf0':'#decdb5';c.fillRect(x+a*25,y+b*7,k%3?2:3,1.3);}
 }
 c.restore();
}
function falling(c,drop){
 const {i,t}=drop,[x,y]=ingredientSpots[i];const start=drop.origin;
 const p=clampCookie(t/dropDuration[i]),entry=clampCookie(t/.25);
 const xx=start[0]+(x-13-start[0])*entry,yy=start[1]+(y-102-start[1])*entry;
 if(i===1){
  const split=clampCookie((t-.32)/.22);
  c.save();c.globalAlpha=1-clampCookie((t-1.03)/.19);
  shells(c,xx,yy+Math.sin(entry*Math.PI)*12,split,t>.15);
  c.restore();
  const white=clampCookie((t-.43)/.35);
  if(white>0&&t<.97){
   c.beginPath();c.moveTo(xx-3,yy+12);
   c.bezierCurveTo(xx-2,yy+29,x+10,yy+white*65,x+3,yy+white*(y-yy-1));
   c.strokeStyle='#fff8dfcb';c.lineWidth=(1-clampCookie((t-.76)/.22))*8+.8;c.lineCap='round';c.stroke();
  }
  if(t>.55){
   const f=clampCookie((t-.55)/.35),wobble=Math.sin((t-.90)*34)*Math.max(0,1-(t-.90)*4);
   yolk(c,xx+f*(x+5-xx)+wobble*f*2,yy+19+(y-yy-20)*f*f,.9,1+Math.sin(f*Math.PI)*.40+f*wobble*.10);
  }
 }else if(i===2){
  const fall=clampCookie((t-.21)/.45);
  c.save();c.globalAlpha=1-clampCookie((t-.71)/.15);c.translate(xx,yy);c.rotate(-entry*.36);
  ellipse(c,0,13,31,10,'#e2b596');ellipse(c,0,11,29,8,'#faf0d9');c.restore();
  c.save();c.translate(xx+fall*(x-xx),yy+14+fall*fall*(y-yy-14));c.rotate(fall*(1-fall)*1.6);
  butter(c,0,0,.62,.39*Math.sin(clampCookie((t-.61)/.25)*Math.PI));c.restore();
 }else{
  c.save();c.globalAlpha=1-clampCookie((t-.72)/.18);c.translate(xx,yy);c.rotate(entry*(i===0?1.06:.88));
  ingredientArt(c,i,0,0,.74);c.restore();
  for(let k=0;k<(i===0?48:29);k++){
   const [a,b,d]=seeds[k],f=clampCookie((t-.16-d*.39)/(.36+b*.10));
   if(f===0)continue;
   const grainX=xx+19+(x-xx-19)*f+a*(4+f*(i===0?24:17));
   const grainY=yy+5+(y-yy-5)*f*f-(i===3?Math.sin(clampCookie((t-.54-d*.17)*8)*Math.PI)*6*(1+d):0);
   if(i===3){c.fillStyle='#fff8ea';c.fillRect(grainX,grainY,2+d*1.4,1.3+d);}
   else ellipse(c,grainX,grainY,1.2+d,1.1+d,'#fff2d8');
  }
  if(i===0&&p>.52){
   c.save();c.globalAlpha=Math.sin((p-.52)/.48*Math.PI)*.28;
   for(let  j=0;j<9;j++)ellipse(c,x+seeds[j][0]*37,y-(p-.50)*35+seeds[j][1]*6,10,4,'#fff1d6');
   c.restore();
  }
 }
}

export function drawMixBowl(c,img,added,drops,mix,stirPath,drag){
 const s=Math.min(276/img.width,211/img.height),w=img.width*s,h=img.height*s;
 c.drawImage(img,CX-w/2,CY-h/2,w,h);
 const inside=()=>{c.beginPath();c.ellipse(CX,CY-h*.265,w*.438,h*.223,0,0,Math.PI*2);c.clip();};
 c.save();inside();
 // Wet and dry material stay visibly separate until the spoon passes over them.
 for(const i of added){
  const drop=drops.find(d=>d.i===i),t=drop?.t??dropDuration[i];
  const threshold=[.34,1.11,.75,.47][i],fade=clampCookie((t-threshold)/.17);
  resting(c,i,...ingredientSpots[i],fade,mix);
 }
 if(mix>0){
  c.save();c.globalAlpha=clampCookie(mix*.70);
  ellipse(c,CX,400,45+mix*51,12+mix*24,'#edc98a');
  c.restore();
  for(const mark of stirPath){
   const g=c.createRadialGradient(mark.x,mark.y,0,mark.x,mark.y,24+mix*13);
   g.addColorStop(0,mix>.70?'#efd197e8':'#e8bb72dc');g.addColorStop(.51,'#f7dca1ad');g.addColorStop(1,'#ffe7a400');
   ellipse(c,mark.x,mark.y,28+mix*12,18+mix*8,g);
   if(mix<.72)ellipse(c,mark.x-5,mark.y+3,7,2,'#f5e7bf8f');
  }
 }
 c.restore();
 for(const drop of drops)falling(c,drop);
 if(drag?.mode==='stir')spoonArt(c,drag.x,drag.y,Math.atan2(drag.y-383,drag.x-195)+.6);
 // Repaint the front of the real bowl, below the inner rim, to occlude fallen material.
 const rx=w*.438,ry=h*.223,rim=CY-h*.265;
 c.save();c.beginPath();c.moveTo(CX-rx,rim);c.ellipse(CX,rim,rx,ry,0,Math.PI,0,true);
 c.lineTo(CX+w/2,CY+h/2);c.lineTo(CX-w/2,CY+h/2);c.closePath();c.clip();
 c.drawImage(img,CX-w/2,CY-h/2,w,h);c.restore();
}
