import {loadImage} from './media.js';
import {musicEnabled,setMusicEnabled,playSound,playLoopSound,stopLoopSound,stopNoodleEffects,wakeAudio} from './feedback.js';
import {assetRoot,foodNames,order,foodSymbols,ingredientArt,glassBowl,fallingFood,ceramicBowl,
  riceCooker,cookerLid,steamer,bambooLid,plate,finishedRice} from './eight-treasure-art.js';

const icons=[riceCooker(false),ingredientArt(0),bambooLid(),finishedRice()];
const names=['煮糯米饭','分层铺放食材','上锅蒸制','倒扣装盘'];
const steam='<div class="et-steam" aria-hidden="true"><i></i><i></i><i></i></div>';
const power='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5v13m-9-8a13 13 0 1 0 18 0" fill="none" stroke="currentColor" stroke-width="4.8" stroke-linecap="round"/></svg>';
const lantern='<svg class="et-lantern" viewBox="0 0 95 145" aria-hidden="true"><path d="M49 0v41" stroke="#a65340" stroke-width="4"/><ellipse cx="49" cy="76" rx="39" ry="31" fill="#f76543"/><ellipse cx="49" cy="76" rx="23" ry="30" fill="none" stroke="#ff8964" stroke-width="3"/><path d="M48 48v56" stroke="#ed593b" stroke-width="3"/><path d="M31 43h35v10H31zm0 59h35v9H31Z" fill="#ffbb58"/><path d="M49 113v10m-8 3-3 13m9-14v15m7-15 3 14" stroke="#e95939" stroke-width="4" stroke-linecap="round"/></svg>';
const knot='<svg class="et-knot" viewBox="0 0 84 135" aria-hidden="true"><path d="M42 0v28m0 53v21m-7 9-3 20m9-22v23m8-21 3 20M22 47q-24-5-13 14 5 7 16-3l31-27q14-7 15 5t-18 21L24 79q-13 2-12-11t19-21L55 29q13-7 15 6M21 30q-6-10 4-10t15 11l29 33q7 10-3 14-9 3-20-9L17 45q-8-12 1-15t16 7l27 22q12 13 3 20" fill="none" stroke="#e75139" stroke-width="4.5" stroke-linecap="round"/><circle cx="41" cy="104" r="7" fill="#fbb859"/></svg>';

export function prepareEightTreasure(){
  return Promise.all(['/assets/noodles/kitchen.webp',assetRoot+'greeting.svg'].map(loadImage));
}

export function eightTreasure(root,{back,complete}){
  root.className='et-game';
  root.innerHTML=`<article class="et-board">
    ${foodSymbols}${lantern}${knot}
    <header class="et-header">
      <button type="button" class="et-round et-back" aria-label="返回日历">‹</button>
      <ol class="et-steps" aria-label="制作进度"></ol>
      <button type="button" class="et-round et-music" aria-label="关闭背景音乐">♫</button>
    </header>
    <div class="et-content"></div>
  </article>`;
  const board=root.querySelector('.et-board'),content=root.querySelector('.et-content');
  const music=root.querySelector('.et-music'),track=root.querySelector('.et-steps');
  const timers=new Set();
  let step=0,phase='rice',layer=0,selected=0,finished=false,saving=false,destroyed=false,drag=null;
  let ticker=0;
  const after=(delay,callback)=>{
    const timer=setTimeout(()=>{timers.delete(timer);if(!destroyed)callback();},delay);
    timers.add(timer);
  };
  const button=(label,action,tone='')=>`<button type="button" data-action="${action}" class="et-cta ${tone}">${label}</button>`;
  const heading=(title,subtitle='')=>`<div class="et-heading"><h1>${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div>`;
  const stage=(name,inner)=>`<div class="et-stage et-${name}">${inner}</div>`;
  const live=(label)=>`<p class="et-hint" role="status">${label}</p>`;
  const countdown=(n)=>`<output class="et-count" aria-live="polite">${n} 秒</output><div class="et-bar" role="progressbar" aria-label="烹饪进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>`;
  const startPower=(label)=>button(power+label,'power','et-gold');
  const backsplash=()=>`<div class="et-cloth" aria-hidden="true"></div>`;

  function updateMusic(){
    const on=musicEnabled();
    music.setAttribute('aria-label',on?'关闭背景音乐':'开启背景音乐');
    music.setAttribute('aria-pressed',String(on));
  }
  function updateTrack(){
    track.innerHTML=names.map((name,index)=>`<li class="${index===step?'current':index<step?'done':''}" ${index===step?'aria-current="step"':''} aria-label="${name}">${icons[index]}${index<step?'<span aria-hidden="true">✓</span>':''}</li>`).join('');
  }
  function render(){
    board.dataset.phase=phase;
    if(step===0){
      const pouring=phase==='pour',cooking=phase==='cooking',ready=phase==='cooked';
      content.innerHTML=heading('煮糯米饭')+stage('rice-scene',`
        ${backsplash()}<div class="et-lid ${phase==='rice'||pouring||ready?'et-open':''}">${cookerLid()}</div>
        <div class="et-cooker et-drop">${riceCooker(phase!=='rice'&&!pouring)}</div>
        ${cooking||ready?steam:''}
        ${phase==='power'?'<button class="et-appliance-power et-rice-power" type="button" data-action="power" aria-label="按下电饭锅电源"></button>':''}
        <button class="et-rice-source ${pouring?'et-pouring':''}" type="button" data-action="pour" data-drag="rice" ${phase==='rice'?'':'disabled'} aria-label="倒入糯米">${ingredientArt(3)}</button>
        ${phase==='rice'?'<span class="et-arrow" aria-hidden="true">↗</span>':''}
        ${pouring?`<div class="et-falling">${fallingFood(3)}</div>`:''}
        ${cooking?countdown(3):''}`) +
        `<div class="et-footer">${phase==='rice'?live('点击米碗，或把米碗拖到电饭锅'):pouring?live('糯米入锅…'):phase==='power'?startPower('开始煮饭'):ready?button('下一步','layer'):live('糯米正在变软') }</div>`;
    }else if(step===1){
      const adding=phase==='adding';
      content.innerHTML=heading('制作八宝饭','第 2 步 · 分层铺放食材')+stage('layers-scene',`
        ${backsplash()}<div class="et-glass et-drop">${glassBowl(layer,adding?layer:null)}</div>
        ${adding?`<div class="et-falling">${fallingFood(order[layer])}</div>`:''}
        <ol class="et-order" aria-label="铺放顺序">${order.map((id,index)=>`<li class="${index===layer?'current':index<layer?'done':''}"><i data-food="${id}"></i><span>${foodNames[id]}</span>${index<layer?'<b>✓</b>':''}</li>`).join('')}</ol>
        <p class="et-layer-message" role="status">${layer===order.length?'六层食材都铺好了':`接下来放入${foodNames[order[layer]]}`}</p>
        `) + `<div class="et-footer et-layer-footer"><div class="et-pantry">${foodNames.map((name,id)=>`
          <button type="button" class="${id===selected?'selected':''}" data-action="choose" data-drag="${id}" aria-pressed="${id===selected}" ${adding||layer===order.length?'disabled':''}>${ingredientArt(id)}<span>${name}</span></button>`).join('')}</div>
          ${layer===order.length?button('上锅蒸','steam'):adding?'<div class="et-action-space"></div>':button('放入'+foodNames[selected],'add')}</div>`;
    }else if(step===2){
      const running=phase==='steaming',open=phase==='steamed';
      content.innerHTML=heading('竹笼蒸制',open?'热气腾腾，准备装盘':'大火蒸 5 秒')+stage('steam-scene',`
        ${backsplash()}<div class="et-steamer-base">${steamer(true)}</div>
        <div class="et-steam-bowl ${phase==='loading'?'et-loading':''}">${glassBowl(order.length)}</div>
        <div class="et-bamboo-lid ${open?'et-open':''} ${phase==='loading'?'et-lid-loading':''}">${bambooLid()}</div>
        ${running||open?steam:''}
        ${phase==='steamer-power'?'<button class="et-appliance-power et-basket-power" type="button" data-action="power" aria-label="按下蒸锅电源"></button>':''}
        ${running?countdown(5):''}`) +
        `<div class="et-footer">${phase==='loading'?live('把食材送入蒸笼'):running?live('正在蒸制'):open?button('出锅','plate'):startPower('点火蒸制')}</div>`;
    }else if(step===3){
      const upturned=phase==='covered'||phase==='reveal';
      content.innerHTML=heading('倒扣装盘')+stage('plate-scene',`
        ${backsplash()}<div class="et-plate-basket">${steamer()}</div><div class="et-plate-lid">${bambooLid()}</div>
        ${steam}<div class="et-serving-plate et-drop">${plate()}</div>
        ${phase==='plate-ready'?'<span class="et-arrow et-down" aria-hidden="true">↓</span>':''}
        ${phase==='reveal'?'<div class="et-turned-food">'+finishedRice()+'</div>':''}
        <button type="button" class="et-turn-bowl ${upturned?'et-upturned':''} ${phase==='turn'?'et-turning':''} ${phase==='reveal'?'et-lifting':''}"
          data-action="${upturned?'reveal':'turn'}" data-drag="bowl" aria-label="${upturned?'揭开碗':'把碗倒扣到盘上'}" ${phase==='turn'||phase==='reveal'?'disabled':''}>${ceramicBowl()}</button>`) +
        `<div class="et-footer">${phase==='plate-ready'?button('倒扣装盘','turn'):phase==='covered'?live('点击倒扣的碗，揭开惊喜'):live(phase==='reveal'?'八宝饭做好啦':'正在倒扣') }</div>`;
    }else{
      content.innerHTML=stage('finish-scene',`
        ${backsplash()}<div class="et-rays"></div>
        <img class="et-blessing" src="${assetRoot}greeting.svg" alt="元旦快乐">
        <div class="et-shines" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i></div>
        <div class="et-finished-plate">${plate()}</div><div class="et-finished-rice">${finishedRice()}</div>
        ${steam}<div class="et-confetti" aria-hidden="true">${'<i></i>'.repeat(20)}</div>`) +
        `<div class="et-footer et-results"><p class="et-result-status" role="status">${finished?'今日已点亮':''}</p>${button('再做一次','replay')}${button('返回首页','back','et-cream')}</div>`;
    }
    updateTrack();
  }

  function beginCountdown(seconds,next){
    playSound('noodles/ignite');playLoopSound('kitchen/boil');
    const until=performance.now()+seconds*1000;
    const output=content.querySelector('output'),bar=content.querySelector('.et-bar');
    let shown=seconds;
    ticker=setInterval(()=>{
      const left=Math.max(0,until-performance.now());
      const value=Math.ceil(left/1000);
      if(value!==shown&&value>0){shown=value;output.value=value+' 秒';playSound('noodles/tick');}
      const progress=100-left/seconds/10;
      bar.firstElementChild.style.width=progress+'%';bar.setAttribute('aria-valuenow',Math.floor(progress));
      if(left===0){
        clearInterval(ticker);ticker=0;stopLoopSound();playSound('noodles/ding');
        phase=next;render();
      }
    },80);
  }

  function add(id){
    if(phase!=='layers'||layer>=order.length)return;
    selected=id;
    if(id!==order[layer]){
      render();playSound('mismatch');
      const card=content.querySelectorAll('.et-pantry button')[id];
      card.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:230});
      return;
    }
    phase='adding';render();
    after(180,()=>playSound(['noodles/place','noodles/bits','noodles/bits','noodles/powder','noodles/powder'][id]));
    after(620,()=>{
      layer++;selected=order[layer]??3;phase='layers';render();
      if(layer===order.length)playSound('noodles/ding');
    });
  }

  function save(){
    if(finished||saving)return;
    saving=true;
    Promise.resolve().then(()=>complete(6)).then(()=>{
      finished=true;
      const status=content.querySelector('.et-result-status');
      if(status&&!destroyed)status.textContent='今日已点亮';
    }).catch(()=>{
      const status=content.querySelector('.et-result-status');
      if(status&&!destroyed)status.textContent='打卡暂未保存，再做一次可重试';
    }).finally(()=>{saving=false;});
  }

  function action(name,value){
    wakeAudio(true);
    if(name==='pour'&&phase==='rice'){
      phase='pour';render();after(190,()=>playSound('noodles/powder'));
      after(850,()=>{phase='power';render();playSound('noodles/seal');});
    }else if(name==='power'&&phase==='power'){
      phase='cooking';render();beginCountdown(3,'cooked');
    }else if(name==='layer'&&phase==='cooked'){
      step=1;phase='layers';render();playSound('noodles/button');
    }else if(name==='choose'&&phase==='layers'&&layer<order.length){
      selected=Number(value);render();playSound('noodles/choose');
    }else if(name==='add'){
      add(selected);
    }else if(name==='steam'&&phase==='layers'&&layer===order.length){
      step=2;phase='loading';render();playSound('noodles/move');
      after(820,()=>{phase='steamer-power';render();playSound('noodles/seal');});
    }else if(name==='power'&&phase==='steamer-power'){
      phase='steaming';render();beginCountdown(5,'steamed');
    }else if(name==='plate'&&phase==='steamed'){
      step=3;phase='plate-ready';render();playSound('noodles/button');
    }else if(name==='turn'&&phase==='plate-ready'){
      phase='turn';render();playSound('noodles/move');
      after(830,()=>{phase='covered';render();playSound('noodles/place');});
    }else if(name==='reveal'&&phase==='covered'){
      phase='reveal';render();playSound('noodles/shine');
      after(730,()=>{step=4;phase='finish';render();playSound('noodles/win');save();});
    }else if(name==='replay'&&phase==='finish'){
      step=0;layer=0;selected=0;phase='rice';render();playSound('noodles/button');
    }else if(name==='back')back();
  }

  let pressedControl=null;
  board.addEventListener('pointerdown',event=>{
    if(event.isPrimary&&event.button===0)pressedControl=event.target.closest('button');
  });
  board.addEventListener('pointerup',event=>{
    const control=event.target.closest('button');
    const held=pressedControl;pressedControl=null;
    if(!control||control!==held||control.disabled)return;
    const bounds=control.getBoundingClientRect();
    if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)return;
    activate(control);
  });
  board.addEventListener('pointercancel',()=>{pressedControl=null;});
  board.addEventListener('click',event=>{
    const control=event.target.closest('button');
    if(event.detail===0&&control&&!control.disabled)activate(control);
  });
  function activate(control){
    if(control.classList.contains('et-back'))back();
    else if(control===music){setMusicEnabled(!musicEnabled());updateMusic();}
    else if(control.dataset.action)action(control.dataset.action,control.dataset.drag);
  }
  content.addEventListener('pointerdown',event=>{
    const source=event.target.closest('[data-drag]');
    if(!source||source.disabled||drag||event.button!==0)return;
    const {left,top,width,height}=source.getBoundingClientRect();
    drag={source,id:event.pointerId,x:event.clientX,y:event.clientY,left,top,width,height};
    source.setPointerCapture(event.pointerId);
  });
  content.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const x=event.clientX-drag.x,y=event.clientY-drag.y;
    if(!drag.ghost&&Math.hypot(x,y)<8)return;
    if(!drag.ghost){
      drag.ghost=document.createElement('div');
      drag.ghost.className='et-ghost';drag.ghost.innerHTML=drag.source.querySelector('svg').outerHTML;
      Object.assign(drag.ghost.style,{left:drag.left+'px',top:drag.top+'px',width:drag.width+'px',height:drag.height+'px'});
      document.body.append(drag.ghost);drag.source.classList.add('et-dragging');playSound('noodles/move');
    }
    drag.ghost.style.translate=x+'px '+y+'px';
  });
  content.addEventListener('pointerup',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const {source,ghost}=drag;drag=null;
    if(!ghost)return;
    ghost.remove();source.classList.remove('et-dragging');
    pressedControl=null;
    event.stopPropagation();
    after(0,()=>{
      if(!source.isConnected)return;
      const zone=content.querySelector('.et-drop');
      if(!zone)return;
      const box=zone.getBoundingClientRect();
      if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)return;
      const value=source.dataset.drag;
      if(value==='rice')action('pour');
      else if(value==='bowl')action('turn');
      else add(Number(value));
    });
  });
  const cancelDrag=()=>{
    if(!drag)return;
    drag.ghost?.remove();drag.source.classList.remove('et-dragging');drag=null;
  };
  content.addEventListener('pointercancel',cancelDrag);
  content.addEventListener('lostpointercapture',cancelDrag);
  document.addEventListener('spring-audiochange',updateMusic);
  updateMusic();render();
  return {destroy(){
    destroyed=true;cancelDrag();clearInterval(ticker);timers.forEach(clearTimeout);stopLoopSound(true);stopNoodleEffects();
    document.removeEventListener('spring-audiochange',updateMusic);
  }};
}
