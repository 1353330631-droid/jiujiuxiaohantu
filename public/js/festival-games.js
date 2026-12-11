import {canvas,make} from './media.js';
import {oval,path,rect,symbol,text} from './art.js';
import {feedback,playSound,vibe} from './feedback.js';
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

export function dumplingGame(root,{ready}){
  const names=['擀面皮','做馅','包饺子','煮饺子'];
  const instructions=['轻轻点击案板，召唤一个小面团！','点选或拖入四种食材，再绕着碗搅拌。','把馅放到面皮中央。','把九个饺子拖进锅里。'];
  const {board,c,step,hint,bottom}=setup(root,names,instructions);
  const background=canvas(360,420);kitchenBoard(background.getContext('2d'));
  let index=0,complete=false,done=false,spawn=0,distanceRolled=0,ingredients=new Set(),stir=0,spin=0,fold=0,pleats=new Set(),pieces=0,inPot=0,fire=0,plated=false,drag=null,last=null,point=null;
  const foods=[{x:51,y:104,name:'饺子馅',color:'#e58977'},{x:303,y:92,name:'葱花',color:'#88aa55'},{x:56,y:349,name:'香菇',color:'#b97c51'},{x:306,y:345,name:'调味料',color:'#f5c37f'}];
  const next=control('下一步',()=>{
    if(!done||complete)return;
    if(index===3){complete=true;next.hidden=true;hint.textContent='冬至有暖，岁岁团圆。愿你三冬暖，愿你春不寒。';ready(true);feedback('complete',board);return;}
    step(++index);done=false;next.disabled=true;
    if(index===3){next.textContent='完成';bottom.prepend(heat);}
    feedback('tap',board);
  });
  const heat=control('点火',()=>{if(inPot===9&&!fire){fire=performance.now()/1000;heat.disabled=true;hint.textContent='咕嘟咕嘟，等饺子浮起来。';feedback('water',board);}},'festival-secondary');
  heat.disabled=true;next.disabled=true;bottom.append(next);
  const unlock=msg=>{if(done)return;done=true;next.disabled=false;hint.textContent=msg;feedback('complete',board);vibe(19);};
  function ingredient(i){if(ingredients.has(i))return;ingredients.add(i);feedback(i%2?'tile':'fill',board);if(ingredients.size===4)hint.textContent='握住筷子，顺时针或逆时针搅一搅。';}
  function pleat(p){
    if(fold!==2||pieces)return;
    const a=Math.atan2((p.y-244)*1.25,p.x-180);
    if(p.y>255||distance(p,{x:180,y:222})>115)return;
    const i=clamp(Math.floor(((a>0?-Math.PI:a)+Math.PI)/Math.PI*6),0,5);
    if(pleats.has(i))return;pleats.add(i);feedback('tile',board);vibe(12);
    if(pleats.size===6){pieces=1;hint.textContent='沿着案板上的饺子轻点，再包八个。';}
  }
  gestures(board,p=>{
    if(done||complete)return;
    last=point=p;
    if(index===0){
      if(!spawn&&p.x>25&&p.x<334&&p.y>82&&p.y<370){spawn=performance.now()/1000;hint.textContent='握住擀面杖，在面团上上下滚动。';feedback('tile',board);}
      else if(spawn&&p.y>104&&p.y<379){drag='roll';playSound('tap');}
    }else if(index===1){
      const i=foods.findIndex(q=>distance(p,q)<49);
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
      distanceRolled+=Math.abs(p.y-last.y);playSound('brush');
      if(distanceRolled>=430)unlock('圆圆的饺子皮做好啦！');
    }else if(index===1&&drag==='stir'&&distance(p,{x:180,y:221})<111){
      const a=Math.atan2(p.y-221,p.x-180),b=Math.atan2(last.y-221,last.x-180);
      if(distance(p,{x:180,y:221})>20){const delta=Math.atan2(Math.sin(a-b),Math.cos(a-b));spin+=delta;stir+=Math.abs(delta);playSound('adjust');}
      if(stir>=11)unlock('香喷喷的馅料准备好啦！');
    }else if(index===2&&drag==='fold'&&last.y-p.y>0){
      fold=Math.min(1.98,fold+(last.y-p.y)/110);
      if(fold>=1.97){fold=2;drag=null;hint.textContent='沿着半圆边缘，从左到右捏出六道褶。';feedback('tile',board);}
    }else if(index===2&&!drag&&fold===2&&p.y<250)pleat(p);
    last=p;
  },p=>{
    if(p&&index===1&&Number.isInteger(drag)&&(distance(p,{x:180,y:214})<115||distance(p,foods[drag])<44))ingredient(drag);
    if(p&&drag==='scoop'&&distance(p,{x:180,y:221})<85){fold=1;hint.textContent='捏住面皮下缘，轻轻向上对折。';feedback('fill',board);}
    if(p&&drag==='drop'&&p.x>49&&p.x<313&&p.y>113&&p.y<281){
      inPot++;feedback('water',board);vibe();
      if(inPot===9){heat.disabled=false;hint.textContent='九个饺子都下锅啦，点火煮熟。';}
    }
    if(p&&drag==='ladle'&&p.y>305){plated=true;unlock('盛好一盘热气腾腾的饺子！');}
    drag=last=point=null;
  });
  const draw=(t)=>{
    c.drawImage(background,0,0);
    dumplingArt(c,315,53,.48);
    if(index>0)outlineFlour(c,49,44);
    if(index===0){
      outlineFlour(c,51,78);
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
      rollingPin(c,drag==='roll'&&point?point.x:180,drag==='roll'&&point?point.y:331,.91);
      if(spawn&&!done&&!drag)arrow(c,184,278,0);
    }else if(index===1){
      bowl(c,180,214,1.06,ingredients.size,spin);
      for(const [i,f] of foods.entries()){
        if(ingredients.has(i))continue;
        const p=drag===i&&point?point:f;
        oval(c,p.x,p.y+10,35,20,'#d99a74');oval(c,p.x,p.y,34,20,'#fff0db');
        for(let j=0;j<10;j++)oval(c,p.x+Math.cos(j*2.4)*18,p.y+Math.sin(j*2.4)*11,5+j%4,4+j%3,f.color);
        text(c,f.name,p.x,p.y+37,{size:12,align:'center',color:'#805039'});
      }
      const stick=drag==='stir'&&point?point:{x:222,y:211};
      for(let i=0;i<2;i++)path(c,`M${stick.x+i*11} ${stick.y}l55-91`,null,i?'#bd784c':'#e6a674',8);
      if(ingredients.size===4&&!done)arrow(c,144,173,1);
    }else if(index===2){
      bowl(c,283,88,.45,4);
      if(pieces){
        for(let i=0;i<pieces;i++)dumplingArt(c,91+i%3*88,161+Math.floor(i/3)*73,.76);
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
        for(let i=0;i<9;i++)dumplingArt(c,103+i%3*77,174+Math.floor(i/3)*40,.62);
        for(let i=0;i<3;i++)path(c,`M${134+i*48} 145q-15-18 2-31q15-18 0-33`,null,'#fffcf4',7);
        sparkle(c,309,135,34);sparkle(c,50,182,24);
      }else{
        pot(c,180,194,1.08,inPot,Boolean(fire),t);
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
  step(0);return {destroy:frames(draw),data:()=>({count:complete?9:0})};
}
function outlineFlour(c,x,y){
  path(c,`M${x-22} ${y+13}l5-43q15-8 33 0l9 43q-23 13-47 0Z`,'#fbe1ae','#cb915e',3);
  symbol(c,'leaf',x,y-9,25,'#db9a48');oval(c,x+34,y+20,28,14,'#e98e8a');oval(c,x+34,y+16,25,10,'#fff2dc');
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
    const medal=canvas(180);awardArt(medal.getContext('2d'),level,90,90,145);
    modal.replaceChildren(medal,make('p','','解锁新称号'),make('h2','',woodAwards[level]),make('p','',`累计敲击 ${(level+1)*100} 下`),
      control('继续敲击',()=>{modal.hidden=true;board.focus();}));
    modal.hidden=false;feedback('complete',modal);vibe(25);
  }
  const strike=()=>{
    if(!live||!modal.hidden)return;
    count++;hit=performance.now()/1000;
    renderCount();playSound('wood');vibe(11);ready(true);progress(count);
    if(count%100===0&&count<=500)unlock(count/100-1);
  };
  board.onpointerdown=strike;
  board.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();strike();}};
  bottom.append(control('继续敲击',strike));
  const draw=(t)=>{
    c.fillStyle='#faf7ff';c.fillRect(0,0,360,420);
    path(c,'M0 378Q37 357 63 394Q105 382 137 420H0ZM360 353Q312 343 285 385Q254 375 228 420H360Z','#e6e0f8');
    const since=t-hit,press=motionDisabled()?0:Math.max(0,1-since*4);
    for(const [x,y,a] of [[59,142,20],[300,146,23],[252,302,29],[49,284,24]])sparkle(c,x,y,a);
    for(const [x,y,tint] of [[67,91,'#bdb3ed'],[313,187,'#a9d7e7'],[79,326,'#a8d8c5'],[296,332,'#d9b3e9']]){
      c.save();c.translate(x,y);c.rotate(-.24);rect(c,-6,-6,12,12,3,tint);c.restore();
    }
    woodenFish(c,165,231,1.15,1-press*.13);
    mallet(c,222-press*23,141+press*47,.96,.55+press*.46);
    if(since<.69){
      c.save();c.globalAlpha=1-since/.7;
      rect(c,111,76-since*36,127,35,17,'#fff1c9');text(c,'功德 +1',175,99-since*36,{align:'center',size:20,color:'#6c4b85'});
      sparkle(c,270,95-since*25,29);c.restore();
    }
  };
  renderCount();ready(count>0);
  const stop=frames(draw);
  return {destroy(){live=false;stop();},data:()=>({count})};
}
export function appleGame(root,{ready}){
  const names=['接苹果','削苹果','吃苹果','丢苹果核'];
  const instructions=['左右滑动篮子，接住三个苹果。','拿起削皮器，沿果皮上下滑动。','轻点苹果，一口一口吃。','点一下果核，把它送进厨余桶。'];
  const {board,c,step,hint,scene}=setup(root,names,instructions);
  const background=canvas(360,420);snowGarden(background.getContext('2d'));
  let index=0,caught=0,x=180,falling=[],spawn=0,last=null,point=null,blade=false,peel=0,bites=0,distancePeeled=0,throwAt=0,finish=false,moveAt=0,turn=0,hitAt=0;
  const status=make('div','apple-count');status.setAttribute('aria-label','已接住 0 个苹果');scene.before(status);
  function badge(){status.replaceChildren(...Array.from({length:3},(_,i)=>{const icon=canvas(56);appleArt(icon.getContext('2d'),28,30,.32,{peel:i<caught?0:7});return icon;}));status.setAttribute('aria-label',`已接住 ${caught} 个苹果`);}
  const change=(next,t)=>{index=next;moveAt=0;step(index);feedback(next===2?'fill':'complete',board);};
  gestures(board,p=>{
    last=point=p;
    if(index===0)x=clamp(p.x,72,288);
    else if(index===1&&distance(p,{x:273,y:239})<88)blade=true;
    else if(index===2&&!moveAt&&distance(p,{x:179,y:204})<111){
      bites++;hitAt=performance.now()/1000;playSound('bite');vibe(11);
      if(bites===7)moveAt=hitAt+.24;
    }else if(index===3&&!throwAt&&distance(p,{x:180,y:146})<118){throwAt=performance.now()/1000;feedback('tile',board);}
  },p=>{
    point=p;
    if(index===0)x=clamp(p.x,72,288);
    if(index===1&&blade&&last&&distance(p,{x:180,y:199})<101){
      const band=clamp(Math.floor((p.y-111)/24),0,6);
      const length=distance(p,last);
      if(length>1&&band<=peel+1){distancePeeled+=length;peel=Math.min(7,Math.floor(distancePeeled/52));turn=clamp((p.x-last.x)/90,-.19,.19);playSound('brush');}
      if(peel===7&&!moveAt){moveAt=performance.now()/1000+.42;hint.textContent='削好啦，快来尝一口！';}
    }
    last=p;
  },()=>{blade=false;last=point=null;});
  const draw=(t,dt)=>{
    c.drawImage(background,0,0);
    if(index===0){
      if(!moveAt&&t>=spawn){
        const slot=falling.length;
        falling.push({x:54+Math.random()*252,y:-22,v:90+Math.random()*30,phase:slot+t});spawn=t+.78;
      }
      for(const item of falling){
        const prev=item.y;item.y+=item.v*dt;item.v+=86*dt;
        const xx=item.x+Math.sin(t*2+item.phase)*5;
        if(!moveAt&&prev<317&&item.y>=317&&Math.abs(x-xx)<65&&!item.hit){
          item.hit=true;caught++;badge();feedback('catch',board);vibe();
          if(caught===3){moveAt=t+.47;hint.textContent='三个苹果都接到啦！';}
        }
        if(item.hit)continue;
        path(c,`M${xx-13} ${item.y-46}v-18M${xx+8} ${item.y-51}v-13`,null,'#eec0a7',2);
        appleArt(c,xx,item.y,.47,{angle:Math.sin(t+item.phase)*.15});
      }
      falling=falling.filter(item=>item.y<474&&!item.hit);
      basket(c,x,335,1.15);
      for(let i=0;i<caught;i++)appleArt(c,x-30+i*29,317,.23,{angle:(i-1)*.25});
      if(moveAt&&t>=moveAt)change(1,t);
    }else if(index===1){
      appleArt(c,170,194,1.60,{peel,angle:turn});
      if(peel){
        const end=213+peel*16;
        path(c,`M217 215Q267 263 195 271Q136 272 167 ${end}`,null,'#d45f52',8+peel);
        path(c,`M218 215Q265 262 194 268Q150 273 166 ${end}`,null,'#fb8c71',3);
      }
      const target=blade&&point?point:{x:279,y:244};
      peeler(c,target.x,target.y,.82);
      if(!blade)arrow(c,106,271,0);
      if(moveAt&&t>moveAt)change(2,t);
    }else if(index===2){
      const squash=motionDisabled()?0:Math.max(0,1-(t-hitAt)*6)*.09;
      appleArt(c,180,207,1.60-squash,{peel:7,bites});
      if(t-hitAt<.4)for(let i=0;i<5;i++)oval(c,240+(i-2)*8,202+(t-hitAt)*60-i*7,3,4,'#ffdba2');
      if(moveAt&&t>moveAt)change(3,t);
    }else{
      const p=throwAt?clamp((t-throwAt)/.82,0,1):0;
      if(p<1)appleArt(c,176+45*p,148-180*p*(1-p)+163*p**2,.96-.37*p,{core:true,angle:p*2.7});
      if(!throwAt){path(c,'M229 183q67 18 36 77m-6-13l6 13 12-6',null,'#df7860',5);}
      wasteBin(c,220,321,1.05,p>.37&&p<1);
      if(p===1&&!finish){
        finish=true;hint.textContent='愿你岁岁平安，日日欢喜。';root.classList.add('apple-finished');
        feedback('complete',board);vibe(23);ready(true);
      }
      if(finish){rect(c,40,78,280,101,35,'#e96d66','#fff5e8',4);text(c,'平安夜',180,118,{align:'center',size:29,color:'#fff8e8'});text(c,'注定平平安安～',180,155,{align:'center',size:26,color:'#fff8e8'});sparkle(c,63,220,33);sparkle(c,304,213,35);}
    }
  };
  step(0);badge();
  return {destroy:frames(draw),data:()=>({count:finish?3:0})};
}
