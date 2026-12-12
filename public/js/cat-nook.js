import {setExternalMusic,musicEnabled,volumeLevel} from './feedback.js';
import {make} from './media.js';

const base='/assets/cat-nook/';
const actions={
  pet:{label:'摸摸',pose:'pet',prop:'hand',bubble:'purr',duration:1800},
  treat:{label:'猫条',pose:'lick',prop:'treat',bubble:'tasty',duration:2400},
  food:{label:'猫粮',pose:'eat',prop:'food',bubble:'satisfied',duration:2600},
  water:{label:'清水',pose:'drink',prop:'water',bubble:'satisfied',duration:2400},
  wand:{label:'逗猫棒',pose:'pounce',prop:'wand',duration:690}
};
const index=Object.keys(actions);
const assetNames=['room','bed-rim','guide','guide-hand','sit','meow','music','music-off','pause',
  'hand','treat','food','water','wand','feathers','purr','tasty','satisfied',
  'pet','lick','eat','drink','pounce','heart','star',...index.flatMap(name=>[name+'-button',name+'-selected',name+'-disabled'])];
let readiness;

export function prepareCatNook(){
  readiness??=Promise.all(assetNames.map(name=>{
    const image=new Image();
    image.src=base+name+'.webp';
    return image.decode();
  })).catch(error=>{readiness=undefined;throw error;});
  return readiness;
}

export function catNook(root,{back,complete}){
  setExternalMusic(true);
  root.className='cat-nook';
  const board=make('div','cat-nook-board');
  root.append(board);
  const image=(name,cls)=>{
    const node=new Image();
    node.alt='';node.draggable=false;node.src=base+name+'.webp';node.className=cls;
    return node;
  };
  const control=(name,label,cls)=>{
    const node=make('button',cls);node.type='button';node.setAttribute('aria-label',label);
    if(name)node.append(image(name,'cat-nook-icon'));
    return node;
  };
  const bed=control(null,'点一点猫窝','cat-nook-bed-hit');
  const pose=image('sit','cat-nook-pose');
  const bubble=image('guide','cat-nook-bubble guide');
  const guideHand=image('guide-hand','cat-nook-guide-hand');
  const prop=image('hand','cat-nook-prop');
  const wandRig=make('div','cat-nook-wand-rig');
  const feather=image('feathers','cat-nook-feathers');
  wandRig.append(image('wand','cat-nook-wand-shaft'),feather);
  const companionBowl=image('water','cat-nook-companion-bowl');
  const status=make('span','cat-nook-status');
  status.setAttribute('aria-live','polite');
  const music=control('music','关闭声音','cat-nook-music');
  const pause=control('pause','暂停','cat-nook-pause');
  const tools=make('div','cat-nook-tools');
  const toolButtons=index.map((name,i)=>{
    const item=control(name+'-disabled',actions[name].label,'cat-nook-tool');
    item.style.setProperty('--tool',i);item.disabled=true;
    item.addEventListener('click',()=>select(name));
    tools.append(item);
    return item;
  });
  const modal=make('div','cat-nook-modal');
  modal.hidden=true;
  const resume=control(null,'继续互动','cat-nook-modal-button');resume.textContent='继续互动';
  const exit=control(null,'返回日历','cat-nook-modal-button');exit.textContent='返回日历';
  modal.append(resume,exit);
  board.append(image('room','cat-nook-room'),bed,pose,prop,wandRig,
    image('bed-rim','cat-nook-rim'),companionBowl,bubble,guideHand,tools,music,pause,status,modal);
  pose.hidden=prop.hidden=wandRig.hidden=companionBowl.hidden=true;

  let taps=0,mode='',motion=null,bubbleUntil=0,nextPounce=0,elapsed=0,previous=performance.now(),raf;
  let paused=false,drag=null,recorded=false,recording=false,destroyed=false,sound=true,nextIdle=9000;
  let bg,track,lastBell=-Infinity,bellPoint;
  const lapInterval=400;
  try{sound=localStorage.getItem('spring:cat-nook:audio')!=='off';}catch{}
  const signals={meow:'喵～',purr:'咕噜咕噜～',tasty:'好香呀～',satisfied:'满足～'};
  const assets=new Map();
  function sample(name,volume){
    if(!assets.has(name)){
      const audio=new Audio(base+name+'.mp3');audio.volume=volume;
      assets.set(name,audio);
    }
    return assets.get(name);
  }
  function audio(name,{loop=false,volume=.75}={}){
    if(!sound||paused||destroyed||volumeLevel('effects')===0)return;
    const player=sample(name,volume);
    player.volume=volume*volumeLevel('effects');
    if(loop){track?.pause();track=player;player.loop=true;}
    else player.currentTime=0;
    player.play().catch(()=>{});
  }
  function syncSound(){
    if(sound&&!paused&&!destroyed){
      if(musicEnabled()&&volumeLevel('music')>0){
        bg??=sample('music-loop',.24);bg.volume=.24*volumeLevel('music');bg.loop=true;bg.play().catch(()=>{});
      }
      if(motion?.sound&&!track)audio(motion.sound,{loop:true});
    }else{
      for(const player of assets.values())player.pause();
      track=null;
    }
    music.firstChild.src=base+(sound?'music':'music-off')+'.webp';
    music.setAttribute('aria-label',sound?'关闭声音':'开启声音');
    music.setAttribute('aria-pressed',String(!sound));
  }
  function tip(name,duration=1750){
    bubble.classList.toggle('guide',name==='guide');
    bubble.src=base+name+'.webp';bubble.hidden=false;
    status.textContent=signals[name]||'';
    bubbleUntil=elapsed+duration;
  }
  function react(name){
    audio('meow-'+(1+Math.floor(Math.random()*3)));
    tip(name);
  }
  let particle;
  function clearFeedback(){
    bubble.hidden=true;bubbleUntil=0;status.textContent='';
    if(particle){
      for(const animation of particle.getAnimations())animation.cancel();
      particle.remove();particle=undefined;
    }
  }
  function feedback(name,x,y){
    if(particle){
      for(const animation of particle.getAnimations())animation.cancel();
      particle.remove();
    }
    const part=particle=image(name,'cat-nook-particle');
    part.style.left=x+'%';part.style.top=y+'%';
    board.append(part);
    const animation=part.animate([{opacity:0,translate:'0 12px'},{opacity:1,offset:.25},{opacity:0,translate:'0 -35px'}],800);
    animation.onfinish=()=>{part.remove();if(particle===part)particle=undefined;};
  }
  function saveExperience(){
    if(recorded||recording||destroyed)return;
    recording=true;
    Promise.resolve().then(()=>complete()).then(()=>{recorded=true;}).catch(()=>{}).finally(()=>{recording=false;});
  }
  function settle(){
    track?.pause();track=null;
    assets.get('drinking')?.pause();
    assets.get('bell')?.pause();
    if(motion){
      motion.animation?.cancel();motion=null;
      pose.src=base+'sit.webp';pose.dataset.pose='sit';
      prop.style.removeProperty('--depletion');
    }
  }
  function highlight(){
    toolButtons.forEach((node,i)=>{
      const name=index[i];
      const variant=taps<2?'-disabled':mode===name?'-selected':'-button';
      node.firstChild.src=base+name+variant+'.webp';
      node.disabled=taps<2;node.setAttribute('aria-pressed',String(mode===name));
    });
  }
  function select(name){
    if(paused||taps<2)return;
    if(mode===name&&!motion&&['treat','food','water'].includes(name)&&!prop.hidden){
      perform(name);return;
    }
    settle();clearFeedback();syncSound();audio('button');
    mode=name;highlight();
    const action=actions[name];
    prop.hidden=name==='wand';
    if(!prop.hidden)prop.src=base+action.prop+'.webp';
    prop.dataset.kind=name;
    prop.style.removeProperty('left');prop.style.removeProperty('top');prop.style.removeProperty('rotate');
    wandRig.hidden=name!=='wand';
    wandRig.style.removeProperty('left');wandRig.style.removeProperty('top');wandRig.style.removeProperty('rotate');
    feather.style.removeProperty('rotate');
    companionBowl.hidden=name!=='food';
    if(name==='pet')perform('pet');
    if(name==='treat')audio('wrapper');
    if(name==='food')audio('kibble');
  }
  function perform(name,x=50,y=60){
    if(motion||paused)return;
    const action=actions[name];
    const sounds={pet:'purring',treat:'licking',food:'chewing'};
    const dx=Math.max(-76,Math.min(76,(x-50)*3));
    pose.src=base+action.pose+'.webp';pose.dataset.pose=action.pose;
    if(action.bubble)tip(action.bubble);
    const animation=matchMedia('(prefers-reduced-motion: reduce)').matches?null:pose.animate(name==='wand'
      ?[{translate:'0 0'},{translate:`${dx}px -39px`,offset:.44},{translate:'0 0'}]
      :[{scale:'1'},{scale:'1.025 .982'},{scale:'1'}],
      {duration:name==='wand'?action.duration:name==='water'?lapInterval:490,iterations:name==='wand'?1:Infinity,easing:'ease-in-out'});
    motion={name,start:elapsed,end:elapsed+action.duration,animation,sound:sounds[name],nextLap:elapsed};
    if(motion.sound)audio(motion.sound,{loop:true});
    else if(name==='wand')audio('jump');
    else if(name==='water'){
      audio('drinking',{volume:.56});
      motion.nextLap+=lapInterval;
    }
    feedback(name==='wand'?'star':'heart',x,y);
  }
  const point=event=>{
    const rect=board.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*100/rect.width,y:(event.clientY-rect.top)*100/rect.height};
  };
  function follow(event){
    if(paused||!drag||drag.id!==event.pointerId)return;
    const {x,y}=point(event);
    const nx=Math.max(5,Math.min(95,x)),ny=Math.max(18,Math.min(85,y));
    const tilt=Math.max(-18,Math.min(18,(nx-drag.x)*3));
    const moving=Math.hypot(nx-drag.x,ny-drag.y)>1.5;
    if(mode==='wand'){
      wandRig.style.left=nx+'%';wandRig.style.top=ny+'%';wandRig.style.rotate=tilt+'deg';
      feather.style.rotate=(-tilt*1.5)+'deg';
      const width=board.clientWidth,height=board.clientHeight;
      const step=Math.hypot((nx-drag.x)*width/100,(ny-drag.y)*height/100);
      const excursion=Math.hypot((nx-bellPoint.x)*width/100,(ny-bellPoint.y)*height/100);
      if(step>=4&&excursion>=19&&elapsed-lastBell>=510){
        lastBell=elapsed;bellPoint={x:nx,y:ny};audio('bell',{volume:.32});
      }
      if(moving&&elapsed>=nextPounce&&Math.hypot(nx-49,(ny-53)*1.35)<24){
        nextPounce=elapsed+1100;perform('wand',nx,ny);
      }
    }else if(mode==='treat'){
      prop.style.left=(nx-19)+'%';prop.style.top=(ny+7)+'%';
      if(Math.hypot(nx-49,(ny-58)*1.3)<11)perform(mode,nx,ny);
    }else if(mode==='pet'){
      prop.style.left=(nx+15)+'%';prop.style.top=(ny-4)+'%';
      if(Math.hypot(nx-49,(ny-56)*1.3)<15){prop.hidden=false;perform(mode,nx,ny);}
    }else if(!motion){
      prop.style.left=nx+'%';prop.style.top=Math.max(65,ny)+'%';
      if(Math.hypot(nx-49,(ny-66)*1.3)<17){
        prop.style.removeProperty('left');prop.style.removeProperty('top');
        perform(mode,nx,ny);
      }
    }
    drag.x=nx;drag.y=ny;
  }
  board.addEventListener('pointerdown',event=>{
    if(paused||!mode||event.target.closest('button')||drag)return;
    syncSound();drag={id:event.pointerId,...point(event)};
    if(mode==='wand')bellPoint={x:drag.x,y:drag.y};
    board.setPointerCapture(event.pointerId);
    const center=mode==='food'?45:65;
    if((mode==='food'||mode==='water')&&Math.hypot(drag.x-center,(drag.y-67)*1.3)<12)perform(mode);
    follow(event);
  });
  board.addEventListener('pointermove',follow);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    board.addEventListener(type,event=>{if(drag?.id===event.pointerId)drag=null;});
  }
  bed.addEventListener('click',()=>{
    if(paused||taps>=2)return;
    syncSound();taps++;
    audio('meow-'+taps);
    bubble.animate([{translate:'0 0'},{translate:'0 -7px'},{translate:'0 0'}],290);
    if(taps<2)return;
    bed.hidden=true;guideHand.hidden=true;pose.hidden=false;highlight();tip('meow');audio('appear');
    pose.animate([{translate:'0 32px',opacity:0},{translate:'0 -8px',opacity:1,offset:.7},{translate:'0 0',opacity:1}],760);
  });
  music.addEventListener('click',()=>{
    sound=!sound;
    try{localStorage.setItem('spring:cat-nook:audio',sound?'on':'off');}catch{}
    syncSound();
  });
  function setPaused(value){
    paused=value;modal.hidden=!value;
    if(value&&drag){
      if(board.hasPointerCapture(drag.id))board.releasePointerCapture(drag.id);
      drag=null;
    }
    for(const animation of board.getAnimations({subtree:true}))value?animation.pause():animation.play();
    syncSound();
    if(value)resume.focus();
    else pause.focus();
  }
  const visibility=()=>{if(document.hidden&&!paused)setPaused(true);};
  document.addEventListener('visibilitychange',visibility);
  pause.addEventListener('click',()=>setPaused(true));
  resume.addEventListener('click',()=>setPaused(false));
  exit.addEventListener('click',back);
  function frame(now){
    if(!paused){
      elapsed+=Math.min(48,now-previous);
      if(motion){
        const progress=Math.min(1,(elapsed-motion.start)/(motion.end-motion.start));
        prop.style.setProperty('--depletion',progress.toFixed(3));
        if(motion.name==='water'&&elapsed>=motion.nextLap&&motion.end-elapsed>130){
          audio('drinking',{volume:.56});
          motion.nextLap+=lapInterval;
        }
        if(progress===1){
          const finished=motion.name;
          settle();saveExperience();
          if(finished==='wand')audio('land');
          else{
            react(actions[finished].bubble);
            prop.hidden=true;companionBowl.hidden=true;
          }
        }
      }
      if(bubbleUntil&&elapsed>bubbleUntil){bubble.hidden=true;bubbleUntil=0;}
      if(taps===2&&!motion&&elapsed>nextIdle){
        nextIdle=elapsed+13000+Math.random()*11000;
        audio('meow-'+(1+Math.floor(Math.random()*3)),{volume:.4});
      }
    }
    previous=now;raf=requestAnimationFrame(frame);
  }
  syncSound();
  raf=requestAnimationFrame(frame);
  return {destroy(){
    destroyed=true;cancelAnimationFrame(raf);syncSound();setExternalMusic(false);
    document.removeEventListener('visibilitychange',visibility);
  }};
}
