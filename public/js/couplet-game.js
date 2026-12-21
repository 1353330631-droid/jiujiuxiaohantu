import {make,loadImage} from './media.js';
import {musicScene,playSound,wakeAudio,playLoopSound,stopLoopSound} from './feedback.js';
import {doorSize,windowSize,doorSlots,windowSlots,paperTypes,inside,scoreScene,coupletResult} from './couplet-model.js';

const folder='/assets/jan03/';
const asset=name=>folder+name+'.webp';
const pressSound=name=>playSound('noodles/'+name);
const illustrations=['door','window','header','left','right','fortune','done','door-done',
 'crown','laurel','floor','window-hint','star','score-door-title','score-window-title',...paperTypes.map(([name])=>name)];
export function prepareCouplet(){return Promise.all(illustrations.map(name=>loadImage(asset(name))));}

const wrapAngle=n=>((n+180)%360+360)%360-180;
function picture(name){const img=make('img');img.src=asset(name);img.alt='';img.draggable=false;return img;}
function action(label,fn,className){
 const button=make('button',className,label);button.type='button';button.addEventListener('click',fn);return button;
}

export function coupletGame(root,{back,complete}){
 root.className='couplet-game';
 const stage=make('div','cp-stage');
 const scene=make('div','cp-scene');
 const controls=make('div','cp-controls');
 const decals=make('div','cp-decals');
 const guide=make('div','cp-guides');
 const floating=make('div','cp-floating');
 const backButton=action('返回地图',back,'cp-back');
 const live=make('p','cp-message');live.setAttribute('role','status');live.hidden=true;
 stage.append(scene,guide,decals,floating,controls,backButton,live);root.append(stage);
 let windowScene=false,phase='play',selected=-1,drag,rect,notice,finishSaving=false,destroyed=false;
 const paper={door:[],window:[]};
 const pointers=new Map();
 const getPieces=()=>windowScene?paper.window:paper.door;
 const getSlots=()=>windowScene?windowSlots:doorSlots;
 const size=()=>windowScene?windowSize:doorSize;
 const resizer=new ResizeObserver(fit);
 resizer.observe(root);
 function fit(){
  const [w,h]=size(), scale=Math.min(root.clientWidth/w,root.clientHeight/h);
  stage.style.width=w*scale+'px';stage.style.height=h*scale+'px';
  stage.style.setProperty('--cp-unit',scale*w/100+'px');
 }
 function coords(event){
  const [w,h]=size();
  return {x:(event.clientX-rect.left)*w/rect.width,y:(event.clientY-rect.top)*h/rect.height};
 }
 function box(node,x,y,w,h){
  const [width,height]=size();
  Object.assign(node.style,{left:x/width*100+'%',top:y/height*100+'%',width:w/width*100+'%',height:h/height*100+'%'});
 }
 function tell(text){clearTimeout(notice);live.textContent=text;live.hidden=false;notice=setTimeout(()=>{live.hidden=true;},1800);}
 function pictureButton(label,name,className){
  const button=make('button',className);button.type='button';button.setAttribute('aria-label',label);
  button.append(picture(name));return button;
 }
 function pieceElement(index,piece,kind,{tray=false}={}){
  const slot=getSlots()[index],label=windowScene?paperTypes[kind][1]:slot.name;
  const name=windowScene?paperTypes[kind][0]:slot.id;
  const node=pictureButton((tray?'拖动':'调整')+label,name,'cp-piece');
  const w=windowScene?(tray?170:160):slot.w,h=windowScene?(tray?170:160):slot.h;
  box(node,piece.x,piece.y,w,h);
  node.style.setProperty('--turn',piece.angle+'deg');
  if(phase!=='play'){node.disabled=true;node.tabIndex=-1;}
  else {
   node.addEventListener('pointerdown',event=>begin(event,index,piece,kind,node,tray));
   node.addEventListener('click',event=>{if(!tray&&event.detail===0){selected=index;renderPieces();}});
  }
  return node;
 }
 function renderPieces(){
  decals.replaceChildren();
  const pieces=getPieces();
  pieces.forEach((piece,index)=>{
   if(!piece)return;
   const node=pieceElement(index,piece,piece.kind);
   if(windowScene){
    const holder=make('div','cp-pane-clip');
    const [l,t,r,b]=windowSlots[index].area;
    holder.style.clipPath=`inset(${t/15.36}% ${100-r/10.24}% ${100-b/15.36}% ${l/10.24}%)`;
    holder.append(node);decals.append(holder);
   }else decals.append(node);
   if(phase==='play'&&selected===index){
    node.classList.add('cp-selected');
    const [w,h]=size(), slot=getSlots()[index];
    const handle=action('↻',()=>{},'cp-rotate');
    handle.setAttribute('aria-label','旋转'+(windowScene?paperTypes[piece.kind][1]:slot.name));
    box(handle,piece.x+slot.w*.45,piece.y-slot.h*.47,w*.095,w*.095);
    handle.addEventListener('pointerdown',event=>begin(event,index,piece,piece.kind,handle,false,true));
    handle.addEventListener('keydown',event=>{
     if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
     event.preventDefault();piece.angle=wrapAngle(piece.angle+(event.key==='ArrowLeft'?-5:5));
     node.style.setProperty('--turn',piece.angle+'deg');pressSound('switch');
    });
    decals.append(handle);
   }
  });
 }
 function mainButton(text,fn,name=windowScene?'done':'door-done'){
  const button=pictureButton(text,name,'cp-done');
  const activate=()=>{wakeAudio(true);pressSound('button');fn();};
  let pressed;
  button.addEventListener('pointerdown',event=>{if(event.button===0)pressed=event.pointerId;});
  button.addEventListener('pointercancel',()=>{pressed=undefined;});
  button.addEventListener('pointerup',event=>{
   if(event.pointerId!==pressed)return;
   pressed=undefined;
   const b=button.getBoundingClientRect();
   if(event.clientX>=b.left&&event.clientX<=b.right&&event.clientY>=b.top&&event.clientY<=b.bottom)activate();
  });
  button.addEventListener('click',event=>{if(event.detail===0)activate();});
  controls.append(button);return button;
 }
 function renderPlay(){
  stage.dataset.scene=windowScene?'window':'door';stage.dataset.phase=phase='play';fit();
  scene.replaceChildren(picture(windowScene?'window':'door'));
  controls.replaceChildren();guide.replaceChildren();floating.replaceChildren();
  renderPieces();
  if(windowScene){
   const hint=picture('window-hint');hint.className='cp-window-hint';controls.append(hint);
   for(const [kind] of paperTypes.entries()){
    const point={x:198+kind%4*211,y:1054+Math.floor(kind/4)*184,angle:0};
    controls.append(pieceElement(0,point,kind,{tray:true}));
   }
   mainButton('完成贴窗花',submit).classList.toggle('cp-ready',getPieces().filter(Boolean).length===4);
  }else if(getPieces().filter(Boolean).length===4)mainButton('完成贴春联',submit).classList.add('cp-ready');
  else doorSlots.forEach((slot,index)=>{
   if(!paper.door[index])controls.append(pieceElement(index,{x:slot.tray[0],y:slot.tray[1],angle:0},undefined,{tray:true}));
  });
 }
 function targetFor(point,index){
  const slots=getSlots();
  return windowScene?slots.findIndex(slot=>inside(point,slot.area)):inside(point,slots[index].area)?index:-1;
 }
 function markers(point,index){
  guide.replaceChildren();
  getSlots().forEach((slot,i)=>{
   if(!windowScene&&i!==index)return;
   const marker=make('div','cp-guide');
   marker.classList.toggle('near',targetFor(point,index)===i);
   marker.classList.toggle('diamond',!windowScene&&i===3);
   box(marker,slot.x,slot.y,slot.w,slot.h);guide.append(marker);
  });
 }
 const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 function begin(event,index,piece,kind,node,tray,rotate=false){
  if(phase!=='play'||drag||event.button!==0)return;
  event.preventDefault();event.stopPropagation();wakeAudio(true);pressSound(rotate?'switch':'paper');
  rect=stage.getBoundingClientRect();
  const p=coords(event),current={...piece,kind};
  const element=pieceElement(index,current,kind);
  element.classList.add('cp-held');floating.replaceChildren(element);
  node.style.visibility='hidden';
  drag={index,kind,node,tray,rotate,initial:{...current},point:current,origin:p,element,angle0:aim(piece,p),moved:false,lastSound:-Infinity};
  pointers.set(event.pointerId,p);stage.setPointerCapture(event.pointerId);markers(current,index);
 }
 function updateDrag(event){
  if(!drag||!pointers.has(event.pointerId))return;
  const p=coords(event);pointers.set(event.pointerId,p);
  const d=drag;
  if(pointers.size===2){
   const [a,b]=pointers.values();
   d.point.angle=wrapAngle(d.twist.base+aim(a,b)-d.twist.angle);
  }else if(d.rotate)d.point.angle=wrapAngle(d.initial.angle+aim(d.point,p)-d.angle0);
  else {
   d.point.x=d.initial.x+p.x-d.origin.x;
   d.point.y=d.initial.y+p.y-d.origin.y;
  }
  if(Math.hypot(p.x-d.origin.x,p.y-d.origin.y)>3||Math.abs(d.point.angle-d.initial.angle)>1)d.moved=true;
  if(d.moved&&performance.now()-d.lastSound>150){
   d.lastSound=performance.now();
   if(d.rotate||pointers.size===2)pressSound('switch');
   else playLoopSound('couplet/paper');
  }
  const [w,h]=size();
  d.element.style.left=d.point.x/w*100+'%';d.element.style.top=d.point.y/h*100+'%';
  d.element.style.setProperty('--turn',d.point.angle+'deg');markers(d.point,d.index);
 }
 function endDrag(event,cancelled=false){
  if(!drag||!pointers.delete(event.pointerId))return;
  const d=drag;
  if(pointers.size){
   d.origin=[...pointers.values()][0];d.initial={...d.point};d.angle0=aim(d.point,d.origin);
   return;
  }
  drag=undefined;stopLoopSound(true);guide.replaceChildren();
  if(cancelled||!d.moved){selected=d.tray?-1:d.index;renderPlay();return;}
  const target=targetFor(d.point,d.index);
  if(target>=0){
   const pieces=getPieces();
   if(windowScene&&!d.tray&&d.index!==target)delete pieces[d.index];
   pieces[target]=d.point;selected=target;
   pressSound(pieces.filter(Boolean).length===4?'ding':'place');
   renderPlay();
   const placed=decals.querySelectorAll('.cp-selected img')[0];
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    placed?.animate([{scale:1.12},{scale:1}],{duration:200,easing:'ease-out'});
    const sparkle=picture('star');sparkle.className='cp-paste-star';
    const width=size()[0];box(sparkle,d.point.x+getSlots()[target].w*.48,d.point.y-getSlots()[target].h*.38,width*.11,width*.11);
    floating.append(sparkle);
    sparkle.animate([{opacity:0,scale:.55},{opacity:.95,scale:1},{opacity:0,scale:.85}],{duration:390}).onfinish=()=>sparkle.remove();
   }
  }else if(windowScene&&!d.tray&&inside(d.point,[40,944,984,1347])){
   delete paper.window[d.index];selected=-1;pressSound('tear');renderPlay();
  }else {
   pressSound('switch');
   d.node.style.visibility='';
   const animation=d.element.animate([{left:d.element.style.left,top:d.element.style.top},
    {left:d.node.style.left,top:d.node.style.top}],{duration:200,easing:'ease-out'});
   animation.onfinish=()=>{if(!drag)floating.replaceChildren();};
  }
 }
 stage.addEventListener('pointerdown',event=>{
  if(!drag||pointers.size!==1||event.button!==0)return;
  pointers.set(event.pointerId,coords(event));stopLoopSound(true);
  const [a,b]=pointers.values();
  drag.twist={base:drag.point.angle,angle:aim(a,b)};drag.moved=true;
  stage.setPointerCapture(event.pointerId);
 },true);
 stage.addEventListener('pointermove',updateDrag);
 stage.addEventListener('pointerup',event=>endDrag(event));
 stage.addEventListener('pointercancel',event=>endDrag(event,true));
 stage.addEventListener('click',event=>{
  if(phase==='play'&&event.target===scene.firstChild&&selected!==-1){selected=-1;renderPieces();}
 });
 function animateScore(node,total){
  const start=performance.now();
  function step(now){
   if(destroyed||!node.isConnected)return;
   const percent=Math.min(1,(now-start)/750);node.textContent=Math.round(total*percent);
   if(percent<1)requestAnimationFrame(step);
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)node.textContent=total;
  else requestAnimationFrame(step);
 }
 function submit(){
  const pieces=getPieces();
  if(pieces.filter(Boolean).length!==4){tell('还有窗花没有贴好哦！');return;}
  const result=scoreScene(pieces,windowScene);
  phase='score';stage.dataset.phase=phase;live.hidden=true;clearTimeout(notice);controls.replaceChildren();renderPieces();
  pressSound(result.total===100?'win':'tick');
  if(result.total===100){
   const badge=picture(windowScene?'laurel':'crown');badge.className='cp-medal';badge.alt='100分';
   controls.append(badge);
   const glitter=make('div','cp-glitter');glitter.setAttribute('aria-hidden','true');glitter.append(picture('star'));controls.append(glitter);
  }else{
   const panel=make('div','cp-score-card');
   const title=picture(windowScene?'score-window-title':'score-door-title');title.alt=windowScene?'贴窗花':'贴合程度';panel.append(title);
   const line=make('div','cp-score-line','得分：');const value=make('strong','','0');line.append(value,' 分');panel.append(line);animateScore(value,result.total);
   if(!windowScene)for(const [index,total] of result.items.entries()){
    const item=make('div','cp-score-row');const bar=make('span','cp-score-bar');
    const fill=make('span');fill.style.setProperty('--score',total+'%');bar.append(fill);
    item.append(make('span','',doorSlots[index].name),bar,make('span','',total+'分'));panel.append(item);
   }
   controls.append(panel);
  }
  mainButton(windowScene?'完成游戏':'进入贴窗花',()=>{
   if(windowScene){void finish();return;}
   selected=-1;windowScene=true;renderPlay();
  }).classList.add('cp-ready');
 }
 async function finish(){
  const result=coupletResult(paper.door,paper.window);
  if(finishSaving||!result)return;
  phase='finish';stage.dataset.phase=phase;controls.replaceChildren();renderPieces();
  const rank=result.total===100?'贴福大师':result.total>=90?'巧手迎春':result.total>=75?'新春巧匠':result.total>=60?'纳福小能手':'迎春小萌新';
  const card=make('div','cp-finish');
  const status=make('p','','正在保存…');status.setAttribute('role','status');
  const retry=action('重试保存',()=>void finish(),'cp-end-button');retry.hidden=true;
  const replay=action('重新挑战',()=>{
   windowScene=false;selected=-1;paper.door=[];paper.window=[];wakeAudio(true);pressSound('button');renderPlay();
  },'cp-end-button');replay.disabled=true;
  const home=action('返回首页',back,'cp-end-button');home.disabled=true;
  card.append(make('h2','','福满门庭，喜迎新春'),make('strong','',rank),
   make('p','',`春联 ${result.couplets} 分 · 窗花 ${result.papercuts} 分 · 平均 ${result.total} 分`),
   status,retry,replay,home);controls.append(card);
  finishSaving=true;backButton.disabled=true;
  try{
   const saved=await complete(result);
   const best=saved?.best??result.total;
   if(!destroyed){status.textContent=`历史最高 ${best} 分`;pressSound('win');}
  }catch{
   if(!destroyed){status.textContent='记录暂未保存';retry.hidden=false;}
  }finally{
   finishSaving=false;backButton.disabled=false;replay.disabled=false;home.disabled=false;
  }
 }
 wakeAudio(true);musicScene('couplet');pressSound('choose');renderPlay();
 return {destroy(){destroyed=true;stopLoopSound(true);resizer.disconnect();clearTimeout(notice);}};
}
