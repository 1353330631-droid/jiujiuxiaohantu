import {PALETTE,clamp} from './balloon-model.js';

const base='/assets/balloon/';
const images=new Map();
function sprite(name){
  if(!images.has(name)){
    const img=new Image();img.src=base+name+'.svg';images.set(name,img);
  }
  return images.get(name);
}
function paint(ctx,name,x,y,w,h){
  const img=sprite(name);
  if(img.complete&&img.naturalWidth)ctx.drawImage(img,x,y,w,h);
}
export function preloadBalloonArt(){
  PALETTE.forEach((_,id)=>sprite('b'+id));sprite('hand');sprite('sky');
}
function star(ctx,x,y,size,color){
  ctx.beginPath();ctx.moveTo(x,y-size);
  ctx.quadraticCurveTo(x+size*.22,y-size*.20,x+size,y);
  ctx.quadraticCurveTo(x+size*.22,y+size*.20,x,y+size);
  ctx.quadraticCurveTo(x-size*.22,y+size*.2,x-size,y);
  ctx.quadraticCurveTo(x-size*.22,y-size*.2,x,y-size);
  ctx.fillStyle=color;ctx.fill();
}
function stroke(ctx,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
export function drawBalloon(ctx,id,shape,alpha=1){
  const {x,y,w,h,angle,phase}=shape;
  ctx.save();ctx.globalAlpha=alpha*shape.opacity;
  ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
  const sway=Math.sin(phase)*w*.085;
  ctx.beginPath();ctx.moveTo(0,h*.54);
  ctx.bezierCurveTo(-w*.18+sway,h*.74,w*.16+sway,h*.78,sway,h*1.01);
  stroke(ctx,'#fff6e4',Math.max(2,w*.018));
  paint(ctx,'b'+id,-w*.52,-h*.52,w*1.04,h*1.13);
  ctx.restore();
}
function halo(ctx,shape,time,guided){
  const {x,y,w,h}=shape;
  ctx.save();
  ctx.translate(x,y);ctx.rotate(shape.angle*Math.PI/180);
  ctx.beginPath();ctx.ellipse(0,0,w*.58,h*.56,0,0,Math.PI*2);
  if(guided)ctx.setLineDash([5,7]);
  ctx.shadowColor='#ffffaa';ctx.shadowBlur=22;
  stroke(ctx,'#fff7d6',3.3);
  ctx.restore();
  for(let i=0;i<3;i++){
    const a=(i-1)*.36-.85;
    ctx.beginPath();ctx.moveTo(x+w*.69*Math.cos(a),y+h*.70*Math.sin(a));
    ctx.lineTo(x+w*.84*Math.cos(a),y+h*.85*Math.sin(a));stroke(ctx,'#ffe884',5);
  }
  if(!guided)return;
  const tipX=x+w*.08,tipY=y+h*.17;
  const pulse=(time%900)/900;
  ctx.beginPath();ctx.arc(tipX,tipY,11+pulse*17,0,Math.PI*2);
  stroke(ctx,`rgba(255,255,252,${.65*(1-pulse)})`,4);
  ctx.beginPath();ctx.arc(tipX,tipY,8,0,Math.PI*2);
  stroke(ctx,'#fff8e1a8',4);
  paint(ctx,'hand',tipX-10,tipY-2,60,63);
}
function shard(ctx,x,y,size,angle,color){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(-size*.78,-size*.32);
  ctx.quadraticCurveTo(-size*.13,-size*.68,size*.64,-size*.45);
  ctx.quadraticCurveTo(size*.91,-size*.35,size*.82,size*.15);
  ctx.lineTo(size*.44,size*.41);ctx.lineTo(size*.27,size*.24);
  ctx.lineTo(-size*.12,size*.43);ctx.lineTo(-size*.19,size*.20);
  ctx.lineTo(-size*.58,size*.24);ctx.closePath();ctx.fillStyle=color;ctx.fill();
  ctx.beginPath();ctx.moveTo(-size*.49,-size*.22);ctx.quadraticCurveTo(-size*.29,-size*.41,-size*.02,-size*.35);
  stroke(ctx,'#fff6e498',Math.max(1,size*.12));ctx.restore();
}
const confetti=['#ffe880','#f99eb8','#ca9deb','#a8e7a3','#ff9b89','#95ddd4'];
function burst(ctx,event,time,reduced){
  const t=clamp((time-event.at)/800,0,1), alpha=1-t;
  const {x,y,id}=event;
  ctx.save();ctx.globalAlpha=alpha;
  for(let i=0;i<(reduced?10:23);i++){
    const angle=i*2.39996+id*.7;
    const radius=(1-(1-t)**3)*(48+(i%5)*24)+13;
    const sx=x+radius*Math.cos(angle),sy=y+radius*Math.sin(angle)+t*t*22;
    if(i<7)shard(ctx,sx,sy,12+i%3*6,angle+t*4,PALETTE[id]);
    else if(i%3===0)star(ctx,sx,sy,4+i%4,'#ffe993');
    else{
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(sx-7,sy-3,sx+5,sy-9);
      stroke(ctx,confetti[i%confetti.length],4);
    }
  }
  for(let i=0;i<11;i++){
    const a=i*Math.PI*2/11,r=16+t*57;
    ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);
    ctx.lineTo(x+Math.cos(a)*(r+12),y+Math.sin(a)*(r+12));
    stroke(ctx,'#fffaf0',3.5);
  }
  ctx.restore();
}
function celebrate(ctx,w,h,time,reduced){
  const t=Math.min(time/2700,1);
  for(let i=0;i<(reduced?26:51);i++){
    const u=(i*.618033+.147)%1,v=(i*.27391+.195)%1;
    const x=w*(.06+u*.88),y=h*(.16+v*.64)+(reduced?0:Math.sin(i+t*5)*14*(1-t));
    ctx.save();ctx.translate(x,y);ctx.rotate(i+t);
    if(i%4===0)star(ctx,0,0,5+i%9,'#ffec97');
    else if(i%5===0){
      ctx.beginPath();ctx.moveTo(-9,10);ctx.bezierCurveTo(-23,-11,10,-9,5,0);
      ctx.bezierCurveTo(0,10,-17,-3,15,-13);stroke(ctx,confetti[i%6],4);
    }else{ctx.beginPath();ctx.roundRect(-4,-7,9,14,3);ctx.fillStyle=confetti[i%6];ctx.fill();}
    ctx.restore();
  }
}
export function drawScene(ctx,{w,h,time,shapes,active,guide,next,bursts,winAt,reduced}){
  ctx.clearRect(0,0,w,h);
  for(const [i,x,y] of [[0,.22,.13],[1,.82,.22],[2,.10,.45],[3,.92,.58],[4,.13,.78]]){
    star(ctx,w*x,h*y,6+i%3+(reduced?0:Math.sin(time*.002+i)*1.3),'#fff19c');
  }
  for(const {id,shape} of shapes)if(!active||id!==active.id)drawBalloon(ctx,id,shape,active?.value>.72?1-active.value*.79:1);
  if(guide)halo(ctx,guide,time,true);
  else if(next)halo(ctx,next,time,false);
  if(active){
    drawBalloon(ctx,active.id,active.shape);
    const {shape,value}=active;
    if(value>.76){
      const radius=shape.w*.43;
      for(const direction of [-1,1]){
        const x=shape.x+direction*radius,y=shape.y+direction*shape.h*.17;
        for(let i=0;i<2;i++){
          ctx.beginPath();ctx.moveTo(x+i*7*direction,y-17);
          ctx.quadraticCurveTo(x+(8+i*7)*direction,y-6,x+(11+i*7)*direction,y+8);
          stroke(ctx,'#fff6e4a7',2.9);
        }
      }
    }
  }
  for(const event of bursts)burst(ctx,event,time,reduced);
  if(winAt!==null)celebrate(ctx,w,h,time-winAt,reduced);
}
export async function balloonArtwork(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=480;
  const ctx=canvas.getContext('2d');
  await Promise.all(['sky',...PALETTE.map((_,id)=>'b'+id)].map(name=>sprite(name).decode()));
  paint(ctx,'sky',0,0,480,480);
  PALETTE.forEach((_,id)=>drawBalloon(ctx,id,{x:75+id%5*82,y:137+Math.floor(id/5)*147+(id%2)*19,w:65,h:78,angle:(id%3-1)*13,phase:id,opacity:1}));
  ctx.textAlign='center';ctx.font='900 38px "Spring Sans",sans-serif';ctx.fillStyle='#a7655a';ctx.fillText('10 / 10',240,425);
  return canvas;
}
