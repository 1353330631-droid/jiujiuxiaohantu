import {make,iconMarkup} from './media.js';
import {playSound,playLoopSound,stopLoopSound,preloadChristmasSounds,wakeAudio,soundEnabled,setSoundEnabled,musicEnabled,musicPlaying,setMusicEnabled,duckChristmasMusic} from './feedback.js';
import {christmasNames,christmasAsset,ornamentSource,holidayBulbs,christmasQuote,ornamentSize,christmasLimit,onChristmasTree,validChristmasArt,christmasFit} from './christmas-design.js';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const normalizeAngle=n=>Math.atan2(Math.sin(n),Math.cos(n));
const copy=pieces=>pieces.map(piece=>({...piece}));
const material=['chime','wire','glass','gold','candy','ice','bell','silk','leaf','biscuit','cloth','paper','ornament','felt','wreath','heart','wrap','drum','metal','angel'];

export function christmasGame(root,{ready,save,back,draftKey}){
  const draftId='spring:christmas:1:'+draftKey;
  let phase=0,pieces=[],selected=null,picked=null,serial=0,page=0,gesture=null,timers=[],lit=false,animating=false,preview;
  let history=[],lastMoveSound=0;
  let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{
    const preference=localStorage.getItem('spring:christmas:motion');
    if(preference!==null)motion=preference==='on';
    const draft=JSON.parse(localStorage.getItem(draftId));
    if(validChristmasArt(draft)&&Number.isInteger(draft.phase)&&draft.phase>=0&&draft.phase<=4){
      pieces=copy(draft.pieces);lit=draft.lit;phase=lit?4:Math.min(3,draft.phase);
      serial=Math.max(0,...pieces.map(p=>parseInt(p.id.slice(1),36)));
    }
  }catch{}
  const data=()=>({version:1,lit,pieces:copy(pieces)});
  function persist(){
    try{localStorage.setItem(draftId,JSON.stringify({...data(),phase}));}catch{}
  }
  const play=name=>playSound('christmas/'+name);
  function snapshot(){
    history.push(copy(pieces));if(history.length>40)history.shift();
  }
  const button=(label,handler,className='')=>{
    const item=make('button',className,label);item.type='button';item.addEventListener('click',handler);return item;
  };
  const image=(url,cls='')=>{const item=make('img',cls);item.src=url;item.alt='';item.draggable=false;return item;};
  root.classList.add('christmas-game');
  root.addEventListener('pointerdown',()=>{if(phase>0)playLoopSound('christmas/ambience');});
  root.append(image(christmasAsset('room.webp'),'christmas-room'));
  const ambience=make('div','christmas-ambience');ambience.setAttribute('aria-hidden','true');
  for(let i=0;i<9;i++){
    const flake=make('i','christmas-window-snow');
    flake.style.setProperty('--left',String((i*43)%92)+'%');
    flake.style.setProperty('--delay',String(-i*.87)+'s');
    ambience.append(flake);
  }
  ambience.append(make('i','christmas-fire'),make('i','christmas-candle'));root.append(ambience);
  const header=make('header','christmas-header');
  const plaque=make('div','christmas-plaque');
  plaque.append(image(ornamentSource(8),'christmas-title-holly'),image(ornamentSource(7),'christmas-title-bow'),make('h1','','开心过圣诞'));
  const goBack=button('返回',back,'christmas-back');
  goBack.setAttribute('aria-label','返回消寒地图');
  header.append(goBack,plaque);
  const subtitle=make('p','christmas-subtitle','拖拽装饰 · 点亮圣诞');
  const musicPrompt=button('轻触开启圣诞音乐',()=>{if(!musicEnabled())setMusicEnabled(true);wakeAudio(true);},'christmas-music-prompt');
  const board=make('div','christmas-board');
  board.setAttribute('aria-label','圣诞树装饰区');
  const tree=image(christmasAsset('tree.webp'),'christmas-tree');
  const halo=make('div','christmas-halo');
  const ornaments=make('div','christmas-placed');
  const ring=make('div','christmas-ring');
  const lights=make('div','christmas-lights');lights.setAttribute('aria-hidden','true');
  const magic=make('div','christmas-magic');magic.setAttribute('aria-hidden','true');
  const celebration=make('div','christmas-celebration');
  celebration.append(image(ornamentSource(7)),make('h2','','圣诞快乐'));
  const hint=make('p','christmas-hint');hint.setAttribute('role','status');
  const guide=make('div','christmas-guide');
  guide.setAttribute('aria-hidden','true');guide.innerHTML=iconMarkup('hand');
  board.append(halo,tree,ornaments,lights,ring,magic,celebration,guide);
  const bottom=make('section','christmas-controls');
  const controls=make('div','christmas-switches');
  const music=button('',()=>{setMusicEnabled(!musicEnabled());updateControls();});
  const sound=button('',()=>{setSoundEnabled(!soundEnabled());if(phase>0)playLoopSound('christmas/ambience');updateControls();});
  const animation=button('',()=>{motion=!motion;try{localStorage.setItem('spring:christmas:motion',motion?'on':'off');}catch{}updateControls();});
  controls.append(sound,animation,music);
  root.append(header,subtitle,musicPrompt,board,hint,bottom,controls);
  let guided=false;
  try{guided=sessionStorage.getItem('spring:christmas:guide')==='seen';}catch{}
  const rings=[];
  const ringOrder=[[19,1,0,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18],
    [[.19,.17],[.33,.12],[.5,.095],[.66,.12],[.79,.16],[.89,.25],[.92,.36],[.9,.46],[.9,.57],[.87,.68],[.83,.78],[.73,.86],[.58,.9],[.43,.9],[.28,.87],[.17,.8],[.09,.69],[.075,.57],[.075,.45],[.085,.32]]];
  function placeAt(el,x,y,treeRelative=false){
    if(treeRelative){
      const {sx,sy}=fit();
      x=.5+(x-.5)*sx;y=.52+(y-.52)*sy;
    }
    el.style.left=x*100+'%';el.style.top=y*100+'%';
  }
  const fit=()=>christmasFit(board.clientWidth||360,board.clientHeight||640);
  ringOrder[0].forEach((item,i)=>{
    const node=ornamentButton(item);
    placeAt(node,...ringOrder[1][i]);node.style.animationDelay=i*35+'ms';ring.append(node);rings.push(node);
  });

  function updateControls(){
    const set=(el,name,state)=>{el.textContent=name+' '+(state?'开':'关');el.setAttribute('aria-pressed',String(state));};
    set(music,'音乐',musicEnabled());set(sound,'音效',soundEnabled());set(animation,'动画',motion);
    root.classList.toggle('no-motion',!motion);
    musicPrompt.hidden=!musicEnabled()||musicPlaying();
  }
  function ornamentButton(item){
    const node=button('',()=>{if(phase<1||phase>2)return;picked=item;select(null);updatePicked();},'christmas-ornament');
    node.dataset.item=item;node.setAttribute('aria-label',christmasNames[item]);node.append(image(ornamentSource(item)));
    node.addEventListener('pointerdown',e=>{
      if(phase<1||phase>2||gesture||e.button!==0)return;
      gesture={type:'new',item,id:e.pointerId,owner:node,startX:e.clientX,startY:e.clientY,active:false,fromTray:node.parentElement?.classList.contains('christmas-tray')};
      node.setPointerCapture(e.pointerId);
    });
    node.addEventListener('pointermove',move);
    node.addEventListener('pointerup',end);
    node.addEventListener('pointercancel',cancel);
    return node;
  }
  function updatePicked(){
    root.querySelectorAll('.christmas-ornament').forEach(node=>node.setAttribute('aria-pressed',String(Number(node.dataset.item)===picked)));
  }
  const nodes=new Map();
  function syncPieces(){
    for(const [id,node] of nodes)if(!pieces.some(p=>p.id===id)){node.remove();nodes.delete(id);}
    pieces.forEach(p=>{
      let node=nodes.get(p.id);
      if(!node){node=image(ornamentSource(p.item),'christmas-piece');node.dataset.piece=p.id;node.dataset.item=p.item;nodes.set(p.id,node);}
      placeAt(node,p.x,p.y,true);
      node.style.width=ornamentSize*p.scale+'%';
      node.style.rotate=p.angle+'rad';
      node.classList.toggle('selected',selected===p.id&&phase===2);
      ornaments.append(node);
    });
  }
  const selection=make('div','christmas-selection');selection.hidden=true;
  const handles=Array.from({length:4},(_,i)=>{
    const corner=button('',()=>{},'christmas-handle');corner.tabIndex=-1;corner.dataset.corner=i;corner.setAttribute('aria-label','拖动改变装饰大小');return corner;
  });
  const mini=make('div','christmas-mini');
  mini.append(button('移除',()=>edit('delete')));
  selection.append(...handles,mini);board.append(selection);
  function showSelection(){
    const piece=pieces.find(p=>p.id===selected);
    selection.hidden=!piece||phase!==2;
    if(selection.hidden)return;
    placeAt(selection,piece.x,piece.y,true);
    selection.style.width=ornamentSize*piece.scale+'%';
    selection.style.rotate=piece.angle+'rad';
    mini.style.rotate=-piece.angle+'rad';
  }
  function select(id){selected=id;syncPieces();showSelection();}
  function edit(op){
    const p=pieces.find(x=>x.id===selected);
    if(!p||phase!==2){hint.textContent='先点选树上的一个装饰。';return;}
    snapshot();
    if(op==='delete'){pieces=pieces.filter(x=>x!==p);selected=null;play('remove');}
    if(op==='minus'){p.scale=clamp(p.scale*.85,.4,2);play('shrink');}
    if(op==='plus'){p.scale=clamp(p.scale*1.18,.4,2);play('grow');}
    if(op==='rotate'){p.angle=normalizeAngle(p.angle+Math.PI/6);play('turn');}
    syncPieces();showSelection();persist();
  }
  function undo(){
    if(!history.length)return;
    pieces=history.pop();select(null);
    if(!pieces.length){phase=1;render();}
    else if(phase===1){phase=2;render();}
    play('remove');persist();
  }
  function reset(){
    const prompt=make('dialog','christmas-confirm');
    prompt.append(make('p','','要重新装饰圣诞树吗？'),
      button('取消',()=>prompt.close()),button('确认',()=>{
        snapshot();pieces=[];lit=false;selected=null;picked=null;phase=1;persist();play('remove');prompt.close();render();
      },'christmas-red'));
    root.append(prompt);prompt.addEventListener('close',()=>prompt.remove(),{once:true});prompt.showModal();
  }
  function point(e){
    const b=board.getBoundingClientRect();
    const {sx,sy}=fit();
    return {x:.5+((e.clientX-b.left)/b.width-.5)/sx,y:.52+((e.clientY-b.top)/b.height-.52)/sy};
  }
  function commit(item,p){
    if(!onChristmasTree(p.x,p.y)){hint.textContent='把装饰拖回树冠里吧。';return;}
    if(pieces.length>=christmasLimit){hint.textContent='树上已经挂满啦，移除一个再试。';return;}
    snapshot();
    const piece={id:'o'+(++serial).toString(36),item,x:p.x,y:p.y,scale:1,angle:0};
    pieces.push(piece);picked=null;selected=piece.id;
    if(phase===1){phase=2;render();}else{syncPieces();showSelection();updatePicked();}
    placed(piece);persist();
  }
  function placed(piece){
    play(material[piece.item]);
    const node=nodes.get(piece.id);
    if(!motion)return;
    node?.animate([{scale:1.19},{scale:.94},{scale:1}],{duration:330});
    const star=image(ornamentSource(0),'christmas-place-spark');placeAt(star,piece.x,piece.y-.045,true);board.append(star);
    const event=star.animate([{opacity:.9,transform:'translate(-50%,0) scale(.6)'},{opacity:0,transform:'translate(-50%,-28px) scale(1.2)'}],{duration:550});
    event.onfinish=()=>star.remove();
  }
  function clearGhost(){preview?.remove();preview=undefined;}
  function move(e){
    if(!gesture)return;
    const p=point(e);
    if(gesture.type==='new'){
      if(e.pointerId!==gesture.id)return;
      const dx=e.clientX-gesture.startX,dy=e.clientY-gesture.startY;
      if(!gesture.active){
        if(Math.hypot(dx,dy)<7 || (gesture.fromTray&&Math.abs(dx)>Math.abs(dy)*1.2))return;
        gesture.active=true;guided=true;guide.hidden=true;
        try{sessionStorage.setItem('spring:christmas:guide','seen');}catch{}
        preview=image(ornamentSource(gesture.item),'christmas-ghost');root.append(preview);play('move');
      }
      preview.style.left=e.clientX+'px';preview.style.top=e.clientY+'px';return;
    }
    if(!gesture.pointers.has(e.pointerId))return;
    gesture.pointers.set(e.pointerId,e);
    const values=[...gesture.pointers.values()];
    const target=gesture.target;
    if(values.length===2){
      const [a,b]=values;
      const m=metrics(a,b);
      target.scale=clamp(gesture.pinch.scale*m.distance/gesture.pinch.distance,.4,2);
      target.angle=normalizeAngle(gesture.pinch.angle+m.angle-gesture.pinch.startAngle);
    }else if(!gesture.pinch){
      if(gesture.type==='resize'){
        const size=Math.hypot((p.x-target.x)*board.clientWidth,(p.y-target.y)*board.clientHeight);
        target.scale=clamp(gesture.original.scale*size/gesture.radius,.4,2);
      }else{
        target.x=clamp(p.x-gesture.offset.x,0,1);target.y=clamp(p.y-gesture.offset.y,0,1);
      }
    }
    if(!gesture.moved&&performance.now()-lastMoveSound>180){lastMoveSound=performance.now();play('move');}
    gesture.moved=true;syncPieces();showSelection();
  }
  const metrics=(a,b)=>({distance:Math.max(1,Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY)),angle:Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX)});
  board.addEventListener('pointerdown',e=>{
    if(e.button!==0||phase<1||phase>2||e.target.closest('button:not(.christmas-handle)'))return;
    if(gesture&&gesture.type!=='new'&&gesture.pointers.size===1){
      gesture.pointers.set(e.pointerId,e);board.setPointerCapture(e.pointerId);
      const m=metrics(...gesture.pointers.values());
      gesture.pinch={...m,startAngle:m.angle,scale:gesture.target.scale,angle:gesture.target.angle};return;
    }
    if(gesture)return;
    const p=point(e);
    if(picked!==null&&e.target.dataset.corner===undefined){commit(picked,p);return;}
    const target=pieces.find(piece=>piece.id===(e.target.dataset.piece??(e.target.dataset.corner!==undefined?selected:null)));
    if(target){
      select(target.id);board.setPointerCapture(e.pointerId);play('select');
      gesture={type:e.target.dataset.corner!==undefined?'resize':'move',target,original:{...target},before:copy(pieces),pointers:new Map([[e.pointerId,e]]),offset:{x:p.x-target.x,y:p.y-target.y},
        radius:Math.max(1,Math.hypot((p.x-target.x)*board.clientWidth,(p.y-target.y)*board.clientHeight))};
    }else select(null);
  });
  function end(e){
    if(!gesture)return;
    if(gesture.type==='new'){
      if(gesture.id!==e.pointerId)return;
      const {item,active,owner}=gesture;gesture=null;clearGhost();
      if(active){
        owner.addEventListener('click',event=>event.stopImmediatePropagation(),{capture:true,once:true});
        commit(item,point(e));
      }
      return;
    }
    if(!gesture.pointers.delete(e.pointerId)||gesture.pointers.size)return;
    const {target,original,before,moved}=gesture;gesture=null;
    if(!moved)return;
    if(!onChristmasTree(target.x,target.y)){Object.assign(target,original);syncPieces();showSelection();return;}
    history.push(before);if(history.length>40)history.shift();
    placed(target);persist();
  }
  function cancel(e){
    if(!gesture)return;
    if(gesture.type==='new'&&gesture.id!==e.pointerId)return;
    if(gesture.target)Object.assign(gesture.target,gesture.original);
    gesture=null;clearGhost();syncPieces();showSelection();
  }
  board.addEventListener('pointermove',move);board.addEventListener('pointerup',end);board.addEventListener('pointercancel',cancel);

  function renderLights(){
    lights.replaceChildren();
    const custom=pieces.filter(p=>p.item===1);
    let bulbs;
    if(custom.length){
      bulbs=custom.flatMap(p=>Array.from({length:5},(_,i)=>{
        const dx=(i-2)*.018*p.scale,dy=(i===0||i===4?-.008:.006)*p.scale;
        return {x:p.x+dx*Math.cos(p.angle)-dy*Math.sin(p.angle),y:p.y+(.5625)*(dx*Math.sin(p.angle)+dy*Math.cos(p.angle)),color:['#ffdd7e','#ffc985','#d8ffcb'][i%3]};
      })).sort((a,b)=>b.y-a.y);
    }else{
      const wire=document.createElementNS('http://www.w3.org/2000/svg','svg');
      wire.setAttribute('viewBox','0 0 360 640');wire.setAttribute('preserveAspectRatio','none');
      for(const row of [holidayBulbs.slice(0,12),holidayBulbs.slice(12,22),holidayBulbs.slice(22)]){
        const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');
        const {sx,sy}=fit();
        line.setAttribute('points',row.map(p=>[(.5+(p.x-.5)*sx)*360,(.52+(p.y-.52)*sy)*640].join(',')).join(' '));wire.append(line);
      }
      lights.append(wire);bulbs=holidayBulbs;
    }
    bulbs.forEach(({x,y,color},i)=>{
      const lamp=make('i','christmas-lamp');placeAt(lamp,x,y,true);
      lamp.style.setProperty('--lamp',color);lamp.style.setProperty('--delay',(.2+i*1.18/bulbs.length)+'s');
      lights.append(lamp);
    });
    const star=pieces.find(p=>p.item===0&&p.y<.37);
    const upper=make('i','christmas-star-glow');placeAt(upper,star?.x??.5,star?.y??.195,true);lights.append(upper);
    magic.replaceChildren();
    for(let i=0;i<18;i++){
      const node=image(ornamentSource(i%6===0?5:0),'christmas-spark');
      placeAt(node,.13+((i*47)%73)/100,.19+((i*31)%58)/100);
      node.style.setProperty('--delay',(1.48+i*.075)+'s');magic.append(node);
    }
  }

  function light(){
    if(phase!==3||animating)return;
    animating=true;lit=true;phase=4;selected=null;persist();render();
    duckChristmasMusic(true);
    play('switch');
    for(const [at,sound] of [[250,'light-low'],[700,'light-mid'],[1150,'light-high'],[1570,'shine'],[2150,'celebrate']])timers.push(setTimeout(()=>play(sound),at));
    timers.push(setTimeout(()=>{animating=false;duckChristmasMusic(false);render();ready(true);},motion?2900:2300));
  }
  function retry(){
    timers.forEach(clearTimeout);timers=[];animating=false;duckChristmasMusic(false);
    phase=1;lit=false;pieces=[];history=[];selected=picked=null;persist();render();ready(false);
  }
  function render(){
    root.dataset.phase=String(phase);
    root.classList.toggle('is-lit',lit);
    subtitle.hidden=phase!==0;
    ring.hidden=phase>1;guide.hidden=phase!==1||guided||!motion;
    ring.setAttribute('aria-hidden',phase===0?'true':'false');
    rings.forEach(node=>node.tabIndex=phase===1?0:-1);
    celebration.hidden=!lit;
    lights.hidden=!lit;magic.hidden=!lit;
    if(lit&&!lights.childNodes.length)renderLights();
    if(!lit){lights.replaceChildren();magic.replaceChildren();}
    syncPieces();showSelection();
    bottom.replaceChildren();
    if(phase===0){
      hint.textContent='BGM：舒缓圣诞音乐';
      const start=button('开始装饰',()=>{wakeAudio(true);phase=1;playLoopSound('christmas/ambience');play('select');persist();render();},'christmas-red christmas-start');
      start.append(image(ornamentSource(7),'christmas-start-bow'));
      bottom.append(start);
    }else if(phase===1){
      hint.textContent='选一个喜欢的装饰，拖到圣诞树上吧！';
      if(history.length)bottom.append(button('撤销',undo));
    }else if(phase===2){
      hint.textContent='点选挂件可编辑，拖动可换位置。';
      const shelf=make('div','christmas-shelf');
      const tray=make('div','christmas-tray');
      const dots=make('div','christmas-dots');
      const updatePage=next=>{
        page=clamp(next,0,3);
        tray.scrollTo({left:tray.children[page*5].offsetLeft,behavior:motion?'smooth':'instant'});
        Array.from(dots.children).forEach((node,i)=>node.setAttribute('aria-current',i===page?'true':'false'));
      };
      christmasNames.forEach((_,i)=>tray.append(ornamentButton(i)));
      for(let i=0;i<4;i++){const dot=button('',()=>updatePage(i));dot.setAttribute('aria-label','素材第 '+(i+1)+' 页');dots.append(dot);}
      tray.addEventListener('scroll',()=>{
        page=clamp(Math.round(tray.scrollLeft/(tray.children[5].offsetLeft-tray.children[0].offsetLeft)),0,3);
        Array.from(dots.children).forEach((node,i)=>node.setAttribute('aria-current',i===page?'true':'false'));
      },{passive:true});
      shelf.append(button('‹',()=>updatePage(page-1),'christmas-arrow'),tray,button('›',()=>updatePage(page+1),'christmas-arrow'));
      const tools=make('div','christmas-tools');
      tools.append(button('缩小',()=>edit('minus')),button('放大',()=>edit('plus')),button('旋转',()=>edit('rotate')),button('撤销',undo),button('重置',reset),button('完成',()=>{
        if(!pieces.length)return;
        select(null);phase=3;persist();play('finish');render();
      },'christmas-red'));
      bottom.append(shelf,dots,tools);
      requestAnimationFrame(()=>{if(tray.isConnected&&page)updatePage(page);});
      updatePicked();
    }else if(phase===3){
      hint.textContent='你的圣诞树准备好啦，快来点亮它吧！';
      const illuminate=button('点亮',light,'christmas-red christmas-light');
      illuminate.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 28 28"><path d="M9 18c0-3-4-4-4-8a9 9 0 0 1 18 0c0 4-4 5-4 8v3H9z" fill="#ffda75"/><path d="M11 24h6M12 27h4" stroke="#ffe9aa" stroke-width="2" stroke-linecap="round"/><path d="M12 19v-6l-2-2m6 8v-6l2-2" stroke="#e59748" stroke-width="1.5" fill="none"/></svg>');
      bottom.append(button('返回编辑',()=>{phase=2;persist();render();}),illuminate);
    }else{
      hint.textContent=christmasQuote;
      const replay=button('再玩一次',retry),download=button('保存作品',()=>save(data()),'christmas-red');
      replay.disabled=download.disabled=animating;bottom.append(replay,download);
    }
    updateControls();
  }
  const resize=new ResizeObserver(()=>{syncPieces();showSelection();if(lit&&phase===4)renderLights();});
  resize.observe(board);
  preloadChristmasSounds();
  document.addEventListener('spring-audiochange',updateControls);
  render();
  if(lit)queueMicrotask(()=>{if(root.isConnected)ready(true);});
  return {data,destroy(){
    resize.disconnect();document.removeEventListener('spring-audiochange',updateControls);
    timers.forEach(clearTimeout);clearGhost();duckChristmasMusic(false);stopLoopSound(true);
  }};
}
