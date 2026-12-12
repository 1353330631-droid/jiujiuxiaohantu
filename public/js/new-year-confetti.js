import {loadImage} from './media.js';
import {setExternalMusic,soundEnabled,musicEnabled,volumeLevel} from './feedback.js';
import {bow,newYearAssets,wandArt,wandNames} from './new-year-art.js';

const width=480,height=854;
const palette=['#ff82ad','#ffdb69','#cd93ff','#8cdbfa','#8ae5bc','#ffc08e'];
const clusters=[[239,270,125],[78,194,48],[341,184,40],[64,300,36],[411,283,48],[92,389,49],[389,406,39],[133,463,27],[355,475,23],[226,182,46],[413,352,28],[80,469,30]];
const finishClusters=[[90,206,49],[245,205,88],[378,221,43],[81,437,49],[398,437,46],[358,523,25]];
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

function firework(x,y,radius,group,round,delay,count=15){
  return Array.from({length:count},(_,i)=>{
    const angle=i/count*Math.PI*2+group*.47+round*.23;
    const distance=radius*(.57+Math.random()*.43);
    return {x,y,angle,distance,delay:delay+Math.random()*.24,
      color:palette[(i+group+round*2)%palette.length],size:Math.min(16,radius*.124)*(.55+Math.random()*.48),
      kind:i%7===0?'star':i%5===0?'dot':i%6===0?'paper':'drop',
      tilt:Math.random()-.5,drift:Math.random()*25-12.5,fall:26+Math.random()*44,life:2.8+Math.random()*.8};
  });
}

function paintParticle(ctx,p,age,settled){
  if(age<0||age>p.life)return;
  const expand=settled?1:1-Math.pow(1-Math.min(age/.65,1),3);
  const fall=settled?0:Math.max(age-.8,0);
  const alpha=settled?1:Math.min(1,age*13)*(1-Math.pow(age/p.life,2.7));
  ctx.save();
  ctx.translate(p.x+Math.cos(p.angle)*p.distance*expand+Math.sin(fall*2)*p.drift,
    p.y+Math.sin(p.angle)*p.distance*expand+fall*fall*p.fall*.46);
  ctx.rotate(p.angle+Math.PI/2+fall*p.tilt);
  ctx.globalAlpha=alpha;
  ctx.fillStyle=p.color;
  const size=p.size*(.42+expand*.58)*(1-Math.min(.5,fall*.15));
  ctx.beginPath();
  if(p.kind==='dot')ctx.arc(0,0,size*.38,0,Math.PI*2);
  else if(p.kind==='paper')ctx.rect(-size*.5,-size*.8,size,size*1.4);
  else if(p.kind==='star'){
    ctx.moveTo(0,-size);ctx.quadraticCurveTo(size*.17,-size*.2,size,0);
    ctx.quadraticCurveTo(size*.17,size*.2,0,size);ctx.quadraticCurveTo(-size*.17,size*.2,-size,0);
    ctx.quadraticCurveTo(-size*.17,-size*.2,0,-size);
  }else{
    ctx.moveTo(0,size*3.2);
    ctx.bezierCurveTo(-size*.3,size*1.9,-size*1.2,-size*.25,-size*.8,-size*.9);
    ctx.bezierCurveTo(-size*.3,-size*1.85,size*.85,-size*1.55,size*.88,-size*.68);
    ctx.bezierCurveTo(size*1.1,size*.12,size*.3,size*1.9,0,size*3.2);
  }
  ctx.fill();ctx.restore();
}

export function prepareNewYearConfetti(){
  return Promise.all(['city','night','title','greeting'].map(async name=>{
    const image=await loadImage(newYearAssets+name+'.svg');
    if(image.decode)await image.decode();
  }));
}

export function newYearConfetti(root,{back,complete}){
  root.className='ny-game';
  root.innerHTML=`<div class="ny-board" data-phase="intro">
    <button class="ny-sky-hit" type="button" aria-label="点击夜空召唤礼花棒"></button>
    <canvas class="ny-particles" aria-hidden="true"></canvas>
    <header class="ny-head">
      <div class="ny-progress" role="status"><span aria-hidden="true">★</span><output>0/10</output></div>
      <div class="ny-tools">
        <button class="ny-sound" aria-label="关闭声音" type="button"></button>
        <button class="ny-pause" aria-label="暂停" type="button">Ⅱ</button>
      </div>
      <svg class="ny-title-decoration" viewBox="0 0 350 152" aria-hidden="true">
        <g fill="none" stroke-linecap="round" stroke-width="6">
          <path stroke="#ffa978" d="M155 49q-13-15-25-17m37 11-12-25m23 23 10-25m9 33 20-12m41 15 9-16"/>
          <path stroke="#f781a9" d="M146 58l-22-4m83-1 15 4m25-4-12-9m43 12 13-5"/>
          <path stroke="#ffda72" d="M162 58l-7-8m32 7 5-7m-140 26 3-9m-11 12-7-7"/>
          <path stroke="#ffd26a" stroke-width="10" d="M65 136c39-28 91-15 119-9s74 16 106 0"/>
        </g>
        <g transform="translate(176 122) scale(.42)">${bow}</g>
      </svg>
      <img class="ny-title" src="${newYearAssets}title.svg" alt="礼花棒跨年夜">
    </header>
    <button class="ny-wand" aria-label="点亮礼花棒" type="button"></button>
    <div class="ny-pop" aria-hidden="true" hidden>砰！</div>
    <div class="ny-guide" aria-hidden="true">
      <svg viewBox="0 0 90 81"><g fill="none" stroke="#ae9be3" stroke-linecap="round"><path stroke-width="5" d="M31 55A26 26 0 1 1 64 32"/><path stroke-width="4" d="M35 47A16 16 0 1 1 55 32"/><path stroke-width="3.5" d="M38 39a8 8 0 1 1 11-7"/></g><path fill="#ffebca" d="M36 34q3-7 9-1l10 16q2-8 9-3 4-5 9 0 6-2 9 5l4 13c5 17-14 24-29 15L39 66q-7-6-1-10l10 4Z"/></svg>
      <p></p>
    </div>
    <img class="ny-greeting" src="${newYearAssets}greeting.svg" alt="跨年快乐" hidden>
    <p class="ny-record" role="status" hidden></p>
    <button class="ny-primary" type="button">开始</button>
    <div class="ny-overlay" role="dialog" aria-modal="true" aria-label="游戏已暂停" hidden>
      <div><h2>游戏已暂停</h2><button class="ny-resume" type="button">继续</button><button class="ny-exit" type="button">返回日历</button></div>
    </div></div>`;
  const find=selector=>root.querySelector(selector);
  const board=find('.ny-board'),wand=find('.ny-wand'),sky=find('.ny-sky-hit'),primary=find('.ny-primary');
  const guide=find('.ny-guide p'),progress=find('output'),greeting=find('.ny-greeting'),pop=find('.ny-pop');
  const overlay=find('.ny-overlay'),pause=find('.ny-pause'),resume=find('.ny-resume'),mute=find('.ny-sound');
  const record=find('.ny-record'),canvas=find('canvas'),ctx=canvas.getContext('2d');
  const music=new Audio(newYearAssets+'music.mp3');
  music.loop=true;music.preload='auto';
  const effects=Object.fromEntries(['chime','burst','blessing'].map(name=>{
    const audio=new Audio(newYearAssets+name+'.mp3');audio.preload='auto';
    return [name,audio];
  }));
  const renderScale=Math.min(2,Math.max(1,devicePixelRatio));
  canvas.width=width*renderScale;canvas.height=height*renderScale;
  ctx.scale(renderScale,renderScale);
  let phase='intro',count=0,elapsed=0,frame=0,last=0,round=0,destroyed=false,started=false;
  let paused=false,hidden=document.hidden,muted=false,particles=[],recorded=false,saving=false;
  let finish=0;
  try{muted=localStorage.getItem('spring:new-year:sound')==='off';}catch{}
  setExternalMusic(true);
  const blocked=()=>paused||hidden;
  function audioAllowed(){return !muted&&!blocked()&&soundEnabled()&&volumeLevel('effects')>0;}
  function play(name){
    if(!audioAllowed())return;
    const audio=effects[name];
    audio.volume=volumeLevel('effects')*(name==='burst'?.78:.52);
    audio.currentTime=0;
    audio.play().catch(()=>{});
  }
  function syncAudio(){
    music.volume=volumeLevel('music')*.54;
    if(started&&!muted&&!blocked()&&musicEnabled()&&music.volume>0)music.play().catch(()=>{});
    else music.pause();
    for(const audio of Object.values(effects)){
      if(!audioAllowed())audio.pause();
      if(muted)audio.currentTime=0;
    }
  }
  const phaseTo=next=>{phase=next;board.dataset.phase=next;elapsed=0;};
  function clear(){ctx.clearRect(0,0,width,height);}
  function setWand(index){
    wand.innerHTML=wandArt(index);
    wand.setAttribute('aria-label',wandNames[index]+'礼花棒');
  }
  function render(){
    const summoning=phase==='idle';
    const showing=phase==='intro'||phase==='appearing'||phase==='ready'||phase==='launching'||phase==='burst'||phase==='final';
    sky.disabled=!summoning||blocked();
    wand.hidden=!showing;
    wand.disabled=phase!=='ready'||blocked();
    wand.setAttribute('aria-hidden',String(phase==='intro'||phase==='final'));
    progress.value=(phase==='appearing'||phase==='ready'?count+1:count)+'/10';
    primary.hidden=phase!=='intro'&&phase!=='final';
    primary.textContent=phase==='final'?'再玩一次':'开始';
    greeting.hidden=phase!=='final';
    record.hidden=phase!=='final'||!record.textContent;
    find('.ny-guide').hidden=phase==='final';
    guide.textContent=phase==='ready'||phase==='appearing'?'点击礼花棒放烟花':count?'继续点亮':'点击出现礼花棒';
    overlay.hidden=!paused;
    mute.setAttribute('aria-label',muted?'开启声音':'关闭声音');
    mute.setAttribute('aria-pressed',String(muted));
    board.toggleAttribute('data-frozen',blocked());
  }
  function saveCompletion(){
    if(recorded||saving)return;
    saving=true;
    Promise.resolve().then(()=>complete(wandNames.length)).then(()=>{
      recorded=true;
      if(!destroyed){record.textContent='今日已点亮';render();}
    }).catch(()=>{
      if(!destroyed){record.textContent='打卡暂未保存，重新完成后可重试';render();}
    }).finally(()=>{saving=false;});
  }
  function finale(){
    phaseTo('final');
    particles=finishClusters.flatMap(([x,y,r],i)=>firework(x,y,r,i,0,i*.15,10));
    setWand(0);
    render();play('blessing');saveCompletion();
  }
  function burst(){
    phaseTo('burst');
    pop.hidden=false;
    const finaleRound=count===wandNames.length;
    const groupCount=finaleRound?clusters.length:8+(round%3);
    const mobileBudget=(navigator.hardwareConcurrency||4)<=4?12:16;
    particles=clusters.slice(0,groupCount).flatMap(([x,y,r],i)=>{
      const offset=i===0?0:(round%4-1.5)*9;
      return firework(x+offset,y+Math.sin(i+round)*13,r*(.84+(round%4)*.06),i,round,
        i*(finaleRound?.16:.064+(round%3)*.012),reducedMotion()?7:mobileBudget);
    });
    finish=Math.max(...particles.map(p=>p.delay+p.life))+.06;
    render();
  }
  function tick(now){
    frame=0;
    if(blocked()||destroyed){last=0;return;}
    elapsed+=last?Math.min(.06,(now-last)/1000):0;
    last=now;
    if(phase==='appearing'&&elapsed>=.48){phaseTo('ready');render();
      if(!root.contains(document.activeElement)||document.activeElement===sky)wand.focus({preventScroll:true});
    }
    if(phase==='launching'&&elapsed>=.18)burst();
    if(phase==='burst'){
      clear();
      pop.hidden=elapsed>1;
      for(const p of particles)paintParticle(ctx,p,elapsed-p.delay,reducedMotion());
      if(elapsed>=finish){
        clear();particles=[];pop.hidden=true;
        if(count===wandNames.length)finale();
        else{phaseTo('idle');render();
          if(!root.contains(document.activeElement)||document.activeElement===wand)sky.focus({preventScroll:true});
        }
      }
    }
    if(phase==='final'){
      clear();
      for(const p of particles)paintParticle(ctx,p,Math.min(1,(elapsed-p.delay)*1.8),elapsed-p.delay>.75||reducedMotion());
      if(elapsed>=1.55){last=0;return;}
    }
    if(['appearing','launching','burst','final'].includes(phase))frame=requestAnimationFrame(tick);
    else last=0;
  }
  function wake(){
    if(!frame&&!blocked()&&!destroyed&&['appearing','launching','burst','final'].includes(phase))frame=requestAnimationFrame(tick);
  }
  function visibility(){
    hidden=document.hidden;
    last=0;render();syncAudio();
    if(!blocked()&&!muted){
      const cue=phase==='burst'||phase==='launching'?'burst':phase==='final'?'blessing':phase==='appearing'?'chime':null;
      if(cue&&effects[cue].currentTime>0&&!effects[cue].ended&&audioAllowed())effects[cue].play().catch(()=>{});
    }
    wake();
  }

  primary.onclick=()=>{
    if(blocked()||!['intro','final'].includes(phase))return;
    started=true;count=0;round=0;particles=[];clear();
    phaseTo('idle');render();syncAudio();play('chime');sky.focus({preventScroll:true});
  };
  sky.onclick=()=>{
    if(phase!=='idle'||blocked())return;
    round=count;setWand(round);phaseTo('appearing');render();play('chime');wake();
  };
  wand.onclick=()=>{
    if(phase!=='ready'||blocked())return;
    count++;phaseTo('launching');render();play('burst');wake();
  };
  mute.onclick=()=>{
    muted=!muted;
    try{localStorage.setItem('spring:new-year:sound',muted?'off':'on');}catch{}
    render();syncAudio();
  };
  pause.onclick=()=>{paused=true;visibility();resume.focus();};
  resume.onclick=()=>{paused=false;visibility();pause.focus();};
  find('.ny-exit').onclick=back;
  root.addEventListener('contextmenu',event=>event.preventDefault());
  document.addEventListener('visibilitychange',visibility);
  setWand(0);render();
  return {destroy(){
    destroyed=true;cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',visibility);
    music.pause();
    for(const audio of Object.values(effects))audio.pause();
    setExternalMusic(false);
  }};
}
