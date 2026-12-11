import {WIDTH,actorY,itemX} from './descent-model.js';

const base='/assets/descent/';
const sprites={};
const props=['bird','spike','island','crate','barrier','cone','robot','star','heal','shield'];
const assets=[...props,'cloud','sky','canopy','pilot','seated','balloon'];
function image(name){
  if(!sprites[name]){
    const img=new Image();
    img.src=base+name+((['canopy','pilot','seated'].includes(name))?'.webp':'.svg');
    sprites[name]=img;
  }
  return sprites[name];
}
function stamp(ctx,name,x,y,w,h){
  const img=image(name);
  if(img.complete&&img.naturalWidth)ctx.drawImage(img,x,y,w,h);
}
export function preloadDescentArt(){assets.forEach(image);}
function line(ctx,color,width,points){
  ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineJoin='round';
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.stroke();
}
function ellipse(ctx,x,y,rx,ry,fill){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
function sparkle(ctx,x,y,size,color){
  ctx.beginPath();ctx.moveTo(x,y-size);
  ctx.quadraticCurveTo(x+size*.24,y-size*.24,x+size,y);
  ctx.quadraticCurveTo(x+size*.24,y+size*.24,x,y+size);
  ctx.quadraticCurveTo(x-size*.24,y+size*.24,x-size,y);
  ctx.quadraticCurveTo(x-size*.24,y-size*.24,x,y-size);
  ctx.fillStyle=color;ctx.fill();
}
const backdrop=[
  [-42,.25,125,.47],[291,.39,116,.48],[229,.09,76,.24],[-28,.56,99,.43],
  [322,.68,108,.51],[179,.79,79,.37],[-61,.89,151,.24],[307,.18,108,.28]
];
const decor=[['bird',57,.286],['island',334,.255],['island',53,.64],['balloon',330,.64],['island',194,.75]];
const endDecor=[['spike',47,.38],['crate',341,.39],['star',52,.62],['cone',342,.64]];
const propWidth={bird:80,spike:64,island:92,crate:65,barrier:78,cone:64,robot:77,star:52,heal:65,shield:66,balloon:72};

function prop(ctx,type,x,y,time,large=false){
  const w=propWidth[type]*(large?1.11:1);
  ctx.save();ctx.translate(x,y);
  if(type==='star'||type==='heal'||type==='shield'){
    ctx.rotate(Math.sin(time*3)*.1);
    const glow=ctx.createRadialGradient(0,0,5,0,0,w*.72);
    glow.addColorStop(0,'#fff1a7c8');glow.addColorStop(1,'#fff1a700');
    ellipse(ctx,0,0,w*.72,w*.72,glow);
    sparkle(ctx,w*.53,-w*.24,5,'#fff1a7');
    sparkle(ctx,-w*.50,w*.28,4,'#fff1a7');
  }else ctx.rotate(Math.sin(time*3)*.055);
  stamp(ctx,type,-w/2,-w/2,w,w);
  ctx.restore();
}
function face(ctx,kind,w,h){
  if(!kind)return;
  const y=h*.658;
  const shade='#ffdec2',ink='#87523f';
  ellipse(ctx,-w*.054,y,w*.018,h*.025,shade);
  ellipse(ctx,w*.054,y,w*.018,h*.025,shade);
  ellipse(ctx,0,y+h*.04,w*.036,h*.029,shade);
  line(ctx,ink,2.7,[[-w*.076,y-3],[-w*.052,y],[-w*.075,y+3]]);
  line(ctx,ink,2.7,[[w*.076,y-3],[w*.052,y],[w*.075,y+3]]);
  ellipse(ctx,w*.106,y+8,3.8,6,'#8cd6ee');
  ellipse(ctx,0,y+h*.042,w*.02,h*.018,'#e57967');
}
function aviator(ctx,x,y,w,h,sway=0){
  const seam=h*.46;
  stamp(ctx,'canopy',x,y,w,seam);
  ctx.save();ctx.translate(x+w/2,y+seam);ctx.rotate(sway);
  stamp(ctx,'pilot',-w/2,0,w,h-seam);
  ctx.restore();
}
function character(ctx,m,view,idle,hurt,reduced){
  const ready=view==='ready',over=view==='over';
  const settle=over?(reduced?1:Math.min(1,idle*2.6)):0;
  const x=ready?195:over?m.x+(195-m.x)*settle:m.x;
  const w=ready?280:over?221:222;
  const h=w*800/686;
  const y=ready?m.height*.493:over?m.height*.585:actorY(m);
  const bob=reduced?0:over?Math.sin(Math.min(1,idle*2)*Math.PI)*-9:Math.sin((ready?idle:m.time)*3)*3;
  const angle=over?-.09:((reduced?0:m.tilt)+(hurt?Math.sin(hurt*31)*6:0))*Math.PI/180;
  if(over){
    ellipse(ctx,x,y+h*.51,w*.58,13,'#60acd17c');
    sparkle(ctx,x-58,y-h*.50,10,'#ffdf80');
    sparkle(ctx,x+48,y-h*.53,9,'#ffdf80');
    ctx.save();ctx.translate(x,y-h*.66);ctx.rotate(-.2);
    ctx.strokeStyle='#fff3d6';ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(0,0,24,7,0,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.ellipse(2,8,15,6,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  if(!ready&&!over&&m.shield>0){
    const r=137,glow=ctx.createRadialGradient(x,y,r*.83,x,y,r+21);
    glow.addColorStop(0,'#fff7ba00');glow.addColorStop(.6,'#fff1adc2');glow.addColorStop(1,'#fff1ad00');
    ellipse(ctx,x,y,r+21,r+21,glow);
    ctx.globalAlpha=m.shield>3||reduced?1:.68+Math.sin(m.time*13)*.25;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle='#fff9e1';ctx.lineWidth=5;ctx.stroke();
    sparkle(ctx,x-110,y+30,9,'#fff3b0');sparkle(ctx,x+104,y-59,7,'#fff3b0');
    ctx.globalAlpha=1;
  }
  ctx.save();ctx.translate(x,y+bob);ctx.rotate(angle);
  if(hurt&&!reduced)ctx.globalAlpha=.87+Math.sin(hurt*29)*.13;
  if(over){
    if(settle<1){
      ctx.globalAlpha=1-settle;
      aviator(ctx,-w/2,-h/2,w,h*(1-settle*.28));
    }
    ctx.globalAlpha=settle;
    stamp(ctx,'seated',-123,-96,246,192);
    stamp(ctx,'cloud',-142,80,52,25);stamp(ctx,'cloud',95,81,48,23);
  }else{
    aviator(ctx,-w/2,-h/2,w,h,reduced?0:Math.sin((ready?idle:m.time)*3)*.022+m.tilt*.003);
    ctx.translate(0,-h/2);
    face(ctx,hurt?'hit':'',w,h);
  }
  ctx.restore();
}
export function drawDescent(ctx,m,view,idle,visuals,reduced){
  const h=m.height;
  const time=view==='ready'?idle:m.time;
  ctx.clearRect(0,0,WIDTH,h);
  const sc=m.scroll+(view==='ready'?idle*10:view==='over'?32*(1-Math.exp(-4*idle)):0);
  for(const [x,at,w,speed] of backdrop){
    const y=((at*h-sc*speed)%(h+170)+h+170)%(h+170)-90;
    ctx.globalAlpha=speed<.3?.55:.94;
    stamp(ctx,'cloud',x,y,w,w*.47);
  }
  ctx.globalAlpha=1;
  for(let i=0;i<15;i++){
    const x=(i*89+53)%390;
    const y=((i*119-sc*(.9+i%3*.28))%h+h)%h;
    line(ctx,'#e4f7ff96',3.5,[[x,y],[x,y+13+i%4*9]]);
  }
  if(view==='play'){
    const distance=m.scroll*.20;
    const y=h*.79-distance%(h*1.48);
    if(y>-h*.23){
      ctx.globalAlpha=.66;
      stamp(ctx,'sky',0,y,WIDTH,h*.23);
      ctx.globalAlpha=1;
    }
    const balloonY=h*1.13-(m.scroll*.42)%(h*1.38);
    if(balloonY>-80)prop(ctx,'balloon',348,balloonY,time);
  }
  if(view==='ready'){
    sparkle(ctx,46,h*.38,9,'#ffe59c');
    sparkle(ctx,328,h*.58,8,'#fff4cd');
    sparkle(ctx,83,h*.63,6,'#fff4dc');
  }else if(view==='over'||visuals.guide){
    for(const [type,x,y] of view==='over'?endDecor:decor)prop(ctx,type,x,h*y,time,true);
  }
  if(view==='play'){
    for(const item of m.items)prop(ctx,item.type,itemX(item),item.y,item.age);
  }
  character(ctx,m,view,idle,visuals.hurt,reduced);
  for(const effect of visuals.fx){
    const progress=(m.time-effect.at)/.88;
    const x=effect.x,y=effect.y;
    ctx.globalAlpha=Math.max(0,1-progress);
    if(effect.kind==='heal'){
      prop(ctx,'heal',x,y+24+progress*34,m.time,true);
      line(ctx,'#fff8dd',9,[[x-12,y-32],[x+12,y-32]]);
      line(ctx,'#fff8dd',9,[[x,y-44],[x,y-20]]);
      line(ctx,'#98de69',5,[[x-12,y-32],[x+12,y-32]]);
      line(ctx,'#98de69',5,[[x,y-44],[x,y-20]]);
    }
    if(effect.kind==='hit')sparkle(ctx,x-34,y-20,20*(1-progress),'#ffcf69');
    if(effect.kind==='block'||effect.kind==='expire'){
      ctx.beginPath();ctx.arc(x,actorY(m),137+progress*18,0,Math.PI*2);
      ctx.strokeStyle='#fff5c2';ctx.lineWidth=2;ctx.stroke();
    }
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      const distance=21+progress*49;
      sparkle(ctx,x+Math.cos(angle)*distance,y+Math.sin(angle)*distance,4+i%3*2,effect.color);
    }
    ctx.globalAlpha=1;
  }
}
export async function descentArtwork(count){
  const node=document.createElement('canvas');node.width=node.height=480;
  const ctx=node.getContext('2d');
  const imgs=['canopy','pilot','sky','cloud'].map(image);
  await Promise.all(imgs.map(img=>img.decode()));
  const gradient=ctx.createLinearGradient(0,0,0,480);gradient.addColorStop(0,'#72c4eb');gradient.addColorStop(1,'#b4e9fa');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,480,480);
  stamp(ctx,'cloud',-31,79,143,69);stamp(ctx,'cloud',364,161,119,58);
  stamp(ctx,'sky',0,349,480,131);
  aviator(ctx,113,55,254,254*800/686);
  ctx.fillStyle='#fff7e6';ctx.textAlign='center';ctx.font='700 29px "Spring Sans", sans-serif';
  ctx.fillText(`降落得分 ${count}`,240,407);
  return node;
}
