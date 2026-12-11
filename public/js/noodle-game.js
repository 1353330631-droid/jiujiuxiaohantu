import {artwork,centered,crop,plateFor} from './noodle-source.js';
import {make} from './media.js';
import {FLAVORS,cup,lid,packet,cat,HAT,TAP,SINK,STOVE,KNOB,FORK} from './noodle-art.js';
import {playSound,playLoopSound,stopLoopSound,preloadNoodleAudio,setNoodleAudio,setNoodleBoilLevel,wakeAudio} from './feedback.js';

const SVG='http://www.w3.org/2000/svg';
const timings={fill:3000,boil:15000,alert:3000,pour:2450,wait:5000,show:3000,eat:4950};
const fsteps={
  select:['选择口味',''],
  open:['第1步','滑动撕开'],take:['第1步','取出三个调料包和叉子'],
  season:['第2步','任选一包调料'],
  sink:['第3步','把水壶拖到水槽'],tap:['第3步','打开水龙头'],
  fill:['第3步','正在接水'],stopTap:['第3步','接满啦，关闭水龙头'],
  stove:['第3步','把水壶拖到燃气灶'],ignite:['第3步','点火烧水'],
  boil:['第3步','水开后及时关火'],alert:['第3步','快关火！'],
  pourStart:['第4步','把热水壶拖到泡面上方'],pour:['第4步','正在加入热水'],
  close:['第5步','向下滑动盖上泡面'],fork:['第5步','把叉子拖到盖上'],wait:['第5步','焖 5 秒'],
  remove:['第5步','向外拖动拔出叉子'],reopen:['第5步','滑动揭开盖子'],
  show:['美味泡面','热腾腾，开动啦'],eat:['开动啦',''],success:['完成',''],failure:['厨房爆炸','水开后记得及时关火']
};
const clockStates=new Set(['boil','alert','wait']);
const kettleHome={x:211,y:213},sinkPosition={x:93,y:262},stovePosition={x:311,y:236};
const forkLeft={x:54,y:520},forkTop={x:193,y:413};
const packageLocations=[[127,532],[220,535],[316,534]];
const takeLocations=[[135,355],[177,351],[220,352],[252,353]];

const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const ease=p=>p*p*(3-2*p);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ell=(x,y,rx,ry,fill)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const text=(x,y,content,cls='')=>`<text x="${x}" y="${y}" text-anchor="middle" class="${cls}">${content}</text>`;
const group=(id,x,y,body,attrs='')=>`<g data-part="${id}" transform="translate(${x} ${y})" ${attrs}>${body}</g>`;
const target=(id,x,y,body,label,attrs='')=>group(id,x,y,body,`data-action="${id}" tabindex="0" role="button" aria-label="${label}" ${attrs}`);
const bowlPosition=state=>({open:384,take:384,season:405,sink:444,tap:444,fill:444,stopTap:444,stove:444,ignite:444,boil:444,alert:444,close:446,fork:446,wait:446,remove:446,reopen:446,failure:447,show:505,eat:505,success:505}[state]||470);
const outline='class="noodle-glow"';
function within(point,x,y,r){return distance(point,{x,y})<=r;}

function spark(x,y,scale=1){
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-15 0-24-5m14-4-8-12m17 9 3-12" stroke="#fff4d8" stroke-width="11" stroke-linecap="round"/><path d="M-15 0-24-5m14-4-8-12m17 9 3-12" stroke="#ffc747" stroke-width="6" stroke-linecap="round"/></g>`;
}
export function noodleGame(root,{back,complete}){
  root.className='noodle-game';preloadNoodleAudio();
  const board=document.createElementNS(SVG,'svg');
  board.setAttribute('viewBox','0 0 390 700');board.classList.add('noodle-board');
  board.setAttribute('aria-label','泡面厨房操作区');
  const hud=make('header','noodle-hud');
  const nav=(label,symbol,fn)=>{
    const b=make('button','noodle-icon');b.type='button';b.setAttribute('aria-label',label);b.innerHTML=symbol;b.addEventListener('click',fn);return b;
  };
  const exit=nav('返回地图','<svg viewBox="0 0 28 28"><path d="M23 14H6m7-8-8 8 8 8"/></svg>',back);
  const audio=nav('关闭声音','<img src="/assets/jump/speaker.svg" alt="">',()=>{
    muted=!muted;
    try{localStorage.setItem('spring:noodles:mute',muted?'on':'off');}catch{}
    if(!muted)wakeAudio(true);
    refreshAudio();sfx('button');
  });
  const mast=make('div','noodle-mast');
  mast.innerHTML=`<svg viewBox="0 0 330 105" aria-hidden="true"><path d="M34 49Q41 18 165 23 285 18 298 52c29 10 32 53 0 48Q165 76 38 99C8 103 7 66 34 49Z" fill="#f78b77" stroke="#975943" stroke-width="4"/><path d="M40 54Q52 28 165 29q114-4 127 31c23 10 23 34 3 33Q163 73 41 93C20 96 19 67 40 54Z" fill="#fff1ce"/><g transform="translate(165 25) scale(.65)">${HAT}</g><g transform="translate(301 83) rotate(11) scale(.21)">${cup(FLAVORS[0],{closed:true})}${lid(FLAVORS[0])}</g></svg>`;
  const title=make('h2','','泡面小厨房');mast.append(title);
  hud.append(exit,mast,audio);
  const stepLabel=make('h3','noodle-step');
  const notice=make('p','noodle-notice');notice.setAttribute('aria-live','polite');
  const timer=make('output','noodle-time');timer.hidden=true;
  timer.innerHTML='<svg aria-hidden="true" viewBox="0 0 44 48"><path d="M18 4h10v10H18zm14 8 5 5" stroke="#a64c36" stroke-width="4" fill="#f79a85"/><circle cx="23" cy="27" r="17" fill="#fc8d7d" stroke="#a64c36" stroke-width="3"/><circle cx="23" cy="27" r="12" fill="#fff2d3"/><path d="M23 19v8h6" fill="none" stroke="#aa4e36" stroke-width="3.5" stroke-linecap="round"/></svg><b></b>';
  const timerValue=timer.querySelector('b');
  const action=make('button','noodle-main');action.type='button';
  const saveStatus=make('button','noodle-save');saveStatus.hidden=true;saveStatus.type='button';
  const overlay=make('div','noodle-paused');overlay.hidden=true;
  const resume=make('button','noodle-main','继续制作');resume.type='button';overlay.append(resume);
  root.append(board,hud,stepLabel,notice,timer,action,saveStatus,overlay);

  let state='select',chosen=-1,taken=new Set(),seasoned=new Set(),activePacket=null,opened=false,squeezed=0;
  let fillLevel=0,remaining=timings.boil,kettleAt=kettleHome,drag=null,elapsed=0,last=performance.now(),second=-1;
  let raf=0,paused=false,loop='',muted=false,destroyed=false,saved=false,saving=false,completedFlavor=-1;
  let parts=new Map();
  try{muted=localStorage.getItem('spring:noodles:mute')==='on';}catch{}
  const sfx=name=>playSound('noodles/'+name);
  const stage=()=>fsteps[state];
  function refreshAudio(){
    audio.setAttribute('aria-label',muted?'开启声音':'关闭声音');audio.classList.toggle('muted',muted);
    setNoodleAudio(muted,paused||state==='failure'||state==='success');
    const current={fill:'water',stopTap:'water',boil:'boil',alert:'boil',pour:'pour'}[state]||
      (drag&&drag.kind==='lid'?'peel':'');
    if(loop!==current||paused||muted){
      stopLoopSound(true);loop='';
    }
    if(current&&!paused&&!muted){loop=current;playLoopSound('noodles/'+current);}
  }
  function go(next){
    state=next;elapsed=0;second=-1;drag=null;root.dataset.stage=next;render();refreshAudio();
  }
  function reset(){
    chosen=-1;taken=new Set();seasoned=new Set();activePacket=null;opened=false;squeezed=0;
    fillLevel=0;remaining=timings.boil;kettleAt=kettleHome;last=performance.now();paused=false;
    overlay.hidden=true;go('select');
  }
  function sourceControl(id,name,label,extra=''){
    return target(id,0,0,crop(name),label,extra);
  }
  function render(){
    const f=FLAVORS[chosen]||FLAVORS[0];
    const [label,instruction]=stage();
    stepLabel.textContent=label;notice.textContent=instruction;timer.hidden=!clockStates.has(state);
    timer.classList.toggle('urgent',state==='alert');
    action.hidden=!['select','success','failure'].includes(state);
    action.textContent={select:'开始制作',success:'再来一次',failure:'重新开始'}[state]||'';
    action.disabled=state==='select'&&chosen<0;
    const plate=plateFor(state);
    root.classList.toggle('noodle-source-mode',Boolean(plate));
    const scene=state==='select'?drawShop():state==='failure'?'':drawKitchen(f);
    let sourceUI='';
    if(plate){
      sourceUI+=sourceControl('back-art','back','返回地图');
      if(state==='select')sourceUI+=sourceControl('start-art','start','开始制作',chosen<0?'aria-disabled="true" class="noodle-source-disabled"':'');
      if(state==='failure')sourceUI+=sourceControl('start-art','restart','重新开始');
    }
    board.innerHTML=plate?artwork(plate)+scene+sourceUI:scene+group('cat',40,634,state==='failure'
      ?`<g transform="scale(1.03)">${cat(state)}</g>`
      :'<image x="-48" y="-82" width="101" height="127" href="/assets/noodles/kitten.webp"/>');
    parts=new Map([...board.querySelectorAll('[data-part]')].map(node=>[node.dataset.part,node]));
    display();
  }
  function drawShop(){
    return FLAVORS.map((f,i)=>target('flavor'+i,0,0,
      `<g ${i===chosen?'class="noodle-source-selected"':''}>${crop('shop-'+i)}</g>${crop('label-'+i)}`,
      f.name,`aria-pressed="${i===chosen}"`)).join('');
  }
  const cue=(id,x,y,art,caption,good)=>good?target(id,x,y,art,caption,outline):group(id,x,y,art);
  function drawKitchen(f){
    const kitchenCat=['eat','success'].includes(state);
    const show=kitchenCat||state==='show';
    const water=['close','fork','wait','remove','reopen','show','eat','success'].includes(state)?1:state==='pour'?elapsed/timings.pour:0;
    const closed=['fork','wait','remove','reopen'].includes(state);
    const lift=['open','close','reopen'].includes(state);
    const source=Boolean(plateFor(state));
    const fillingWater=['sink','tap','fill','stopTap','stove','ignite','boil','alert'].includes(state);
    const steeping=state==='wait';
    const absoluteClock=source&&clockStates.has(state)?group('photo-clock',steeping?196:325,steeping?319:154,
      `<rect x="${steeping?-69:-43}" y="${steeping?-28:-20}" width="${steeping?138:86}" height="${steeping?56:40}" rx="25" fill="#fff2d8" stroke="#d28a4a" stroke-width="3"/>
      <path d="M-9 ${steeping?26:18} 0 ${steeping?35:25} 9 ${steeping?26:18}" fill="#fff2d8" stroke="#d28a4a" stroke-width="2.6" stroke-linejoin="round"/>
      <g transform="translate(${steeping?-43:-26} 0) scale(${steeping?1:.74})"><circle r="12" fill="#ffe7cc" stroke="#ac563c" stroke-width="3"/><path d="M0-7v7h5m-3-15h-4" fill="none" stroke="#ac563c" stroke-width="2.3" stroke-linecap="round"/></g>`+
      text(steeping?15:11,steeping?13:8,'',steeping?'noodle-photo-time steep':'noodle-photo-time')):'';
    const cookware=(source?
      group('sink',0,0,crop('sink-unit'))+
      group('stove',0,31,crop('stove-unit'))+
      (fillingWater?cue('knob',0,31,crop('water-burner'),'燃气灶开关',['ignite','boil','alert'].includes(state)):''):
      group('sink',76,279,`<g transform="scale(.88)">${SINK}</g>`)+
      cue('tap',49,254,`<g transform="scale(.93)">${TAP}<rect x="-43" y="-62" width="75" height="85" fill="transparent"/></g>`,'水龙头',['tap','stopTap'].includes(state))+
      group('stove',315,275,`<g transform="scale(.87)">${STOVE}</g>`)+
      cue('knob',315,295,KNOB,'燃气灶开关',['ignite','boil','alert'].includes(state)))+
      group('flame',309,263,`<g class="noodle-flame">${[-23,-11,0,11,23].map((x,i)=>`<path transform="translate(${x} 0)" d="M0 5C-8 4-7-3-1 ${-9-i%2*3} 5-4 8 3 0 5Z" fill="#6cd7fa" stroke="#389cc8" stroke-width="1.8"/>`).join('')}</g>`)+
      group('stream',0,0,'<path d="" class="noodle-stream-edge"/><path d="" class="noodle-stream"/>')+
      cue('kettle',kettleAt.x,kettleAt.y,
        centered('kettle',0,0,87,88)+'<rect data-water x="-13" y="24" width="6" height="0" rx="2.5" fill="#75c8ec" opacity=".72"/>',
        '水壶',['sink','stove','pourStart'].includes(state))+
      group('kSteam',196,200,'<path class="noodle-steam" d="M-8 8q-15-10-4-22t-2-23m20 45q-8-13 1-24t1-18"/>')+
      (source&&['tap','stopTap'].includes(state)?target('tap',0,0,
        '<path d="M41 244v-48q0-26 22-27 18-1 20 25" fill="none" stroke="transparent" stroke-width="27" stroke-linecap="round"/><path d="M39 195q1-23 18-27" fill="none" stroke="#ffdf73" stroke-width="3" stroke-linecap="round"/>','水龙头'):'');
    const bowlY=bowlPosition(state);
    const bowlScale=show?1.62:1.27;
    const bowlHeight=show?1.62:1.53;
    const flavorIndex=FLAVORS.indexOf(f);
    const drySource=source&&['open','take','season','sink','tap','fill','stopTap','stove','ignite','boil','alert','fork','wait','remove','reopen'].includes(state);
    const photoBowl=flavorIndex===0?(fillingWater?crop('beef-water',197,bowlY):['fork','wait','remove'].includes(state)?crop('beef-wait-body',197,bowlY):centered('beef-open',-8,19,170,156)):
      centered('shop-'+flavorIndex,-8,24,165,155);
    const bowlBody=drySource?photoBowl:`<g transform="scale(${bowlScale} ${bowlHeight})">${cup(f,{closed,water,soft:show||water>.08,seasonings:[...seasoned]})}
      ${text(-7,11,f.name,'noodle-pack-name')}</g>`;
    const peel=state==='open'||state==='reopen';
    const foil=`<path d="M-71-12C-36-9 8-32 38-54 56-67 77-55 76-37 64-53 45-36 26-21-1-1-43 13-71-12Z" fill="#eee0db" stroke="#8f4d38" stroke-width="3.5"/><path d="M-55-11C-8-20 24-50 52-56" fill="none" stroke="#fff7eb" stroke-width="4" stroke-linecap="round"/>`;
    const photoLid=peel?centered('foil',-7,-48,149,72):
      flavorIndex===0?crop('beef-lid',197,bowlY):null;
    const lidPlate=source&&photoLid?photoLid:`<g transform="scale(${bowlScale} ${bowlHeight})">${peel?foil:lid(f)}<path d="M55-22q22-8 30 7" stroke="#ffd66b" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
    const bowl=ell(191,bowlY+60,109,15,'#bd706949')+group('cup',197,bowlY,bowlBody)+
      (lift?target('lid',197,bowlY,lidPlate,'泡面盖',outline):closed?group('lid',197,bowlY,lidPlate):'')+
      group('steam',190,bowlY-66,'<path class="noodle-steam" d="M-45 14q-16-12-3-25t-3-21m47 43q-16-15-1-33t-2-25m46 58q-14-18 0-30t2-20"/>');
    const items=drawItems(f);
    const seasoningGuide=state==='season'&&activePacket!==null
      ? group('season-guide',0,0,'<path d="M124 499q-4-23 19-39m-13 0h13v13m155 26q2-23-21-39m0 13v-13h13" class="noodle-season-guide"/>','class="noodle-hand"'):'';
    const stagedTools=state==='open'
      ? packageLocations.map(([x,y],i)=>group('sachet-art'+i,x,y,`<g transform="rotate(${(i-1)*7}) scale(1.02)">${source&&flavorIndex===0?centered('packet-'+i,0,0,82,78):packet(f,i)}</g>`)).join(''):'';

    const girl=kitchenCat?'<image x="70" y="200" width="251" height="294" href="/assets/noodles/girl.webp" class="noodle-girl"/>':'';
    const swallowing=kitchenCat?`<path data-part="biteLine" class="noodle-bite-line" d=""/> ${group('biteFork',197,466,`<g transform="scale(.86)">${FORK}</g>`)}`:'';
    const shine=show?spark(99,426)+spark(302,413)+spark(284,564,.8):'';
    const celebration=state==='success'?drawSuccess():'';
    const directions={
      open:[239,293,-8],reopen:[248,397,0],close:[277,353,107],
      sink:[151,277,165],stove:[220,282,-12],pourStart:[276,331,110],
      fork:[97,506,-50],remove:[254,413,3],ignite:[355,291,180],alert:[355,291,180]
    }[state];
    const hand=state==='open'||state==='reopen'||state==='season'&&activePacket!==null
      ? `<image x="${state==='season'?242:246}" y="${state==='open'?303:state==='season'?302:383}" width="49" height="51" href="/assets/balloon/hand.svg" class="noodle-hand"/>`:'';
    const arrow=directions?group('guide',directions[0],directions[1],`<g transform="rotate(${directions[2]})"><path d="M-17 12Q-7-5 18-5m-10-8 10 8-10 8" class="noodle-arrow-rim"/><path d="M-17 12Q-7-5 18-5m-10-8 10 8-10 8" class="noodle-arrow"/></g>`,'class="noodle-direction"'):'';

    const forkProp=state==='open'?group('fork-preview',forkLeft.x,forkLeft.y,`<g transform="rotate(21) scale(1.18)">${source?centered('fork',0,0,43,84):FORK}</g>`):'';
    const guideLabel=source&&state==='open'?group('hint-tag',319,341,'<rect x="-51" y="-15" width="102" height="30" rx="15" fill="#fff1cf" stroke="#efb44c" stroke-width="2"/>'+text(0,6,'滑动撕开','noodle-item-label')):'';
    const waitLabel=steeping?group('wait-tag',196,574,'<rect x="-55" y="-16" width="110" height="33" rx="16" fill="#fff1cf" stroke="#df9c5d" stroke-width="2.5"/>'+text(0,6,'焖 5 秒','noodle-item-label')):'';
    const waterGuide=fillingWater?group('water-guide',195,330,'<rect x="-123" y="-15" width="246" height="29" rx="14" fill="#fff1cf" stroke="#e2a467" stroke-width="2"/>'+text(0,5,'① 接满水　→　② 烧开 15 秒','noodle-item-label')):'';
    return cookware+waterGuide+girl+bowl+items+seasoningGuide+stagedTools+forkProp+swallowing+shine+celebration+arrow+hand+absoluteClock+guideLabel+waitLabel;
  }
  function drawItems(f){
    const source=Boolean(plateFor(state));
    const packetArt=i=>source&&f===FLAVORS[0]?centered('packet-'+i,0,0,89,84):packet(f,i);
    const looseFork=centered('fork',0,0,47,86);
    const fixedFork=source?crop('fork-flat',forkTop.x,forkTop.y):`<g transform="rotate(90)">${FORK}</g>`;
    if(state==='take'){
      return takeLocations.map(([x,y],i)=>taken.has(i)
        ?i===3?group('placedFork',forkLeft.x,forkLeft.y,`<g transform="rotate(22) scale(.9)">${looseFork}</g>`):group('placed'+i,...packageLocations[i],`<g transform="scale(.70)">${packetArt(i)}</g>`)
        :target('take'+i,x,y,`<circle r="12" fill="transparent"/><g transform="rotate(${(i-1)*13}) scale(${i===3?.53:.52})">${i===3?looseFork:packetArt(i)}</g>`,i===3?'取出叉子':'取出'+f.packets[i],outline)).join('');
    }
    if(state==='season'){
      const rows=packageLocations.map(([x,y],i)=>seasoned.has(i)||i===activePacket?'':target('packet'+i,x,y,
        `<g transform="scale(.83)">${packetArt(i)}</g>${text(0,42,f.packets[i],'noodle-tiny')}`,f.packets[i],activePacket===null?outline:'')).join('');
      const current=activePacket===null?'':target('season',218,355,
        `<g data-squeeze transform="rotate(-22) scale(1.12)">${packetArt(activePacket)}${opened?'<path d="M-24 30l9-8 10 8 11-8 10 8" fill="none" stroke="#fff6db" stroke-width="3"/>':''}</g>`,
        f.packets[activePacket],outline);
      return group('fork',forkLeft.x,forkLeft.y,`<g transform="rotate(25) scale(.9)">${looseFork}</g>`)+rows+current+
        group('oil',0,0,'<path d="M225 363q5 11-22 10" fill="none" stroke-linecap="round"/>')+
        group('flakes',0,0,Array.from({length:19},(_,i)=>`<ellipse cx="0" cy="0" rx="${i%3===0?4:2.4}" ry="${i%3===0?3:2}" fill="${activePacket===2?['#9cb760','#e5a251','#ad7348'][i%3]:activePacket===1?f.broth:'#cb9558'}"/>`).join(''));
    }
    if(['fork','remove'].includes(state)){
      const position=state==='fork'?forkLeft:forkTop;
      return target('fork',position.x,position.y,state==='fork'?looseFork:fixedFork,state==='fork'?'拖动叉子':'拔出叉子',outline);
    }
    if(state==='wait')return group('fork',forkTop.x,forkTop.y,fixedFork);
    if(!['open','reopen','show','eat','success'].includes(state))return group('fork',forkLeft.x,forkLeft.y,`<g transform="rotate(24)">${looseFork}</g>`);
    return '';
  }
  function drawSuccess(){
    const bits=Array.from({length:17},(_,i)=>{
      const x=49+(i*79)%295,y=164+(i*43)%424;
      return `<path transform="translate(${x} ${y}) rotate(${i*17})" d="${i%2?'M0 9Q-13 1-8-5-4-9 0-3 5-9 9-5 14 1 0 9Z':'M0-10Q2-2 10 0 2 2 0 10-2 2-10 0-2-2 0-10Z'}" fill="${i%2?'#f69a95':'#ffd25f'}"/>`;
    }).join('');
    return group('victory',0,0,`<g class="noodle-victory">${bits}${text(195,194,'吃饱饱','noodle-win')}<path d="M157 213h76l-8 16 8 12h-76l8-13z" fill="#ed896c" stroke="#fff4d7" stroke-width="2.5"/>${text(195,233,'完成','noodle-ribbon')}</g>`);
  }
  const part=id=>parts.get(id);
  function transform(id,x,y,angle=0,sx=1,sy=sx){
    part(id)?.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${sx} ${sy})`);
  }
  function visible(id,yes){const node=part(id);if(node)node.style.display=yes?'':'none';}
  function streamPath(d){for(const path of part('stream')?.children||[])path.setAttribute('d',d);}
  function display(){
    if(state==='select'||state==='failure')return;
    const progress=drag?.kind==='lid'?drag.amount:0;
    if(state==='open'||state==='reopen')transform('lid',197+progress*21,bowlPosition(state)-progress*40,-progress*26,1,1-progress*.24);
    if(state==='close'){
      const gap=1-progress;
      transform('lid',197+gap*47,bowlPosition(state)-gap*71,-gap*30,1,1-gap*.22);
    }
    const openedTap=state==='fill'||state==='stopTap';
    const heated=['boil','alert','pourStart','pour'].includes(state);
    visible('flame',state==='boil'||state==='alert');visible('kSteam',heated);
    visible('steam',['season','pour','wait','remove','reopen','show','eat','success'].includes(state));
    if(heated){
      const buildup=state==='boil'?1-remaining/timings.boil+elapsed/timings.boil:1;
      transform('kSteam',kettleAt.x,kettleAt.y-36,0,.62+clamp(buildup,0,1)*.38);
    }
    const p=state==='pour'?clamp(elapsed/timings.pour,0,1):0;
    const level=state==='fill'?clamp(elapsed/timings.fill,0,1):fillLevel*(1-p);
    const water=part('kettle')?.querySelector('[data-water]');
    if(water){water.setAttribute('y',26-level*29);water.setAttribute('height',level*29);}
    const bubbles=part('kettle')?.querySelector('[data-bubbles]');
    if(bubbles){
      bubbles.style.display=heated&&level>.6?'':'none';
      [...bubbles.children].forEach((bubble,index)=>bubble.setAttribute('cy',23-((elapsed/62+index*7)%22)));
    }
    if(openedTap)streamPath('M79 193q12 33 10 41');
    else if(state==='pour'){
      const angle=-42*ease(clamp(p*8,0,1));
      transform('kettle',260,374,angle);
      const rad=angle*Math.PI/180;
      const startX=260-40*Math.cos(rad)+24*Math.sin(rad);
      const startY=374-40*Math.sin(rad)-24*Math.cos(rad);
      streamPath(`M${startX} ${startY}Q${startX-12} ${startY+31} 188 437`);
      const bowl=part('cup')?.querySelector('[data-broth]');
      if(bowl){bowl.setAttribute('ry',4+17*p);bowl.setAttribute('opacity',.25+p*.7);}
    }else streamPath('');
    if(drag?.kind==='move'){
      transform(drag.id,drag.point.x,drag.point.y,drag.id==='fork'?19:0);
    }
    if(drag?.kind==='tear')transform('season',218,355,drag.amount*17);
    if(activePacket!==null&&opened){
      const pack=part('season')?.querySelector('[data-squeeze]');
      pack?.setAttribute('transform',`rotate(-22) scale(1.12 ${1.12-squeezed*.43})`);
    }
    const oil=part('oil');
    if(oil){
      oil.style.display=activePacket===1&&drag?.kind==='squeeze'?'':'none';
      const sauce=chosen===2||chosen===4;
      const jet=oil.firstElementChild;
      jet.setAttribute('stroke',sauce?FLAVORS[chosen].broth:'#e4ad55a8');
      jet.setAttribute('stroke-width',sauce?5+squeezed*3:3.8);
      jet.setAttribute('stroke-dasharray',sauce?'18 5':'24 4');
      jet.setAttribute('stroke-dashoffset',String(-elapsed*.046));
    }
    const flakes=part('flakes');
    if(flakes){
      flakes.style.opacity=drag?.kind==='squeeze'&&activePacket!==1?'1':'0';
      [...flakes.children].forEach((piece,i)=>{
        const phase=(elapsed*.0024+i*.129)%1;
        piece.setAttribute('cx',219-phase*25+Math.sin(i*4.1)*12*phase);
        piece.setAttribute('cy',353+phase*phase*32);
      });
    }
    if(clockStates.has(state)){
      const duration=state==='boil'?remaining:timings[state];
      const value=Math.ceil(Math.max(0,duration-elapsed)/1000);
      if(second!==value){
        if(state==='wait'||(state==='boil'&&value<=3))sfx('tick');
        second=value;timerValue.textContent=value+'s';
        const clock=part('photo-clock')?.querySelector('text');if(clock)clock.textContent=value+'s';
        if(state==='boil'||state==='alert')setNoodleBoilLevel(state==='alert'?1:1-(remaining-elapsed)/timings.boil);
      }
    }
    if(state==='eat'){
      const p=(elapsed%1650)/1650;
      const scoop=p<.45?ease(p/.45):1-ease((p-.45)/.55);
      const x=208+scoop*12,y=469-scoop*98;
      transform('biteFork',x,y,70-scoop*42);
      const thread=part('biteLine');
      thread?.setAttribute('d',p<.82?`M${x-7} ${y-14}q-11 18-5 ${26*(1-scoop)+8}m7 ${-24*(1-scoop)-7}q7 15 4 ${20*(1-scoop)+5}`:'');
    }
    if(state==='success'){visible('biteLine',false);visible('biteFork',false);}
  }
  function pointerCoordinates(e){
    const p=board.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
    return p.matrixTransform(board.getScreenCTM().inverse());
  }
  function press(e){
    if(e.button!==0||!e.isPrimary||drag||paused)return;
    const id=e.target.closest('[data-action]')?.dataset.action;
    if(!id)return;
    e.preventDefault();e.stopPropagation();wakeAudio(true);
    const p=pointerCoordinates(e);
    let kind='tap',home;
    if(id==='lid')kind='lid';
    if(id==='season')kind=opened?'squeeze':'tear';
    if(id==='kettle'){kind='move';home=kettleAt;}
    if(id==='fork'){kind='move';home=state==='fork'?forkLeft:forkTop;}
    drag={id,kind,pointer:e.pointerId,start:p,point:home||p,home,amount:0};
    board.setPointerCapture(e.pointerId);
    if(kind==='move')sfx('move');
    if(kind==='lid')refreshAudio();
    if(kind==='squeeze')sfx(['powder','oil','bits'][activePacket]);
  }
  function move(e){
    if(!drag||e.pointerId!==drag.pointer)return;
    const p=pointerCoordinates(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
    if(drag.kind==='move')drag.point={x:drag.home.x+dx,y:drag.home.y+dy};
    if(drag.kind==='lid'){
      const shift=state==='close'?Math.max(dy,-dx):Math.max(-dy,dx);
      drag.amount=clamp(shift/85,0,1);
    }
    if(drag.kind==='tear')drag.amount=clamp(Math.max(Math.abs(dx),Math.abs(dy))/52,0,1);
    if(drag.kind==='squeeze')squeezed=clamp(squeezed+distance(p,drag.start)*.005,0,1);
    if(drag.kind==='squeeze')drag.start=p;
    display();
  }
  function release(e,cancel=false){
    if(!drag||e.pointerId!==drag.pointer)return;
    if(!cancel)move(e);
    const current=drag;drag=null;
    if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);
    if(cancel){refreshAudio();display();return;}
    if(current.kind==='tap')activate(current.id);
    if(destroyed)return;
    if(current.kind==='lid'&&current.amount>=.53){
      sfx('seal');
      if(state==='open')go('take');
      else if(state==='close')go('fork');
      else if(state==='reopen'){sfx('shine');go('show');}
    }
    if(current.kind==='tear'&&current.amount>=.62){
      opened=true;sfx('tear');render();notice.textContent='加入调料';
    }
    if(current.kind==='move')drop(current);
    if(current.kind==='squeeze'&&squeezed>=1)finishPacket();
    refreshAudio();display();
  }
  function drop(current){
    const {id,point,home}=current;
    if(id==='kettle'){
      if(state==='sink'&&within(point,76,272,55)){kettleAt=sinkPosition;sfx('place');go('tap');}
      else if(state==='stove'&&within(point,315,264,57)){kettleAt=stovePosition;sfx('place');go('ignite');}
      else if(state==='pourStart'&&point.x>113&&point.x<294&&point.y>=317&&point.y<=491){go('pour');}
      else {transform(id,home.x,home.y);part(id)?.animate([{translate:`${point.x-home.x}px ${point.y-home.y}px`},{translate:'0 0'}],{duration:240,easing:'ease-out'});}
    }else if(state==='fork'&&within(point,forkTop.x,forkTop.y,77)){
      sfx('insert');go('wait');
    }else if(state==='remove'&&distance(point,home)>50){
      sfx('insert');go('reopen');
    }else transform(id,home.x,home.y);
  }
  function finishPacket(){
    if(activePacket===null)return;
    if(drag&&board.hasPointerCapture(drag.pointer))board.releasePointerCapture(drag.pointer);
    seasoned.add(activePacket);activePacket=null;drag=null;opened=false;squeezed=0;sfx('ding');
    if(seasoned.size===3)go('sink');
    else render();
  }
  function activate(id){
    if(paused)return;
    if(id==='back-art'){back();return;}
    if(id==='start-art'){begin();return;}
    if(id.startsWith('flavor')&&state==='select'){
      chosen=Number(id.at(-1));sfx('choose');render();
      part(id)?.animate([{scale:1},{scale:1.045},{scale:1}],{duration:260});
    }else if(id.startsWith('take')&&state==='take'){
      const item=Number(id.at(-1));
      if(taken.has(item))return;
      taken.add(item);sfx(item===3?'insert':'paper');
      if(taken.size===4)go('season');else render();
      const placed=part(item===3?'placedFork':'placed'+item);
      placed?.animate([{translate:'0 -16px'},{translate:'0 2px'},{translate:'0 0'}],{duration:300});
    }else if(id.startsWith('packet')&&state==='season'&&activePacket===null){
      activePacket=Number(id.at(-1));sfx('paper');render();notice.textContent='滑动撕开调料包';
      part('season')?.animate([{translate:'0 120px'},{translate:'0 0'}],{duration:250});
    }else if(id==='tap'&&state==='tap'){
      sfx('switch');go('fill');
    }else if(id==='tap'&&state==='stopTap'){
      sfx('switch');go('stove');
    }else if(id==='knob'){
      if(state==='ignite'){sfx('ignite');go('boil');}
      else if(state==='boil'){remaining=Math.max(0,remaining-elapsed);sfx('switch');go('ignite');}
      else if(state==='alert'){sfx('ding');go('pourStart');}
    }
  }
  async function save(){
    if(saving||saved||completedFlavor<0)return;
    saving=true;saveStatus.hidden=false;saveStatus.disabled=true;saveStatus.textContent='正在保存…';
    try{
      await complete(completedFlavor);
      if(destroyed)return;
      saved=true;saveStatus.textContent='今日已打卡';
    }catch{
      if(destroyed)return;
      saveStatus.disabled=false;saveStatus.textContent='重试打卡';
    }finally{saving=false;}
  }
  function advance(dt){
    elapsed+=dt;
    if(state==='fill'&&elapsed>=timings.fill){fillLevel=1;sfx('ding');go('stopTap');}
    else if(state==='boil'&&elapsed>=remaining){sfx('ding');go('alert');}
    else if(state==='alert'&&elapsed>=timings.alert){go('failure');sfx('boom');}
    else if(state==='pour'&&elapsed>=timings.pour){fillLevel=0;kettleAt=kettleHome;sfx('ding');go('close');}
    else if(state==='wait'&&elapsed>=timings.wait){sfx('ding');go('remove');}
    else if(state==='show'&&elapsed>=timings.show){go('eat');sfx('slurp');}
    else if(state==='eat'&&elapsed>=timings.eat){
      completedFlavor=chosen;go('success');sfx('win');void save();
    }else if(state==='eat'){
      const phase=Math.floor(elapsed/550);
      if(second!==phase){
        second=phase;if(phase%3===1)sfx('chew');if(phase%3===0&&phase>0)sfx('slurp');
      }
    }else if(drag?.kind==='squeeze'){
      squeezed=Math.min(1,squeezed+dt/890);
      if(squeezed>=1)finishPacket();
    }
    display();
  }
  function tick(now){
    if(!paused&&!document.hidden)advance(Math.max(0,now-last));
    last=now;raf=requestAnimationFrame(tick);
  }
  function begin(){
    wakeAudio(true);sfx('button');last=performance.now();
    if(state==='select'&&chosen>=0)go('open');
    else if(state==='failure'||state==='success'){saveStatus.hidden=true;reset();}
  }
  function visibility(){
    if(!document.hidden||state==='select'||state==='success'||state==='failure')return;
    paused=true;
    const held=drag;drag=null;
    if(held&&board.hasPointerCapture(held.pointer))board.releasePointerCapture(held.pointer);
    overlay.hidden=false;board.inert=true;refreshAudio();
  }
  resume.addEventListener('click',()=>{
    paused=false;overlay.hidden=true;board.inert=false;last=performance.now();wakeAudio(true);refreshAudio();display();
  });
  action.addEventListener('click',begin);saveStatus.addEventListener('click',save);
  board.addEventListener('pointerdown',press);
  board.addEventListener('pointermove',move);
  board.addEventListener('pointerup',e=>release(e));
  for(const name of ['lostpointercapture','pointercancel'])board.addEventListener(name,e=>release(e,true));
  board.addEventListener('keydown',e=>{
    if(e.repeat||!['Enter',' '].includes(e.key))return;
    const id=e.target.closest('[data-action]')?.dataset.action;if(!id)return;
    e.preventDefault();wakeAudio(true);activate(id);
  });
  root.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('visibilitychange',visibility);
  root.dataset.stage=state;render();refreshAudio();raf=requestAnimationFrame(tick);
  return {destroy(){
    destroyed=true;cancelAnimationFrame(raf);stopLoopSound(true);setNoodleAudio(false);
    document.removeEventListener('visibilitychange',visibility);
  }};
}
