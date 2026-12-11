import {APPLE_TARGET} from './calendar.js';
import {festivalURL,labelArt,sprite} from './festival-assets.js';
import {canvas,make} from './media.js';
import {oval,path,rect,symbol,text} from './art.js';
import {feedback,playSound,vibe,preloadKitchenSounds,preloadAppleSounds,playLoopSound,stopLoopSound} from './feedback.js';
import {appleArt,basket,bowl,dumplingArt,kitchenBoard,mallet,peeler,pot,rollingPin,snowGarden,wasteBin,woodenFish} from './festival-art.js';

export const woodAwards=['初窥门径','渐入佳境','心无杂念','敲击大师','功德圆满'];
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const motionDisabled=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function control(label,action,cls='festival-next'){
  const button=make('button',cls,label);button.type='button';button.onclick=action;return button;
}
function setup(root,names,instructions){
  const tracker=make('ol','festival-steps');
  const title=make('h2','festival-subtitle');
  const rail=make('div','festival-rail');
  const board=canvas(720,840);board.className='festival-board';board.tabIndex=0;
  const c=board.getContext('2d');c.scale(2,2);
  const hint=make('p','festival-hint');hint.role='status';
  const bottom=make('div','festival-actions');
  rail.append(title,tracker);
  const scene=make('div','festival-stage');scene.append(board);
  root.append(rail,scene,hint,bottom);
  const step=(index,info=instructions[index])=>{
    title.textContent=names[index];hint.textContent=info;board.setAttribute('aria-label',info);
    tracker.replaceChildren(...names.map((name,i)=>{
      const li=make('li',i===index?'active':i<index?'done':'');
      if(i===index)li.setAttribute('aria-current','step');
      li.append(make('b','',i<index?'✓':String(i+1)),make('span','',name));return li;
    }));
  };
  return {board,c,step,hint,bottom,title,tracker,scene};
}
function gestures(board,down,move,up){
  const locate=e=>{const r=board.getBoundingClientRect(),scale=Math.min(r.width/360,r.height/420);return {x:(e.clientX-r.left-(r.width-360*scale)/2)/scale,y:(e.clientY-r.top-(r.height-420*scale)/2)/scale};};
  let active=null;
  board.onpointerdown=e=>{if(active!==null)return;active=e.pointerId;board.setPointerCapture(active);down(locate(e));};
  board.onpointermove=e=>{if(e.pointerId===active)move(locate(e));};
  board.onpointerup=e=>{if(e.pointerId!==active)return;active=null;up(locate(e));};
  board.onpointercancel=()=>{active=null;up(null);};
}
function frames(draw){
  let id,last=0;
  const minFrame=motionDisabled()||(navigator.hardwareConcurrency??8)<5?30:14;
  const frame=t=>{
    if(document.hidden){last=t;id=requestAnimationFrame(frame);return;}
    if(last&&t-last<minFrame){id=requestAnimationFrame(frame);return;}
    draw(t/1000,last?Math.min(.045,(t-last)/1000):0);
    last=t;id=requestAnimationFrame(frame);
  };
  id=requestAnimationFrame(frame);return ()=>cancelAnimationFrame(id);
}
const sparkle=(c,x,y,sz)=>symbol(c,'star',x,y,sz,'#ffcf65');

function kitchenIngredient(c,i,x,y){
  c.save();c.translate(x,y);
  if(i===0){
    sprite(c,'meat',-40,-36,80,70);
  }else if(i===1){
    c.rotate(-.28);
    oval(c,3,24,32,5,'#9d635d26');
    for(let stem=-1;stem<=1;stem++){
      c.save();c.rotate(stem*.21);c.translate(stem*8,stem*3);
      path(c,'M-5 21Q-3-2-6-28Q-7-33-3-33Q5-31 6-2L7 22Q2 28-5 21Z','#6a984a','#487637',2);
      path(c,'M-4 10Q1 13 7 9L7 22Q2 29-5 21Z','#fff0d3','#b6b87a',1.4);
      path(c,'M0 4Q2-13-2-27',null,'#a7c672',1.7);
      path(c,'M-2 23l-2 4m6-3v5m3-6 2 4',null,'#dbb78d',1);
      c.restore();
    }
  }else if(i===2){
    for(const [dx,dy,k] of [[-15,1,.91],[13,8,.73]]){
      c.save();c.translate(dx,dy);c.scale(k,k);
      oval(c,1,23,20,5,'#9d635d26');
      path(c,'M-6-6Q-9 10-9 19Q-4 26 8 22Q12 20 9 14L7-7Z','#ffedce','#b5815c',2);
      path(c,'M-24 3Q-22-21 0-23Q20-23 23-4Q26 7 13 8Q-2 15-21 10Q-27 8-24 3Z','#b9805d','#8e5d45',2.5);
      path(c,'M-23 3Q0 0 21-5Q25 4 17 8Q0 16-21 10Q-27 8-23 3Z','#f7d8aa','#a97152',1.5);
      oval(c,-9,-12,6,3,'#dda17b');
      c.restore();
    }
  }else{
    oval(c,0,29,23,5,'#9d635d26');
    rect(c,-17,-15,34,43,9,'#ffefcf','#b17c55',2);
    path(c,'M-14 10Q0 2 14 10V19Q14 24 9 24H-9Q-14 24-14 19Z','#c68456');
    rect(c,-20,-26,40,15,5,'#d99572','#a86752',2);
    path(c,'M-14-21v6m7-6v6m7-6v6m7-6v6m7-6v6',null,'#f5c2a4',1.5);
    rect(c,-13,-4,26,16,4,'#f8e1a8');
    text(c,'调味',0,7,{size:10,align:'center',color:'#845141'});
  }
  c.restore();
}
function dumplingSteam(c,t){
  for(let i=0;i<6;i++){
    const phase=motionDisabled()?.25+(i%3)*.18:(t*.51+i*.37)%1;
    const x=89+i*36+Math.sin(phase*4+i*1.3)*14;
    const y=205-phase*98+(i%2)*18;
    c.save();
    c.globalAlpha=Math.sin(phase*Math.PI)*.62;
    path(c,`M${x-3} ${y+19}q-15-13-3-29q10-12 3-19q19 9 8 25q-6 10 0 18q3 10-8 5Z`,'#efe4d9');
    path(c,`M${x-5} ${y+18}q-14-14-1-29q9-11 2-19q17 8 8 24q-8 10-1 20q3 9-8 4Z`,'#fffdf6');
    c.restore();
  }
}

export function dumplingGame(root,{ready}){
  const names=['擀面皮','做馅','包饺子','煮饺子'];
  const instructions=['轻轻点击案板，召唤一个小面团！','点选或拖入四种食材，再绕着碗搅拌。','把馅放到面皮中央。','把九个饺子拖进锅里。'];
  const {board,c,step,hint,bottom,title,tracker,scene}=setup(root,names,instructions);
  const stageArt=make('img','kitchen-step-art'),trackArt=make('img','kitchen-track-art');
  stageArt.alt='';trackArt.alt='';title.after(stageArt);tracker.after(trackArt);
  const decorateStep=index=>{
    step(index);
    stageArt.src=festivalURL('kitchen-step-'+index);trackArt.src=festivalURL('kitchen-track-'+index);
  };
  const background=canvas(360,420);kitchenBoard(background.getContext('2d'));
  preloadKitchenSounds();
  let index=0,complete=false,done=false,spawn=0,distanceRolled=0,ingredients=new Set(),stir=0,spin=0,fold=0,pleats=new Set(),pieces=0,inPot=0,fire=0,plated=false,drag=null,last=null,point=null,movementTimer,boiled=false;
  const foods=[{x:51,y:103,name:'饺子馅'},{x:307,y:98,name:'香葱'},{x:57,y:349,name:'香菇'},{x:306,y:345,name:'调味料'}];
  const foodHit=(p,f)=>Math.abs(p.x-f.x)<45&&p.y>f.y-37&&p.y<f.y+44;
  const stopMovement=()=>{
    clearTimeout(movementTimer);
    stopLoopSound();
  };
  const moving=name=>{
    playLoopSound('kitchen/'+name);
    clearTimeout(movementTimer);
    movementTimer=setTimeout(stopMovement,160);
  };
  const next=control('下一步',()=>{
    if(!done||complete)return;
    if(index===3){
      complete=true;
      next.hidden=true;
      hint.hidden=true;
      const blessing=make('section','dumpling-blessing');
      blessing.setAttribute('role','status');
      const heading=make('h2','','冬至快乐！');
      const wish=make('p');
      wish.append('愿你三餐温暖，',document.createElement('br'),'岁岁团圆。');
      const illustration=make('img');
      illustration.src=festivalURL('dumpling');illustration.alt='';
      blessing.append(illustration,heading,wish);
      scene.append(blessing);
      ready(true);
      feedback('complete',board);
      return;
    }
    decorateStep(++index);done=false;next.disabled=true;
    if(index===3){next.textContent='完成';labelArt(next,'kitchen-done');bottom.prepend(heat);}
    feedback('tap',board);
  });
  const heat=control('点火',()=>{if(inPot===9&&!fire){fire=performance.now()/1000;heat.disabled=true;hint.textContent='咕嘟咕嘟，等饺子浮起来。';playLoopSound('kitchen/boil');}},'festival-secondary');
  heat.disabled=true;next.disabled=true;labelArt(next,'kitchen-next');
  const hearts=make('img','kitchen-hearts');hearts.alt='';hearts.src=festivalURL('kitchen-hearts');bottom.append(hearts,next);
  const unlock=msg=>{if(done)return;done=true;next.disabled=false;hint.textContent=msg;feedback('complete',board);vibe(19);};
  function ingredient(i){if(ingredients.has(i))return;ingredients.add(i);feedback('ingredient',board);if(ingredients.size===4)hint.textContent='握住筷子，顺时针或逆时针搅一搅。';}
  function pleat(p){
    if(fold!==2||pieces)return;
    const a=Math.atan2((p.y-244)*1.25,p.x-180);
    if(p.y>255||distance(p,{x:180,y:222})>115)return;
    const i=clamp(Math.floor(((a>0?-Math.PI:a)+Math.PI)/Math.PI*6),0,5);
    if(pleats.has(i))return;pleats.add(i);feedback('pinch',board);vibe(12);
    if(pleats.size===6){pieces=1;hint.textContent='沿着案板上的饺子轻点，再包八个。';}
  }
  gestures(board,p=>{
    if(done||complete)return;
    last=point=p;
    if(index===0){
      if(!spawn&&p.x>25&&p.x<334&&p.y>82&&p.y<370){spawn=performance.now()/1000;hint.textContent='握住擀面杖，在面团上上下滚动。';feedback('dough',board);}
      else if(spawn&&p.y>104&&p.y<379){drag='roll';playSound('tap');}
    }else if(index===1){
      const i=foods.findIndex(q=>foodHit(p,q));
      if(i>=0&&!ingredients.has(i))drag=i;
      else if(ingredients.size===4)drag='stir';
    }else if(index===2){
      if(pieces&&p.x>83&&p.x<280&&p.y>112&&p.y<365){pieces++;feedback('tile',board);if(pieces>=9)unlock('九个饺子包好啦！');}
      else if(fold===2)pleat(p);
      else if(fold===1&&p.x>62&&p.x<298&&p.y>150)drag='fold';
      else if(!fold&&p.x>222&&p.y<185)drag='scoop';
    }else if(inPot<9&&p.y>298)drag='drop';
    else if(fire&&performance.now()/1000-fire>2.1&&p.y>91&&p.y<300)drag='ladle';
  },p=>{
    point=p;if(!last)return;
    if(index===0&&drag==='roll'&&p.x>65&&p.x<295&&p.y>125&&p.y<325){
      const delta=Math.abs(p.y-last.y);
      distanceRolled+=delta;if(delta>.5&&!done)moving('rolling');
      if(distanceRolled>=430&&!done){stopMovement();unlock('圆圆的饺子皮做好啦！');}
    }else if(index===1&&drag==='stir'&&distance(p,{x:180,y:221})<111){
      const a=Math.atan2(p.y-221,p.x-180),b=Math.atan2(last.y-221,last.x-180);
      if(distance(p,{x:180,y:221})>20){const delta=Math.atan2(Math.sin(a-b),Math.cos(a-b));spin+=delta;stir+=Math.abs(delta);if(Math.abs(delta)>.012&&!done)moving('stir');}
      if(stir>=11&&!done){stopMovement();unlock('香喷喷的馅料准备好啦！');}
    }else if(index===2&&drag==='fold'&&last.y-p.y>0){
      fold=Math.min(1.98,fold+(last.y-p.y)/110);
      if(fold>=1.97){fold=2;drag=null;hint.textContent='沿着半圆边缘，从左到右捏出六道褶。';feedback('tile',board);}
    }else if(index===2&&!drag&&fold===2&&p.y<250)pleat(p);
    else if(drag==='roll'||drag==='stir')stopMovement();
    last=p;
  },p=>{
    if(drag==='roll'||drag==='stir')stopMovement();
    if(p&&index===1&&Number.isInteger(drag)&&(distance(p,{x:180,y:214})<115||foodHit(p,foods[drag])))ingredient(drag);
    if(p&&drag==='scoop'&&distance(p,{x:180,y:221})<85){fold=1;hint.textContent='捏住面皮下缘，轻轻向上对折。';feedback('fill',board);}
    if(p&&drag==='drop'&&p.x>49&&p.x<313&&p.y>113&&p.y<281){
      inPot++;playSound('kitchen/drop');vibe();
      if(inPot===9){heat.disabled=false;hint.textContent='九个饺子都下锅啦，点火煮熟。';}
    }
    if(p&&drag==='ladle'&&p.y>305){plated=true;stopLoopSound(true);playSound('ladle');unlock('盛好一盘热气腾腾的饺子！');}
    drag=last=point=null;
  });
  const draw=(t)=>{
    c.drawImage(background,0,0);
    c.save();c.globalAlpha=.23;sprite(c,'board-grain',50,123,250,225);c.restore();
    sprite(c,'dumpling',272,31,81);
    if(index===2||index===3)sprite(c,'flour',5,28,101);
    if(index===0){
      sprite(c,'flour',5,49,113);
      if(spawn){
        const settle=clamp((t-spawn)*3,0,1), roll=clamp(distanceRolled/430,0,1);
        const y=226-356*(1-settle)**2;
        oval(c,180,y+17,34+67*roll,31+38*roll,'#d8916070');
        oval(c,180,y,33+67*roll,34+36*roll,'#fff0d3','#e7b77c',3);
        oval(c,168-24*roll,y-11,12+24*roll,6+9*roll,'#fff7e3');
        if(settle>.85&&t-spawn<.65&&!motionDisabled()){
          const p=(t-spawn-.28)*35;
          for(let i=0;i<12;i++)oval(c,180+Math.cos(i*2.3)*(32+p*2),y+14+Math.sin(i*2.3)*(13+p),3-i%2,2,'#fff0cd');
        }
        if(done)sparkle(c,272,152,37);
      }
      const px=drag==='roll'&&point?point.x:180,py=drag==='roll'&&point?point.y:331;
      if(!sprite(c,'pin',px-119,py-22,238,49))rollingPin(c,px,py,.91);
      if(spawn&&!done&&!drag){arrow(c,180,153,0);arrow(c,180,289,2);}

    }else if(index===1){
      bowl(c,180,214,1.13,ingredients.size,spin);sprite(c,'bowl-front',70,260,218,64);
      for(const [i,f] of foods.entries()){
        if(ingredients.has(i)||drag===i)continue;
        kitchenIngredient(c,i,f.x,f.y);
        text(c,f.name,f.x,f.y+39,{size:12,align:'center',color:'#805039'});
      }
      const stick=drag==='stir'&&point?point:{x:222,y:211};
      const angle=drag==='stir'&&point?clamp((point.x-180)/140,-.42,.42):0;
      c.save();c.translate(stick.x,stick.y);c.rotate(angle);
      for(let i=0;i<2;i++)path(c,`M${i*10} 0l52-92`,null,i?'#c78553':'#eba873',9);
      c.restore();
      if(Number.isInteger(drag)&&point)kitchenIngredient(c,drag,point.x,point.y);
      if(ingredients.size===4&&!done)arrow(c,144,173,1);
    }else if(index===2){
      bowl(c,283,88,.45,4);
      if(pieces){
        for(let i=0;i<pieces;i++)sprite(c,'dumpling',46+i%3*90,121+Math.floor(i/3)*74,89);
      }else if(fold<2){
        oval(c,180,223,98,72-(fold>1?(fold-1)*35:0),'#fff2d5','#eabb84',4);
        if(fold>=1)oval(c,180,220,54,28,'#f0a181','#cd8d62',3);
        if(fold>=1)arrow(c,180,302,0);
      }else{
        path(c,'M83 240Q97 142 180 151Q266 148 277 239Q194 271 83 240Z','#fff0d2','#d79a6b',4);
        for(const i of pleats){const a=Math.PI+(i+.5)*Math.PI/6,x=180+92*Math.cos(a),y=241+86*Math.sin(a);path(c,`M${x} ${y}l${(180-x)*.15} 13`,null,'#daa574',4);}
        if(!pieces)for(let i=0;i<6;i++){const a=Math.PI+(i+.5)*Math.PI/6;oval(c,180+92*Math.cos(a),241+86*Math.sin(a),3,3,pleats.has(i)?'#b87755':'#e7a778');}
      }
      if(!fold){const p=drag==='scoop'&&point?point:{x:265,y:139};oval(c,p.x,p.y,25,13,'#f6daa5','#c28b65',3);path(c,`M${p.x+20} ${p.y-7}l49-25`,null,'#bd8052',8);}
    }else{
      if(plated||complete){
        oval(c,180,225,143,80,'#e4a26a');oval(c,180,216,141,79,'#fff4df','#dbc7a6',3);
        for(let i=0;i<9;i++)sprite(c,'dumpling',65+i%3*77,146+Math.floor(i/3)*43,77);
        dumplingSteam(c,t);
        sparkle(c,309,135,34);sparkle(c,50,182,24);
      }else{
        pot(c,180,194,1.14,inPot,Boolean(fire),t);sprite(c,'pot-front',64,203,232,78);
        if(fire&&t-fire<2.1)playLoopSound('kitchen/boil');
        if(fire&&t-fire>=2.1){
          if(!boiled){boiled=true;stopLoopSound(true);}
          dumplingSteam(c,t);
        }
        oval(c,181,356,116,39,'#fff2da','#d5a67b',2);
        for(let i=0;i<9-inPot;i++)dumplingArt(c,105+i%3*76,333+Math.floor(i/3)*19,.44,false);
        if(drag==='drop'&&point)dumplingArt(c,point.x,point.y,.55);
        if(fire&&t-fire>2.1){
          const p=drag==='ladle'&&point?point:{x:239,y:140};
          oval(c,p.x,p.y,32,15,'#d3b09a','#9b7c68',3);path(c,`M${p.x+23} ${p.y-5}l61-26`,null,'#bd795b',10);
          if(drag==='ladle')for(let i=0;i<3;i++)oval(c,p.x-12+i*10,p.y+15+(t*35+i*6)%24,2,4,'#8ec7d4');
          else arrow(c,252,261,2);
        }
      }
    }
  };
  decorateStep(0);
  const stopFrames=frames(draw);
  return {destroy(){stopFrames();clearTimeout(movementTimer);stopLoopSound(true);},data:()=>({count:complete?9:0})};
}
function arrow(c,x,y,d){
  c.save();c.translate(x,y);c.rotate(d*Math.PI/2);
  path(c,'M0 10V-14m-8 9l8-9 8 9',null,'#fff8ea',9);
  path(c,'M0 10V-14m-8 9l8-9 8 9',null,'#dc745d',5);c.restore();
}
export function awardArt(c,level,x,y,size){
  const tones=['#edaf47','#7b9ed1','#a97ae1','#eead49','#a775df'];
  c.save();c.translate(x,y);c.scale(size/100,size/100);
  if(level===3)path(c,'M-37-19L-19-11L0-31L18-12L38-20L27 22Q0 31-27 22Z','#ffc957','#d89438',3);
  else{
    if(level===4)path(c,'M0 15Q-44 27-47-19Q-25-14-15-4Q0-32 15-5Q28-16 47-19Q44 27 0 15Z','#ffcf61','#dc9c3c',3);
    path(c,'M-22 12l-12 29 17-5 8 11 10-27 10 27 9-13 15 6-12-28Z','#8862be');
    path(c,'M0-39L13-29L29-28L32-11L41 0L31 15L28 30L13 31L0 41L-13 31L-30 29L-32 14L-41 0L-32-13L-29-29L-13-30Z',tones[level],'#fff2cb',4);
  }
  symbol(c,'star',0,0,43,level===1?'#e2efff':'#fff0aa');
  c.restore();
}
export function woodGame(root,{ready,count:initial=0,progress}){
  const {board,c,tracker,hint,title,bottom}=setup(root,[],[]);
  let count=initial,hit=-1,live=true;
  title.classList.add('wood-counter');
  hint.textContent='轻轻敲，慢慢放松。';board.setAttribute('aria-label','敲击木鱼');board.setAttribute('role','button');
  const modal=make('div','wood-award');modal.hidden=true;root.append(modal);
  const renderCount=()=>{
    title.textContent=`已敲：${count} 下`;
    tracker.replaceChildren(...woodAwards.map((name,i)=>{
      const hit=count>=(i+1)*100;
      const li=make('li',hit?'done':'');li.title=name;
      li.append(make('b','',hit?'✓':String((i+1)*100)),make('span','','下'));return li;
    }));
  };
  function unlock(level){
    const medal=make('img','wood-award-medal');
    medal.alt='';medal.src=festivalURL('award-'+level);
    const ribbon=make('p','wood-award-unlocked','解锁新称号');
    const titleRow=make('div','wood-award-title');
    for(const side of ['left','right']){
      const laurel=make('img','wood-award-laurel '+side);
      laurel.alt='';laurel.src=festivalURL('award-laurel');
      titleRow.append(laurel);
    }
    const message=make('h2','',woodAwards[level]);
    message.id='wood-award-title';
    titleRow.insertBefore(message,titleRow.lastElementChild);
    const total=make('p','wood-award-count');
    total.append('累计敲击 ',make('strong','',String(count)),' 下');
    const close=()=>{modal.hidden=true;board.focus();};
    const keepGoing=control('继续敲击',close,'wood-award-continue');
    modal.setAttribute('role','dialog');
    modal.setAttribute('aria-modal','true');
    modal.setAttribute('aria-labelledby',message.id);
    modal.onkeydown=event=>{
      if(event.key==='Escape'){event.preventDefault();close();}
      if(event.key==='Tab'){event.preventDefault();keepGoing.focus();}
    };
    modal.replaceChildren(medal,ribbon,titleRow,total,keepGoing);
    modal.hidden=false;keepGoing.focus();
    feedback('award',modal);vibe(25);
  }
  const strike=()=>{
    if(!live||!modal.hidden)return;
    count++;hit=performance.now()/1000;
    renderCount();playSound('wood');vibe(11);ready(true);progress(count);
    if(count%100===0&&count<=500)unlock(count/100-1);
  };
  board.onpointerdown=strike;
  board.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();strike();}};
  const keepGoing=control('继续敲击',strike);labelArt(keepGoing,'wood-continue');bottom.append(keepGoing);
  const draw=(t)=>{
    c.fillStyle='#fdfdfd';c.fillRect(0,0,360,420);
    path(c,'M0 378Q37 357 63 394Q105 382 137 420H0ZM360 353Q312 343 285 385Q254 375 228 420H360Z','#e6e0f8');
    const since=t-hit,press=motionDisabled()?0:Math.max(0,1-since/.19);
    for(const [x,y,a] of [[59,142,20],[300,146,23],[252,302,29],[49,284,24]])sparkle(c,x,y,a);
    for(const [x,y,tint] of [[67,91,'#bdb3ed'],[313,187,'#a9d7e7'],[79,326,'#a8d8c5'],[296,332,'#d9b3e9']]){
      c.save();c.translate(x,y);c.rotate(-.24);rect(c,-6,-6,12,12,3,tint);c.restore();
    }
    oval(c,181,353,132,18,'#ded6f4');oval(c,181,350,96,11,'#d4c9ee');
    c.save();c.translate(177,266);c.scale(1+press*.035,1-press*.13);
    if(!sprite(c,'wood-fish',-123,-94,246,186))woodenFish(c,0,0,1.15);
    c.restore();
    c.save();c.translate(206-press*25,123+press*42);c.rotate(press*.48);
    if(!sprite(c,'mallet',-35,-31,173,116))mallet(c,0,0,.9,.55);
    c.restore();
    if(since<.69){
      c.save();c.globalAlpha=1-since/.7;
      sprite(c,'merit',49,70-since*35,246);c.restore();
    }
  };
  renderCount();ready(count>0);
  const stop=frames(draw);
  return {destroy(){live=false;stop();},data:()=>({count})};
}
export function appleGame(root,{ready}){
  const names=['接苹果','削苹果','吃苹果','丢苹果核'];
  const instructions=['左右滑动篮子，接满十个苹果。','拿起削皮器，沿果皮上下滑动。','轻点苹果，一口一口吃。','点一下果核，把它送进厨余桶。'];
  const {board,c,step,hint,scene}=setup(root,names,instructions);
  preloadAppleSounds();
  const background=canvas(360,420);snowGarden(background.getContext('2d'),{foreground:false});
  let index=0,caught=0,x=180,falling=[],spawn=0,last=null,point=null,blade=false,peel=0,bites=0,distancePeeled=0,throwAt=0,finish=false,moveAt=0,turn=0,hitAt=0;
  const status=make('div','apple-count');status.setAttribute('role','status');scene.before(status);
  let peelTimer;
  function badge(){status.textContent=`已接 ${caught} / ${APPLE_TARGET}`;}
  function stopPeeling(){clearTimeout(peelTimer);stopLoopSound();}
  const change=next=>{
    index=next;moveAt=0;step(index);
    if(next===2)stopPeeling();
    feedback(next===2?'fill':'complete',board);
  };
  gestures(board,p=>{
    last=point=p;
    if(index===0)x=clamp(p.x,72,288);
    else if(index===1&&distance(p,{x:273,y:239})<88)blade=true;
    else if(index===2&&!moveAt&&distance(p,{x:179,y:204})<111){
      bites++;hitAt=performance.now()/1000;playSound('apple/bite');vibe(11);
      if(bites===7)moveAt=hitAt+.24;
    }else if(index===3&&!throwAt&&distance(p,{x:180,y:146})<118){throwAt=performance.now()/1000;feedback('tile',board);}
  },p=>{
    point=p;
    if(index===0)x=clamp(p.x,72,288);
    if(index===1&&!moveAt&&blade&&last&&distance(p,{x:180,y:199})<101){
      const band=clamp(Math.floor((p.y-111)/24),0,6);
      const length=distance(p,last);
      if(length>1&&band<=peel+1){distancePeeled+=length;peel=Math.min(7,Math.floor(distancePeeled/52));turn=clamp((p.x-last.x)/90,-.19,.19);
        playLoopSound('apple/peel');
        clearTimeout(peelTimer);peelTimer=setTimeout(stopPeeling,145);}
      if(peel===7&&!moveAt){stopPeeling();moveAt=performance.now()/1000+.42;hint.textContent='削好啦，快来尝一口！';}
    }else if(index===1&&blade)stopPeeling();
    last=p;
  },()=>{if(blade)stopPeeling();blade=false;last=point=null;});
  const draw=(t,dt)=>{
    c.drawImage(background,0,0);
    sprite(c,'apple-tree-left',0,264,64,144);
    sprite(c,'apple-tree-right',304,273,55,116);
    if(index===0){
      if(!moveAt&&t>=spawn){
        const slot=falling.length;
        falling.push({x:54+Math.random()*252,y:-22,v:90+Math.random()*30,phase:slot+t});playSound('fall');spawn=t+.78;
      }
      for(const item of falling){
        const prev=item.y;item.y+=item.v*dt;item.v+=86*dt;
        const xx=item.x+Math.sin(t*2+item.phase)*5;
        if(!moveAt&&prev<317&&item.y>=317&&Math.abs(x-xx)<65&&!item.hit){
          item.hit=true;caught++;badge();feedback('catch',board);vibe();
          if(caught===APPLE_TARGET){playSound('collect');moveAt=t+1.05;hint.textContent='十个苹果接齐啦！';}
        }
        if(item.hit)continue;
        path(c,`M${xx-13} ${item.y-46}v-18M${xx+8} ${item.y-51}v-13`,null,'#eec0a7',2);
        c.save();c.translate(xx,item.y);c.rotate(Math.sin(t+item.phase)*.15);sprite(c,'apple',-25,-31,50,53);c.restore();
      }
      falling=falling.filter(item=>item.y<474&&!item.hit);
      if(!sprite(c,'basket',x-83,306,166,100))basket(c,x,335,1.15);
      for(let i=0;i<caught;i++)sprite(c,'apple',x-62+(i%5)*25,301-Math.floor(i/5)*16,29);
      if(moveAt&&t>=moveAt)change(1);
    }else if(index===1){
      if(peel || !sprite(c,'apple',74,81,194,205))appleArt(c,170,194,1.60,{peel,angle:turn});
      if(peel){
        const end=213+peel*16;
        path(c,`M217 215Q267 263 195 271Q136 272 167 ${end}`,null,'#d45f52',8+peel);
        path(c,`M218 215Q265 262 194 268Q150 273 166 ${end}`,null,'#fb8c71',3);
      }
      const target=blade&&point?point:{x:279,y:244};
      if(!sprite(c,'peeler',target.x-40,target.y-26,91,79))peeler(c,target.x,target.y,.82);
      if(!blade)arrow(c,106,271,0);
      if(moveAt&&t>moveAt)change(2);
    }else if(index===2){
      const squash=motionDisabled()?0:Math.max(0,1-(t-hitAt)*6)*.09;
      appleArt(c,180,207,1.60-squash,{peel:7,bites});
      if(t-hitAt<.4)for(let i=0;i<5;i++)oval(c,240+(i-2)*8,202+(t-hitAt)*60-i*7,3,4,'#ffdba2');
      if(moveAt&&t>moveAt)change(3);
    }else{
      const p=throwAt?clamp((t-throwAt)/.82,0,1):0;
      if(p<1){
        c.save();c.translate(176+45*p,148-180*p*(1-p)+163*p**2);c.rotate(p*2.7);
        const size=81-p*33;sprite(c,'apple-core',-size/2,-size/2,size);c.restore();
      }
      if(!throwAt){path(c,'M229 183q67 18 36 77m-6-13l6 13 12-6',null,'#df7860',5);}
      if(p>.37&&p<1)wasteBin(c,220,321,1.05,true);
      else if(!sprite(c,'bin',155,254,130,124))wasteBin(c,220,321,1.05,false);
      if(p===1&&!finish){
        finish=true;playSound('core');hint.textContent='平安夜，平平安安。';root.classList.add('apple-finished');
        const blessing=make('section','apple-wish');
        blessing.setAttribute('role','status');
        const holly=make('span','apple-wish-holly');
        holly.innerHTML='<svg aria-hidden="true" viewBox="0 0 90 48"><path fill="#39765d" d="M45 37C26 40 10 30 4 15l14 2L22 6l12 12 9-5zM45 36C64 42 82 28 86 14l-14 4L69 5 56 17l-9-5z"/><path d="M18 20q18 11 28 14m28-14Q58 30 46 33" stroke="#8fad7c" stroke-width="2" fill="none"/><g fill="#cf574e" stroke="#fff4df" stroke-width="2"><circle cx="45" cy="25" r="8"/><circle cx="37" cy="35" r="7"/><circle cx="51" cy="36" r="7"/></g></svg>';
        blessing.append(holly,make('p','','平安夜，'),make('h2','','平平安安。'));
        root.closest('.daily-panel').append(blessing);
        feedback('blessing',board);vibe(23);ready(true);
      }
    }
  };
  step(0);badge();
  const stopFrames=frames(draw);
  return {destroy(){stopFrames();clearTimeout(peelTimer);stopLoopSound(true);},data:()=>({count:finish?caught:0})};
}
