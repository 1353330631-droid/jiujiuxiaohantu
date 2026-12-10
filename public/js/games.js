import {feedback as triggerFeedback} from './feedback.js';
import {artwork,canvas,iconMarkup,make,permutation,inside} from './media.js';
import {ink,paper,palette,colors,seeds,path,oval,rect,text,symbol,background,paintBase,drawStrokes,bossArt,plantArt,matchThemes,connectThemes,catchThemes} from './art.js';
import {brushWidths,paintColors,paintBucket,paintLayers} from './paint.js';
import {memoryImage,memoryLabels,renovationRooms,props,roomItemCount,roomImage,propImage,spotImage,sceneImage,imageElement,drawRenovation,spotPoints,createSpotPair} from './scenes.js';

function padded(value) {return String(value).padStart(2,'0');}
function tool(label,icon,handler) {
  const button=make('button','tool-button');
  button.type='button';button.innerHTML=`${iconMarkup(icon)}<span></span>`;
  button.querySelector('span').textContent=label;
  button.addEventListener('click',handler);
  return button;
}
function meter(root,total,unit) {
  const status=make('div','game-meter');
  status.innerHTML='<div aria-hidden="true"><span>本局进度</span><strong></strong></div><progress></progress><span class="sr-only" role="status"></span>';
  const fill=status.querySelector('progress');fill.max=total;fill.setAttribute('aria-label','本局进度');
  root.append(status);
  return value=>{
    const count=Math.min(value,total);
    fill.value=count;
    status.querySelector('strong').textContent=`${padded(count)} / ${padded(total)}`;
    status.querySelector('[role="status"]').textContent=`已完成 ${count} / ${total} ${unit}`;
  };
}
function point(e,board){
  const b=board.getBoundingClientRect();
  return [Math.max(0,Math.min(480,Math.round((e.clientX-b.left)/b.width*480*10)/10)),
    Math.max(0,Math.min(board.height,Math.round((e.clientY-b.top)/b.height*board.height*10)/10))];
}
function motif(name,color,size=74) {
  const art=canvas(100);symbol(art.getContext('2d'),name,50,50,size,color);
  art.setAttribute('aria-hidden','true');return art;
}
const motifLabels={
  dumpling:'饺子',cup:'茶杯',cookie:'饼干',bread:'面包',soup:'汤碗',cake:'蛋糕',rabbit:'兔子',cat:'猫咪',owl:'猫头鹰',fox:'狐狸',fish:'小鱼',bird:'小鸟',
  book:'书本',lamp:'台灯',pencil:'铅笔',window:'窗户',clock:'时钟',house:'小屋',plant:'盆栽',candle:'蜡烛',orange:'橘子',apple:'苹果',pear:'梨',berry:'浆果',plum:'李子',
  leaf:'叶子',mittens:'手套',mitten:'手套',scarf:'围巾',heart:'爱心',star:'星星',flower:'小花',snow:'雪花',smile:'笑脸',wink:'眨眼',cloud:'云朵',spark:'闪光',sun:'太阳',
  candy:'糖果',pine:'松树',tulip:'郁金香',petal:'花瓣',gift:'礼盒',coin:'金钱花',bell:'铃铛',knot:'吉祥结',lantern:'灯笼',rain:'雨滴',broom:'扫帚',redpack:'红包',
};
const motifPalette=[colors.rose,colors.butter,colors.blue,colors.green,colors.plum,colors.tan,colors.red,colors.sage];
const elementLabel=name=>motifLabels[name]??'装饰';

function painting(root,day,ready) {
  const base=canvas(),overlay=canvas(),saved=canvas();
  const overlayCtx=overlay.getContext('2d');
  const savedCtx=saved.getContext('2d',{willReadFrequently:true});
  const composite=canvas().getContext('2d',{willReadFrequently:true});
  const stage=make('div','canvas-stage draw-stage');
  stage.append(base,overlay);root.append(stage);
  paintBase(base.getContext('2d'),day.index);
  overlay.setAttribute('aria-label','绘画画布');

  const controls=make('div','paint-controls');
  const swatches=make('div','swatches');
  const actions=make('div','game-tools');
  const widths=make('div','brush-widths');
  const feedback=make('p','paint-feedback','选颜色后绘画，也可以切换到填色。');
  feedback.setAttribute('role','status');
  controls.append(make('div','paint-label','颜色与画笔'),swatches,widths,actions,feedback);root.append(controls);
  let color=paintColors[0][1],width=16,mode='brush',active,activePointer,frame=0,cursor=0;
  const history=[];
  const operations=()=>{
    const changes=history.slice(0,cursor);
    return changes.slice(changes.lastIndexOf(null)+1);
  };
  function render(){
    overlayCtx.clearRect(0,0,480,480);overlayCtx.drawImage(saved,0,0);
    if(active)drawStrokes(overlayCtx,[active]);
  }
  function refresh(){
    const changes=operations();
    paintLayers(savedCtx,base,changes,composite);render();
    ready(changes.some(item=>!item.erase));
    undo.disabled=cursor===0;redo.disabled=cursor===history.length;clear.disabled=changes.length===0;
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});}
  function add(item){history.splice(cursor,history.length-cursor,item);cursor=history.length;refresh();}
  function modeTo(next){
    mode=next;fill.setAttribute('aria-pressed',String(mode==='fill'));eraser.setAttribute('aria-pressed',String(mode==='erase'));
    overlay.classList.toggle('fill-cursor',mode==='fill');
    feedback.textContent=mode==='fill'?'点进封闭区域即可填色。':mode==='erase'?'拖动擦除画上去的颜色。':'拖动手指绘画。';
  }
  paintColors.forEach(([label,shade],index)=>{
    const swatch=make('button','swatch');swatch.type='button';swatch.style.setProperty('--swatch',shade);
    swatch.setAttribute('aria-label',label);swatch.setAttribute('aria-pressed',String(index===0));
    swatch.addEventListener('click',()=>{
      color=shade;if(mode==='erase')modeTo('brush');
      for(const item of swatches.children)item.setAttribute('aria-pressed',String(item===swatch));
    });
    swatches.append(swatch);
  });
  brushWidths.forEach(px=>{
    const item=make('button','brush-size',px+'px');item.type='button';
    item.setAttribute('aria-label','画笔 '+px+' 像素');item.setAttribute('aria-pressed',String(px===width));
    item.addEventListener('click',()=>{
      width=px;modeTo('brush');
      for(const el of widths.children)el.setAttribute('aria-pressed',String(el===item));
    });
    widths.append(item);
  });
  const fill=tool('点按填色','paint',()=>modeTo(mode==='fill'?'brush':'fill'));
  const eraser=tool('橡皮擦','eraser',()=>modeTo(mode==='erase'?'brush':'erase'));
  const undo=tool('撤销','undo',()=>{if(cursor){cursor--;refresh();}});
  const redo=tool('重做','redo',()=>{if(cursor<history.length){cursor++;refresh();}});
  const clear=tool('清空','trash',()=>add(null));
  fill.setAttribute('aria-pressed','false');eraser.setAttribute('aria-pressed','false');
  actions.append(fill,eraser,undo,redo,clear);
  function finish(event){
    if(event.pointerId!==activePointer||!active)return;
    const stroke=active;active=null;activePointer=null;add(stroke);
  }
  overlay.addEventListener('pointerdown',event=>{
    if(active||event.button>0)return;
    const changes=operations();
    if(changes.length>=350||changes.reduce((n,item)=>n+(item.points?.length??0),0)>=13600)return;
    event.preventDefault();
    const position=point(event,overlay);
    if(mode==='fill'){
      const spot=position.map(value=>Math.min(479,Math.floor(value)));
      if(paintBucket(savedCtx,base,spot,color,composite)){add({kind:'fill',point:spot,color});triggerFeedback('fill',overlay,spot);feedback.textContent='填好啦。';}
      else feedback.textContent='选另一种颜色，点进封闭轮廓的内部试试。';
      return;
    }
    activePointer=event.pointerId;overlay.setPointerCapture(event.pointerId);
    active={color,width,erase:mode==='erase',points:[position]};triggerFeedback(active.erase?'erase':'brush',overlay,position);schedule();
  });
  overlay.addEventListener('pointermove',event=>{
    if(!active||activePointer!==event.pointerId)return;
    const coalesced=event.getCoalescedEvents?.();
    for(const move of coalesced?.length?coalesced:[event]){
      if(active.points.length>=350)break;
      const coord=point(move,overlay),last=active.points.at(-1);
      if(Math.hypot(coord[0]-last[0],coord[1]-last[1])>=1)active.points.push(coord);
    }
    schedule();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])overlay.addEventListener(name,finish);
  refresh();
  return {data:()=>({strokes:operations()}),destroy:()=>cancelAnimationFrame(frame)};
}

function boss(root,day,ready) {
  let count=0;
  const action=make('button','boss-action');
  action.type='button';action.setAttribute('aria-label','点击小老板解压');
  const drawing=canvas();const pop=make('span','boss-pop');pop.setAttribute('aria-hidden','true');
  action.append(drawing,pop);root.append(action);const update=meter(root,30,'次');
  const ctx=drawing.getContext('2d');bossArt(ctx,count);update(count);
  action.addEventListener('click',event=>{
    triggerFeedback('boss',drawing,event.detail?point(event,drawing):undefined);
    count++;update(count);bossArt(ctx,count);ready(count>=day.target);
    pop.textContent=count%2?'啪！':'嘭！';
    action.classList.remove('bop');void action.offsetWidth;action.classList.add('bop');
  });
  return {data:()=>({count:Math.min(count,10000)})};
}

function puzzle(root,day,ready,preview) {
  const grid=make('div','puzzle-board');grid.setAttribute('aria-label','九宫格拼图');
  const update=meter(root,9,'块');
  root.append(grid);
  const help=make('div','game-tools');help.append(tool('查看原图','image',()=>preview(day.art,day.title)));root.append(help);
  let order;
  do {order=permutation(9);}while(order.every((n,i)=>n===i));
  let selected=null,pointer=null,skip=0;
  const tiles=Array.from({length:9},(_,i)=>{
    const tile=make('button','puzzle-tile');tile.type='button';tile.dataset.slot=i;
    tile.style.backgroundImage=`url(${day.art})`;grid.append(tile);return tile;
  });
  function render(){
    const score=order.filter((value,index)=>value===index).length;
    grid.classList.toggle('solved',score===9);
    tiles.forEach((tile,index)=>{
      const id=order[index];tile.style.backgroundPosition=`${id%3*50}% ${Math.floor(id/3)*50}%`;
      tile.classList.toggle('in-place',id===index);
      tile.setAttribute('aria-pressed',String(selected===index));
      tile.setAttribute('aria-label',`位置 ${index+1}，碎片 ${id+1}${id===index?'，已归位':''}`);
      tile.disabled=score===9;
    });
    update(score);ready(score===9);
  }
  function swap(from,to){
    [order[from],order[to]]=[order[to],order[from]];selected=null;render();
    triggerFeedback(order[to]===to||order[from]===from?'puzzle':'tile',tiles[to]);
  }
  grid.addEventListener('click',e=>{
    const tile=e.target.closest('.puzzle-tile');if(!tile||performance.now()<skip)return;
    const index=Number(tile.dataset.slot);
    if(selected===null||selected===index){selected=selected===index?null:index;render();triggerFeedback('tile',tile);}
    else swap(selected,index);
  });
  grid.addEventListener('pointerdown',event=>{
    const tile=event.target.closest('.puzzle-tile');
    if(tile&&!tile.disabled){pointer={id:event.pointerId,slot:Number(tile.dataset.slot),x:event.clientX,y:event.clientY};}
  });
  grid.addEventListener('pointermove',event=>{
    if(pointer?.id===event.pointerId&&!grid.hasPointerCapture(event.pointerId)
       &&Math.hypot(pointer.x-event.clientX,pointer.y-event.clientY)>10)grid.setPointerCapture(event.pointerId);
  });
  grid.addEventListener('pointerup',event=>{
    if(pointer?.id!==event.pointerId)return;
    const tile=document.elementFromPoint(event.clientX,event.clientY)?.closest('.puzzle-tile');
    if(tile&&grid.contains(tile)&&Math.hypot(pointer.x-event.clientX,pointer.y-event.clientY)>12){
      const next=Number(tile.dataset.slot);
      if(next!==pointer.slot)swap(pointer.slot,next);
      skip=performance.now()+280;
    }
    pointer=null;
  });
  grid.addEventListener('pointercancel',()=>{pointer=null;});
  render();
  return {data:()=>({board:order})};
}

function memory(root,day,ready) {
  const update=meter(root,6,'对');
  const grid=make('div','memory-board');root.append(grid);
  const values=permutation(12).map(value=>value%6);
  const found=new Set();let flipped=[],timeout;
  const cards=values.map((value,index)=>{
    const button=make('button','memory-card');button.type='button';
    const front=make('span','memory-front');front.append(motif('snow','#91a99a',50));
    const back=make('span','memory-back');back.append(imageElement(memoryImage(day.index,value)));
    button.append(front,back);grid.append(button);
    button.addEventListener('click',()=>{
      if(found.has(value)||flipped.includes(index)||flipped.length===2)return;
      flipped.push(index);render();
      if(flipped.length<2){triggerFeedback('flip',button);return;}
      if(values[flipped[0]]===values[flipped[1]]){
        found.add(value);flipped=[];render();triggerFeedback('pair',button);
      }else{
        triggerFeedback('flip',button);
        timeout=setTimeout(()=>{flipped=[];render();triggerFeedback('mismatch',button);},690);
      }
    });
    return button;
  });
  function render(){
    cards.forEach((button,index)=>{
      const value=values[index];const matched=found.has(value);const visible=matched||flipped.includes(index);
      button.classList.toggle('is-flipped',visible);
      button.classList.toggle('matched',matched);button.disabled=matched;
      button.setAttribute('aria-label',visible?memoryLabels[day.index][value]:`翻开第 ${index+1} 张牌`);
    });
    update(found.size);ready(found.size===6);
  }
  render();return {data:()=>({cards:2,keys:[...found]}),destroy:()=>clearTimeout(timeout)};
}

export function matches(board) {
  const found=new Set();
  for(let row=0;row<6;row++)for(let col=0;col<6;col++){
    const i=row*6+col;const value=board[i];
    if(col<=3&&board[i+1]===value&&board[i+2]===value){found.add(i);found.add(i+1);found.add(i+2);}
    if(row<=3&&board[i+6]===value&&board[i+12]===value){found.add(i);found.add(i+6);found.add(i+12);}
  }
  return found;
}
function possible(board) {
  for(let i=0;i<36;i++)for(const shift of (i%6===5?[6]:[1,6])){
    const j=i+shift;
    if(j>=36||board[i]===board[j])continue;
    [board[i],board[j]]=[board[j],board[i]];
    const quality=matches(board).size;
    [board[i],board[j]]=[board[j],board[i]];
    if(quality)return true;
  }
  return false;
}
function freshBoard() {
  let board;
  do {
    board=[];
    for(let i=0;i<36;i++){
      const options=[0,1,2,3,4,5].filter(n=>!(i%6>1&&n===board[i-1]&&n===board[i-2])&&!(i>=12&&n===board[i-6]&&n===board[i-12]));
      board.push(options[Math.floor(Math.random()*options.length)]);
    }
  }while(!possible(board));
  return board;
}
function matchThree(root,day,ready) {
  const update=meter(root,day.target,'个');
  const grid=make('div','match-board');grid.setAttribute('aria-label','三消棋盘');root.append(grid);
  const message=make('p','play-note','三个或以上相同图案连成一线。');message.setAttribute('role','status');root.append(message);
  let board=freshBoard(),selected=null,busy=false,removed=0,timer;
  const cards=board.map((_,index)=>{
    const button=make('button','match-square');button.type='button';grid.append(button);
    button.addEventListener('click',()=>choose(index));return button;
  });
  function render() {
    cards.forEach((button,i)=>{
      const value=board[i];
      button.replaceChildren(motif(matchThemes[day.index][value],motifPalette[value],85));
      button.setAttribute('aria-label',`第 ${i+1} 格，${elementLabel(matchThemes[day.index][value])}`);
      button.setAttribute('aria-pressed',String(i===selected));
    });
    update(removed);ready(removed>=day.target);
  }
  function cascade(hit){
    hit.forEach(index=>cards[index].classList.add('vanish'));
    const cleared=[...hit];triggerFeedback('match',cards[cleared[Math.floor(cleared.length/2)]],undefined,'+'+hit.size);
    removed+=hit.size;
    timer=setTimeout(()=>{
      for(let col=0;col<6;col++){
        const left=[];
        for(let row=0;row<6;row++){const i=row*6+col;if(!hit.has(i))left.push(board[i]);}
        while(left.length<6)left.unshift(Math.floor(Math.random()*6));
        left.forEach((value,row)=>{board[row*6+col]=value;});
      }
      hit.forEach(index=>cards[index].classList.remove('vanish'));
      render();
      const again=matches(board);
      if(again.size)cascade(again);
      else {
        if(!possible(board)){board=freshBoard();message.textContent='已经重新排好，有新的组合可以消除。';render();}
        busy=false;
      }
    },180);
  }
  function choose(index){
    if(busy)return;
    if(selected===null||selected===index){selected=selected===index?null:index;render();return;}
    const from=selected;selected=null;
    if(!(Math.abs(from-index)===6||Math.floor(from/6)===Math.floor(index/6)&&Math.abs(from-index)===1)){selected=index;render();return;}
    [board[from],board[index]]=[board[index],board[from]];
    const hits=matches(board);
    if(!hits.size){[board[from],board[index]]=[board[index],board[from]];message.textContent='这一对没有连成三个，再试一个组合。';render();triggerFeedback('mismatch',cards[index]);return;}
    message.textContent='好棒，消掉了一组小烦恼。';busy=true;render();cascade(hits);
  }
  render();return {data:()=>({count:removed}),destroy:()=>clearTimeout(timer)};
}

function decorating(root,day,ready) {
  const room=renovationRooms[day.index];
  const update=meter(root,day.target,'件');
  const board=canvas(),ctx=board.getContext('2d');
  board.setAttribute('aria-label',room.name+'，拖动已经摆放的装饰');
  const stage=make('div','canvas-stage touch-board renovation-stage');stage.append(board);root.append(stage);
  const note=make('p','play-note','装饰正在加载…');note.setAttribute('role','status');root.append(note);
  const shelf=make('section','decor-shelf');
  const shelfHead=make('div','decor-heading');
  const placed=make('span');
  shelfHead.append(make('strong','','新春家具与装饰'),placed);
  const tray=make('div','decor-tray'),tools=make('div','decor-tools');
  shelf.append(shelfHead,tray,tools);root.append(shelf);
  const pieces=[];
  let photo,itemImages=[],selected=-1,drag=null,disposed=false;
  const slider=(label,min,max,step,key)=>{
    const node=make('label','range-label',label),field=make('input');
    field.type='range';field.min=min;field.max=max;field.step=step;node.append(field);
    field.addEventListener('input',()=>{if(pieces[selected]){pieces[selected][key]=Number(field.value);render();}});
    field.addEventListener('change',()=>{const item=pieces[selected];if(item)triggerFeedback('adjust',board,[item.x,item.y]);});
    tools.append(node);return field;
  };
  const size=slider('大小',.45,2,.05,'scale'),rotation=slider('旋转',-180,180,5,'angle');
  const remove=tool('移除选中','trash',()=>{
    if(selected<0)return;
    const [piece]=pieces.splice(selected,1);selected=-1;render();
    triggerFeedback('erase',board,[piece.x,piece.y]);
  });
  tools.append(remove);
  function add(item,x,y,move=false){
    const found=pieces.findIndex(piece=>piece.item===item);
    if(found>=0){
      selected=found;
      if(move){pieces[found].x=x;pieces[found].y=y;}
    }else{
      pieces.push({item,x,y,scale:1,angle:0});selected=pieces.length-1;
    }
    render();
    const piece=pieces[selected], bounds=board.getBoundingClientRect();
    const yScreen=bounds.top+piece.y/480*bounds.height;
    triggerFeedback(found>=0?'adjust':'decorate',yScreen>=0&&yScreen<=innerHeight?board:buttons[item],[piece.x,piece.y]);
  }
  const buttons=room.items.map((global,item)=>{
    const name=props[global][0];
    const control=make('button','decor-item');control.type='button';control.disabled=true;
    control.setAttribute('aria-label','摆放'+name);
    control.append(imageElement(propImage(global)),make('span','decor-name',name));tray.append(control);
    let start,skip=0;
    control.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];control.setPointerCapture(e.pointerId);});
    control.addEventListener('pointerup',e=>{
      if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>12&&inside(e,board)){
        const [x,y]=point(e,board);add(item,x,y,true);skip=performance.now()+240;
      }
      start=null;
    });
    control.addEventListener('pointercancel',()=>{start=null;});
    control.addEventListener('click',()=>{
      if(performance.now()<skip)return;
      const x=87+pieces.length%5*77;
      const hanging=[15,16,17,18].includes(global);
      const y=hanging?103+pieces.length%3*35:global===3?400:322+Math.floor(pieces.length/5)*33;
      add(item,x,y);
    });
    return control;
  });

  function hitSize(piece){return props[room.items[piece.item]][1]*piece.scale/2;}
  function render(){
    drawRenovation(ctx,day.index,pieces,photo,itemImages);
    const picked=pieces[selected];
    if(picked){
      const radius=hitSize(picked);
      ctx.save();ctx.setLineDash([5,5]);oval(ctx,picked.x,picked.y,radius,radius,null,'#fff4cf',2.5);ctx.restore();
      size.value=picked.scale;rotation.value=picked.angle;
    }
    size.disabled=rotation.disabled=remove.disabled=!picked;
    const used=new Set(pieces.map(piece=>piece.item));
    buttons.forEach((control,item)=>{
      control.classList.toggle('is-placed',used.has(item));control.setAttribute('aria-pressed',String(picked?.item===item));
    });
    placed.textContent='已摆放 '+pieces.length+' / '+roomItemCount;
    update(pieces.length);ready(Boolean(photo)&&pieces.length>=day.target);
  }
  board.addEventListener('pointerdown',e=>{
    const [x,y]=point(e,board);
    selected=-1;
    for(let i=pieces.length-1;i>=0;i--){
      if(Math.hypot(x-pieces[i].x,y-pieces[i].y)<hitSize(pieces[i])){selected=i;break;}
    }
    const picked=pieces[selected];
    if(picked){drag={id:e.pointerId,dx:picked.x-x,dy:picked.y-y};board.setPointerCapture(e.pointerId);}
    render();
  });
  board.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||selected<0)return;
    const [x,y]=point(e,board),piece=pieces[selected];
    piece.x=Math.max(0,Math.min(480,x+drag.dx));piece.y=Math.max(0,Math.min(480,y+drag.dy));render();
  });
  board.addEventListener('pointerup',event=>{
    const piece=pieces[selected];
    if(drag?.id===event.pointerId&&piece)triggerFeedback('adjust',board,[piece.x,piece.y]);
    drag=null;
  });
  for(const type of ['pointercancel','lostpointercapture'])board.addEventListener(type,()=>{drag=null;});
  render();
  Promise.all([sceneImage(roomImage(day.index)),...room.items.map(index=>sceneImage(propImage(index)))]).then(([background,...images])=>{
    if(disposed)return;
    photo=background;itemImages=images;
    buttons.forEach(control=>{control.disabled=false;});
    note.textContent='点选家具即可摆放，也可以拖到房间里。选中家具后可旋转、缩放或移除。';
    render();
  }).catch(error=>{if(!disposed)note.textContent=error.message;});
  return {data:()=>({layout:2,pieces}),destroy:()=>{disposed=true;}};
}

function catching(root,day,ready) {
  const update=meter(root,day.target,'个');
  const lifeDisplay=make('div','catch-lives');lifeDisplay.setAttribute('role','status');
  const lifeTitle=make('span','', '剩余生命');
  const hearts=make('span','catch-hearts');hearts.setAttribute('aria-hidden','true');
  const lifeNumber=make('strong');
  lifeDisplay.append(lifeTitle,hearts,lifeNumber);root.append(lifeDisplay);

  const board=canvas(480,440);const ctx=board.getContext('2d');board.tabIndex=0;
  board.setAttribute('aria-label','左右移动篮子接住好运，避开炸弹和乌云');
  const stage=make('div','canvas-stage touch-board catch-stage');
  const lost=make('div','catch-result');lost.hidden=true;
  const lostTitle=make('strong','','三条命用完啦');
  const score=make('p');
  const restart=tool('重新开局','redo',()=>{begin();triggerFeedback('reset',board,[240,240]);});
  lost.append(lostTitle,score,restart);stage.append(board,lost);root.append(stage);
  const note=make('p','play-note');note.setAttribute('role','status');root.append(note);

  const essentials=['redpack','coin','fortune','gold','money','candy','dumpling','orange','cake','bread'];
  const featured=catchThemes[day.index];
  const initialHelp='接红包、金钱、福气和食物。炸弹、乌云各扣 1 条命，漏接好运不扣命。';
  let target,x,count,lives,last,wait,frame,items,spawned,phase,flash;
  let destroyed=false;
  function begin(){
    cancelAnimationFrame(frame);
    target=x=240;count=0;lives=3;last=0;wait=.15;items=[];spawned=0;flash=0;phase='playing';
    lost.hidden=true;note.textContent=initialHelp;paintLives();update(0);ready(false);
    render();frame=requestAnimationFrame(step);
  }
  function paintLives(){
    hearts.innerHTML=Array.from({length:3},(_,i)=>'<span class="'+(i<lives?'full':'empty')+'">'+iconMarkup('heart')+'</span>').join('');
    lifeNumber.textContent=lives+' / 3';
    lifeDisplay.setAttribute('aria-label','剩余生命 '+lives+' 条，共 3 条');
  }
  function setX(event){target=Math.max(48,Math.min(432,point(event,board)[0]));}
  board.addEventListener('pointerdown',event=>{
    if(phase!=='playing')return;
    board.setPointerCapture(event.pointerId);setX(event);
    if(event.pointerType==='mouse')board.focus({preventScroll:true});
  });
  board.addEventListener('pointermove',event=>{
    if(phase==='playing'&&(board.hasPointerCapture(event.pointerId)||event.pointerType==='mouse'))setX(event);
  });
  board.addEventListener('keydown',event=>{
    if(phase!=='playing'||(event.key!=='ArrowLeft'&&event.key!=='ArrowRight'))return;
    event.preventDefault();target=Math.max(48,Math.min(432,target+(event.key==='ArrowLeft'?-42:42)));
  });
  function spawn(){
    spawned++;
    const danger=spawned>=4&&(spawned%3===1||spawned%11===0);
    const pool=spawned%5===2?featured:essentials;
    const index=Math.floor(Math.random()*pool.length);
    const name=danger?(spawned%2===0?'bomb':'storm'):pool[index];
    items.push({x:44+Math.random()*392,y:-29,speed:133+day.index*4+Math.random()*52,
      name,danger,color:motifPalette[index%motifPalette.length]});
    wait=.47+Math.random()*.28;
  }
  function render(){
    background(ctx,flash>0?'#f3dcd7':'#f5e8d4');
    path(ctx,'M0 360 Q130 325 253 373 Q387 334 480 368 V480 H0Z','#edd5b6');
    symbol(ctx,'lantern',49,51,85,'#e8b6a8');symbol(ctx,'lantern',432,51,85,'#e8b6a8');
    for(const item of items)symbol(ctx,item.name,item.x,item.y,item.danger?66:58,item.color);
    path(ctx,'M'+(x-48)+' 378 Q'+x+' 334 '+(x+48)+' 378 M'+(x-48)+' 378 L'+(x-34)+' 423 H'+(x+34)+' L'+(x+48)+' 378 Z','#db9a78',ink,3);
    rect(ctx,x-52,372,104,13,6,'#efb384',ink,2);
  }
  function step(now){
    if(destroyed||phase!=='playing')return;
    const dt=Math.min(.045,(now-(last||now))/1000);last=now;wait-=dt;flash-=dt;
    if(wait<=0)spawn();
    x+=(target-x)*Math.min(1,dt*16);
    const collision=[];
    for(const item of items){
      const y=item.y;item.y+=item.speed*dt;
      if(y<374&&item.y>=374&&Math.abs(item.x-x)<53){collision.push(item);item.y=490;}
    }
    for(const item of collision){
      if(item.danger){
        lives--;flash=.25;paintLives();triggerFeedback('danger',board,[item.x,374],'−1');
        if(lives===0){
          phase='lost';score.textContent='这局接住了 '+count+' 个好运。';
          lost.hidden=false;note.textContent='三条生命已用完，重新开局即可再挑战。';ready(false);break;
        }
        note.textContent=(item.name==='bomb'?'接到了炸弹':'接到了乌云')+'，扣掉 1 条命。';
      }
    }
    if(phase==='playing'){
      const caught=collision.filter(item=>!item.danger);
      count+=caught.length;update(count);
      if(caught.length)triggerFeedback('catch',board,[caught[0].x,374],'+'+caught.length);
      if(count>=day.target){
        phase='won';note.textContent='接满好运啦！点击完成，留下今天的纪念卡。';ready(true);
      }
    }
    items=items.filter(item=>item.y<470);render();
    if(phase==='playing')frame=requestAnimationFrame(step);
  }
  begin();
  return {data:()=>({count,lives}),destroy:()=>{destroyed=true;cancelAnimationFrame(frame);}};
}

function connecting(root,day,ready) {
  const update=meter(root,5,'条');
  const stage=make('div','connect-stage');const lines=canvas();stage.append(lines);
  const left=make('div','connect-column left');const right=make('div','connect-column right');stage.append(left,right);root.append(stage);
  const names=connectThemes[day.index];
  const related=day.index===5?['plant','rain','flower','sun','tulip']:names;
  const pairs=new Map();const rightOrder=permutation(5);
  let selected=null,pointer=null,hover=null,skip=0;
  const coord=(side,row)=>[side==='left'?78:402,53+row*93];
  for(const [side,column,order] of [['left',left,[0,1,2,3,4]],['right',right,rightOrder]]) {
    order.forEach((id,row)=>{
      const name=side==='left'?names[id]:related[id];
      const button=make('button','connect-node');button.type='button';
      button.dataset.id=id;button.dataset.side=side;button.dataset.row=row;
      button.setAttribute('aria-label',`${side==='left'?'左侧':'右侧'}${elementLabel(name)}`);
      button.append(motif(name,motifPalette[id],75));column.append(button);
    });
  }
  function render(){
    const ctx=lines.getContext('2d');ctx.clearRect(0,0,480,480);
    for(const [id,row] of pairs){const [a,b]=coord('left',id);const [c,d]=coord('right',row);path(ctx,`M${a} ${b} C216 ${b} 263 ${d} ${c} ${d}`,null,motifPalette[id],5);}
    if(selected!==null&&hover){const [a,b]=coord('left',selected);path(ctx,`M${a} ${b} Q${(a+hover[0])/2} ${b} ${hover[0]} ${hover[1]}`,null,motifPalette[selected],4);}
    for(const button of stage.querySelectorAll('.connect-node')){
      const id=Number(button.dataset.id),leftSide=button.dataset.side==='left';
      button.setAttribute('aria-pressed',String(leftSide&&selected===id));
      button.disabled=pairs.has(id);
    }
    update(pairs.size);ready(pairs.size===5);
  }
  function connect(button){
    const id=Number(button.dataset.id);
    if(button.dataset.side==='left'){selected=selected===id?null:id;triggerFeedback('tile',button);}
    else if(selected===id){pairs.set(id,Number(button.dataset.row));selected=null;triggerFeedback('connect',button);}
    else if(selected!==null)triggerFeedback('mismatch',button);
    render();
  }
  stage.addEventListener('click',event=>{const button=event.target.closest('.connect-node');if(button&&!button.disabled&&performance.now()>=skip)connect(button);});
  stage.addEventListener('pointerdown',e=>{
    const node=e.target.closest('.connect-node');
    if(node?.dataset.side!=='left'||node.disabled)return;
    pointer={id:e.pointerId,value:Number(node.dataset.id),x:e.clientX,y:e.clientY,dragging:false};
    node.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return;
    if(!pointer.dragging&&Math.hypot(e.clientX-pointer.x,e.clientY)<8)return;
    pointer.dragging=true;selected=pointer.value;hover=point(e,lines);render();
  });
  stage.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;
    if(pointer.dragging){
      const node=document.elementFromPoint(e.clientX,e.clientY)?.closest('.connect-node');
      if(node?.dataset.side==='right'&&stage.contains(node))connect(node);
      skip=performance.now()+250;
    }
    pointer=null;hover=null;render();
  });
  stage.addEventListener('pointercancel',()=>{pointer=null;hover=null;render();});
  render();return {data:()=>({keys:[...pairs.keys()]})};
}

function differences(root,day,ready) {
  const update=meter(root,5,'处');
  const stage=make('div','spot-stage');root.append(stage);
  const spots=spotPoints(day.index),found=new Set();
  let images,hinted=-1,hints=2,timer,disposed=false;
  const boards=['图甲','图乙'].map((label,index)=>{
    const box=make('div','spot-panel');
    box.append(make('p','spot-label',label));
    const board=canvas();board.setAttribute('aria-label',label);
    box.append(board);stage.append(box);
    board.addEventListener('pointerup',event=>{
      if(!images)return;
      const [x,y]=point(event,board);
      const changed=spots.findIndex(([a,b,r])=>Math.hypot(a-x,b-y)<r+7);
      if(changed>=0&&!found.has(changed)){
        found.add(changed);if(changed===hinted)hinted=-1;
        triggerFeedback('spot',board,[x,y],'+1');
        info.textContent=found.size===5?'五处细微差别都找到啦。':'已经找到了 '+found.size+' 处不同。';
        render();
      }
    });
    return {board,box,index};
  });
  const controls=make('div','game-tools compare-tools');
  const choices=[['并排','grid',2],['放大图甲','search',0],['放大图乙','search',1]].map(([label,glyph,active],i)=>{
    const item=tool(label,glyph,()=>{
      stage.classList.toggle('is-zoomed',active!==2);
      boards.forEach(({box},index)=>{box.hidden=active!==2&&active!==index;});
      choices.forEach(button=>button.setAttribute('aria-pressed',String(button===item)));
    });
    item.setAttribute('aria-pressed',String(i===0));controls.append(item);return item;
  });
  const actions=make('div','game-tools'),info=make('p','play-note','插画正在加载…');
  info.setAttribute('role','status');
  const hint=tool('查看提示（2）','sun',()=>{
    if(!images||hints<=0)return;
    hinted=spots.findIndex((_,index)=>!found.has(index));if(hinted<0)return;
    hints--;hint.querySelector('span').textContent='查看提示（'+hints+'）';
    const visible=boards.find(({box})=>!box.hidden);triggerFeedback('hint',visible.board,spots[hinted].slice(0,2));
    clearTimeout(timer);timer=setTimeout(()=>{hinted=-1;render();},2000);render();
  });
  actions.append(controls,hint);
  root.append(actions,info);
  function render(){
    for(const {board,index} of boards){
      const ctx=board.getContext('2d');ctx.clearRect(0,0,480,480);
      if(images)ctx.drawImage(images[index],0,0);
      spots.forEach(([x,y,r],i)=>{
        if(found.has(i))oval(ctx,x,y,r+5,r+5,null,'#587950',5);
        else if(i===hinted){ctx.save();ctx.setLineDash([7,6]);oval(ctx,x,y,r+7,r+7,null,'#b56144',5);ctx.restore();}
      });
    }
    update(found.size);ready(found.size===5);hint.disabled=!images||hints===0||found.size===5;
  }
  render();
  sceneImage(spotImage(day.index)).then(photo=>{
    if(disposed)return;
    images=createSpotPair(photo,day.index);
    info.textContent='观察小物件的颜色和位置，也可以分别放大两幅画。';
    render();
  }).catch(error=>{if(!disposed)info.textContent=error.message;});
  return {data:()=>({scene:2,keys:[...found]}),destroy:()=>{disposed=true;clearTimeout(timer);}};
}

const plantInstructions=[
  '在下方选一颗种子，它会陪你走完剩下的春日旅程。',
  '点一点击三个小土丘，为播种翻松泥土。',
  '把种子拖进花盆，也可以先点种子，再点花盆。',
  '点下飘在花盆旁的五滴水。',
  '把三个祝福贴纸贴到花盆上。',
  '把太阳拖到小苗上方，让叶片晒晒太阳。',
  '点一下四簇扎在盆边的杂草，清出一点位置。',
  '点下三个养分球，和嫩叶打招呼。',
  '把小树拖进花园，也可以先点盆栽，再点花园。',
];
export function plantHint(index){return plantInstructions[index];}
const taskObjects=[
  [],[[166,243,'leaf'],[243,247,'leaf'],[314,240,'leaf']],[[88,147,'berry']],[[98,137,'rain'],[143,188,'rain'],[352,103,'rain'],[390,165,'rain'],[343,208,'rain']],
  [[96,288,'heart'],[403,274,'flower'],[243,417,'star']],[[70,115,'sun']],[[164,238,'leaf'],[217,238,'leaf'],[273,237,'leaf'],[315,239,'leaf']],
  [[105,185,'spark'],[367,185,'star'],[241,82,'coin']],[[124,230,'plant']],
];
function plantGame(root,day,ready,plant) {
  const update=meter(root,day.target,'步');const board=canvas();const ctx=board.getContext('2d');
  const wrap=make('div','canvas-stage touch-board');wrap.append(board);root.append(wrap);
  let seed=plant?.seed??0,count=0,drag=null,armed=false;
  const hits=new Set();const items=taskObjects[day.index];
  const panel=make('div',day.index===0?'seed-choices':'game-tools');root.append(panel);
  function add(i) {
    if(hits.has(i))return;
    hits.add(i);count++;render();
    const position=day.index===8?[361,356]:day.index===2?[240,250]:items[i].slice(0,2);
    triggerFeedback(day.index===3?'water':'plant',board,position);
  }
  function plantControls(){
    if(day.index===0)seeds.forEach((option,i)=>{
      const button=tool(option.name,'plant',()=>{seed=i;count=1;for(const n of panel.children)n.setAttribute('aria-pressed',String(n===button));render();triggerFeedback('plant',board,[240,250]);});
      button.setAttribute('aria-pressed','false');panel.append(button);
    });else {
      const label=day.index===2?'把种子放进花盆':day.index===5?'让太阳照着小苗':day.index===8?'把树移栽到花园':'照料植物';
      panel.append(tool(label,'hand',()=>{const i=items.findIndex((_,index)=>!hits.has(index));if(i>=0)add(i);}));
    }
  }
  function render(){
    const complete=count>=day.target;
    const stage=complete?day.index+1:Math.min(day.index,8);
    plantArt(ctx,stage,seed,count);
    if(day.index===8&&!complete){
      path(ctx,'M274 317 Q355 248 458 322 V428 H274 Z','#bed4a9');
      symbol(ctx,'flower',351,346,54,colors.rose);symbol(ctx,'flower',403,343,57,colors.butter);
      text(ctx,'春日花园',368,407,{size:18,align:'center'});
    }
    items.forEach(([x,y,key],i)=>{
      if(hits.has(i)){
        if(day.index===4)symbol(ctx,key,189+i*48,306+i%2*24,39,motifPalette[i]);
        return;
      }
      const dest=drag?.i===i&&drag.moved?drag.point:[x,y];
      if(day.index===1){oval(ctx,...dest,25,13,'#bd9e7e');symbol(ctx,'spark',dest[0],dest[1]-13,24,colors.butter);}
      else symbol(ctx,key,...dest,day.index===8?99:59,key==='rain'?colors.blue:motifPalette[i]);
    });
    if(armed&&!complete)text(ctx,day.index===8?'点一下花园':'点一下画面里的目标位置',240,450,{size:16,align:'center'});
    update(count);ready(complete);
  }
  const draggable=[2,5,8].includes(day.index);
  const target=([x,y])=>day.index===8?x>253&&y>219:day.index===5?x>142&&y<245:x>123&&x<360&&y>175&&y<401;
  board.addEventListener('pointerdown',e=>{
    if(count>=day.target)return;
    const coord=point(e,board);
    const i=items.findIndex(([x,y],i)=>!hits.has(i)&&Math.hypot(x-coord[0],y-coord[1])<48);
    if(i>=0&&draggable){drag={id:e.pointerId,i,point:coord,anchor:coord,moved:false};board.setPointerCapture(e.pointerId);}
    else if(draggable&&armed&&target(coord)){armed=false;add(0);}
    else if(i>=0)add(i);
  });
  board.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    drag.point=point(e,board);
    if(Math.hypot(drag.point[0]-drag.anchor[0],drag.point[1]-drag.anchor[1])>10)drag.moved=true;
    render();
  });
  board.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const last=drag;drag=null;
    if(last.moved&&target(point(e,board))){armed=false;add(last.i);}
    else if(!last.moved){armed=true;render();}
    else render();
  });
  board.addEventListener('pointercancel',()=>{drag=null;render();});
  plantControls();render();
  return {data:()=>({count,seed})};
}

export function mountGame(root,day,{ready,preview,plant}) {
  switch(day.type) {
    case 'paint':return painting(root,day,ready);
    case 'boss':return boss(root,day,ready);
    case 'puzzle':return puzzle(root,day,ready,preview);
    case 'memory':return memory(root,day,ready);
    case 'match':return matchThree(root,day,ready);
    case 'decorate':return decorating(root,day,ready);
    case 'catch':return catching(root,day,ready);
    case 'connect':return connecting(root,day,ready);
    case 'spot':return differences(root,day,ready);
    case 'plant':return plantGame(root,day,ready,plant);
    default:throw new Error('Unknown daily game');
  }
}
