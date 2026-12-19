import {make} from './media.js';
import {drawJump,preloadJumpArt} from './jump-art.js';
import {newJump,startJump,stepJump,jumpWidth,jumpTuning} from './jump-physics.js';
import {playSound,preloadJumpAudio,setJumpAudio,duckJumpMusic,wakeAudio} from './feedback.js';

function title(word,accent){
  const node=make('div','jump-title');
  node.setAttribute('aria-label',word+accent);
  node.setAttribute('role','heading');node.setAttribute('aria-level','2');
  node.append(make('span','',word),make('span','',accent),make('i','jump-title-curve'));
  return node;
}
export function jumpGame(root,{back,complete}){
  root.className='jump-game';
  preloadJumpArt();preloadJumpAudio();
  const board=make('canvas','jump-board');
  board.setAttribute('aria-label','跳跳方块游戏区');
  board.tabIndex=0;
  const ctx=board.getContext('2d',{alpha:true});
  const hud=make('header','jump-hud');
  const count=make('output','jump-score','0');count.setAttribute('aria-label','叠加方块数');
  const pill=make('div','jump-readout');
  const cube=make('img');cube.alt='';cube.src='/assets/jump/cube.svg';pill.append(cube,count);
  function button(text,action,cls){
    const node=make('button',cls,text);node.type='button';node.addEventListener('click',action);return node;
  }
  const exit=button('返回地图',back,'jump-exit');
  const arrow=make('span','jump-exit-arrow','←');arrow.setAttribute('aria-hidden','true');exit.prepend(arrow);
  let muted=false,paused=false,active=false,view='ready',first=true,frame=0,last=0,debt=0,idle=0,unlockTimer,restoreTimer;
  let model=newJump(844),h=844,ratio=1,dpr=1;
  try{muted=localStorage.getItem('spring:jump:mute')==='on';}catch{}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const speaker=button('',()=>{
    muted=!muted;
    try{localStorage.setItem('spring:jump:mute',muted?'on':'off');}catch{}
    refreshSound();
    if(!muted){wakeAudio(true);playSound('jump/button');}
  },'jump-speaker');
  const speakerIcon=make('img');speakerIcon.alt='';speakerIcon.src='/assets/jump/speaker.svg';speaker.append(speakerIcon);
  function refreshSound(){
    speaker.setAttribute('aria-label',muted?'开启声音':'关闭声音');
    speaker.setAttribute('aria-pressed',String(!muted));speaker.classList.toggle('muted',muted);
    setJumpAudio(muted||paused);
  }
  hud.append(exit,pill,speaker);
  const heading=title('跳跳','方块');
  const failTitle=title('摔倒','啦');failTitle.classList.add('jump-fail-title');
  const weekend=title('周末','愉快');weekend.classList.add('jump-weekend');weekend.hidden=true;
  const bottom=make('div','jump-bottom');
  const again=make('p','jump-again','再试一次');again.hidden=true;
  const guide=make('p','jump-guide','点一下 跳上去');guide.hidden=true;
  const warning=make('p','jump-warning','小心');warning.hidden=true;
  const plus=make('p','jump-plus','+1');plus.hidden=true;
  const status=make('p','jump-checkin');status.hidden=true;status.setAttribute('role','status');
  const retry=button('重试打卡',()=>checkIn(),'jump-action');retry.hidden=true;
  const start=button('开始',()=>begin(),'jump-action');
  const resume=button('轻触继续',()=>{
    paused=false;last=0;debt=0;resume.hidden=true;refreshSound();if(!muted)wakeAudio(true);
  },'jump-action jump-resume');resume.hidden=true;
  bottom.append(again,start);
  root.append(board,hud,heading,failTitle,guide,warning,plus,weekend,status,retry,bottom,resume);
  const play=name=>playSound('jump/'+name);
  let checked=false,checkPending=false,eligible=false,destroyed=false;
  async function checkIn(){
    if(!eligible||checked||checkPending)return;
    checkPending=true;retry.hidden=true;
    try {
      await complete();
      if(destroyed)return;
      checked=true;status.textContent='今日已打卡';status.hidden=false;
      clearTimeout(restoreTimer);restoreTimer=setTimeout(()=>{status.hidden=true;},2700);
    }catch(error){
      if(destroyed)return;
      status.textContent=error.message;status.hidden=false;retry.hidden=false;
    }finally{checkPending=false;}
  }
  function resize(){
    const width=root.clientWidth,height=root.clientHeight;
    if(!width||!height)return;
    ratio=jumpWidth/width;h=height*ratio;
    dpr=Math.min(2,devicePixelRatio||1);
    board.width=Math.round(width*dpr);board.height=Math.round(height*dpr);
    if(!active)model=newJump(h);
    else model.height=h;
    ctx.setTransform(dpr/ratio,0,0,dpr/ratio,0,0);
  }
  function begin(){
    clearTimeout(unlockTimer);duckJumpMusic(false);
    wakeAudio(true);play('button');
    model=newJump(h);view='playing';active=true;first=true;last=0;debt=0;
    count.textContent='0';start.textContent='重开';start.hidden=true;
    again.hidden=true;guide.hidden=false;warning.hidden=true;plus.hidden=true;weekend.hidden=true;
    heading.classList.add('depart');failTitle.hidden=true;
    board.focus({preventScroll:true});
  }
  function jump(){
    if(!active||paused||!startJump(model))return;
    if(first){first=false;guide.hidden=true;}
    play('bounce');
  }
  function input(e){
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();jump();
  }
  board.addEventListener('pointerdown',input);
  board.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)jump();}});
  root.addEventListener('contextmenu',e=>e.preventDefault());
  function react(events){
    for(const e of events){
      if(e==='land'||e==='perfect'){
        count.textContent=String(model.score);play(e);
        if(!reduced.matches)count.animate([{scale:1},{scale:1.16},{scale:1}],{duration:260});
      }else if(e==='weekend'){
        play(e);duckJumpMusic(true);weekend.hidden=false;
        clearTimeout(unlockTimer);unlockTimer=setTimeout(()=>duckJumpMusic(false),1750);
        eligible=true;void checkIn();
      }else if(e==='slide'||e==='warning'||e==='fall'){play(e);}
      else if(e==='over'){
        view='over';failTitle.hidden=false;start.hidden=false;again.hidden=false;
        guide.hidden=true;
      }
    }
  }
  function tick(now){
    const dt=last?Math.min(.065,(now-last)/1000):0;last=now;
    if(!document.hidden&&!paused){
      if(!active)idle+=dt;
      if(view==='playing'){
        debt+=dt;
        while(debt>=1/120){react(stepJump(model,1/120));debt-=1/120;if(view==='over')break;}
      }
      drawJump(ctx,model,view,{motion:!reduced.matches,time:idle,guide:view==='playing'&&first});
      const showPlus=view==='playing'&&model.time-model.lastLand<.57&&model.state!=='falling';
      plus.hidden=!showPlus;
      if(showPlus){plus.style.left=100*(model.playerX+65)/jumpWidth+'%';plus.style.top=100*(model.top.y+model.camera-65)/h+'%';}
      warning.hidden=model.state!=='unstable';
      if(!warning.hidden)warning.style.top=100*(model.feet+model.camera-192)/h+'%';
      if(!weekend.hidden){
        const age=model.time-model.celebrateAt;
        if(age>=jumpTuning.celebrationDuration||view==='over')weekend.hidden=true;
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function visibility(){
    last=0;debt=0;
    if(document.hidden&&view==='playing'){paused=true;resume.hidden=false;refreshSound();}
  }
  const observer=new ResizeObserver(resize);observer.observe(root);
  document.addEventListener('visibilitychange',visibility);
  failTitle.hidden=true;refreshSound();resize();frame=requestAnimationFrame(tick);
  return {destroy(){
    destroyed=true;cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',visibility);
    clearTimeout(unlockTimer);clearTimeout(restoreTimer);setJumpAudio(false);duckJumpMusic(false);
  }};
}
