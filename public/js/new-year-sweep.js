import {loadImage} from './media.js';
import {musicScene,musicEnabled,setMusicEnabled,soundEnabled,volumeLevel,wakeAudio} from './feedback.js';

const assets='/assets/new-year-sweep/';
const width=390,height=670;
const floor={left:18,right:372,top:435,bottom:622};
const radius=31;
const hazeBottom=640;
const hazeEdge=x=>x<175?451:435;
const floorSamples=[];
for(let y=437;y<hazeBottom;y+=4){
  for(let x=2;x<width;x+=4){
    if(y>=hazeEdge(x))floorSamples.push({x,y});
  }
}
const patches=[[30,456,25],[103,464,31],[204,446,28],[283,448,31],[355,447,24],
  [55,514,31],[151,503,27],[228,492,29],[323,515,34],[88,567,29],[182,556,34],
  [261,558,30],[353,570,25],[27,599,23],[136,603,24],[223,610,25],[310,610,27]];
const broomNames=['传统小扫把','浅棕木柄扫把','蓝带黄毛扫把'];
const colors=['#f4c16c','#e5af76','#eeb761'];
const bands=['#d58851','#ad7854','#507cbd'];

export function prepareNewYearSweep(){
  return Promise.all(['room','moon','foreground','greeting'].map(name=>loadImage(assets+name+'.svg')));
}

function broomArt(index){
  const heads=[
    'M23 104Q42 97 60 108l17 36q-34 21-65-4Z',
    'M22 103q24-11 42 1l14 34q-32 13-72-2Z',
    'M23 102q21-7 40 2l14 40q-34 15-67-4Z',
  ];
  return `<svg viewBox="0 0 91 156" aria-hidden="true">
    <path d="M43 109 82 9" stroke="#a06a48" stroke-width="${index===1?12:9}" stroke-linecap="round"/>
    <path d="M44 104 81 10" stroke="#ecbd88" stroke-width="3" stroke-linecap="round"/>
    <path d="${heads[index]}" fill="${colors[index]}" stroke="#ad794d" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="m30 110-11 30m23-30-10 36m22-34 3 33m7-28 6 24" stroke="#c58a53" stroke-opacity=".72" stroke-width="2.5" stroke-linecap="round"/>
    <path d="m22 104 43 3 4 9-50-4Z" fill="${bands[index]}"/>
  </svg>`;
}

function dustPattern(){
  const spots=[];
  for(const [i,[x,y,size]] of patches.entries()){
    for(let j=0;j<26;j++){
      const angle=j*2.399+i;
      const distance=Math.sqrt(j/26)*size;
      spots.push({x:x+Math.cos(angle)*distance,y:y+Math.sin(angle)*distance*.64,
        radius:3.5+((j*7+i*3)%11)*.55,shade:(i+j)%3,cleared:0});
    }
  }
  return spots;
}

function distanceToSweep(spot,from,to){
  const dx=to.x-from.x,dy=to.y-from.y;
  const t=Math.max(0,Math.min(1,((spot.x-from.x)*dx+(spot.y-from.y)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(spot.x-from.x-dx*t,spot.y-from.y-dy*t);
}

function sparkle(ctx,x,y,size){
  ctx.beginPath();ctx.moveTo(x,y-size);
  ctx.quadraticCurveTo(x+size*.15,y-size*.18,x+size*.68,y);
  ctx.quadraticCurveTo(x+size*.15,y+size*.18,x,y+size);
  ctx.quadraticCurveTo(x-size*.15,y+size*.18,x-size*.68,y);
  ctx.quadraticCurveTo(x-size*.15,y-size*.18,x,y-size);ctx.fill();
}

export function newYearSweep(root,{back,complete}){
  root.className='sweep-game';
  root.innerHTML=`<div class="sweep-board" data-phase="intro">
    <img class="sweep-room" src="${assets}room.svg" alt="">
    <img class="sweep-moon" src="${assets}moon.svg" alt="">
    <div class="sweep-shade"></div><div class="sweep-sun"></div>
    <canvas class="sweep-dust" width="${width}" height="${height}" aria-hidden="true"></canvas>
    <img class="sweep-foreground" src="${assets}foreground.svg" alt="">
    <div class="sweep-floor" aria-label="地面清扫区域"></div>
    <div class="sweep-tool" aria-hidden="true" hidden></div>
    <div class="sweep-meter" role="progressbar" aria-label="清扫进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden>
      <span class="sweep-fill"></span><span class="sweep-mini" aria-hidden="true"></span>
    </div>
    <div class="sweep-controls">
      <button type="button" class="sweep-back" aria-label="返回日历">‹</button>
      <button type="button" class="sweep-music" aria-label="关闭背景音乐">♫</button>
    </div>
    <div class="sweep-picker">
      <p>拿起扫把，把灰尘一扫而空吧！</p>
      <div class="sweep-tray">
        <button type="button" class="sweep-prev" aria-label="上一把扫把">◀</button>
        <button type="button" class="sweep-pick"></button>
        <button type="button" class="sweep-next" aria-label="下一把扫把">▶</button>
      </div>
    </div>
    <div class="sweep-greeting" hidden>
      <img src="${assets}greeting.svg" alt="扫尘除新，元旦快乐">
    </div>
    <div class="sweep-results" hidden>
      <p class="sweep-record" role="status"></p>
      <div class="sweep-result-actions">
        <button type="button" class="sweep-replay">再玩一次</button>
        <button type="button" class="sweep-return">返回</button>
      </div>
    </div>
  </div>`;
  const find=selector=>root.querySelector(selector);
  const board=find('.sweep-board'),floorHit=find('.sweep-floor'),tool=find('.sweep-tool');
  const canvas=find('canvas'),ctx=canvas.getContext('2d'),meter=find('.sweep-meter');
  const renderScale=Math.min(2,Math.max(1,devicePixelRatio));
  canvas.width=width*renderScale;canvas.height=height*renderScale;
  ctx.scale(renderScale,renderScale);
  const haze=document.createElement('canvas');
  haze.width=canvas.width;haze.height=canvas.height;
  const hazeCtx=haze.getContext('2d');
  hazeCtx.scale(renderScale,renderScale);
  const swept=new Uint8Array(floorSamples.length);
  let clearedArea=0;
  function resetHaze(){
    clearedArea=0;swept.fill(0);
    hazeCtx.clearRect(0,0,width,height);
    const tint=hazeCtx.createLinearGradient(0,floor.top,0,hazeBottom);
    tint.addColorStop(0,'#76696724');
    tint.addColorStop(.13,'#76696770');
    tint.addColorStop(.62,'#6c626380');
    tint.addColorStop(.90,'#776a696b');
    tint.addColorStop(1,'#776a6918');
    hazeCtx.save();
    hazeCtx.beginPath();
    hazeCtx.moveTo(0,hazeEdge(0));
    hazeCtx.lineTo(147,hazeEdge(0));hazeCtx.quadraticCurveTo(171,451,182,435);
    hazeCtx.lineTo(width,435);hazeCtx.lineTo(width,hazeBottom);hazeCtx.lineTo(0,hazeBottom);
    hazeCtx.closePath();hazeCtx.clip();
    hazeCtx.fillStyle=tint;hazeCtx.fillRect(0,floor.top,width,hazeBottom-floor.top);
    hazeCtx.restore();
  }

  function wipeHaze(from,to){
    hazeCtx.save();
    hazeCtx.globalCompositeOperation='destination-out';
    hazeCtx.strokeStyle='#000';hazeCtx.lineWidth=radius*2;hazeCtx.lineCap='round';
    hazeCtx.shadowColor='#0008';hazeCtx.shadowBlur=5*renderScale;
    hazeCtx.beginPath();hazeCtx.moveTo(from.x,from.y);hazeCtx.lineTo(to.x,to.y);hazeCtx.stroke();
    hazeCtx.restore();
    for(const [i,cell] of floorSamples.entries()){
      if(swept[i]||distanceToSweep(cell,from,to)>radius)continue;
      swept[i]=1;clearedArea++;
    }
  }

  const fill=find('.sweep-fill'),picker=find('.sweep-picker'),pick=find('.sweep-pick'),music=find('.sweep-music');
  const greeting=find('.sweep-greeting'),results=find('.sweep-results'),record=find('.sweep-record');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cues={select:'tap',switch:'flip',win:'celebrate'};
  const audio=Object.fromEntries(Object.entries(cues).map(([name,file])=>{
    const clip=new Audio('/assets/audio/fx/'+file+'.wav');clip.preload='auto';
    return [name,clip];
  }));
  const broomSound=new Audio(assets+'broom-foley.mp3');
  broomSound.loop=true;broomSound.preload='auto';
  let lastMotion=-Infinity;
  let activeAudio,selection=0,phase='intro',spots=dustPattern(),remaining=spots.length,particles=[];
  let pointer=null,lastPoint=null,frame=0,elapsed=0,previous=0,destroyed=false,recorded=false,saving=false;
  musicScene('winter');

  function brushMotion(){
    lastMotion=performance.now();
    if(!soundEnabled()||volumeLevel('effects')===0||document.hidden)return;
    broomSound.volume=volumeLevel('effects')*.57;
    if(broomSound.paused)broomSound.play().catch(()=>{});
  }

  function stopBrushing(){
    broomSound.pause();
    lastMotion=-Infinity;
  }

  function play(name){
    if(destroyed||document.hidden||!soundEnabled()||volumeLevel('effects')===0)return;
    const clip=audio[name];
    activeAudio?.pause();
    activeAudio=clip;
    clip.volume=volumeLevel('effects')*.57;
    clip.currentTime=0;
    clip.play().catch(()=>{});
  }

  function syncMusic(){
    const on=musicEnabled();
    music.setAttribute('aria-label',on?'关闭背景音乐':'开启背景音乐');
    music.setAttribute('aria-pressed',String(!on));
  }

  function select(index,animate=false){
    selection=(index+broomNames.length)%broomNames.length;
    const art=broomArt(selection);
    for(const element of [pick,tool,find('.sweep-mini')])element.innerHTML=art;
    pick.setAttribute('aria-label','选择'+broomNames[selection]);
    if(animate&&!reduced)pick.animate([{transform:'translateY(0)'},{transform:'translateY(-7px)'},{transform:'translateY(0)'}],{duration:240});
  }

  function progress(){
    const ratio=(clearedArea+spots.length-remaining)/(floorSamples.length+spots.length);
    meter.setAttribute('aria-valuenow',String(Math.floor(ratio*100)));
    fill.style.width=(ratio*100)+'%';
  }

  function save(){
    if(recorded||saving)return;
    saving=true;
    Promise.resolve().then(()=>complete(100)).then(()=>{
      recorded=true;
      if(!destroyed)record.textContent='今日已点亮';
    }).catch(()=>{
      if(!destroyed)record.textContent='打卡暂未保存，再清扫一次可重试';
    }).finally(()=>{saving=false;});
  }

  function dustSpark(spot){
    if(particles.length>=110)return;
    const star=remaining%19===0;
    particles.push({x:spot.x,y:spot.y,vx:(Math.random()-.5)*42,vy:-16-Math.random()*31,
      age:0,life:star?.65:.42+Math.random()*.36,size:star?11:1.8+Math.random()*3,
      color:star?'#fff7d7':'#9b8d88',kind:star?'star':'dust'});
  }

  function sweep(from,to){
    brushMotion();
    wipeHaze(from,to);
    let collected=0;
    for(const spot of spots){
      if(spot.cleared||distanceToSweep(spot,from,to)>radius)continue;
      spot.cleared=elapsed+.001;
      remaining--;
      collected++;
      if(collected%5===1)dustSpark(spot);
    }
    progress();
    if(remaining===0&&clearedArea===floorSamples.length){
      hazeCtx.clearRect(0,0,width,height);
      release();
      celebrate();
    }
    requestFrame();
  }

  function drawDust(){
    const colors=['#a79a95','#ab9e98','#9f928e'];
    for(let shade=0;shade<colors.length;shade++){
      ctx.beginPath();
      for(const spot of spots){
        if(spot.shade!==shade||spot.cleared)continue;
        ctx.moveTo(spot.x+spot.radius,spot.y);
        ctx.ellipse(spot.x,spot.y,spot.radius,spot.radius*.75,0,0,Math.PI*2);
      }
      ctx.fillStyle=colors[shade];ctx.globalAlpha=.79;ctx.fill();
    }
    for(const spot of spots){
      const age=elapsed-spot.cleared;
      if(!spot.cleared||age>.27)continue;
      ctx.globalAlpha=Math.max(0,(1-age/.27)*.76);
      ctx.fillStyle=colors[spot.shade];
      ctx.beginPath();ctx.ellipse(spot.x+age*10,spot.y-age*12,spot.radius,spot.radius*.75,0,0,Math.PI*2);ctx.fill();
    }
  }

  function celebrate(){
    phase='final';board.dataset.phase=phase;
    greeting.hidden=false;results.hidden=false;tool.hidden=true;meter.hidden=true;
    record.textContent=recorded?'今日已点亮':'';
    const confetti=['#f49360','#f5c456','#68aa81','#73a6ce'];
    for(let i=0;i<33;i++){
      const angle=i*2.399;
      particles.push({x:195+Math.cos(angle)*(65+i*3),y:288+Math.sin(angle)*(40+i*2),
        vx:Math.cos(angle)*22,vy:-8+i*.5,age:0,life:1.5+i*.09,size:i%3===0?10:4,
        color:confetti[i%4],kind:i%3===0?'star':'paper'});
    }
    play('win');save();
  }

  function paint(now){
    frame=0;
    if(destroyed||document.hidden){previous=0;return;}
    const dt=previous?Math.min(.045,(now-previous)/1000):0;
    elapsed+=dt;previous=now;
    if(!broomSound.paused&&(now-lastMotion>150||!soundEnabled()||volumeLevel('effects')===0))stopBrushing();
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(haze,0,0,width,height);
    drawDust();
    particles=particles.filter(p=>p.age<p.life);
    for(const p of particles){
      p.age+=dt;
      const x=p.x+p.vx*p.age,y=p.y+p.vy*p.age+p.age*p.age*13;
      ctx.globalAlpha=Math.min(1,(1-p.age/p.life)*1.7);
      ctx.fillStyle=p.color;
      if(p.kind==='star')sparkle(ctx,x,y,p.size);
      else if(p.kind==='paper'){
        ctx.save();ctx.translate(x,y);ctx.rotate(p.age*1.5+p.x);ctx.fillRect(0,0,p.size*1.5,p.size);ctx.restore();
      }else{ctx.beginPath();ctx.arc(x,y,p.size,0,Math.PI*2);ctx.fill();}
    }
    ctx.globalAlpha=1;
    if(phase==='final'){
      for(const [i,[x,y]] of [[60,196],[228,220],[346,405],[130,476],[273,499],[92,574],[317,610],[186,546]].entries()){
        ctx.globalAlpha=reduced?.8:.65+Math.sin(elapsed*2+i)*.29;
        ctx.fillStyle='#fff5c7';sparkle(ctx,x,y,7+i%3*4);
      }
      ctx.globalAlpha=1;
    }
    if(phase==='final'&&particles.length===0){
      for(const [x,y,size] of [[56,285,16],[321,302,20],[83,326,11],[300,244,13],[345,258,9]]){
        ctx.fillStyle='#ffce6c';sparkle(ctx,x,y,size);
      }
    }
    const fading=spots.some(spot=>spot.cleared&&elapsed-spot.cleared<.28);
    if(pointer!==null||particles.length||fading)requestFrame();
    else previous=0;
  }

  function requestFrame(){
    if(!frame&&!document.hidden)frame=requestAnimationFrame(paint);
  }

  function point(event){
    const bounds=board.getBoundingClientRect();
    return {x:Math.max(floor.left,Math.min(floor.right,(event.clientX-bounds.left)*width/bounds.width)),
      y:Math.max(floor.top,Math.min(floor.bottom,(event.clientY-bounds.top)*height/bounds.height))};
  }

  function position(at,angle){
    tool.style.left=(at.x/width*100)+'%';
    tool.style.top=(at.y/height*100)+'%';
    tool.style.rotate=angle+'deg';
  }

  function release(){
    stopBrushing();
    const id=pointer;pointer=null;lastPoint=null;
    if(id!==null&&floorHit.hasPointerCapture(id))floorHit.releasePointerCapture(id);
  }

  floorHit.onpointerdown=event=>{
    if(phase!=='sweep'||pointer!==null||event.button!==0)return;
    pointer=event.pointerId;lastPoint=point(event);floorHit.setPointerCapture(pointer);
    position(lastPoint,0);
  };
  floorHit.onpointermove=event=>{
    if(pointer!==event.pointerId||phase!=='sweep')return;
    const samples=event.getCoalescedEvents?.();
    for(const sample of samples?.length?samples:[event]){
      if(pointer===null)break;
      const next=point(sample),dx=next.x-lastPoint.x,dy=next.y-lastPoint.y;
      if(Math.hypot(dx,dy)<2)continue;
      position(next,Math.max(-10,Math.min(10,dx*.45)));
      sweep(lastPoint,next);
      if(pointer!==null)lastPoint=next;
    }
  };
  floorHit.onpointerup=floorHit.onpointercancel=floorHit.onlostpointercapture=event=>{
    if(pointer===event.pointerId)release();
  };

  function start(){
    wakeAudio(true);
    phase='sweep';board.dataset.phase=phase;
    picker.hidden=true;meter.hidden=false;tool.hidden=false;
    position({x:200,y:550},0);play('select');progress();
  }
  find('.sweep-prev').onclick=()=>{wakeAudio(true);select(selection-1,true);play('switch');};
  find('.sweep-next').onclick=()=>{wakeAudio(true);select(selection+1,true);play('switch');};
  pick.onclick=start;
  find('.sweep-back').onclick=back;
  music.onclick=()=>{setMusicEnabled(!musicEnabled());syncMusic();};
  function replay(){
    phase='intro';board.dataset.phase=phase;
    release();resetHaze();spots=dustPattern();remaining=spots.length;particles=[];elapsed=0;previous=0;
    tool.hidden=true;
    picker.hidden=false;meter.hidden=true;greeting.hidden=true;results.hidden=true;
    activeAudio?.pause();progress();requestFrame();pick.focus();
  }
  for(const [control,action] of [[find('.sweep-replay'),replay],[find('.sweep-return'),back]]){
    let pressing=null;
    control.onpointerdown=event=>{if(event.isPrimary&&event.button===0)pressing=event.pointerId;};
    control.onpointercancel=()=>{pressing=null;};
    control.onpointerup=event=>{
      if(event.pointerId!==pressing)return;
      pressing=null;
      const box=control.getBoundingClientRect();
      if(event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top&&event.clientY<=box.bottom)action();
    };
    control.onclick=event=>{if(event.detail===0)action();};
  }

  function visibility(){
    if(document.hidden){release();activeAudio?.pause();cancelAnimationFrame(frame);frame=0;previous=0;}
    else requestFrame();
  }
  document.addEventListener('visibilitychange',visibility);
  document.addEventListener('spring-audiochange',syncMusic);
  resetHaze();select(0);syncMusic();requestFrame();
  return {destroy(){
    destroyed=true;release();cancelAnimationFrame(frame);activeAudio?.pause();
    document.removeEventListener('visibilitychange',visibility);
    document.removeEventListener('spring-audiochange',syncMusic);
  }};
}
