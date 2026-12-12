import {prepareWandFragments,burstWand,paintFragments} from './new-year-fragments.js';
import {loadImage} from './media.js';
import {setExternalMusic,soundEnabled,musicEnabled,volumeLevel} from './feedback.js';
import {bow,newYearAssets,wandArt,wandNames} from './new-year-art.js';

const width=480,height=854;
const palette=['#ff82ad','#ffdb69','#cd93ff','#8cdbfa','#8ae5bc','#ffc08e'];
const clusters=[[75,233,73],[405,237,73],[75,395,78],[404,394,76],
  [224,506,91],[105,578,66],[377,570,71],[48,695,58],[433,686,60],
  [205,672,75],[305,327,54],[174,170,53],[324,742,63],[134,750,62]];

const finishClusters=[[90,206,49],[245,205,88],[378,221,43],[81,437,49],[398,437,46],[358,523,25]];
const motion=matchMedia('(prefers-reduced-motion: reduce)');

function firework(x,y,radius,group,round,delay,count=15){
  return Array.from({length:count},(_,i)=>{
    const angle=i/count*Math.PI*2+group*.47+round*.23;
    const distance=radius*(.4+Math.random()*.60);
    return {x,y,angle,distance,delay:delay+(group===0?0:Math.random()*.16),
      color:palette[(i+group+round*2)%palette.length],size:Math.min(16,radius*.124)*(.55+Math.random()*.48),
      kind:i%11===0?'star':i%7===0?'dot':i%9===0?'paper':'drop',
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
  ctx.fill();
  if(!settled&&p.kind==='drop'&&age>.10&&age<1.7){
    ctx.globalAlpha=alpha*.38*(1-age/1.7);
    ctx.lineWidth=Math.max(1,size*.23);
    ctx.lineCap='round';
    ctx.strokeStyle=p.color;
    ctx.beginPath();ctx.moveTo(0,size*2.4);
    ctx.quadraticCurveTo(-p.tilt*size,size*4.0,-p.tilt*size*3,size*5.4);
    ctx.stroke();
  }
  ctx.restore();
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
    <img class="ny-greeting" src="${newYearAssets}greeting.svg" alt="跨年快乐" hidden>
    <p class="ny-record" role="status" hidden></p>
    <button class="ny-primary" type="button">开始</button>
    <div class="ny-overlay" role="dialog" aria-modal="true" aria-label="游戏已暂停" hidden>
      <div><h2>游戏已暂停</h2><button class="ny-resume" type="button">继续</button><button class="ny-exit" type="button">返回日历</button></div>
    </div></div>`;
  const find=selector=>root.querySelector(selector);
  const board=find('.ny-board'),wand=find('.ny-wand'),sky=find('.ny-sky-hit'),primary=find('.ny-primary');
  const progress=find('output'),greeting=find('.ny-greeting'),pop=find('.ny-pop');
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
  let finish=0,fragments=null;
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
    prepareWandFragments(index);
    wand.innerHTML=wandArt(index);
    wand.setAttribute('aria-label',wandNames[index]+'礼花棒');
  }
  function render(){
    const summoning=phase==='idle';
    const showing=phase==='intro'||phase==='appearing'||phase==='ready'||phase==='launching'||phase==='final';
    sky.disabled=!summoning||blocked();
    wand.hidden=!showing;
    wand.disabled=phase!=='ready'||blocked();
    wand.setAttribute('aria-hidden',String(phase==='intro'||phase==='final'));
    progress.value=(phase==='appearing'||phase==='ready'?count+1:count)+'/10';
    primary.hidden=phase!=='intro'&&phase!=='final';
    primary.textContent=phase==='final'?'再玩一次':'开始';
    greeting.hidden=phase!=='final';
    record.hidden=phase!=='final'||!record.textContent;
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
    fragments=burstWand(round,wand.querySelector('svg'),canvas,width,height);
    phaseTo('burst');
    pop.hidden=false;
    const finaleRound=count===wandNames.length;
    const groupCount=finaleRound?clusters.length:9;
    const mobileBudget=(navigator.hardwareConcurrency||4)<=4?12:16;
    const {x,y}=fragments.origin;
    particles=firework(x,y,finaleRound?181:155,0,round,0,motion.matches?12:31);
    for(const [i,[cx,cy,r]] of clusters.slice(0,groupCount).entries()){
      const delay=.18+i*(finaleRound?.135:.087+(round%3)*.014);
      particles.push(...firework(cx+(round%4-1.5)*8,cy+Math.sin(i+round)*12,r,i+1,round,
        delay,motion.matches?7:mobileBudget));
    }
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
    if(phase==='launching'&&elapsed>=.18){
      const cue=effects.burst;
      if(!audioAllowed()||cue.paused||cue.currentTime>=.17||elapsed>=.38)burst();
    }
    if(phase==='burst'){
      clear();
      pop.hidden=elapsed>1;
      for(const p of particles)paintParticle(ctx,p,elapsed-p.delay,motion.matches);
      paintFragments(ctx,fragments,elapsed,motion.matches);
      if(elapsed>=finish){
        clear();particles=[];fragments=null;pop.hidden=true;
        if(count===wandNames.length)finale();
        else{phaseTo('idle');render();
          if(!root.contains(document.activeElement)||document.activeElement===wand)sky.focus({preventScroll:true});
        }
      }
    }
    if(phase==='final'){
      clear();
      for(const p of particles)paintParticle(ctx,p,Math.min(1,(elapsed-p.delay)*1.8),elapsed-p.delay>.75||motion.matches);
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
