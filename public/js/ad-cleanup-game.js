import {canvas,loadImage,make} from './media.js';
import {musicScene,wakeAudio,playSound,playLoopSound,stopLoopSound,preloadCleanupAudio,setCleanupMotion} from './feedback.js';
import {AD_COUNT,RESIDUE_COUNT,cleanupClock,formatCleanupTime,paperAt,peelProgress,tearEdge} from './ad-cleanup-model.js';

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
const names=new Set(['door','guide',...layouts.map(row=>row[0]),...residues.map(row=>row[0])]);
let loading;
export function prepareAdCleanup(){
 return loading??=Promise.all([...names].map(async name=>[name,await loadImage(base+name+'.webp')]))
  .then(entries=>Object.fromEntries(entries)).catch(error=>{loading=undefined;throw error;});
}

function paperSprite(image,label,residue,w,h){
 const sprite=canvas(Math.round(w*2.75),Math.round(h*2.75));
 const ctx=sprite.getContext('2d');
 ctx.drawImage(image,0,0,sprite.width,sprite.height);
 if(!residue){
  ctx.save();ctx.scale(sprite.width/w,sprite.height/h);
  ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle='#673d49';ctx.font=`900 ${Math.round(w*.16)}px "Spring Sans",sans-serif`;
  ctx.textAlign='left';ctx.fillText(label,w*.14,h*.37,w*.73);
  ctx.lineCap='round';ctx.strokeStyle='#81566570';ctx.lineWidth=w*.033;
  for(const [offset,length] of [[.51,.64],[.62,.50],[.73,.28]]){
   ctx.beginPath();ctx.moveTo(w*.15,h*offset);ctx.lineTo(w*(.15+length),h*offset);ctx.stroke();
  }
  ctx.restore();
 }
 const hit=canvas(Math.ceil(w),Math.ceil(h));
 const maskContext=hit.getContext('2d',{willReadFrequently:true});
 maskContext.drawImage(sprite,0,0,hit.width,hit.height);
 const mask=maskContext.getImageData(0,0,hit.width,hit.height).data;
 return {sprite,opaque:(u,v)=>mask[(Math.min(hit.height-1,Math.floor(v*hit.height))*hit.width+Math.min(hit.width-1,Math.floor(u*hit.width)))*4+3]>45};
}

function drawPaper(ctx,paper,grip){
 const {sprite,width:w,height:h,progress,side,x,y,angle}=paper;
 const detached=paper.flight!==undefined;
 const tape=paper.label==='胶带';
 ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
 if(detached){
  const squeeze=.50+.35*Math.cos(paper.flutter*9);
  ctx.scale(squeeze,1);
  ctx.drawImage(sprite,-w/2,-h/2,w,h);
  ctx.restore();return;
 }
 if(side<0)ctx.scale(-1,1);
 ctx.translate(-w/2,-h/2);
 const edge=Array.from({length:16},(_,i)=>[tearEdge(paper,i/15)*w,i*h/15]);
 const minFold=grip?w*(tape?.15:.095):0;
 const fold=Math.max(minFold,w*progress*(tape?.85:.77));
 const gripY=grip?grip.gripY:.55;
 const bend=grip?Math.max(-.30,Math.min(.30,grip.vertical/h)):.04;
 ctx.save();
 ctx.beginPath();ctx.moveTo(0,0);
 for(const [xx,yy] of edge)ctx.lineTo(xx,yy);
 ctx.lineTo(0,h);ctx.closePath();
 ctx.clip();
 ctx.shadowColor='#49212d70';ctx.shadowBlur=grip?8:4;ctx.shadowOffsetY=grip?6:4;
 if(side<0){ctx.translate(w,0);ctx.scale(-1,1);}
 ctx.drawImage(sprite,0,0,w,h);
 ctx.restore();
 if(fold>0){
  // The folded back stays hinged to the same irregular edge used by hit testing.
  const free=edge.map(([xx,yy])=>{
   const locality=Math.max(.16,1-Math.abs(yy/h-gripY)*(grip&&progress<.13?2.1:.8));
   return [xx-fold*locality,yy+h*bend*locality-fold*.17*locality];
  });
  const spine=w*(1-progress),g=ctx.createLinearGradient(spine-fold,0,spine,0);
  g.addColorStop(0,tape?'#fff4ce99':'#fff7e8');g.addColorStop(.52,tape?'#e8c88ab0':'#f4deca');
  g.addColorStop(.89,'#fff8e9');g.addColorStop(1,'#c39687');
  ctx.save();ctx.shadowColor='#56274275';ctx.shadowBlur=grip?9:5;ctx.shadowOffsetY=6;
  ctx.beginPath();ctx.moveTo(...edge[0]);
  for(const point of edge.slice(1))ctx.lineTo(...point);
  for(const point of free.slice().reverse())ctx.lineTo(...point);
  ctx.closePath();ctx.fillStyle=g;ctx.fill();
  ctx.shadowColor='transparent';ctx.lineWidth=tape?1:2;
  ctx.strokeStyle=tape?'#fff1caaa':'#fff4dd';ctx.stroke();
  ctx.restore();
  if(!paper.residue&&progress>.025){
   ctx.beginPath();
   for(const [i,[xx,yy]] of edge.entries()){
    if(i%3===0)continue;
    ctx.moveTo(xx,yy);ctx.lineTo(xx+2+(i*7)%5,yy+(i%2?2:-2));
   }
   ctx.lineWidth=.75;ctx.strokeStyle='#fff4e4';ctx.stroke();
  }
 }
 ctx.restore();
}

const sound=name=>playSound('noodles/'+name);
function control(label,fn,className){
 const node=make('button',className,label);node.type='button';node.setAttribute('aria-label',label);node.addEventListener('click',fn);
 return node;
}
export function adCleanupGame(root,{back,complete,images}){
 root.className='ad-cleanup-game';
 const stage=make('div','ac-stage'),board=canvas(width,height),hud=make('div','ac-hud');
 const bg=make('img','ac-bg');bg.alt='';bg.draggable=false;bg.src=images.door.src;
 const title=make('h2','ac-title','清除小广告');
 const hint=make('p','ac-intro-hint','滑动撕掉门上的小广告，一层一层清理干净吧！');
 board.className='ac-board';board.setAttribute('aria-label','滑动撕除广告的木门');
 const timer=make('output','ac-timer','00:00');timer.setAttribute('aria-label','本轮用时');
 const clock=cleanupClock(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const pause=control('暂停',pauseGame,'ac-pause'),exit=control('返回地图',back,'ac-exit');
 const start=control('开始游戏',begin,'ac-start'),next=control('继续闯关',back,'ac-next');
 const status=make('p','ac-status');status.setAttribute('role','status');
 const overlay=make('div','ac-overlay');overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','暂停');
 const pauseCard=make('div','ac-pause-card');
 pauseCard.append(make('strong','','暂停'),control('继续清理',resume,'ac-button'),control('返回地图',back,'ac-button'));
 overlay.append(pauseCard);hud.append(exit,timer,pause,title,hint,start,next,status);stage.append(bg,board,hud,overlay);root.append(stage);
 board.width=1080;board.height=Math.round(height*1080/width);
 const ctx=board.getContext('2d');ctx.scale(board.width/width,board.height/height);
 let view='ready',drag,frame,soundTimer,dead=false,guide=true,layers=[],flying=[];
 function fit(){
  const scale=Math.min(root.clientWidth/width,root.clientHeight/height);
  stage.style.width=width*scale+'px';stage.style.height=height*scale+'px';
 }
 const resize=new ResizeObserver(fit);resize.observe(root);fit();
 function show(name){
  view=name;stage.dataset.view=name;
  title.hidden=name==='play';title.textContent=name==='done'?'清理完成！':'清除小广告';hint.hidden=name!=='ready';
  start.hidden=name!=='ready';next.hidden=name!=='done';board.hidden=false;
  timer.hidden=name==='ready';pause.hidden=name!=='play';status.hidden=name!=='done';
 }
 function setupPapers(){
  return [...residues,...layouts].map(([asset,label,x,y,w,h,angle],id)=>({
   id,label,x,y,width:w,height:h,angle,side:1,progress:0,residue:id<RESIDUE_COUNT,
   ...paperSprite(images[asset],label,id<RESIDUE_COUNT,w,h),
  }));
 }
 function begin(){
  wakeAudio(true);preloadCleanupAudio();musicScene('ad-cleanup');sound('ding');
  layers=setupPapers();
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
  event.preventDefault();wakeAudio(true);playSound('ad-cleanup/lift');navigator.vibrate?.(8);
  if(!paper.progress)paper.side=p.x>=paper.x?1:-1;
  board.setPointerCapture(event.pointerId);
  drag={id:event.pointerId,paper,start:p,initial:paper.progress,previous:p,stamp:event.timeStamp,gripY:Math.max(.04,Math.min(.96,(p.y-paper.y)/paper.height+.5)),vertical:0};
 });
 board.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  const p=point(event),d=drag;
  const movement=Math.hypot(p.x-d.previous.x,p.y-d.previous.y);
  if(movement<1)return;
  const speed=Math.min(1,movement/Math.max(8,event.timeStamp-d.stamp)/1.4);
  d.stamp=event.timeStamp;d.previous=p;d.vertical=p.y-d.start.y;
  setCleanupMotion(speed);
  d.paper.progress=peelProgress(d.paper,d.initial,d.start,p);
  if(d.paper.progress===1){
   const item=d.paper;const distance=Math.hypot(p.x-d.start.x,p.y-d.start.y)||1;
   release();guide=false;
   flying.push({...item,flight:performance.now(),dx:(p.x-d.start.x)/distance,dy:(p.y-d.start.y)/distance});
   stage.dataset.remaining=String(layers.filter(p=>p.progress<1).length);
   playSound(item.label==='胶带'?'ad-cleanup/tape-off':item.residue?'ad-cleanup/scrap':'ad-cleanup/snap');navigator.vibrate?.(12);
   if(layers.every(p=>p.progress===1))void finish();
  }else {
   playLoopSound(d.paper.label==='胶带'?'ad-cleanup/tape':'ad-cleanup/paper');
   clearTimeout(soundTimer);soundTimer=setTimeout(quiet,72);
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
  if(view!=='done'){
   ctx.clearRect(0,0,width,height);
   for(const p of layers)if(p.progress<1)drawPaper(ctx,p,drag?.paper===p?drag:undefined);
   if(view==='play'&&guide&&!drag)ctx.drawImage(images.guide,188,303,119,142);
   if(view==='play'&&overlay.hidden)timer.textContent=formatCleanupTime(clock.elapsed());
  }else if(view==='done')ctx.clearRect(0,0,width,height);
  flying=flying.filter(p=>time-p.flight<570);
  if(!reduced)for(const p of flying){
   const t=(time-p.flight)/570;
   ctx.save();ctx.globalAlpha=1-t;
   drawPaper(ctx,{...p,flutter:t,x:p.x+p.dx*(25*Math.sin(t*7)+t*188),y:p.y+p.dy*t*70+t*t*155,angle:p.angle+p.dx*t*95},undefined);
   ctx.restore();
  }
  frame=requestAnimationFrame(tick);
 }
 layers=setupPapers();
 show('ready');frame=requestAnimationFrame(tick);
 return {destroy(){dead=true;release();clock.pause();resize.disconnect();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);}};
}
