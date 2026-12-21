import {canvas,loadImage,make} from './media.js';
import {musicScene,wakeAudio,playSound,playLoopSound,stopLoopSound} from './feedback.js';
import {AD_COUNT,RESIDUE_COUNT,cleanupClock,formatCleanupTime,paperAt,peelProgress} from './ad-cleanup-model.js';

const width=390,height=633,base='/assets/jan04/';
const layouts=[
 ['peach','社区通知',140,427,116,122,7],['lavender','宽带办理',151,417,148,115,-7],
 ['gold','二手回收',224,417,101,112,-9],['lilac','搬家服务',252,234,135,118,11],
 ['cream','开锁换锁',223,405,154,112,5],['salmon','家电维修',253,295,122,114,6],
 ['lavender','管道疏通',143,328,145,124,-7],['gold','房屋出租',156,210,161,145,-10],
 ['lilac','生活服务',208,303,123,119,3],['blue','快递取件',159,355,156,135,3],
 ['yellow','租房',199,291,189,182,0],['pink','家政服务',172,309,248,237,0],
];
const residues=[
 ['tape','胶带',177,148,47,25,-6],['scrap','碎纸',244,304,54,39,4],
 ['scrap','碎纸',138,398,53,35,-19],['tape','胶带',231,451,41,19,8],
];
const names=new Set(['intro','door','finish','guide',...layouts.map(row=>row[0]),...residues.map(row=>row[0])]);
let loading;
export function prepareAdCleanup(){
 return loading??=Promise.all([...names].map(async name=>[name,await loadImage(base+name+'.webp')]))
  .then(entries=>Object.fromEntries(entries)).catch(error=>{loading=undefined;throw error;});
}

function paperSprite(image,label,small,width,height){
 const sprite=canvas(Math.ceil(width),Math.ceil(height));
 const ctx=sprite.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0,sprite.width,sprite.height);
 const mask=ctx.getImageData(0,0,sprite.width,sprite.height).data;
 if(small){
  ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle='#634044';ctx.font=`800 ${Math.round(width*.145)}px "Spring Sans",sans-serif`;
  ctx.textAlign='center';ctx.fillText(label,width/2,height*.46,width*.74);
  ctx.lineCap='round';ctx.strokeStyle='#81566585';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(width*.21,height*.60);ctx.lineTo(width*.68,height*.60);
  ctx.moveTo(width*.23,height*.73);ctx.lineTo(width*.57,height*.73);ctx.stroke();
  ctx.globalCompositeOperation='source-over';
 }
 return {sprite,opaque:(u,v)=>mask[(Math.min(sprite.height-1,Math.floor(v*sprite.height))*sprite.width+Math.min(sprite.width-1,Math.floor(u*sprite.width)))*4+3]>45};
}

function drawPaper(ctx,paper,held){
 const {sprite,width:w,height:h,progress,side,x,y,angle}=paper;
 const remaining=1-progress,detached=paper.flight!==undefined;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
 if(side<0)ctx.scale(-1,1);
 ctx.translate(-w/2,-h/2);
 const source=(start,len)=>[side<0?sprite.width*(1-start-len):sprite.width*start,sprite.width*len];
 if(remaining>0){
  const [at,len]=source(0,remaining);
  ctx.save();ctx.shadowColor='#4f293f55';ctx.shadowBlur=5;ctx.shadowOffsetY=5;
  if(side<0){ctx.translate(w*remaining,0);ctx.scale(-1,1);}
  ctx.drawImage(sprite,at,0,len,sprite.height,0,0,w*remaining,h);
  ctx.restore();
 }
 if(held||progress>0||detached){
  const tip=Math.max(0,w*remaining),roll=Math.max(9,Math.min(w*.60,w*(progress*.76+.06)));
  const g=ctx.createLinearGradient(tip-roll*.80,0,tip+roll*.45,0);
  g.addColorStop(0,'#b7817770');g.addColorStop(.38,'#f2d9c7');g.addColorStop(.76,'#fffbeb');g.addColorStop(1,'#e6bfae');
  ctx.save();ctx.shadowColor='#56274266';ctx.shadowBlur=6;ctx.shadowOffsetY=6;
  ctx.beginPath();
  ctx.moveTo(tip,0);
  ctx.bezierCurveTo(tip-roll*.68,h*.06,tip-roll*.96,h*.08,tip-roll*.52,h*.21);
  ctx.bezierCurveTo(tip+roll*.12,h*.35,tip+roll*.31,h*.58,tip-roll*.40,h*.93);
  ctx.quadraticCurveTo(tip-roll*.16,h*.94,tip,h);
  ctx.bezierCurveTo(tip+roll*.68,h*.54,tip+roll*.53,h*.30,tip-roll*.20,h*.13);
  ctx.quadraticCurveTo(tip-roll*.34,h*.05,tip,0);
  ctx.fillStyle=g;ctx.fill();ctx.restore();
  if(detached){
   ctx.globalAlpha=.72;ctx.translate(roll*.14,0);ctx.scale(.38,1);
   ctx.drawImage(sprite,-w*.13,0,w,h);
  }
 }
 ctx.restore();
}

const sound=name=>playSound('noodles/'+name);
function control(label,fn,className){
 const node=make('button',className,label);node.type='button';node.addEventListener('click',fn);
 return node;
}
export function adCleanupGame(root,{back,complete,images}){
 root.className='ad-cleanup-game';
 const stage=make('div','ac-stage'),board=canvas(width,height),hud=make('div','ac-hud');
 const bg=make('img','ac-bg');bg.alt='';bg.draggable=false;
 board.className='ac-board';board.setAttribute('aria-label','滑动撕除广告的木门');
 const timer=make('output','ac-timer','00:00');timer.setAttribute('aria-label','本轮用时');
 const clock=cleanupClock(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const pause=control('暂停',pauseGame,'ac-pause'),exit=control('返回地图',back,'ac-exit');
 const start=control('开始游戏',begin,'ac-start'),next=control('继续闯关',back,'ac-next');
 const status=make('p','ac-status');status.setAttribute('role','status');
 const overlay=make('div','ac-overlay');overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','暂停');
 const pauseCard=make('div','ac-pause-card');
 pauseCard.append(make('strong','','暂停'),control('继续清理',resume,'ac-button'),control('返回地图',back,'ac-button'));
 overlay.append(pauseCard);hud.append(exit,timer,pause,start,next,status);stage.append(bg,board,hud,overlay);root.append(stage);
 const ctx=board.getContext('2d');
 let view='ready',drag,frame,soundTimer,dead=false,guide=true,layers=[],flying=[];
 function fit(){
  const scale=Math.min(root.clientWidth/width,root.clientHeight/height);
  stage.style.width=width*scale+'px';stage.style.height=height*scale+'px';
 }
 const resize=new ResizeObserver(fit);resize.observe(root);fit();
 function show(name){
  view=name;stage.dataset.view=name;bg.src=base+(name==='ready'?'intro':name==='done'?'finish':'door')+'.webp';
  start.hidden=name!=='ready';next.hidden=name!=='done';board.hidden=name==='ready';
  timer.hidden=name==='ready';pause.hidden=name!=='play';status.hidden=name!=='done';
 }
 function begin(){
  wakeAudio(true);musicScene('ad-cleanup');sound('ding');
  layers=[...residues,...layouts].map(([asset,label,x,y,w,h,angle],id)=>({
   id,label,x,y,width:w,height:h,angle,side:1,progress:0,residue:id<RESIDUE_COUNT,
   ...paperSprite(images[asset],label,id>=RESIDUE_COUNT&&id<RESIDUE_COUNT+9,w,h),
  }));
  stage.dataset.remaining=String(layers.length);guide=true;clock.resume();show('play');
 }
 function quiet(){clearTimeout(soundTimer);stopLoopSound(true);}
 function release(){if(drag){drag=undefined;quiet();}}
 function pauseGame(){
  if(view!=='play'||!overlay.hidden)return;
  release();clock.pause();overlay.hidden=false;hud.inert=true;
  sound('button');overlay.querySelector('button').focus();
 }
 function resume(){
  if(overlay.hidden||document.hidden)return;
  wakeAudio(true);sound('button');overlay.hidden=true;hud.inert=false;clock.resume();
  pause.focus();
 }
 function visibility(){if(document.hidden)pauseGame();}
 document.addEventListener('visibilitychange',visibility);

 function point(event){
  const area=board.getBoundingClientRect();
  return {x:(event.clientX-area.left)*width/area.width,y:(event.clientY-area.top)*height/area.height};
 }
 board.addEventListener('pointerdown',event=>{
  if(view!=='play'||!overlay.hidden||drag||event.button!==0)return;
  const p=point(event),paper=paperAt(layers,p.x,p.y);if(!paper)return;
  event.preventDefault();wakeAudio(true);sound('paper');navigator.vibrate?.(8);
  if(!paper.progress)paper.side=p.x>=paper.x?1:-1;
  board.setPointerCapture(event.pointerId);
  drag={id:event.pointerId,paper,start:p,initial:paper.progress,previous:p};
 });
 board.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  const p=point(event),d=drag;
  if(Math.hypot(p.x-d.previous.x,p.y-d.previous.y)<1)return;
  d.previous=p;
  d.paper.progress=peelProgress(d.paper,d.initial,d.start,p);
  if(d.paper.progress===1){
   const item=d.paper;const distance=Math.hypot(p.x-d.start.x,p.y-d.start.y)||1;
   release();guide=false;
   flying.push({...item,flight:performance.now(),dx:(p.x-d.start.x)/distance,dy:(p.y-d.start.y)/distance});
   stage.dataset.remaining=String(layers.filter(p=>p.progress<1).length);
   sound(item.residue?'tear':'peel');navigator.vibrate?.(12);
   if(layers.every(p=>p.progress===1))void finish();
  }else {
   playLoopSound(d.paper.label==='胶带'?'ad-cleanup/tape':'ad-cleanup/paper');
   clearTimeout(soundTimer);soundTimer=setTimeout(quiet,95);
  }
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  board.addEventListener(type,event=>{if(drag?.id===event.pointerId)release();});
 }
 async function finish(){
  clock.pause();const elapsed=Math.max(1,Math.round(clock.elapsed()));
  show('done');timer.textContent=formatCleanupTime(elapsed);
  sound('win');navigator.vibrate?.([12,40,15]);
  status.textContent='正在保存成绩…';next.disabled=true;exit.disabled=true;
  async function save(){
   try{
    status.textContent='正在保存成绩…';
    const result=await complete({cleanup:1,count:AD_COUNT,residues:RESIDUE_COUNT,milliseconds:elapsed});
    if(!dead)status.textContent='最快用时 '+formatCleanupTime(result?.best??elapsed);
   }catch{
    if(!dead)status.replaceChildren(control('重试保存',()=>void save(),'ac-button'));
   }finally{if(!dead){next.disabled=false;exit.disabled=false;}}
  }
  await save();
 }
 function tick(time){
  if(view==='play'){
   ctx.clearRect(0,0,width,height);
   for(const p of layers)if(p.progress<1)drawPaper(ctx,p,drag?.paper===p);
   if(guide&&!drag)ctx.drawImage(images.guide,188,303,119,142);
   if(overlay.hidden)timer.textContent=formatCleanupTime(clock.elapsed());
  }else if(view==='done')ctx.clearRect(0,0,width,height);
  flying=flying.filter(p=>time-p.flight<570);
  if(!reduced)for(const p of flying){
   const t=(time-p.flight)/570;
   ctx.save();ctx.globalAlpha=1-t;
   drawPaper(ctx,{...p,x:p.x+p.dx*t*195,y:p.y+p.dy*t*70+t*t*155,angle:p.angle+p.dx*t*52},false);
   ctx.restore();
  }
  frame=requestAnimationFrame(tick);
 }
 show('ready');frame=requestAnimationFrame(tick);
 return {destroy(){dead=true;release();clock.pause();resize.disconnect();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);}};
}
