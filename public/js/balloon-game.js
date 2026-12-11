import {make} from './media.js';
import {drawScene,preloadBalloonArt} from './balloon-art.js';
import {BALLOON_COUNT,BURST_DURATION,INFLATE_DURATION,SHRINK_DURATION,clamp,containsBalloon,createBalloons,floating,inflated,shrinking} from './balloon-model.js';
import {musicEnabled,musicPlaying,playLoopSound,playSound,preloadBalloonAudio,setBalloonAudio,stopLoopSound,volumeLevel,wakeAudio} from './feedback.js';

function button(label,activate,cls='balloon-action'){
  const b=make('button',cls,label);b.type='button';b.addEventListener('click',activate);return b;
}
function picture(path){
  const img=make('img');img.src=path;img.alt='';img.draggable=false;return img;
}
export function balloonGame(root,{back,complete}){
  root.className='balloon-game';
  preloadBalloonArt();preloadBalloonAudio();
  const board=make('canvas','balloon-board');
  board.tabIndex=0;
  board.setAttribute('aria-label','气球游戏区。长按气球。键盘可用方向键选气球，按住空格充气。');
  const ctx=board.getContext('2d');
  const hud=make('header','balloon-hud');
  const pill=make('div','balloon-tally');
  const count=make('output','','0/10');count.setAttribute('aria-label','爆破计数');
  pill.append(picture('/assets/balloon/b5.svg'),count);
  const title=make('h2','balloon-title','气球爆爆乐');
  const settings=make('div','balloon-controls');
  const speaker=button('',toggleSound,'balloon-icon');
  speaker.append(picture('/assets/jump/speaker.svg'));
  const pause=button('',()=>setPaused(true),'balloon-icon balloon-pause');
  pause.setAttribute('aria-label','暂停');settings.append(speaker,pause);
  hud.append(pill,title,settings);
  const bottom=make('div','balloon-bottom');
  const hint=make('p','','长按气球让它变大');
  const start=button('开始',begin);
  const exit=button('返回地图',back,'balloon-back');
  bottom.append(hint,start,exit);
  const guideText=make('p','balloon-guide','长按');guideText.hidden=true;
  const progress=make('div','balloon-progress');progress.hidden=true;
  progress.role='progressbar';progress.setAttribute('aria-label','充气进度');
  progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','5');
  progress.innerHTML='<svg viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="34" r="28"/><circle cx="34" cy="34" r="28" pathLength="1"/></svg>';
  const meter=progress.querySelector('circle:last-child'),label=make('b');
  progress.append(label);
  const celebration=make('h2','balloon-celebration','完成啦');celebration.hidden=true;
  const status=make('p','balloon-status');status.hidden=true;status.role='status';
  const retry=button('重试打卡',save,'balloon-back balloon-retry');retry.hidden=true;
  const audioHint=button('轻触开启声音',()=>{
    wakeAudio(true);inflateSound();checkAudio();
  },'balloon-back balloon-audio');audioHint.hidden=true;
  const overlay=make('div','balloon-overlay');overlay.hidden=true;
  const dialog=make('section','balloon-dialog');
  dialog.role='dialog';dialog.setAttribute('aria-label','暂停');dialog.setAttribute('aria-modal','true');
  const resume=button('继续',()=>setPaused(false));
  dialog.append(make('h2','','暂停'),resume,button('重来',begin),button('返回地图',back,'balloon-back'));
  overlay.append(dialog);
  root.append(board,hud,progress,guideText,celebration,bottom,status,retry,audioHint,overlay);

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let w=390,h=844,balloons=createBalloons(),view='ready',time=0,last=performance.now(),frame=0;
  let active=null,press=null,bursts=[],shapeMap=new Map(),winAt=null,nextAt=null,celebrated=false;
  let paused=false,showGuide=false,keyboard=null,entered=0,pops=0,flash=null;
  let muted=false,saved=false,saving=false,eligible=false,destroyed=false,audioTimer,statusTimer;
  try{muted=localStorage.getItem('spring:balloon:mute')==='on';}catch{}
  function sfx(name){playSound('balloon/'+name);}
  function inflateSound(){
    if(active&&press&&!muted&&!paused&&!document.hidden){
      playLoopSound('balloon/inflate',{offset:active.held/1000});
    }else stopLoopSound();
  }
  function refreshAudio(){
    speaker.setAttribute('aria-label',muted?'开启声音':'关闭声音');
    speaker.setAttribute('aria-pressed',String(!muted));
    speaker.classList.toggle('muted',muted);
    setBalloonAudio(muted,paused||(winAt!==null&&time-winAt<2650));
  }
  function checkAudio(){
    clearTimeout(audioTimer);audioHint.hidden=true;
    if(!muted&&musicEnabled()&&volumeLevel('music')>0){
      audioTimer=setTimeout(()=>{
        if(!paused&&view==='play'&&!muted&&!musicPlaying())audioHint.hidden=false;
      },1650);
    }
  }
  function audioChanged(){if(musicPlaying())audioHint.hidden=true;}
  function toggleSound(){
    muted=!muted;
    try{localStorage.setItem('spring:balloon:mute',muted?'on':'off');}catch{}
    refreshAudio();
    if(!muted){wakeAudio(true);sfx('button');}
    inflateSound();checkAudio();
  }

  function resize(){
    const width=root.clientWidth,height=root.clientHeight;
    if(!width||!height)return;
    const sx=width/w,sy=height/h;
    const remap=shape=>({...shape,x:shape.x*sx,y:shape.y*sy,w:shape.w*sx,h:shape.h*sy});
    if(active)active.from=remap(active.from);
    if(flash)flash.shape=remap(flash.shape);
    for(const b of balloons)if(b.shrink)b.shrink.from=remap(b.shrink.from);
    bursts=bursts.map(b=>({...b,x:b.x*sx,y:b.y*sy}));
    w=width;h=height;
    const dpr=Math.min(devicePixelRatio||1,2);
    board.width=Math.round(w*dpr);board.height=Math.round(h*dpr);
    ctx.setTransform(board.width/w,0,0,board.height/h,0,0);
    render();
  }
  function clearPress(){
    const prior=press;press=null;
    if(typeof prior==='number'&&board.hasPointerCapture(prior))board.releasePointerCapture(prior);
  }
  function setPaused(value){
    if(view==='win'||paused===value)return;
    const now=performance.now();advance(now);
    if(view==='win')return;
    paused=value;
    if(value)clearPress();
    last=now;
    overlay.hidden=!value;
    for(const element of [board,hud,bottom,retry,audioHint])element.inert=value;
    refreshAudio();inflateSound();
    if(value){audioHint.hidden=true;resume.focus({preventScroll:true});}
    else{
      wakeAudio(true);sfx('button');checkAudio();
      (view==='play'?board:start).focus({preventScroll:true});render();
    }
  }
  function begin(){
    clearPress();stopLoopSound();wakeAudio(true);sfx('button');
    paused=false;overlay.hidden=true;view='play';root.dataset.view=view;
    for(const element of [board,hud,bottom,retry,audioHint])element.inert=false;
    balloons=createBalloons();bursts=[];shapeMap.clear();active=null;flash=null;
    winAt=null;nextAt=null;celebrated=false;
    showGuide=true;keyboard=null;entered=0;pops=0;time=0;last=performance.now();
    count.textContent='0/10';bottom.hidden=true;celebration.hidden=true;
    pause.disabled=false;progress.hidden=true;
    refreshAudio();checkAudio();render();board.focus({preventScroll:true});
  }
  function baseShape(b){
    const to=floating(b,time,w,h,{ready:view==='ready',reduced:reduced.matches});
    return b.shrink?shrinking(b.shrink.from,to,time-b.shrink.at):to;
  }
  function select(b,key){
    if(view!=='play'||paused||press||!b||b.popped)return false;
    if(active&&active.balloon!==b)return false;
    if(!active)active={balloon:b,from:baseShape(b),held:0};
    b.shrink=null;press=key;showGuide=false;nextAt=null;
    wakeAudio(true);sfx('touch');inflateSound();return true;
  }
  function release(key){
    if(press!==key)return;
    if(!paused&&!document.hidden)advance(performance.now());
    press=null;stopLoopSound();
    if(!active||paused)return;
    active.balloon.shrink={from:inflated(active.from,active.held,w,h,reduced.matches),at:time};
    active=null;flash=null;sfx('release');render();
  }
  function pointer(e){
    if(e.button!==0||!e.isPrimary||paused||view!=='play'||press)return;
    advance(performance.now());
    const {left,top}=board.getBoundingClientRect();
    const x=e.clientX-left,y=e.clientY-top;
    const candidate=active
      ?containsBalloon(inflated(active.from,active.held,w,h,reduced.matches),x,y)&&active.balloon
      :[...balloons].reverse().find(b=>!b.popped&&shapeMap.get(b.id)?.opacity>.15&&containsBalloon(shapeMap.get(b.id),x,y));
    if(select(candidate,e.pointerId)){e.preventDefault();board.setPointerCapture(e.pointerId);}
  }
  board.addEventListener('pointerdown',pointer);
  board.addEventListener('pointerup',e=>release(e.pointerId));
  for(const event of ['pointercancel','lostpointercapture'])board.addEventListener(event,e=>release(e.pointerId));
  board.addEventListener('keydown',e=>{
    if(view!=='play'||paused)return;
    if(e.code==='Escape'){setPaused(true);return;}
    const targets=balloons.filter(b=>!b.popped&&time>=b.entry+200);
    if(e.code.startsWith('Arrow')&&targets.length&&!press){
      e.preventDefault();
      const d=e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1;
      const index=targets.indexOf(keyboard);
      keyboard=targets[index<0?0:(index+d+targets.length)%targets.length];
      render();return;
    }
    if(e.code==='Space'||e.code==='Enter'){
      e.preventDefault();if(e.repeat)return;
      advance(performance.now());
      select(active?.balloon||targets.find(b=>b===keyboard)||targets[0],e.code);
    }
  });
  function keyUp(e){release(e.code);}
  function blur(){
    if(view==='play'&&press)setPaused(true);
  }
  function visibility(){if(document.hidden&&view==='play')setPaused(true);}
  function context(e){e.preventDefault();}
  window.addEventListener('keyup',keyUp);
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',visibility);
  document.addEventListener('spring-audiochange',audioChanged);
  root.addEventListener('contextmenu',context);
  dialog.addEventListener('keydown',e=>{
    if(e.code==='Escape'){setPaused(false);return;}
    if(e.key!=='Tab')return;
    const buttons=[...dialog.querySelectorAll('button')];
    if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus();}
    else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus();}
  });

  async function save(){
    if(!eligible||saved||saving)return;
    saving=true;retry.hidden=true;
    try{
      await complete(BALLOON_COUNT);
      if(destroyed)return;
      saved=true;status.textContent='今日已打卡';status.hidden=false;
      statusTimer=setTimeout(()=>{status.hidden=true;},2450);
    }catch(error){
      if(destroyed)return;
      status.textContent=error.message;status.hidden=false;retry.hidden=false;
    }finally{saving=false;}
  }
  function pop(){
    const b=active.balloon;
    const shape=inflated(active.from,INFLATE_DURATION,w,h,reduced.matches);
    b.popped=true;bursts.push({at:time,id:b.id,x:shape.x,y:shape.y});
    flash={shape,at:time};active=null;keyboard=null;stopLoopSound();sfx('pop');
    pops++;count.textContent=pops+'/'+BALLOON_COUNT;
    if(!reduced.matches)pill.animate([{scale:1},{scale:1.13},{scale:1}],{duration:265});
    nextAt=time;
    if(pops===BALLOON_COUNT){
      view='win';root.dataset.view=view;winAt=time;eligible=true;showGuide=false;
      celebration.hidden=false;bottom.hidden=false;start.textContent='再玩一次';pause.disabled=true;
      audioHint.hidden=true;refreshAudio();void save();
    }
  }
  function advance(now){
    const dt=Math.max(0,now-last);last=now;
    if(paused||document.hidden)return;
    time+=dt;
    if(view==='play'){
      const spawned=balloons.filter(b=>time>=b.entry).length;
      if(spawned>entered){entered=spawned;sfx('arrive');}
      if(active&&press){
        active.held+=dt;
        if(active.held>=INFLATE_DURATION)pop();
      }
      for(const b of balloons)if(b.shrink&&time-b.shrink.at>=SHRINK_DURATION)b.shrink=null;
    }
    if(winAt!==null&&!celebrated&&time-winAt>=330){celebrated=true;sfx('win');}
    if(winAt!==null&&time-dt-winAt<2650&&time-winAt>=2650)refreshAudio();
    bursts=bursts.filter(b=>time-b.at<BURST_DURATION);
    if(flash&&time-flash.at>150)flash=null;
  }
  function render(){
    const shapes=balloons.filter(b=>!b.popped).map(b=>({id:b.id,shape:baseShape(b)}));
    shapeMap=new Map(shapes.map(b=>[b.id,b.shape]));
    const featured=active&&{
      id:active.balloon.id,shape:inflated(active.from,active.held,w,h,reduced.matches),
      value:clamp(active.held/INFLATE_DURATION,0,1)
    };
    const guide=showGuide&&shapeMap.get(4)?.opacity>.7?shapeMap.get(4):null;
    guideText.hidden=!guide;
    const next=keyboard?shapeMap.get(keyboard.id):nextAt!==null&&time-nextAt<920
      ?shapes.find(b=>b.shape.opacity>.8)?.shape:null;
    drawScene(ctx,{w,h,time,shapes,active:featured,guide,next,bursts,winAt,reduced:reduced.matches});
    const chip=featured||flash&&{shape:flash.shape,value:1};
    progress.hidden=!chip;
    if(chip){
      const {shape,value}=chip;
      progress.style.left=clamp(shape.x+shape.w*.44,36,w-41)+'px';
      progress.style.top=clamp(shape.y-shape.h*.37,100,h-42)+'px';
      meter.style.strokeDashoffset=String(1-value);
      const seconds=Math.ceil(value*5);
      if(progress.getAttribute('aria-valuenow')!==String(seconds))progress.setAttribute('aria-valuenow',seconds);
      const text=flash?'5s':seconds+'/5';
      if(label.textContent!==text)label.textContent=text;
    }
  }
  function tick(now){
    if(!paused&&!document.hidden){advance(now);render();}
    frame=requestAnimationFrame(tick);
  }
  const observer=new ResizeObserver(resize);observer.observe(root);
  root.dataset.view=view;resize();refreshAudio();frame=requestAnimationFrame(tick);
  return {destroy(){
    destroyed=true;clearPress();cancelAnimationFrame(frame);observer.disconnect();
    clearTimeout(audioTimer);clearTimeout(statusTimer);stopLoopSound(true);setBalloonAudio(false);
    window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',blur);
    document.removeEventListener('visibilitychange',visibility);
    document.removeEventListener('spring-audiochange',audioChanged);
  }};
}
