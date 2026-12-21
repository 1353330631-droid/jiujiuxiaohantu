import {drawMixBowl,dropDuration,eggSounds} from './cookie-mix-art.js';
import {canvas,loadImage,make} from './media.js';
import {musicScene,wakeAudio,playSound,playLoopSound,stopLoopSound} from './feedback.js';
import {COOKIE_LIMIT,BAKE_SECONDS,INGREDIENTS,MOLDS,FROSTING,TOPPINGS,clampCookie,roundDough,
 containsPoint,grabDough,pullDough,rollDough,cutOutline,moldOutline,biteCount,checkedCookies} from './cookie-bake-model.js';
import {BW,BH,ingredients,doughOrigin,doughRadius,traySlots,plateSlots,storageSlots,
 ellipse,box,sprite,ingredientArt,boardArt,doughArt,cookieArt,trayArt,ovenArt,dessertArt,nextBite} from './cookie-bake-art.js';

let loading;
export function prepareCookieBake(){
 return loading??=Promise.all(['kitchen','oven','bowl','plate','roller'].map(async name=>[name,await loadImage('/assets/jan07/'+name+'.webp')]))
  .then(Object.fromEntries).catch(error=>{loading=undefined;throw error;});
}
const stages={
 mix:['做一团面','拖入食材，轻点鸡蛋打进碗'],knead:['揉揉软面团','按压、拉伸，或拿起擀面杖'],
 shape:['捏出喜欢的形状','拉出耳朵，或把边缘向里推'],
 decor:['给饼干添点甜','挑一种装饰，在饼干上点一点、画一画'],
 oven:['准备烤饼干','把饼干逐块拖进烤盘'],
 plate:['甜甜出炉啦！','把烤盘上的饼干拖到盘子上'],
 taste:['尝一口自己的饼干','轻触饼干，咬一口'],done:['把冬日烤得香香甜甜！',''],
};
function control(label,fn,cls='cb-pill'){
 const b=make('button',cls,label);b.type='button';
 let pressed;
 b.addEventListener('pointerdown',event=>{if(event.button===0)pressed=event.pointerId;});
 b.addEventListener('pointercancel',()=>{pressed=undefined;});
 b.addEventListener('pointerup',event=>{
  if(pressed!==event.pointerId)return;
  pressed=undefined;
  const bounds=b.getBoundingClientRect();
  if(!b.disabled&&event.clientX>=bounds.left&&event.clientX<=bounds.right&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom)fn();
 });
 b.addEventListener('click',event=>{if(event.detail===0&&!b.disabled)fn();});
 return b;
}
const near=(p,q,r)=>Math.hypot(p.x-q[0],p.y-q[1])<r;
const clone=value=>structuredClone(value);
const sfx=name=>playSound('noodles/'+name);
const bakeSound=name=>playSound('cookie-bake/'+name);

export function cookieBakeGame(root,{back,complete,images,saveCanvas}){
 root.className='cookie-bake';
 const stage=make('div','cb-stage'),paper=canvas(BW*2,BH*2),hud=make('div','cb-hud');
 const bg=make('img','cb-bg');bg.src=images.kitchen.src;bg.alt='';bg.draggable=false;
 const header=make('header','cb-heading'),title=make('h1'),hint=make('p');
 header.append(title,hint);
 const tools=make('div','cb-tools'),status=make('p','cb-status');status.setAttribute('role','status');
 const top=make('div','cb-top');top.append(control('返回地图',back,'cb-back'),make('span','','冬日烘焙'));
 const timer=make('output','cb-timer');timer.setAttribute('aria-label','烘烤倒计时');timer.hidden=true;
 hud.append(top,header,tools,timer,status);stage.append(bg,paper,hud);root.append(stage);
 paper.className='cb-canvas';paper.setAttribute('aria-label','烘焙操作区');
 const c=paper.getContext('2d');c.scale(2,2);
 let phase='mix',added,mix,stirPath,dough,scale,thickness,tool,trace,dirty,cookies,history;
 let decorKind,frost,tip,oven,plated,falling,crumbs,press,drag,pinch,rebound,toast,dead=false;
 let t=0,last=0,frame,loopName='',saved=false,saving=false,result,lastNoise=0;
 const pointers=new Map();
 function fit(){
  const k=Math.min(root.clientWidth/BW,root.clientHeight/BH);stage.style.width=BW*k+'px';stage.style.height=BH*k+'px';
 }
 const resize=new ResizeObserver(fit);resize.observe(root);fit();
 function setLoop(name){
  if(loopName===name)return;
  loopName=name;if(name)playLoopSound(name);else stopLoopSound(true);
 }
 function notify(text){status.textContent=text;clearTimeout(toast);toast=setTimeout(()=>{if(phase!=='done')status.textContent='';},1800);}
 function show(next){
  rebound=null;setLoop('');phase=next;stage.dataset.phase=next;[title.textContent,hint.textContent]=stages[next];
  status.textContent='';timer.hidden=true;controls();
 }
 function initialize(){
  added=new Set();mix=0;stirPath=[];dough=roundDough();scale=1;thickness=.75;tool='knead';trace=[];dirty=false;cookies=[];history=[];
  decorKind=0;frost=0;tip=.06;
  oven={door:0,open:false,state:'load',progress:0,loaded:new Set(),knobAngle:0};
  plated=new Set();falling=[];crumbs=[];press=drag=pinch=rebound=null;result=undefined;saved=saving=false;stage.dataset.cookies='0';
  show('mix');
 }
 function row(...nodes){const r=make('div','cb-row');r.append(...nodes);tools.append(r);}
 function choose(label,fn,selected){const b=control(label,fn,'cb-chip');b.setAttribute('aria-pressed',String(selected));return b;}
 function primary(label,fn){return control(label,fn,'cb-pill cb-primary');}
 function saveUndo(){
  if(history.length===32)history.shift();
  history.push(phase==='decor'?clone(cookies):{dough:clone(dough),scale,thickness,dirty});
 }
 function undo(){
  rebound=null;
  const previous=history.pop();if(!previous)return;
  if(phase==='decor')cookies=previous;
  else ({dough,scale,thickness,dirty}=previous);
  sfx('switch');controls();
 }
 function addCookie(){
  rebound=null;
  if(cookies.length>=COOKIE_LIMIT)return;
  const max=Math.max(...dough.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))),.7);
  const normalization=Math.max(1,max/1.16);
  cookies.push({id:cookies.length,path:dough.map(([x,y])=>[x/normalization,y/normalization]),
   scale:clampCookie(scale*normalization,.45,1.6),thickness,rotation:0,decor:[],bites:[],baked:false});
  stage.dataset.cookies=String(cookies.length);
  sfx('place');dough=roundDough();scale=1;thickness=.75;dirty=false;trace=[];history=[];controls();
 }
 function beginDecor(){
  if((dirty||!cookies.length)&&cookies.length<COOKIE_LIMIT)addCookie();
  history=[];show('decor');
 }
 function controls(){
  tools.replaceChildren();
  if(phase==='mix'){
   // The egg itself is the cracking control.
   const egg=control('打鸡蛋',()=>addIngredient(1),'cb-egg');
   if(!added.has(1))hud.append(egg);
   hud.querySelectorAll('.cb-egg').forEach(node=>{if(node!==egg||added.has(1))node.remove();});
  }else hud.querySelectorAll('.cb-egg').forEach(node=>node.remove());
  if(phase==='knead')row(choose('揉捏',()=>setTool('knead'),tool==='knead'),choose('擀面杖',()=>setTool('roll'),tool==='roll'),
   primary('开始塑形',()=>{history=[];show('shape');}));
  if(phase==='shape'){
   row(choose('揉捏',()=>setTool('knead'),tool==='knead'),choose('擀面杖',()=>setTool('roll'),tool==='roll'),
    choose('切割刀',()=>setTool('cut'),tool==='cut'),choose('模具',()=>setTool('mold'),tool==='mold'),control('撤销',undo,'cb-chip'));
   if(tool==='mold')row(...MOLDS.map((label,i)=>{
    const b=control(label,()=>stamp(i),'cb-chip');
    b.addEventListener('pointerdown',event=>startMold(event,i,b));return b;
   }));
   const add=control(`收下这块 ${cookies.length}/6`,addCookie,'cb-chip');add.disabled=cookies.length>=COOKIE_LIMIT;
   row(add,primary('装饰饼干',beginDecor));
  }
  if(phase==='decor'){
   for(let start=0;start<TOPPINGS.length;start+=4)row(...TOPPINGS.slice(start,start+4).map((label,j)=>{
    const i=start+j,b=choose(label,()=>setDecor(i),decorKind===i);
    b.addEventListener('pointerdown',event=>startDecor(event,i,b));return b;
   }));
   if(decorKind===7){
    const colors=FROSTING.map((color,i)=>{
     const node=choose(['奶油白','草莓粉','薄荷绿','蜜糖黄','葡萄紫','巧克力棕'][i],()=>{frost=i;controls();},frost===i);
     node.classList.add('cb-swatch');node.style.setProperty('--swatch',color);return node;
    });
    row(...colors);
   }
   if(decorKind===2||decorKind>=6)row(...[.035,.06,.095].map((w,i)=>choose(['细','中','粗'][i],()=>{tip=w;controls();},tip===w)));
   row(control('撤销',undo,'cb-chip'),primary('开始烘烤',()=>show('oven')));
  }
  if(phase==='oven'){
   if(oven.state==='load')row(control(oven.open?'关上烤箱门':'打开烤箱门',toggleOven,'cb-chip'));
   if(oven.state==='inserted')row(primary('关上烤箱门',toggleOven));
   if(oven.state==='closed')row(control('转动旋钮',()=>notify('按住旋钮转半圈'), 'cb-chip'));
   if(oven.state==='baked')row(primary('打开烤箱门',openBaked));
  }
  if(phase==='plate'&&plated.size===cookies.length)row(control('保存作品',exportWork,'cb-chip'),primary('尝一口',()=>show('taste')));
  if(phase==='done')row(control('再做一次',replay,'cb-chip'),primary('完成打卡',finish));
 }
 function setTool(name){
  rebound=null;tool=name;trace=[];
  hint.textContent={
   knead:'按中央压扁，拉动边缘塑形',roll:'沿想擀开的方向滑动',
   cut:'在面团内画一条首尾相接的轮廓',mold:'选一个模具，或拖到面团上',
  }[name];
  sfx('switch');controls();
 }
 function setDecor(kind){decorKind=kind;sfx('switch');controls();}
 function addIngredient(i,origin=[196,298]){
  if(added.has(i))return;
  if(added.size===0){wakeAudio(true);musicScene('cookie-bake');}
  added.add(i);falling.push({i,t:0,origin});
  if(added.size===4)hint.textContent='沿碗沿画圈，把材料搅匀';
  controls();
 }
 function stamp(i){
  if(cookies.length>=COOKIE_LIMIT)return;
  saveUndo();dough=moldOutline(i);dirty=true;press={x:0,y:-.07,strength:1};sfx('seal');
 }
 function point(e){
  const b=paper.getBoundingClientRect();
  return {x:(e.clientX-b.left)*BW/b.width,y:(e.clientY-b.top)*BH/b.height};
 }
 function local(p,origin=doughOrigin,r=doughRadius*scale){return [(p.x-origin[0])/r,(p.y-origin[1])/r];}
 function targetAt(p,list,r){
  return cookies.findIndex((cookie,i)=>{
   const [x,y]=local(p,list[i],r*cookie.scale);
   return containsPoint(cookie.path,x,y);
  });
 }
 const layouts=[ [107,343],[195,343],[283,343],[107,443],[195,443],[283,443] ];
 function decorPositions(){
  return cookies.length===1?[[195,395]]:cookies.length===2?[[112,395],[278,395]]:layouts;
 }
 function decorRadius(){return cookies.length===1?101:cookies.length===2?67:39;}
 function tastePositions(){
  return cookies.length===1?[[195,405]]:cookies.length===2?[[119,407],[271,407]]:plateSlots;
 }
 function tasteRadius(){return cookies.length===1?87:cookies.length===2?55:39;}
 function platePosition(i){const [x,y]=tastePositions()[i];return [x,y+197];}
 function stopPointer(){drag=null;pinch=null;pointers.clear();setLoop('');}
 function startMold(e,index,node){
  if(e.button!==0||drag)return;
  const start=point(e);node.setPointerCapture(e.pointerId);
  const end=ev=>{
   node.removeEventListener('pointerup',end);node.removeEventListener('pointercancel',cancel);
   const p=point(ev);
   if(near(p,doughOrigin,127)&&!near(p,[start.x,start.y],12))stamp(index);
  };
  const cancel=()=>{node.removeEventListener('pointerup',end);};
  node.addEventListener('pointerup',end);node.addEventListener('pointercancel',cancel,{once:true});
 }
 function startDecor(e,kind,node){
  if(e.button!==0||drag)return;
  node.setPointerCapture(e.pointerId);decorKind=kind;
  let item=-1,mark;
  const move=event=>{
   const p=point(event),index=targetAt(p,decorPositions(),decorRadius());
   if(index<0){item=-1;mark=undefined;return;}
   if(item!==index){
    if(!mark)saveUndo();
    item=index;mark=markAt(index,p);
   }else if(mark)extendMark(mark,index,p);
  };
  const end=()=>{node.removeEventListener('pointermove',move);controls();};
  node.addEventListener('pointermove',move);node.addEventListener('pointerup',end,{once:true});node.addEventListener('pointercancel',end,{once:true});
 }
 function markAt(index,p){
  const cookie=cookies[index];
  if(cookie.decor.length>=220){notify('这一块的装饰已经很丰富了');return null;}
  const at=local(p,decorPositions()[index],decorRadius()*cookie.scale);
  const mark={kind:decorKind,color:frost,size:decorKind===2||decorKind>=6?tip:.085,points:[at]};
  cookie.decor.push(mark);
  sfx(decorKind===2||decorKind>=6?'insert':'bits');
  return mark;
 }
 function extendMark(mark,index,p){
  const at=local(p,decorPositions()[index],decorRadius()*cookies[index].scale);
  if(Math.hypot(at[0]-mark.points.at(-1)[0],at[1]-mark.points.at(-1)[1])<.028)return mark;
  if(mark.kind===2||mark.kind>=6){
   if(cookies[index].decor.reduce((n,m)=>n+m.points.length,0)>=1100)return mark;
   if(mark.points.length<52)mark.points.push(at);
   else {
    const points=mark.points;const next=markAt(index,p);
    if(next)next.points.unshift(points.at(-1));
    return next;
   }
  }else if(mark.kind===1&&Math.hypot(at[0]-mark.points[0][0],at[1]-mark.points[0][1])>.13)return markAt(index,p);
  return mark;
 }
 function toggleOven(){
  oven.open=!oven.open;bakeSound('door');
  if(!oven.open&&oven.state==='inserted'){oven.state='closed';hint.textContent='拖动旋钮，转过半圈启动';}
  else if(oven.state==='load')hint.textContent=oven.open?'把装满的烤盘推入烤箱':'把饼干逐块拖进烤盘';
  controls();
 }
 function startBake(){
  wakeAudio(true);
  oven.state='baking';oven.progress=0;hint.textContent='看饼干慢慢烤成金黄色';
  timer.hidden=false;timer.textContent='10 秒';bakeSound('knob');setLoop('cookie-bake/fan');controls();
 }
 function openBaked(){oven.open=true;oven.state='unload';oven.slide=0;bakeSound('door');show('plate');}
 function plateAll(){if(plated.size===cookies.length){sfx('shine');hint.textContent='你的形状和装饰都保留在饼干上';controls();}}
 function bite(index,p){
  const cookie=cookies[index];
  if(index<0||cookie.bites.length>=biteCount(cookie)||cookie.jump>0)return;
  cookie.bites.push(nextBite(cookie));cookie.jump=.21;bakeSound('crunch');
  navigator.vibrate?.(7);
  for(let i=0;i<6;i++)crumbs.push({x:p.x,y:p.y,vx:Math.sin(i*13)*45,vy:-34-i*8,t:0});
 }
 function pointerDown(e){
  if(e.button!==0||document.hidden)return;
  const p=point(e);
  if(drag&&['knead','shape'].includes(phase)&&['knead','roll'].includes(tool)){
   if(pointers.size!==1)return;
   pointers.set(e.pointerId,p);paper.setPointerCapture(e.pointerId);
   const [a,b]=pointers.values();pinch={distance:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y)),scale,thickness};return;
  }
  if(drag)return;
  let mode,index;
  if(phase==='mix'){
   index=ingredients.findIndex(a=>near(p,a,48));
   if(index>=0&&!added.has(index)){mode='ingredient';wakeAudio(true);}
   else if(added.size===4&&near(p,[195,386],118))mode='stir';
  }else if(phase==='knead'||phase==='shape'){
   if(cookies.length>=COOKIE_LIMIT&&phase==='shape')return;
   if(near(p,doughOrigin,155)){
    mode=tool;
    if(mode==='knead'||mode==='roll'){saveUndo();sfx(mode==='knead'?'place':'move');}
    if(mode==='cut')trace=[local(p)];
    if(mode==='mold'){notify('从工具栏选一个模具');return;}
   }
  }else if(phase==='decor'){
   index=targetAt(p,decorPositions(),decorRadius());
   if(index>=0){mode='decor';saveUndo();}
  }else if(phase==='oven'){
   if(oven.state==='load'){
    index=targetAt(p,storageSlots,35);
    if(index>=0&&!oven.loaded.has(index))mode='load';
    else if(oven.open&&oven.loaded.size===cookies.length&&near(p,[195,440],135))mode='tray';
   }else if(oven.state==='closed'&&near(p,[278,200],62))mode='knob';
  }else if(phase==='plate'){
   if(oven.slide<1)return;
   index=targetAt(p,traySlots,33);if(index>=0&&!plated.has(index))mode='plate';
  }else if(phase==='taste'){
   index=targetAt(p,tastePositions(),tasteRadius());if(index>=0)bite(index,p);return;
  }
  if(!mode)return;
  rebound=null;
  e.preventDefault();paper.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);
  drag={id:e.pointerId,mode,index,x:p.x,y:p.y,start:p,prev:p};
  if(mode==='knead'){
   const [x,y]=local(p),grab=grabDough(dough,x,y);
   drag.grab=grab.min<.34?grab:null;drag.radius=doughRadius*scale;
   press={x,y,strength:1};
  }
  if(mode==='decor')drag.mark=markAt(index,p);
  if(mode==='knob')drag.theta=Math.atan2(p.y-200,p.x-278);
 }
 function movementSound(name){
  if(t-lastNoise<.16)return;lastNoise=t;sfx(name);
 }
 function pointerMove(e){
  if(!drag||!pointers.has(e.pointerId))return;
  const p=point(e),d=drag;pointers.set(e.pointerId,p);
  if(pinch&&pointers.size===2){
   const [a,b]=pointers.values();
   const ratio=Math.hypot(a.x-b.x,a.y-b.y)/pinch.distance;
   scale=clampCookie(pinch.scale*ratio,.61,1.35);thickness=clampCookie(pinch.thickness/Math.max(.3,ratio),.19,1.25);
   dirty=true;movementSound('move');return;
  }
  if(e.pointerId!==d.id)return;
  const dx=p.x-d.prev.x,dy=p.y-d.prev.y,distance=Math.hypot(dx,dy);
  d.x=p.x;d.y=p.y;d.prev=p;
  if(distance<.45)return;
  if(d.mode==='stir'){
   if(!near(p,[195,386],125))return;
   mix=clampCookie(mix+Math.min(distance,48)/670);
   const last=stirPath.at(-1);
   if(!last||Math.hypot(last.x-p.x,last.y-p.y)>9){
    stirPath.push({x:p.x,y:395+(p.y-386)*.37});
    if(stirPath.length>46)stirPath.shift();
   }
   setLoop('kitchen/stir');
   if(mix>=1){stopPointer();show('knead');}
  }else if(d.mode==='knead'){
   const [x,y]=local(p);
   if(d.grab){
    d.pullX=(p.x-d.start.x)/d.radius*1.22;d.pullY=(p.y-d.start.y)/d.radius*1.22;
    dough=pulled(d,1);
   }else{
    thickness=clampCookie(thickness-distance*.0007,.19,1.25);
   }
   press={x,y,strength:1};dirty=true;movementSound('move');
  }else if(d.mode==='roll'){
   const [x,y]=local(p);
   dough=rollDough(dough,dx,dy,x,y);
   d.rollAngle=Math.atan2(dy,dx)+Math.PI/2;
   thickness=clampCookie(thickness-distance*.0013,.19,1.25);dirty=true;
   setLoop('kitchen/rolling');
  }else if(d.mode==='cut'){
   const q=local(p),previous=trace.at(-1);
   if(trace.length<340&&Math.hypot(q[0]-previous[0],q[1]-previous[1])>.027){trace.push(q);movementSound('tear');}
  }else if(d.mode==='decor'){
   if(!d.mark)return;
   const q=local(p,decorPositions()[d.index],decorRadius()*cookies[d.index].scale);
   if(Math.abs(q[0])<1.7&&Math.abs(q[1])<1.7)d.mark=extendMark(d.mark,d.index,p);
  }else if(d.mode==='knob'){
   const a=Math.atan2(p.y-200,p.x-278),delta=Math.atan2(Math.sin(a-d.theta),Math.cos(a-d.theta));
   oven.knobAngle+=Math.abs(delta);d.theta=a;
   if(oven.knobAngle>=Math.PI*.83){stopPointer();startBake();}
  }
 }
 function pulled(d,amount){
  const r=d.radius;
  return pullDough(d.grab,d.pullX*amount,d.pullY*amount,[-166/r,166/r,-158/r,149/r]);
 }
 function pointerEnd(e,cancel=false){
  if(!pointers.delete(e.pointerId)||!drag)return;
  if(pinch&&pointers.size){
   const [id,p]=pointers.entries().next().value;pinch=null;drag.id=id;drag.prev=p;drag.grab=null;return;
  }
  const d=drag,p=point(e);stopPointer();
  if(cancel){trace=[];return;}
  if(d.mode==='knead'&&d.grab&&d.pullX!==undefined){
   rebound={drag:d,elapsed:0};
  }
  if(d.mode==='ingredient'&&near(p,[195,387],123))addIngredient(d.index,[p.x,p.y-59]);
  if(d.mode==='cut'){
   const path=cutOutline(trace,dough);trace=[];
   if(path){saveUndo();dough=path;dirty=true;sfx('tear');}
   else notify('请在面团上画一个闭合轮廓');
  }
  if(d.mode==='load'&&p.y>=345&&p.y<=521&&p.x>34&&p.x<354){
   oven.loaded.add(d.index);sfx('place');
   if(oven.loaded.size===cookies.length)hint.textContent=oven.open?'拖动烤盘推入烤箱':'打开烤箱门，再把烤盘推入';
  }
  if(d.mode==='tray'&&p.y>=244&&p.y<=379&&p.x>61&&p.x<330){
   oven.state='inserted';bakeSound('tray');hint.textContent='关上烤箱门';controls();
  }
  if(d.mode==='plate'&&p.y>=515&&p.y<=702&&p.x>27&&p.x<366){
   plated.add(d.index);sfx('place');plateAll();
  }
 }
 paper.addEventListener('pointerdown',pointerDown);paper.addEventListener('pointermove',pointerMove);
 paper.addEventListener('pointerup',pointerEnd);paper.addEventListener('pointercancel',e=>pointerEnd(e,true));
 function visibility(){last=0;if(document.hidden)stopPointer();}
 document.addEventListener('visibilitychange',visibility);
 function exportWork(){
  const out=canvas(1080,1080),ctx=out.getContext('2d');
  dessertArt(ctx,images.plate,cookies,1080,1080,false);
  saveCanvas(out,'饼干捏捏乐.png');
 }
 function endTaste(){
  show('done');sfx('win');result={cookieBake:1,run:crypto.randomUUID(),cookies:checkedCookies(cookies)};void persist();
 }
 async function persist(){
  if(saving||saved)return;
  saving=true;status.textContent='正在保存你的作品…';
  try{const data=await complete(result);if(!dead){saved=true;status.textContent=`累计烤了 ${data?.baked??cookies.length} 块饼干`;}}
  catch{if(!dead)status.textContent='保存暂未完成，轻触「完成打卡」重试';}
  finally{saving=false;}
 }
 function replay(){if(!saved){void persist();return;}initialize();}
 async function finish(){if(!saved)await persist();if(saved&&!dead)back();}
 function drawMix(){
  drawMixBowl(c,images.bowl,added,falling,mix,stirPath,drag);
  for(const [i,[x,y]] of ingredients.entries())if(!added.has(i)&&drag?.index!==i){
   ingredientArt(c,i,x,y);
   c.fillStyle='#6c4b39';c.font='800 14px sans-serif';c.textAlign='center';c.fillText(INGREDIENTS[i],x,y+43);
  }
  if(drag?.mode==='ingredient'){
   const {index,x,y}=drag;
   c.save();c.translate(x,y);c.rotate(near(drag,[195,387],150)?(index===2?-.33:.53):0);
   ingredientArt(c,index,0,0,1.08);c.restore();
  }
 }
 function drawShaping(){
  boardArt(c);doughArt(c,dough,scale,thickness,press);
  if(drag?.mode==='roll'){
   c.save();c.translate(drag.x,drag.y);c.rotate(drag.rollAngle??0);
   sprite(c,images.roller,0,0,176*(.95+Math.sin(t*9)*.06),40);c.restore();
  }
  if(trace.length>1){
   c.save();c.translate(...doughOrigin);c.scale(doughRadius*scale,doughRadius*scale);
   c.beginPath();c.moveTo(...trace[0]);trace.slice(1).forEach(q=>c.lineTo(...q));
   c.strokeStyle='#fff7e5';c.lineWidth=.024;c.setLineDash([.05,.037]);c.stroke();c.restore();
  }
  if(phase==='shape')cookies.forEach((cookie,i)=>cookieArt(c,cookie,61+i*52,555,19));
 }
 function ovenCookies(y,bake){
  cookies.forEach((cookie,i)=>cookieArt(c,cookie,122+i%3*72,y+Math.floor(i/3)*35,24,bake));
 }
 function drawOven(){
  const baking=['baking','baked'].includes(oven.state);
  ovenArt(c,images.oven,oven.door,baking?Math.max(.12,oven.progress):0);
  if(oven.state==='load'){
   const d=drag?.mode==='tray'?drag:null;
   trayArt(c,d?.x??195,d?.y??437,320,155);
   cookies.forEach((cookie,i)=>{
    const p=oven.loaded.has(i)?traySlots[i]:storageSlots[i];
    const x=d&&oven.loaded.has(i)?p[0]+d.x-195:p[0],y=d&&oven.loaded.has(i)?p[1]+d.y-437:p[1];
    cookieArt(c,cookie,drag?.mode==='load'&&drag.index===i?drag.x:x,drag?.mode==='load'&&drag.index===i?drag.y:y,35);
   });
  }else{
   trayArt(c,195,335,224,84);ovenCookies(317,oven.progress);
   if(baking){
    box(c,80,272,230,100,13,'#f6d58b2e');
    for(let i=0;i<4;i++)ellipse(c,124+i*43+Math.sin(t*2+i)*8,306-((t*14+i*13)%37),4,9,'#fff2d03d');
   }
  }
  if(oven.state==='closed'||baking){
   ellipse(c,278,200,19,19,'#fff0d8');c.beginPath();c.moveTo(278,200);
   c.lineTo(278+Math.sin(oven.knobAngle)*12,200-Math.cos(oven.knobAngle)*12);
   c.strokeStyle='#9a7255';c.lineWidth=3;c.stroke();
  }
 }
 function drawPlate(){
  if(phase==='plate'){
   trayArt(c,195,432+Math.max(0,1-oven.slide)*-82,319,151);
   sprite(c,images.plate,195,603,346,185);
   cookies.forEach((cookie,i)=>{
    const p=plated.has(i)?platePosition(i):[traySlots[i][0],traySlots[i][1]-(1-oven.slide)*82];
    cookieArt(c,cookie,drag?.mode==='plate'&&drag.index===i?drag.x:p[0],drag?.mode==='plate'&&drag.index===i?drag.y:p[1],plated.has(i)?tasteRadius()*.85:36,1);
   });
   if(plated.size===cookies.length)for(let i=0;i<5;i++)ellipse(c,91+i*51,556+Math.sin(t*2+i)*8,2+Math.sin(t*3+i)**2*2,2,'#efc777');
  }else{
   sprite(c,images.plate,195,407,356,220);
   cookies.forEach((cookie,i)=>{
    if(cookie.bites.length>=biteCount(cookie))return;
    const [x,y]=tastePositions()[i];cookieArt(c,cookie,x,y-(cookie.jump??0)*26,tasteRadius(),1);
   });
   for(const p of crumbs)ellipse(c,p.x+p.vx*p.t,p.y+p.vy*p.t+120*p.t*p.t,2.4-p.t*1.5,2,'#daa263');
   if(phase==='done')for(let i=0;i<8;i++)ellipse(c,74+i*35,411+Math.sin(t*2+i)*40,2+Math.sin(t*2+i)**2*3,2,'#f8d476');
  }
 }
 function update(dt){
  t+=dt;
  if(rebound){
   rebound.elapsed+=dt;
   const p=clampCookie(rebound.elapsed/.13);
   dough=pulled(rebound.drag,1-.07*(1-(1-p)**3));
   if(p===1)rebound=null;
  }
  if(drag?.mode==='knead'&&!drag.grab&&!pinch&&press){
   thickness=Math.max(.19,thickness-dt*.14);
   press.strength=Math.min(1,press.strength+dt*5);
  }
  if(press&&!drag){press.strength=Math.max(0,press.strength-dt*5);if(!press.strength)press=null;}
  for(const p of falling){
   const before=p.t;p.t+=dt;
   if(p.i===1){
    for(const [at,name] of eggSounds)if(before<at&&p.t>=at){
     if(name==='crack')bakeSound('crack');
     if(name==='knock')playSound('warm-tea/knock');
     if(name==='egg-drop')playSound('kitchen/drop');
    }
   }else {
    const at=[.19,0,.63,.26][p.i];
    if(before<at&&p.t>=at)sfx(p.i===0?'powder':p.i===2?'place':'bits');
   }
  }
  falling=falling.filter(p=>p.t<dropDuration[p.i]);
  for(const p of crumbs)p.t+=dt;crumbs=crumbs.filter(p=>p.t<.48);
  for(const k of cookies)k.jump=Math.max(0,(k.jump??0)-dt);
  oven.door+=(Number(oven.open)-oven.door)*Math.min(1,dt*8);
  if(phase==='oven'&&oven.state==='baking'){
   setLoop('cookie-bake/fan');oven.progress=Math.min(1,oven.progress+dt/BAKE_SECONDS);
   timer.textContent=`${Math.ceil((1-oven.progress)*BAKE_SECONDS)} 秒`;
   if(oven.progress===1){
    setLoop('');timer.hidden=true;oven.state='baked';cookies.forEach(k=>k.baked=true);sfx('ding');
    hint.textContent='烤好啦，打开烤箱门';controls();
   }
  }
  if(phase==='plate')oven.slide=Math.min(1,oven.slide+dt*1.7);
  if(phase==='taste'&&cookies.every(k=>k.bites.length>=biteCount(k)&&k.jump===0)&&crumbs.length===0)endTaste();
 }
 function tick(now){
  const dt=last?Math.min(.055,(now-last)/1000):0;last=now;
  if(!document.hidden){
   update(dt);c.clearRect(0,0,BW,BH);
   if(phase==='mix')drawMix();
   else if(phase==='knead'||phase==='shape')drawShaping();
   else if(phase==='decor'){
    boardArt(c);cookies.forEach((cookie,i)=>cookieArt(c,cookie,...decorPositions()[i],decorRadius()));
   }else if(phase==='oven')drawOven();
   else drawPlate();
  }
  frame=requestAnimationFrame(tick);
 }
 initialize();frame=requestAnimationFrame(tick);
 return {destroy(){dead=true;stopPointer();clearTimeout(toast);cancelAnimationFrame(frame);resize.disconnect();document.removeEventListener('visibilitychange',visibility);}};
}
