import {canvas,loadImage,make} from './media.js';
import {musicScene,wakeAudio,playSound,playLoopSound,stopLoopSound,preloadWarmTeaAudio} from './feedback.js';
import {teas,BOIL_SECONDS,BREW_SECONDS,SIP_COUNT,clampTea,teaFlow} from './warm-tea-model.js';
import {W,H,jars,scoopJar,scoopHome,potHome,kettleHome,potTarget,cupTarget,cupHome,
 image,jarArt,teaParticle,kettleArt,potArt,cupArt,streamInto,pourImpact,vesselGeometry,sparkle} from './warm-tea-art.js';

const base='/assets/jan05/';
let promise;
export function prepareWarmTea(){
 const keys=['room','pot','kettle','cup','scoop',...teas.map(tea=>tea.kind)];
 return promise??=Promise.all(keys.map(async key=>[key,await loadImage(base+key+'.webp')]))
  .then(Object.fromEntries).catch(error=>{promise=undefined;throw error;});
}
const headings={
 select:['一盏暖茶','小寒 · 选一罐喜欢的茶'],scoop:['舀一勺茶','把木勺拖进茶罐里'],
 boil:['烧一壶水','轻触开关 等水沸腾'],water:['注入热水','拖壶到茶壶上方，再向右滑动'],
 brew:['静候茶香','看茶叶慢慢舒展'],serve:['倒一杯茶','拖壶到杯上方，再向右滑动'],
 sip:['趁暖喝一口','轻触茶杯 慢慢喝完'],done:['茶暖身心，冬日安然。',''],
};
const reaches=(point,x,y,rx,ry)=>Math.abs(point.x-x)<=rx&&Math.abs(point.y-y)<=ry;
const sound=name=>playSound('warm-tea/'+name);
function button(label,fn,className='wt-button'){
 const node=make('button',className,label);node.type='button';node.addEventListener('click',fn);return node;
}
export function warmTeaGame(root,{back,complete,images}){
 root.className='warm-tea';
 const stage=make('div','wt-stage'),scene=canvas(780,1520),ui=make('div','wt-ui');
 const bg=make('img','wt-room');bg.src=images.room.src;bg.alt='';bg.draggable=false;
 const header=make('div','wt-heading'),title=make('h1'),hint=make('p');
 header.append(title,hint);
 const group=make('div','wt-actions'),status=make('p','wt-status');status.setAttribute('role','status');
 const exit=button('返回地图',back,'wt-back');
 const marker=make('span','wt-marker');marker.setAttribute('aria-hidden','true');
 stage.append(bg,scene,ui);ui.append(exit,header,marker,group,status);root.append(stage);
 scene.className='wt-canvas';scene.setAttribute('aria-label','拖动和滑动茶具的操作区');
 const ctx=scene.getContext('2d');ctx.scale(2,2);
 let phase='select',pick=0,choosing=false,loaded=false,drag,fall=0,boiling=false,boilTime=0;
 let brew=0,water=0,cup=0,flow=0,finishDelay=0,ripple=0,sips=0,lift=0;
 let time=0,last=0,frame,dead=false,result,loopCue='',saving=false,saved=false;
 function fit(){
  const scale=Math.min(root.clientWidth/W,root.clientHeight/H);
  stage.style.width=W*scale+'px';stage.style.height=H*scale+'px';
 }
 const resize=new ResizeObserver(fit);resize.observe(root);fit();
 function loop(name){
  if(name===loopCue)return;
  loopCue=name;
  if(name)playLoopSound('warm-tea/'+name);else stopLoopSound(true);
 }
 function place(node,x,y,w,h){
  Object.assign(node.style,{left:x/W*100+'%',top:y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%'});
  group.append(node);
 }
 function show(next){
  phase=next;stage.dataset.phase=next;
  [title.textContent,hint.textContent]=headings[next];
  marker.textContent=next==='done'?'':next==='select'?'小寒 · 冬日茶室':teas[pick].name;
  group.replaceChildren();status.textContent='';
  if(next==='select')teas.forEach((tea,i)=>{
   place(button(tea.name,()=>choose(i),'wt-jar'),...jars[i],96,154);
  });
  if(next==='boil')place(button('打开水壶',heat,'wt-power'),kettleHome[0]+13,kettleHome[1]+68,54,48);
  if(next==='sip')place(button('喝一口茶',sip,'wt-cup-hit'),...cupHome,240,204);
  if(next==='done'){
   place(button('再泡一杯',replay),111,648,136,48);
   place(button('完成打卡',finish),279,648,136,48);
  }
 }
 function choose(i){
  if(choosing)return;
  wakeAudio(true);preloadWarmTeaAudio();musicScene('warm-tea');sound('knock');
  pick=i;choosing=true;finishDelay=.66;
 }
 function heat(){
  if(boiling)return;
  wakeAudio(true);sound('switch');boiling=true;
  hint.textContent='水慢慢沸腾了';
  group.querySelector('button').disabled=true;
  loop('boil');
 }
 function getPoint(e){
  const box=scene.getBoundingClientRect();
  return {x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height};
 }
 function receivingCup(){
  if(phase!=='serve')return [...cupHome,264];
  const ratio=finishDelay?1-finishDelay/.58:0;
  const t=ratio*ratio*(3-2*ratio);
  return [cupTarget[0]+(cupHome[0]-cupTarget[0])*t,cupTarget[1]+(cupHome[1]-cupTarget[1])*t,183+81*t];
 }
 function pourTarget(){
  const kind=phase==='water'?'pot':'cup';
  const pose=kind==='pot'?[...potTarget,214]:receivingCup();
  return {kind,geometry:vesselGeometry(images[kind],kind,...pose)};
 }
 function sourceGeometry(d){
  const kind=phase==='water'?'kettle':'pot';
  return vesselGeometry(images[kind],kind,d.x,d.y,kind==='kettle'?167:188,-d.angle);
 }
 function alignSource(d,p){
  const target=pourTarget().geometry.mouth;
  const dx=p.x-d.anchor.x,dy=p.y-d.anchor.y;
  const shiftX=dx<-12?dx+12:Math.max(0,dx-97);
  d.angle=clampTea(dx/70,0,1.2);
  const [outX,outY]=sourceGeometry({...d,x:0,y:0}).spout;
  d.x=target.center[0]+target.rx*.18+shiftX-outX;
  d.y=target.center[1]-56+dy-outY;
 }
 function rateAtMouth(){
  if(!drag?.anchor)return 0;
  const [x,y]=sourceGeometry(drag).spout;
  const {center:[mx,my],rx}=pourTarget().geometry.mouth;
  return Math.abs(x-mx)<=rx*.8&&y<=my-10&&y>=my-134?teaFlow(drag.angle):0;
 }
 function pickup(e){
  if(e.button!==0||drag||document.hidden)return;
  const p=getPoint(e);
  if(phase==='brew'){if(reaches(p,195,420,142,125)){ripple=1;sound('ripple');}return;}
  if(fall||finishDelay||!['scoop','water','serve'].includes(phase))return;
  const home=phase==='scoop'?scoopHome:phase==='water'?kettleHome:[287,429];
  if(!reaches(p,...home,phase==='scoop'?75:70,70))return;
  e.preventDefault();wakeAudio(true);
  scene.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:home[0],y:home[1],angle:0,anchor:null,offsetX:home[0]-p.x,offsetY:home[1]-p.y};
 }
 function move(e){
  if(drag?.id!==e.pointerId)return;
  const p=getPoint(e),d=drag;
  if(d.anchor){
   if(phase==='scoop'){
    d.angle=clampTea((p.x-d.anchor.x)/70,0,1.2);
    if(d.angle>.61){sound('leaves');fall=.74;drag=undefined;}
   }else {
    alignSource(d,p);
    if(!rateAtMouth()){flow=0;loop('');}
   }
   return;
  }
  d.x=p.x+d.offsetX;d.y=p.y+d.offsetY;
  if(phase==='scoop'){
   if(!loaded&&reaches(d,...scoopJar,47,59)){
    loaded=true;sound('scoop');hint.textContent='移到茶壶上方，再向右滑动';
   }
   if(loaded&&reaches(d,potHome[0],potHome[1]-107,57,46)){
    d.x=potHome[0]+18;d.y=potHome[1]-99;d.anchor=p;hint.textContent='向右滑动，倒下茶叶';
   }
  }else {
   const [x,y]=phase==='water'?potTarget:cupTarget;
   if(reaches(d,x+52,y-(phase==='water'?101:125),57,55)){
    d.anchor=p;alignSource(d,p);hint.textContent='向右滑动控制倾斜角度';
   }
  }
 }
 function release(e){
  if(drag?.id!==e.pointerId)return;
  drag=undefined;flow=0;loop('');
 }
 function visibility(){
  last=0;
  if(document.hidden){drag=undefined;flow=0;loop('');}
 }
 scene.addEventListener('pointerdown',pickup);
 scene.addEventListener('pointermove',move);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(event,release);
 document.addEventListener('visibilitychange',visibility);
 function sip(){
  if(lift>.23||sips>=SIP_COUNT)return;
  wakeAudio(true);sound('sip');sips++;lift=.58;ripple=1;
  cup=1-sips/SIP_COUNT;
  stage.dataset.sips=String(sips);
  hint.textContent=sips<SIP_COUNT?`还剩 ${SIP_COUNT-sips} 口`:'';
 }
 function replay(){
  if(saving)return;
  if(result&&!saved){void persist();return;}
  choosing=loaded=boiling=false;saved=false;
  boilTime=brew=water=cup=flow=fall=finishDelay=ripple=sips=lift=0;
  stage.dataset.sips='0';result=undefined;
  show('select');
 }
 async function persist(){
  if(saving||saved)return;
  saving=true;status.textContent='正在记录这一杯暖茶…';
  try{
   const data=await complete(result);
   if(dead)return;
   saved=true;status.textContent=`累计泡茶 ${data?.cups??1} 杯`;
  }catch{
   if(!dead)status.textContent='保存暂未完成，轻触「完成打卡」重试';
  }finally{saving=false;}
 }
 async function finish(){
  if(!saved)await persist();
  if(saved&&!dead)back();
 }
 function finishedCup(){
  show('done');sound('win');result={warmTea:1,tea:pick,run:crypto.randomUUID()};
  void persist();
 }
 function update(dt){
  time+=dt;ripple=Math.max(0,ripple-dt*1.45);
  if(phase==='select'&&choosing){
   if(finishDelay>.32&&finishDelay-dt<=.32)sound('lid');
   finishDelay=Math.max(0,finishDelay-dt);
   if(!finishDelay){choosing=false;show('scoop');}
  }else if(phase==='scoop'&&fall){
   fall=Math.max(0,fall-dt);
   if(!fall)show('boil');
  }else if(phase==='boil'&&boiling){
   loop('boil');boilTime+=dt;
   if(boilTime>=BOIL_SECONDS){
    boilTime=BOIL_SECONDS;boiling=false;loop('');sound('ding');show('water');
   }
  }else if(phase==='water'||phase==='serve'){
   flow=rateAtMouth();
   if(flow&&!finishDelay){
    loop(phase==='water'?'water':'pour');
    if(phase==='water')water=clampTea(water+flow*dt);
    else {cup=clampTea(cup+flow*dt);water=1-cup*.83;}
    ripple=.88;
    if((phase==='water'?water:cup)>=1){
     drag=undefined;flow=0;loop('');finishDelay=.58;
     hint.textContent=phase==='water'?'茶水已满':'正好一杯';sound('cup');
    }
   }else loop('');
   if(finishDelay){
    finishDelay=Math.max(0,finishDelay-dt);
    if(!finishDelay){
     const fromWater=phase==='water';show(fromWater?'brew':'sip');
     if(fromWater)sound('ambience');
    }
   }
  }else if(phase==='brew'&&brew<BREW_SECONDS){
   brew=Math.min(BREW_SECONDS,brew+dt);
   if(brew===BREW_SECONDS){
    hint.textContent='茶香正好';
    place(button('倒茶',()=>show('serve')),195,650,160,54);
   }
  }else if(phase==='sip'&&lift){
   lift=Math.max(0,lift-dt);
   if(!lift){sound('cup');if(sips===SIP_COUNT)finishedCup();}
  }
 }
 function render(){
  ctx.clearRect(0,0,W,H);
  const tea=teas[pick],state={time,tea,water,ripple,
   leaves:phase!=='scoop'||fall<.21&&fall>0,
   infusion:phase==='water'?water*.15:phase==='brew'?.15+.85*brew/BREW_SECONDS:['serve','sip','done'].includes(phase)?1:0};
  if(phase==='select'){
   for(const [y,w] of [[329,335],[502,276]]){
    ctx.fillStyle='#a67557';ctx.beginPath();ctx.roundRect((W-w)/2,y,w,20,8);ctx.fill();
    ctx.fillStyle='#eac19a';ctx.beginPath();ctx.roundRect((W-w)/2,y-4,w,12,7);ctx.fill();
   }
   teas.forEach((item,i)=>{
    const [x,y]=jars[i],chosen=choosing&&i===pick,s=chosen?1+Math.sin(finishDelay/.66*Math.PI)*.08:1;
    jarArt(ctx,images[item.kind],x,y-(chosen?5:0),(i>2?94:84)*s,110*s,chosen?1-finishDelay/.66:0);
    if(chosen&&finishDelay<.32)for(let k=0;k<5;k++)teaParticle(ctx,item,k,x-15+k*7,y-40,5,.12,k);
   });
  }else if(phase==='scoop'){
   potArt(ctx,images,...potHome,204,state);
   jarArt(ctx,images[tea.kind],...scoopJar,96,112,.7);
   for(let i=0;i<6;i++)teaParticle(ctx,tea,i,scoopJar[0]+(i*11)%35-17,scoopJar[1]-35+i%2*4,4,.12,i);
   const d=drag??{x:scoopHome[0],y:scoopHome[1],angle:0};
   ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.angle*.58);
   image(ctx,images.scoop,0,0,126,52);
   if(loaded&&!fall)for(let i=0;i<8;i++)teaParticle(ctx,tea,i,-40+(i*13)%24,-4+i%3*3,4,.3,i*.9);
   ctx.restore();
   if(fall)for(let i=0;i<17;i++){
    const p=clampTea(1-fall/.74-i*.020);
    teaParticle(ctx,tea,i,182+i%6*5+(p-.1)*Math.sin(i*5)*12,345+p*p*(111+i%5*4),3.8,.15,i+p*5);
   }
  }else if(phase==='boil'){
   potArt(ctx,images,127,454,170,state);
   kettleArt(ctx,images,...kettleHome,157,time,boiling?.12+.88*boilTime/BOIL_SECONDS:0);
  }else if(phase==='water'){
   const target=pourTarget();
   const impact=flow&&drag?pourImpact(sourceGeometry(drag).spout,target):undefined;
   potArt(ctx,images,...potTarget,214,{...state,open:true,impact});
   const [x,y]=kettleHome;
   const d=drag??{x,y,angle:0};
   const start=kettleArt(ctx,images,d.x,d.y,167,time,.39,-d.angle);
   if(flow)streamInto(ctx,start,target,water,time,flow,'#e2eef0e8');
  }else if(phase==='brew'){
   potArt(ctx,images,195,421,305,state);
  }else if(phase==='serve'){
   const d=drag??{x:287,y:429,angle:0};
   const target=pourTarget();
   const impact=flow&&drag?pourImpact(sourceGeometry(drag).spout,target):undefined;
   cupArt(ctx,images,...receivingCup(),time,cup,tea,ripple,impact);
   const source=potArt(ctx,images,d.x,d.y,188,state,-d.angle);
   if(flow)streamInto(ctx,source.spout,target,cup,time,flow,tea.color);
  }else{
   const rise=lift?25*Math.sin(lift/.58*Math.PI):0;
   cupArt(ctx,images,cupHome[0],cupHome[1]-rise,264,time,cup,tea,ripple);
   if(lift||phase==='done')for(let i=0;i<6;i++){
    const angle=i*1.16,dist=phase==='done'?111:92+(1-lift)*20;
    sparkle(ctx,195+Math.cos(angle)*dist,436+Math.sin(angle)*dist*.62-rise,
     2.8+Math.sin(time*2+i)**2*3.5,i%2?'#fff5cb':'#edb768');
   }
  }
 }
 function tick(now){
  const dt=last?Math.min(.06,(now-last)/1000):0;
  last=now;
  if(!document.hidden){update(dt);render();}
  frame=requestAnimationFrame(tick);
 }
 show('select');frame=requestAnimationFrame(tick);
 return {destroy(){dead=true;loop('');cancelAnimationFrame(frame);resize.disconnect();document.removeEventListener('visibilitychange',visibility);}};
}
