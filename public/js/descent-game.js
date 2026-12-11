import {make} from './media.js';
import {actorY,clamp,createDescent,descentSpeed,DESCENT_TARGET,stepDescent,WIDTH} from './descent-model.js';
import {drawDescent,preloadDescentArt} from './descent-art.js';
import {musicEnabled,musicPlaying,volumeLevel,playSound,playLoopSound,preloadDescentAudio,setDescentAudio,setDescentWind,stopLoopSound,wakeAudio} from './feedback.js';

const base='/assets/descent/';
const movement={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};
function picture(src){
  const img=make('img');img.src=src;img.alt='';img.draggable=false;return img;
}
function heading(vocabulary){
  const node=make('h2','descent-heading');
  node.setAttribute('aria-label',vocabulary.join(''));
  for(const text of vocabulary)node.append(make('span','',text));
  return node;
}
function control(text,activate,cls='descent-action'){
  const btn=make('button',cls,text);btn.type='button';btn.addEventListener('click',activate);return btn;
}
export function descentGame(root,{back,complete}){
  root.className='descent-game';
  preloadDescentArt();preloadDescentAudio();
  const board=make('canvas','descent-board');
  board.tabIndex=0;board.setAttribute('aria-label','降落小冒险，左右滑动或按方向键移动');
  const ctx=board.getContext('2d');
  const hud=make('header','descent-hud');
  const lives=make('div','descent-lives');
  const hearts=Array.from({length:5},()=>picture(base+'heart.svg'));
  lives.append(...hearts);
  const gauge=make('div','descent-gauge');
  gauge.role='progressbar';gauge.setAttribute('aria-label','降落值');
  gauge.setAttribute('aria-valuemin','0');gauge.setAttribute('aria-valuemax','100');
  const meter=make('i');gauge.append(meter,picture(base+'chute.svg'));
  const score=make('output','descent-score','0');score.setAttribute('aria-label','降落得分');
  const speaker=control('',toggleSound,'descent-icon');
  speaker.append(picture('/assets/jump/speaker.svg'));
  const pause=control('',()=>setPaused(true),'descent-icon descent-pause');
  pause.setAttribute('aria-label','暂停');
  const controls=make('div','descent-controls');controls.append(speaker,pause);
  hud.append(lives,gauge,score,controls);
  const title=heading(['降落','小','冒险']);
  const ending=heading(['游戏','结束']);ending.hidden=true;ending.classList.add('descent-end');
  const finalScore=make('p','descent-final');finalScore.hidden=true;
  const total=make('b','',0);finalScore.append('最终得分',total);
  const begin=control('开始',start);
  const exit=control('返回地图',back,'descent-back');
  const caption=make('p','descent-caption','再试一次');caption.hidden=true;
  const guide=make('p','descent-guide','左右滑');guide.hidden=true;
  const arrows=make('div','descent-arrows');arrows.hidden=true;arrows.setAttribute('aria-hidden','true');
  arrows.innerHTML='<svg viewBox="0 0 60 45"><path d="M53 22H8m18-15L8 22l18 15"/></svg><svg viewBox="0 0 60 45"><path d="M7 22h45M34 7l18 15-18 15"/></svg>';
  const bubble=make('p','descent-bubble');bubble.hidden=true;
  const shield=make('output','descent-shield');shield.hidden=true;shield.setAttribute('aria-label','防护剩余时间');
  const audioHint=control('轻触开启声音',()=>{
    if(muted)toggleSound();
    else{wakeAudio(true);wind();checkAudio();}
  },'descent-audio-hint');
  audioHint.hidden=true;
  const status=make('p','descent-status');status.setAttribute('role','status');status.hidden=true;
  const retry=control('重试打卡',()=>save(),'descent-retry');retry.hidden=true;
  const overlay=make('div','descent-overlay');overlay.hidden=true;
  const dialog=make('section','descent-dialog');
  dialog.role='dialog';dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label','暂停');
  const resume=control('继续',()=>setPaused(false));
  dialog.append(make('h2','','暂停'),resume,control('重来',start),control('返回地图',back,'descent-back'));
  overlay.append(dialog);
  const scenery=make('div','descent-scenery');scenery.setAttribute('aria-hidden','true');
  root.append(board,scenery,hud,title,ending,finalScore,begin,exit,caption,guide,arrows,bubble,shield,status,retry,audioHint,overlay);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let m=createDescent(844),view='ready',ratio=1,frame=0,last=0,debt=0,idle=0,paused=false,destroyed=false;
  let muted=false,motion,notice,checked=false,saving=false,earned=0,musicTimer,statusTimer,audioTimer,nextWind=0;
  let keys=new Set();
  const visuals={hurt:0,fx:[],guide:false};
  try{muted=localStorage.getItem('spring:descent:mute')==='on';}catch{}
  const sound=name=>playSound('descent/'+name);
  function wind(){
    if(!muted&&!paused&&view==='play'&&!document.hidden){
      playLoopSound('descent/wind');
      setDescentWind(descentSpeed(m));
    }else stopLoopSound();
  }
  function refreshAudio(){
    speaker.setAttribute('aria-label',muted?'开启声音':'关闭声音');
    speaker.setAttribute('aria-pressed',String(!muted));speaker.classList.toggle('muted',muted);
    setDescentAudio(muted,paused||view==='over');
  }
  function checkAudio(){
    clearTimeout(audioTimer);audioHint.hidden=true;
    if(!muted&&musicEnabled()&&volumeLevel('music')>0){
      audioTimer=setTimeout(()=>{
        if(!paused&&!muted&&view==='play'&&!musicPlaying())audioHint.hidden=false;
      },1750);
    }
  }
  function playingAudio(){if(musicPlaying())audioHint.hidden=true;}
  function toggleSound(){
    muted=!muted;
    try{localStorage.setItem('spring:descent:mute',muted?'on':'off');}catch{}
    refreshAudio();
    if(!muted){wakeAudio(true);sound('button');}
    wind();checkAudio();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=root;
    if(!w||!h)return;
    clearInput();
    ratio=WIDTH/w;m.height=h*ratio;
    const dpr=Math.min(devicePixelRatio||1,2);
    board.width=Math.round(w*dpr);board.height=Math.round(h*dpr);
    ctx.setTransform(dpr/ratio,0,0,dpr/ratio,0,0);
  }
  function clearInput(){motion=null;keys.clear();}
  function setPaused(value){
    if(view==='over')return;
    clearInput();paused=value;last=0;debt=0;overlay.hidden=!value;
    for(const element of [board,hud,begin,exit,retry])element.inert=value;
    refreshAudio();
    if(!value){wakeAudio(true);sound('button');(view==='play'?board:begin).focus({preventScroll:true});checkAudio();}
    else{audioHint.hidden=true;resume.focus({preventScroll:true});}
    wind();
  }
  function start(){
    clearTimeout(musicTimer);clearInput();
    m=createDescent(m.height);notice=null;visuals.hurt=0;visuals.fx=[];visuals.guide=true;
    view='play';root.dataset.view=view;last=0;debt=0;nextWind=0;
    setPaused(false);
    guide.hidden=false;arrows.hidden=false;title.hidden=true;ending.hidden=true;
    finalScore.hidden=true;begin.hidden=true;exit.hidden=true;caption.hidden=true;pause.hidden=false;
    updateHud();
  }
  function finish(){
    view='over';idle=0;root.dataset.view=view;clearInput();wind();refreshAudio();audioHint.hidden=true;
    musicTimer=setTimeout(()=>setDescentAudio(muted),1650);
    ending.hidden=false;finalScore.hidden=false;total.textContent=m.score;
    caption.hidden=false;begin.textContent='重来';begin.hidden=false;exit.hidden=false;
    guide.hidden=true;arrows.hidden=true;pause.hidden=true;
    begin.focus({preventScroll:true});
  }
  function moveStart(e){
    if(view!=='play'||paused||e.button!==0||!e.isPrimary)return;
    e.preventDefault();board.setPointerCapture(e.pointerId);
    motion={id:e.pointerId,x:e.clientX,distance:0,sounded:false};
  }
  function move(e){
    if(!motion||e.pointerId!==motion.id)return;
    const delta=(e.clientX-motion.x)*ratio;
    motion.x=e.clientX;motion.distance+=Math.abs(delta);
    m.target=clamp(m.target+delta,67,323);
    if(motion.distance>10){
      dismissGuide();
      if(!motion.sounded){motion.sounded=true;sound('swoosh');}
    }
  }
  function dismissGuide(){visuals.guide=false;guide.hidden=true;arrows.hidden=true;}
  board.addEventListener('pointerdown',moveStart);board.addEventListener('pointermove',move);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(event,e=>{
    if(motion?.id===e.pointerId)motion=null;
  });
  board.addEventListener('keydown',e=>{
    if(movement[e.code]&&view==='play'&&!paused){
      e.preventDefault();keys.add(e.code);dismissGuide();if(!e.repeat)sound('swoosh');
    }
    if(e.code==='Escape')setPaused(true);
  });
  window.addEventListener('keyup',keyUp);
  function keyUp(e){keys.delete(e.code);}
  root.addEventListener('contextmenu',e=>e.preventDefault());
  dialog.addEventListener('keydown',e=>{
    if(e.code==='Escape'){setPaused(false);return;}
    if(e.key!=='Tab')return;
    const controls=[...dialog.querySelectorAll('button')];
    if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls.at(-1).focus();}
    else if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus();}
  });
  function visibility(){
    if(document.hidden&&view==='play')setPaused(true);
    last=0;
  }
  document.addEventListener('visibilitychange',visibility);
  document.addEventListener('spring-audiochange',playingAudio);
  window.addEventListener('blur',clearInput);

  async function save(){
    if(saving||checked||!earned)return;
    saving=true;retry.hidden=true;
    try{
      await complete(earned);
      if(destroyed)return;
      checked=true;status.textContent='今日已打卡';status.hidden=false;
      statusTimer=setTimeout(()=>{status.hidden=true;},2700);
    }catch(error){
      if(destroyed)return;
      status.textContent=error.message;status.hidden=false;retry.hidden=false;
    }finally{saving=false;}
  }
  function feedback(label,color,kind){
    if(label)notice={label,at:m.time};
    visuals.fx.push({x:m.x,y:actorY(m)+62,at:m.time,color,kind});
  }
  function react(events){
    for(const event of events){
      if(event!=='near'||!notice)sound(event);
      if(event==='heal')feedback('+值','#f5f8a2','heal');
      if(event==='shield')feedback('防护开启','#fff1a3');
      if(event==='block')feedback('挡住啦！','#fff4ae','block');
      if(event==='hit'){visuals.hurt=.66;feedback('哎呀','#ffd36a','hit');}
      if(event==='star'){
        feedback('+5','#ffe187');
        if(!reduced.matches)score.animate([{scale:1},{scale:1.16},{scale:1}],{duration:230});
      }
      if(event==='expire')feedback('','#fff9db','expire');
      if(event==='over')finish();
    }
    if(!earned&&m.score>=DESCENT_TARGET){earned=m.score;void save();}
  }
  function updateHud(){
    const value=String(m.hp),points=String(m.score);
    if(gauge.getAttribute('aria-valuenow')!==value){
      gauge.setAttribute('aria-valuenow',value);meter.style.scale=(m.hp/100)+' 1';
      gauge.classList.toggle('low',m.hp<=20);lives.setAttribute('aria-label',m.hp/20+' 颗爱心');
      hearts.forEach((heart,index)=>heart.src=base+(index<m.hp/20?'heart':'empty')+'.svg');
    }
    if(score.textContent!==points)score.textContent=points;
    const y=actorY(m)/m.height*100;
    shield.hidden=m.shield<=0||view!=='play';
    if(!shield.hidden){
      const seconds=Math.ceil(m.shield)+'s';if(shield.textContent!==seconds)shield.textContent=seconds;
      shield.style.left=clamp(m.x/WIDTH*100+26,18,91)+'%';
      shield.style.top=(y-19)+'%';
      shield.classList.toggle('ending',m.shield<=3);
    }
    bubble.hidden=!notice||m.time-notice.at>=.88||view!=='play';
    if(!bubble.hidden){
      if(bubble.textContent!==notice.label)bubble.textContent=notice.label;
      bubble.style.left=clamp(m.x/WIDTH*100,20,80)+'%';
      bubble.style.top=(y+19)+'%';
    }else notice=null;
  }
  function tick(now){
    const delta=last?Math.min(.075,(now-last)/1000):0;last=now;
    if(!document.hidden&&!paused){
      if(view!=='play')idle+=delta;
      if(view==='play'){
        const direction=Math.sign([...keys].reduce((sum,key)=>sum+movement[key],0));
        debt+=delta;
        while(debt>=1/120&&view==='play'){
          visuals.hurt=Math.max(0,visuals.hurt-1/120);
          react(stepDescent(m,1/120,direction));
          debt-=1/120;
        }
        if(visuals.guide&&m.time>4.4)dismissGuide();
        visuals.fx=visuals.fx.filter(effect=>m.time-effect.at<.88);
        if(view==='play'&&!muted&&m.time>=nextWind){wind();nextWind=m.time+.35;}
        updateHud();
      }
      drawDescent(ctx,m,view,idle,visuals,reduced.matches);
    }
    frame=requestAnimationFrame(tick);
  }
  const observer=new ResizeObserver(resize);observer.observe(root);
  root.dataset.view=view;
  resize();refreshAudio();updateHud();
  frame=requestAnimationFrame(tick);
  return {destroy(){
    destroyed=true;cancelAnimationFrame(frame);observer.disconnect();
    clearTimeout(musicTimer);clearTimeout(statusTimer);clearTimeout(audioTimer);stopLoopSound();setDescentAudio(false);
    document.removeEventListener('visibilitychange',visibility);
    document.removeEventListener('spring-audiochange',playingAudio);
    window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',clearInput);
  }};
}
