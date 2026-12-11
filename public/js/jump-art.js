import {jumpTuning,jumpWidth} from './jump-physics.js';

const path=name=>'/assets/jump/'+name;
const colors={
 yellow:['#ffe38b','#ffcf66','#a96032'],coral:['#ffb3a0','#ff9585','#a4513c'],
 blue:['#bceaf7','#91d8ef','#5586a6'],mint:['#c3edcb','#a0dfb4','#619875'],
 lilac:['#e3cfee','#cfb2df','#8d628e']
};
const art=new Map();
function image(name){
  if(!art.has(name)){
    const picture=new Image();picture.src=path(name);art.set(name,picture);
  }
  return art.get(name);
}
export function preloadJumpArt(){
  for(const pose of ['standing','air','balance','sitting','ghost','cloud'])image(pose+(pose==='cloud'?'.svg':'.webp'));
}
function drawImage(c,name,x,y,w,h){
  const im=image(name);
  if(im.complete&&im.naturalWidth)c.drawImage(im,x,y,w,h);
}
function shadow(c,x,y,w,h){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);
  c.fillStyle='#4c9d9829';c.fill();
}
export function drawBlock(c,b,angle=0,trail=0,assist=false){
  const [bright,base,edge]=colors[b.color];
  c.save();c.translate(b.x,b.y+b.h/2);c.rotate(angle);
  const r=Math.min(14,b.h*.24);
  if(trail){
    c.lineCap='round';c.strokeStyle='#fff9e4d9';c.lineWidth=4;
    for(let i=0;i<3;i++){
      const a=trail>0?-b.w/2:b.w/2;
      c.beginPath();c.moveTo(a-trail*(9+i*4),-b.h*.24+i*12);
      c.lineTo(a-trail*(29+(i===0?11:0)), -b.h*.24+i*12);c.stroke();
    }
  }
  if(assist){
    c.strokeStyle='#fff7dc';c.lineWidth=3;c.shadowColor='#ffd967';c.shadowBlur=8;
    c.beginPath();c.roundRect(-b.w/2-5,-b.h/2-5,b.w+10,b.h+10,r+4);c.stroke();c.shadowBlur=0;
  }
  const gradient=c.createLinearGradient(0,-b.h/2,0,b.h/2);gradient.addColorStop(0,bright);gradient.addColorStop(1,base);
  c.beginPath();c.roundRect(-b.w/2,-b.h/2,b.w,b.h,r);
  c.fillStyle=gradient;c.fill();c.strokeStyle=edge;c.lineWidth=Math.max(2,Math.min(3.4,b.h*.055));c.stroke();
  c.beginPath();c.moveTo(-b.w/2+r,-b.h/2+5);c.quadraticCurveTo(0,-b.h/2+2,b.w/2-r,-b.h/2+5);
  c.strokeStyle='#fff8db75';c.lineWidth=3;c.lineCap='round';c.stroke();
  c.restore();
}
function star(c,x,y,sz){
  c.save();c.translate(x,y);c.scale(sz,sz);
  c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(.21,-.18,1,0);c.quadraticCurveTo(.21,.18,0,1);c.quadraticCurveTo(-.21,.18,-1,0);c.quadraticCurveTo(-.21,-.18,0,-1);
  c.fillStyle='#ffcc62';c.fill();c.strokeStyle='#ae683f';c.lineWidth=.16;c.stroke();c.restore();
}
function pose(c,state,x,y,size,angle=0,sx=1,sy=1){
  const im=image(state+'.webp');
  if(!im.complete||!im.naturalWidth)return;
  const h=size*im.naturalHeight/im.naturalWidth;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);
  c.drawImage(im,-size/2,-h,size,h);
  c.restore();
}
function marks(c,x,y,sign,color='#ffbf49'){
  c.save();c.translate(x,y);c.scale(sign,1);c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';
  c.beginPath();c.moveTo(0,0);c.lineTo(8,-12);c.moveTo(8,8);c.lineTo(20,2);c.moveTo(11,17);c.lineTo(23,16);c.stroke();c.restore();
}
function scenery(c,h,t,camera){
  const slide=Math.sin(t*.23)*9, parallax=Math.min(112,camera*.025);
  drawImage(c,'cloud.svg',-54+slide,h*.31+parallax,142,76);
  c.save();c.translate(jumpWidth,0);c.scale(-1,1);
  drawImage(c,'cloud.svg',-43-slide,h*.265+parallax*.8,142,76);c.restore();
}
export function drawJump(c,g,scene,{motion=true,time=0,guide=false}={}){
  const h=g.height, t=scene==='ready'?time:g.time;
  c.clearRect(0,0,jumpWidth,h);
  scenery(c,h,motion?t:0,g.camera);
  if(scene==='over'){
    const floor=h*.727;
    shadow(c,94,floor+8,73,10);shadow(c,274,floor+7,92,10);
    pose(c,'sitting',99,floor,151,-.07);
    for(const [x,y,a,col,w] of [[270,0,0,'yellow',83],[268,-57,.17,'mint',79],[262,-108,-.2,'coral',78],[280,-152,.26,'blue',71],[345,2,.48,'yellow',60]]){
      drawBlock(c,{x,y:floor+y-52,w,h:52,color:col},a);
    }
    c.save();c.strokeStyle='#ffc650';c.lineWidth=2.5;c.beginPath();c.ellipse(89,floor-170,41,8,-.14,0,2*Math.PI);c.stroke();c.restore();
    star(c,62,floor-171,9);star(c,112,floor-176,9);marks(c,329,floor-84,1);
    return;
  }
  const fade=Math.sin(t*.9)*17;
  for(const [x,y,w,bh,color] of [[-18,.46,51,53,'coral'],[411,.51,74,53,'blue'],[46,.71,41,35,'mint'],[398,.74,70,45,'yellow']]){
    c.globalAlpha=scene==='ready'?.93:.70;
    drawBlock(c,{x:x+(motion?fade*(x<190?1:-1)*.36:0),y:y*h+g.camera%32*.1,w,h:bh,color});
  }
  c.globalAlpha=1;
  const yShift=g.camera;
  for(const block of g.stack){
    const y=block.y+yShift;
    if(y>h+20||y+block.h<-20)continue;
    const isTop=block===g.top;
    const tilt=isTop&&g.wobble&&motion?g.wobble*(g.unsafe?.13:Math.sin(t*24)*.065):0;
    if(block.id===0)shadow(c,block.x,y+block.h+4,block.w*.65,8);
    drawBlock(c,{...block,y},tilt);
  }
  if(g.active){
    const {direction,x}=g.active;
    const near=g.score>=5&&Math.abs(x-g.playerX)<153&&Math.abs(x-g.playerX)>60;
    drawBlock(c,{...g.active,y:g.active.y+yShift},0,direction,near);
  }
  const y=g.feet+yShift, waiting=scene==='ready'||g.state==='standing';
  if(guide){
    const ghostY=y-128;
    c.globalAlpha=.84;
    pose(c,'ghost',220,ghostY,70,-.13);
    c.fillStyle='#fff6e0';
    for(let i=0;i<6;i++){
      c.beginPath();c.arc(181+(i/5)**1.5*26,ghostY+13+i*12,3.5,0,7);c.fill();
    }
    c.globalAlpha=1;
  }
  if(g.state==='falling'){
    const p=Math.min(1,(t-g.fallAt)/jumpTuning.fallDuration);
    const x=g.playerX+g.direction*p*124;
    const ground=g.fallFeet+yShift;
    pose(c,'balance',x,ground+260*p*p,124,g.direction*p*.95);
    if(g.fallen)drawBlock(c,{...g.fallen,x:g.fallen.x-g.direction*p*45,y:g.fallen.y+yShift+215*p*p},-g.direction*p*.8);
  }else if(g.state==='unstable'){
    pose(c,'balance',g.playerX,y,125,g.wobble*(motion?Math.sin(t*23)*.10+.12:.13));
    marks(c,g.playerX-74,y-109,-1,'#a76547');marks(c,g.playerX+68,y-33,1);
  }else if(g.state==='jumping'){
    const prep=t-g.jumpAt<jumpTuning.windup;
    pose(c,prep?'standing':'air',g.playerX,y,121,0,prep?1.055:1,prep?.91:1);
  }else if(waiting){
    const recoil=Math.max(0,1-(t-g.lastLand)/.17);
    pose(c,'standing',g.playerX,y,133,0,motion?1+recoil*.04:1,motion?1-recoil*.06+Math.sin(t*2.7)*.012:1);
    if(scene==='ready')marks(c,g.playerX+72,y-151,1);
    if(g.score&&t-g.lastLand<.5){
      star(c,g.playerX-65,y-37,7);star(c,g.playerX+64,y-101,9);
    }
  }
  const age=t-g.celebrateAt;
  if(age>=0&&age<jumpTuning.celebrationDuration&&motion){
    c.save();c.globalAlpha=Math.min(1,(jumpTuning.celebrationDuration-age)*2);
    for(let i=0;i<16;i++){
      const a=i*Math.PI*2/16, distance=(47+age*48)*(1+i%4*.12);
      const x=195+Math.cos(a)*distance,y=h*.47+Math.sin(a)*distance;
      if(i%3===0)star(c,x,y,4+i%4);
      else{c.fillStyle=['#ffc36d','#ff9d8c','#98d9be'][i%3];c.fillRect(x,y,4,8);}
    }
    c.restore();
  }
}
export async function jumpKeepsake(count){
  const node=document.createElement('canvas');node.width=840;node.height=1000;
  const ctx=node.getContext('2d');
  const im=image('standing.webp');await im.decode().catch(()=>{});
  const color=ctx.createLinearGradient(0,0,0,1000);color.addColorStop(0,'#b5ebf2');color.addColorStop(1,'#e5f6e9');
  ctx.fillStyle=color;ctx.fillRect(0,0,840,1000);
  for(let i=0;i<5;i++)drawBlock(ctx,{x:420+(i%2?13:-10),y:790-i*82,w:[256,248,215,234,199][i],h:84,color:Object.keys(colors)[i]});
  pose(ctx,'standing',420,462,215);
  ctx.textAlign='center';ctx.fillStyle='#92533e';ctx.font='900 84px "Jump Display","Spring Sans",sans-serif';ctx.fillText('跳跳方块',420,163);
  ctx.font='800 38px "Spring Sans",sans-serif';ctx.fillText('本次成功叠加 '+count+' 个方块',420,245);
  ctx.font='650 27px "Spring Sans",sans-serif';ctx.fillText('九九消寒，光明加载中',420,947);
  return node;
}
