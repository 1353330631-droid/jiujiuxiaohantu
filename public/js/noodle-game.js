import {artwork,centered,crop,plateFor} from './noodle-source.js';
import {make} from './media.js';
import {FLAVORS,cup,lid,packet,HAT,KITCHEN_SINK,KITCHEN_STOVE} from './noodle-art.js';
import {playSound,playLoopSound,stopLoopSound,stopNoodleEffects,preloadNoodleAudio,setNoodleAudio,setNoodleBoilLevel,wakeAudio} from './feedback.js';

const SVG='http://www.w3.org/2000/svg';
const timings={fill:3000,boil:5000,alert:3000,pour:2450,wait:5000,show:3000,eat:4950};
const fsteps={
  select:['选择口味',''],
  open:['第1步','滑动撕开'],take:['第1步','取出三个调料包和叉子'],
  season:['第2步','任选一包调料'],
  sink:['第3步','把水壶拖到水槽'],tap:['第3步','点击打开水龙头'],
  fill:['第3步','正在接水'],stopTap:['第3步','接满啦，点击关闭水龙头'],
  stove:['第3步','把水壶拖到燃气灶'],ignite:['第3步','点火烧水'],
  boil:['第3步','水开后及时关火'],alert:['第3步','快关火！'],
  pourStart:['第4步','把热水壶拖到泡面上方'],pour:['第4步','正在加入热水'],
  close:['第5步','向下滑动盖上泡面'],fork:['第5步','把叉子拖到盖上'],wait:['第5步','焖 5 秒'],
  remove:['第5步','向外拖动拔出叉子'],reopen:['第5步','滑动揭开盖子'],
  show:['美味泡面','热腾腾，开动啦'],eat:['开动啦',''],success:['完成',''],blast:['',''],failure:['厨房爆炸','水开后记得及时关火']
};
const clockStates=new Set(['boil','alert','wait']);
const kettleHome={x:211,y:213},sinkPosition={x:93,y:232},stovePosition={x:330,y:194};
const faucetOutlet={x:83,y:167}, kettleOpening={x:-5,y:-29};
const spout={x:-43,y:-24}, pourPosition={x:266,y:373}, waterLanding={x:188,y:431};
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
const shopSlots=[[88,274],[199,274],[310,274],[128,431],[266,431]];
const settle={duration:235,easing:'cubic-bezier(.22,.72,.38,1)'};
const outline='class="noodle-glow"';
function within(point,x,y,r){return distance(point,{x,y})<=r;}

function spark(x,y,scale=1){
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-15 0-24-5m14-4-8-12m17 9 3-12" stroke="#fff4d8" stroke-width="11" stroke-linecap="round"/><path d="M-15 0-24-5m14-4-8-12m17 9 3-12" stroke="#ffc747" stroke-width="6" stroke-linecap="round"/></g>`;
}
let shopCupsReady;
export function prepareNoodleShop(){
  if(shopCupsReady)return shopCupsReady;
  const urls=[];
  shopCupsReady=Promise.allSettled(FLAVORS.map(async (_,i)=>{
    const response=await fetch(`/assets/noodles/original/fresh-cup-${i}.webp`);
    if(!response.ok)throw new Error('无法加载泡面图片');
    const image=new Image();
    image.src=URL.createObjectURL(await response.blob());
    urls.push(image.src);
    await image.decode();
    return image;
  })).then(results=>{
    if(results.some(result=>result.status==='rejected')){
      for(const url of urls)URL.revokeObjectURL(url);
      shopCupsReady=undefined;
      throw new Error('泡面图片暂时无法加载，请重新打开关卡。');
    }
    return results.map(result=>result.value);
  });
  return shopCupsReady;
}

export function noodleGame(root,{back,complete,shopCups}){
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
  let parts=new Map(),sceneMarkup=new Map(),packetDrain=0, pourOrigin=pourPosition;
  const preloadNames=['prep-clean-corner','back','fresh-kettle','fresh-fork','eating-silhouette','eating-front-hand','eating-front-noodles','chef-cat-complete','failure-clean-corner'];
  for(const name of preloadNames){
    const image=new Image();image.src='/assets/noodles/original/'+name+'.webp';
    image.decode().catch(()=>{});
  }
  try{muted=localStorage.getItem('spring:noodles:mute')==='on';}catch{}
  const sfx=name=>playSound('noodles/'+name);
  const stage=()=>fsteps[state];
  function refreshAudio(){
    audio.setAttribute('aria-label',muted?'开启声音':'关闭声音');audio.classList.toggle('muted',muted);
    setNoodleAudio(muted,paused||['blast','failure','success'].includes(state));
    const current={fill:'tap-flow',stopTap:'tap-flow',alert:'boil-bubbles',pour:'pour'}[state]||
      (drag&&drag.kind==='lid'?'peel':'');
    if(loop!==current||paused||muted){
      stopLoopSound(paused||muted);loop='';
    }
    if(current&&!paused&&!muted){loop=current;playLoopSound('noodles/'+current);}
  }
  function go(next){
    const previous=state;
    state=next;elapsed=0;second=-1;drag=null;root.dataset.stage=next;render();refreshAudio();
    if(['take','season','reopen'].includes(previous)&&['season','sink','show'].includes(next)){
      const itemShift=bowlPosition(previous)-bowlPosition(next);
      const zoom=next==='show';
      for(const name of ['cup','cup-shadow','steam']){
        const layer=part(name);
        if(layer&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
          layer.animate([{translate:`0 ${itemShift}px`,scale:zoom?'.78':'1'},{translate:'0 0',scale:'1'}],
            {...settle,duration:zoom?430:235});
        }
      }
    }
  }
  function reset(){
    stopNoodleEffects();
    chosen=-1;taken=new Set();seasoned=new Set();activePacket=null;opened=false;squeezed=0;packetDrain=0;
    fillLevel=0;remaining=timings.boil;kettleAt=kettleHome;last=performance.now();paused=false;
    overlay.hidden=true;go('select');
  }
  function sourceControl(id,name,label,extra=''){
    return target(id,0,0,crop(name),label,extra);
  }
  function render(){
    const f=FLAVORS[chosen]||FLAVORS[0];
    const [label,instruction]=stage();
    stepLabel.textContent=label;notice.textContent=state==='select'&&chosen>=0?'已选：'+f.name:instruction;timer.hidden=!clockStates.has(state);
    timer.classList.toggle('urgent',state==='alert');
    action.hidden=!['select','success','failure'].includes(state);
    action.textContent={select:'开始制作',success:'再来一次',failure:'重新开始'}[state]||'';
    action.disabled=state==='select'&&chosen<0;
    const plate=plateFor(state);
    root.classList.toggle('noodle-source-mode',Boolean(plate));
    const scene=state==='select'?drawShop():state==='failure'?'':drawKitchen(f);
    const cat=state==='select'?'':group('right-cat',0,0,artwork('chef-cat-complete',302,state==='failure'?524:554,77,91),state==='failure'?'class="noodle-cat-failure"':'');
    let sourceUI='';
    if(plate){
      sourceUI+=sourceControl('back-art','back','返回地图');
      if(state==='select')sourceUI+=sourceControl('start-art','start','开始制作',chosen<0?'aria-disabled="true" class="noodle-source-disabled"':'');
      if(state==='failure')sourceUI+=sourceControl('start-art','restart','重新开始');
    }
    const backdrop=state==='select'?'':group('backdrop',0,0,artwork(plate));
    updateScene(backdrop+scene+cat+(state==='blast'?drawBlast():'')+sourceUI);
    display();
  }
  function updateScene(html){
    const next=document.createElementNS(SVG,'svg');
    next.innerHTML=html;
    const markup=new Map();
    let cursor=board.firstElementChild;
    for(const candidate of [...next.children]){
      const id=candidate.dataset.part;
      const original=candidate.outerHTML;
      const node=id&&sceneMarkup.get(id)===original?parts.get(id):candidate;
      if(node!==cursor){
        // Remove stale layers before inserting so unchanged layers keep their animations.
        while(cursor&&(!cursor.dataset.part||!next.querySelector(`[data-part="${cursor.dataset.part}"]`)||cursor.dataset.part===id)){
          const stale=cursor;cursor=cursor.nextElementSibling;stale.remove();
        }
        if(node!==cursor)board.insertBefore(node,cursor);
      }
      if(id)markup.set(id,original);
      cursor=node.nextElementSibling;
    }
    while(cursor){const stale=cursor;cursor=cursor.nextElementSibling;stale.remove();}
    sceneMarkup=markup;
    parts=new Map([...board.children].filter(node=>node.dataset.part).map(node=>[node.dataset.part,node]));
  }
  function drawShop(){
    const glow='<defs><filter id="noodle-gold" x="-28%" y="-28%" width="156%" height="156%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="edge"/><feGaussianBlur in="edge" stdDeviation="3" result="blur"/><feFlood flood-color="#ffc927" result="gold"/><feComposite in="gold" in2="blur" operator="in" result="halo"/><feComposite in="gold" in2="edge" operator="in" result="trim"/><feMerge><feMergeNode in="halo"/><feMergeNode in="trim"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    const scenery=`<image href="/assets/noodles/shop.svg" width="390" height="700"/>
      ${artwork('fresh-shop-header',0,0,390,156.58)}
      <path d="M17 181H373V545Q373 560 358 560H32Q17 560 17 545Z" fill="#d79b71" stroke="#ad7659" stroke-width="3"/>
      <rect x="29" y="194" width="332" height="331" rx="12" fill="#b77c5b"/>
      <path d="M30 331H360L371 350Q371 363 359 363H30Q19 363 19 350ZM30 488H360L371 508Q371 522 359 522H30Q19 522 19 508Z" fill="#f1bf92" stroke="#d49a70" stroke-width="3"/>
      <path d="M29 349H360M29 507H360" stroke="#ffdfb5" stroke-width="3"/>
      <path d="M4 182Q13 150 36 150H355Q378 150 386 182V191Q386 203 369 203H22Q4 203 4 191Z" fill="#fff0db" stroke="#9f634c" stroke-width="3"/>
      ${[0,1,2,3,4].map(i=>`<path d="M${30+i*70} 152h35l-9 29v12q-15 19-36 4v-16z" fill="#ee897c"/>`).join('')}
      <image x="-12" y="551" width="100" height="126" href="/assets/noodles/kitten.webp"/>`;
    return glow+scenery+FLAVORS.map((f,i)=>{
      const [x,y]=shopSlots[i], selected=i===chosen;
      const cupArt=`<image href="${shopCups[i].src}" x="-49.5" y="-51.5" width="99" height="103" preserveAspectRatio="none"/>`;
      return target('flavor'+i,x,y,`<rect x="-50" y="-52" width="100" height="137" fill="transparent"/>
        <g ${selected?'class="noodle-gold-selected" filter="url(#noodle-gold)"':''}>${cupArt}</g>
        <rect x="-46" y="55" width="92" height="29" rx="14" fill="#fff2db" stroke="${selected?'#e7a321':f.color}" stroke-width="${selected?3:2}"/>
        ${text(0,75,f.name,'noodle-item-label')}
        ${selected?'<g transform="translate(42 -41)"><circle r="10" fill="#ffca41" stroke="#fff5da" stroke-width="2"/><path d="m-4 0 3 3 5-6" fill="none" stroke="#784417" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>':''}`,
        f.name,`aria-pressed="${selected}"`);
    }).join('')+(chosen<0?'':group('selection',195,588,
      '<rect x="-70" y="-18" width="140" height="28" rx="14" fill="#fff1d3" stroke="#dca13a" stroke-width="2"/>'+text(0,1,'已选：'+FLAVORS[chosen].name,'noodle-item-label')));
  }

  const cue=(id,x,y,art,caption,good)=>good?target(id,x,y,art,caption,outline):group(id,x,y,art);
  function drawKitchen(f){
    const kitchenCat=['eat','success'].includes(state);
    const show=kitchenCat||state==='show';
    const water=['close','fork','wait','remove','reopen','show','eat','success'].includes(state)?1:state==='pour'?elapsed/timings.pour:0;
    const closed=['fork','wait','remove','reopen'].includes(state);
    const lift=['open','close','reopen'].includes(state);
    const fillingWater=['sink','tap','fill','stopTap','stove','ignite','boil','alert'].includes(state);
    const steeping=state==='wait';
    const absoluteClock=clockStates.has(state)?group('photo-clock',steeping?196:325,steeping?319:154,
      `<rect x="${steeping?-69:-43}" y="${steeping?-28:-20}" width="${steeping?138:86}" height="${steeping?56:40}" rx="25" fill="#fff2d8" stroke="#d28a4a" stroke-width="3"/>
      <path d="M-9 ${steeping?26:18} 0 ${steeping?35:25} 9 ${steeping?26:18}" fill="#fff2d8" stroke="#d28a4a" stroke-width="2.6" stroke-linejoin="round"/>
      <g transform="translate(${steeping?-43:-26} 0) scale(${steeping?1:.74})"><circle r="12" fill="#ffe7cc" stroke="#ac563c" stroke-width="3"/><path d="M0-7v7h5m-3-15h-4" fill="none" stroke="#ac563c" stroke-width="2.3" stroke-linecap="round"/></g>`+
      text(steeping?15:11,steeping?13:8,'',steeping?'noodle-photo-time steep':'noodle-photo-time')):'';
    const tapShape='<rect x="32" y="137" width="59" height="49" rx="18" fill="transparent"/><path d="M45 244v-77c0-30 31-32 38 0" stroke="transparent" stroke-width="25" stroke-linecap="round" fill="none"/>';
    const fixtures=group('sink',0,0,KITCHEN_SINK)+group('stove',0,0,KITCHEN_STOVE)+
      (['tap','stopTap'].includes(state)?target('tap',0,0,tapShape,'水龙头'):'')+
      group('flame',322,232,`<g class="noodle-flame">${[-23,-11,0,11,23].map((x,i)=>`<path transform="translate(${x} 0)" d="M0 5C-8 4-7-3-1 ${-9-i%2*3} 5-4 8 3 0 5Z" fill="#6cd7fa" stroke="#389cc8" stroke-width="1.8"/>`).join('')}</g>`);
    const knob=['ignite','boil','alert'].includes(state)?target('knob',325,262,
      '<circle r="20" fill="transparent"/><circle r="13" fill="none" stroke="#ffd77f" stroke-width="2" opacity=".8"/>','燃气灶开关'):'';
    const pourArt=group('pour-water',0,0,`<defs>
      <linearGradient id="noodle-hot-water" x2="1" y2="0"><stop stop-color="#67b3da" stop-opacity=".84"/>
      <stop offset=".45" stop-color="#a5e3f2" stop-opacity=".93"/><stop offset="1" stop-color="#78c7e5" stop-opacity=".84"/></linearGradient>
      </defs><path data-jet-edge fill="none" stroke="#65aed4" stroke-opacity=".7" stroke-linecap="round"/>
      <path data-jet-body fill="none" stroke="url(#noodle-hot-water)" stroke-linecap="round"/>
      <path data-jet-glint fill="none" stroke="#e8fdff" stroke-width="2.5" stroke-opacity=".84" stroke-linecap="round" stroke-dasharray="9 11 3 12"/>
      <g data-drips>${[0,1,2].map(()=>'<ellipse cx="0" cy="0" rx="2.4" ry="3.7" fill="#b7eafb" stroke="#72bddc" stroke-width="1"/>').join('')}</g>`);
    const stream=group('stream',0,0,`<path class="noodle-stream-edge"/><path class="noodle-stream"/>
      ${[0,1,2].map(()=>'<ellipse data-fill-drop fill="#c7f1ff" stroke="#84cde9" stroke-width=".7"/>').join('')}`);
    const openKettle=['tap','fill','stopTap'].includes(state);
    const kettleArt=centered('fresh-kettle',0,0,87,88);
    const kettleBody=openKettle?`<defs><clipPath id="noodle-kettle-open">
        <path d="M-44-44h12v5q16 9 29 10 16 1 28-8v-7h19v88h-88Z"/></clipPath></defs>
      <g clip-path="url(#noodle-kettle-open)">${kettleArt}</g>
      <g transform="translate(${kettleOpening.x} ${kettleOpening.y})">
        <ellipse rx="23" ry="7.4" fill="#e9a080" stroke="#9e5749" stroke-width="2.8"/>
        <ellipse cy=".5" rx="18.8" ry="4.4" fill="#78473d"/>
        <ellipse data-opening-water cy="2.3" rx="15.4" ry="2.6" fill="#87d3ed"/>
        <path d="M-20-2q21-8 40 0" fill="none" stroke="#ffd6bd" stroke-width="1.5"/>
      </g>`:kettleArt;
    const kettle=cue('kettle',kettleAt.x,kettleAt.y,kettleBody+
      '<rect data-water x="1" y="24" width="6" height="0" rx="2.5" fill="#75c8ec" opacity=".72"/>',
      '水壶',['sink','stove','pourStart'].includes(state));
    const kettleSteam=group('kSteam',196,200,'<path class="noodle-steam" d="M-8 8q-15-10-4-22t-2-23m20 45q-8-13 1-24t1-18"/>');
    const step=group('recipe-step',195,134,`<rect x="-53" y="-17" width="106" height="34" rx="14" fill="#fff0ce"/>${text(0,9,stage()[0],'noodle-recipe-step')}`);
    const bowlY=bowlPosition(state);
    const bowlScale=state==='show'?1.65:kitchenCat?1.03:1.27;
    const bowlHeight=state==='show'?1.49:kitchenCat?1.16:1.39;
    const perspective=state==='show'?1.42:1;
    const cupX=kitchenCat?198:197;
    const flavorIndex=FLAVORS.indexOf(f);
    const bowlBody=`<g transform="scale(${bowlScale} ${bowlHeight})">${cup(f,{closed,water,soft:show||water>.08,seasonings:[...seasoned],perspective,packaging:'fresh-cup-'+flavorIndex})}
      ${text(-7,20,f.name,'noodle-pack-name')}</g>`;
    const lidPlate=`<defs><linearGradient id="noodle-foil" x2=".18" y2="1"><stop stop-color="#fffaf3"/><stop offset="1" stop-color="#bcacae"/></linearGradient></defs>
      <g data-fold="true" transform="scale(${bowlScale} ${bowlHeight})">
        <g data-printed-lid>${lid(f)}</g>
        <g data-folded-foil><path d="M-79-25C-39-12 5-48 37-61 56-69 76-57 77-38 70-48 54-46 37-33 3-9-49 14-79-25Z" fill="url(#noodle-foil)" stroke="#8f4d38" stroke-width="3.4"/>
         <path d="M-70-23C-35-19 6-47 41-60" fill="none" stroke="#fff8ed" stroke-width="3.5" stroke-linecap="round"/></g>
      </g>${lift?'<ellipse cx="0" cy="-57" rx="103" ry="46" fill="transparent"/>':''}`;
    const bowl=group('cup-shadow',cupX,bowlY+70,ell(0,0,86*bowlScale,14,'#bd706949'))+group('cup',cupX,bowlY,bowlBody)+
      (lift?target('lid',197,bowlY,lidPlate,'泡面盖',outline):closed?group('lid',197,bowlY,lidPlate):'')+
      (state==='pour'?group('ripples',waterLanding.x,waterLanding.y,`<defs><clipPath id="noodle-water-surface">
      <ellipse cx="${cupX-7*bowlScale-waterLanding.x}" cy="${bowlY-25*bowlHeight-waterLanding.y}" rx="${65*bowlScale}" ry="${21*bowlHeight}"/></clipPath></defs>
      <g clip-path="url(#noodle-water-surface)"><ellipse data-ring fill="none" stroke="#e5fbf9" stroke-width="1.6"/>
      <ellipse data-ring fill="none" stroke="#a0d9e7" stroke-width="1.4"/>
      ${Array.from({length:5},()=>'<ellipse data-splash rx="2.1" ry="3.4" fill="#d5f8ff" stroke="#86c9df" stroke-width="1"/>').join('')}</g>`):'')+
      group('steam',190,bowlY-66,'<path class="noodle-steam" d="M-45 14q-16-12-3-25t-3-21m47 43q-16-15-1-33t-2-25m46 58q-14-18 0-30t2-20"/>');
    const items=drawItems(f);
    const seasoningGuide=state==='season'&&activePacket!==null
      ? group('season-guide',0,0,'<path d="M124 499q-4-23 19-39m-13 0h13v13m155 26q2-23-21-39m0 13v-13h13" class="noodle-season-guide"/>','class="noodle-hand"'):'';
    const eaterArt=name=>artwork(name,113,265,264,293);
    const girl=kitchenCat?group('eating-character',0,0,eaterArt('eating-silhouette')):'';
    const eaterFront=kitchenCat?group('eating-foreground',0,0,eaterArt('eating-front-hand')+eaterArt('eating-front-noodles')):'';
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

    const guideLabel=state==='open'?group('hint-tag',319,341,'<rect x="-51" y="-15" width="102" height="30" rx="15" fill="#fff1cf" stroke="#efb44c" stroke-width="2"/>'+text(0,6,'滑动撕开','noodle-item-label')):'';
    const waitLabel=steeping?group('wait-tag',196,574,'<rect x="-55" y="-16" width="110" height="33" rx="16" fill="#fff1cf" stroke="#df9c5d" stroke-width="2.5"/>'+text(0,6,'焖 5 秒','noodle-item-label')):'';
    const waterGuide=fillingWater?group('water-guide',195,330,'<rect x="-123" y="-15" width="246" height="29" rx="14" fill="#fff1cf" stroke="#e2a467" stroke-width="2"/>'+text(0,5,'① 接满水　→　② 烧开 5 秒','noodle-item-label')):'';
    const faucetHint=['tap','stopTap'].includes(state)?group('faucet-hint',153,159,
      `<path d="M-48 9l-14 8 6-15" fill="#fff1d1" stroke="#cf965e" stroke-width="2" stroke-linejoin="round"/>
      <rect x="-58" y="-14" width="116" height="27" rx="13.5" fill="#fff1d1" stroke="#cf965e" stroke-width="2"/>
      ${text(0,4,state==='tap'?'点击打开水龙头':'接满啦，点击关闭水龙头','noodle-faucet-copy')}`):'';
    const forward=state==='pour' ||state==='pourStart';
    return fixtures+step+waterGuide+faucetHint+(forward?'':kettle+stream+kettleSteam)+knob+girl+bowl+eaterFront+
      (forward?kettleSteam+pourArt+kettle:'')+items+seasoningGuide+shine+celebration+arrow+hand+absoluteClock+guideLabel+waitLabel;
  }
  function drawItems(f){
    const packetArt=(i,torn=false)=>packet(f,i,torn);
    const looseFork=centered('fresh-fork',0,0,36,86);
    const fixedFork=`<g transform="rotate(90)">${looseFork}</g>`;
    if(state==='take'){
      return takeLocations.map(([x,y],i)=>taken.has(i)
        ?i===3?group('placedFork',forkLeft.x,forkLeft.y,`<g transform="rotate(25) scale(.9)">${looseFork}</g>`):group('placed'+i,...packageLocations[i],`<g transform="scale(.83)">${packetArt(i)}</g>`)
        :target('take'+i,x,y,`<circle r="12" fill="transparent"/><g transform="rotate(${(i-1)*13}) scale(${i===3?.53:.52})">${i===3?looseFork:packetArt(i)}</g>`,i===3?'取出叉子':'取出'+f.packets[i],outline)).join('');
    }
    if(state==='season'){
      const rows=packageLocations.map(([x,y],i)=>seasoned.has(i)||i===activePacket?'':target('packet'+i,x,y,
        `<g transform="scale(.83)">${packetArt(i)}</g>${text(0,42,f.packets[i],'noodle-tiny')}`,f.packets[i],activePacket===null?outline:'')).join('');
      const current=activePacket===null?'':target('season',218,355,
        `<g data-squeeze transform="rotate(-22) scale(1.12)">${packetArt(activePacket,opened)}</g>`,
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
  function drawBlast(){
    const sparks=Array.from({length:12},(_,i)=>{
      const angle=i*Math.PI/6;
      const x=322+Math.cos(angle)*(42+i%3*9),y=233+Math.sin(angle)*(38+i%3*10);
      return `<path d="M322 233 ${x.toFixed(1)} ${y.toFixed(1)}" stroke="${i%2?'#ffe76c':'#ff9e49'}" stroke-width="5" stroke-linecap="round"/>`;
    }).join('');
    return group('blast-cloud',322,233,
      `<ellipse class="noodle-blast-scorch" rx="52" ry="20" fill="#563b37"/>
      <g class="noodle-blast-smoke" fill="#624b49" opacity=".76">
      <circle cx="-23" cy="-29" r="20"/><circle cx="-46" cy="-39" r="13"/>
      <circle cx="21" cy="-41" r="18"/><circle cx="7" cy="-62" r="14"/>
      <circle cx="31" cy="-67" r="10"/></g>
      <g class="noodle-blast-front">
      <g transform="translate(-322 -233)">${sparks}</g>
      <path d="M-60 9Q-69-8-51-18Q-52-39-30-37Q-13-63 7-43Q29-48 40-30Q63-27 57-7Q71 15 47 21Q42 43 18 37Q1 50-18 34Q-43 41-51 25Q-64 26-60 9Z"
        fill="#ffb346" stroke="#ad5b44" stroke-width="4"/>
      <path d="M-49 6Q-50-10-35-11Q-40-29-17-28Q-10-44 6-33Q21-36 30-20Q49-19 43 0Q53 12 37 16Q36 32 17 25Q2 39-12 23Q-28 30-32 16Q-48 20-49 6Z" fill="#fff0a5"/>
      </g>`);
  }
  function explode(){
    go('blast');
    sfx('boom');
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate?.(75);
  }
  function drawSuccess(){
    const bits=Array.from({length:17},(_,i)=>{
      const x=49+(i*79)%295,y=164+(i*43)%424;
      return `<path transform="translate(${x} ${y}) rotate(${i*17})" d="${i%2?'M0 9Q-13 1-8-5-4-9 0-3 5-9 9-5 14 1 0 9Z':'M0-10Q2-2 10 0 2 2 0 10-2 2-10 0-2-2 0-10Z'}" fill="${i%2?'#f69a95':'#ffd25f'}"/>`;
    }).join('');
    return group('victory',0,0,`<g class="noodle-victory">${bits}${text(195,194,'吃饱饱','noodle-win')}</g>`);
  }
  const part=id=>parts.get(id);
  function transform(id,x,y,angle=0,sx=1,sy=sx){
    part(id)?.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${sx} ${sy})`);
  }
  function visible(id,yes){const node=part(id);if(node)node.style.display=yes?'':'none';}
  function drawFaucet(open){
    const stream=part('stream');
    if(!stream)return;
    const close=state==='stove'?clamp(elapsed/175,0,1):1;
    const strength=open?state==='fill'?ease(clamp(elapsed/160,0,1)):1:1-ease(close);
    const x=sinkPosition.x+kettleOpening.x,y=sinkPosition.y+kettleOpening.y;
    const curve=`M${faucetOutlet.x} ${faucetOutlet.y} C${faucetOutlet.x+2} ${faucetOutlet.y+9} ${x-1} ${y-15} ${x} ${y}`;
    stream.style.opacity=String(strength);
    const [base,highlight]=stream.querySelectorAll('path');
    base.setAttribute('d',curve);
    base.style.strokeWidth=String(1+6*strength);
    highlight.setAttribute('d',curve);
    stream.querySelectorAll('[data-fill-drop]').forEach((drop,i)=>{
      const flight=(elapsed/275+i/3)%1;
      drop.setAttribute('cx',x+(i-1)*7*flight);
      drop.setAttribute('cy',y-6*Math.sin(Math.PI*flight));
      drop.setAttribute('rx',1.4*(1-flight));
      drop.setAttribute('ry',2.1*(1-flight));
    });
  }
  function drawPour(x,y,p){
    const water=part('pour-water');
    const strength=ease(clamp((p-.055)/.15,0,1))*ease(clamp((.91-p)/.18,0,1));
    const curve=`M${x} ${y} C${x-22} ${y+12} ${waterLanding.x+11+Math.sin(elapsed*.022)*2} ${waterLanding.y-32} ${waterLanding.x} ${waterLanding.y}`;
    for(const path of water.querySelectorAll(':scope > path')){
      path.setAttribute('d',strength>.02?curve:'');
    }
    water.querySelector('[data-jet-edge]').setAttribute('stroke-width',2+strength*13);
    water.querySelector('[data-jet-body]').setAttribute('stroke-width',1+strength*11);
    const glint=water.querySelector('[data-jet-glint]');
    glint.setAttribute('stroke-dashoffset',-elapsed*.083);
    glint.setAttribute('opacity',strength);
    [...water.querySelector('[data-drips]').children].forEach((drop,i)=>{
      const fall=clamp((p-.79-i*.035)/.18,0,1);
      drop.setAttribute('opacity',fall>0&&fall<1?Math.sin(Math.PI*fall)*.93:0);
      drop.setAttribute('cx',x+(waterLanding.x-x)*fall);
      drop.setAttribute('cy',y+(waterLanding.y-y)*fall*fall);
    });
    const ripples=part('ripples');
    ripples.querySelectorAll('[data-ring]').forEach((ring,i)=>{
      const wave=(elapsed/470+i*.48)%1;
      ring.setAttribute('rx',5+wave*31);
      ring.setAttribute('ry',2+wave*11);
      ring.setAttribute('opacity',(1-wave)*strength*.9);
    });
    ripples.querySelectorAll('[data-splash]').forEach((drop,i)=>{
      const flight=(elapsed/405+i*.24)%1;
      drop.setAttribute('cx',(i-2)*11*flight);
      drop.setAttribute('cy',-12*Math.sin(Math.PI*flight)+flight*(i%2?6:1));
      drop.setAttribute('opacity',strength*(1-flight));
    });
  }
  function display(){
    if(state==='select'||state==='failure')return;
    const progress=drag?.kind==='lid'?drag.amount:0;
    const foil=part('lid')?.querySelector('[data-folded-foil]');
    const printed=part('lid')?.querySelector('[data-printed-lid]');
    const fold=state==='open'?progress:state==='reopen'?progress:state==='close'?1-progress:0;
    if(foil&&printed){
      foil.style.display=fold>.025?'':'none';
      printed.style.display=fold>.025?'none':'';
      foil.setAttribute('transform',`translate(-79 -25) rotate(${-fold*17}) scale(${1-fold*.13} ${.38+fold*.74}) translate(79 25)`);
    }
    const openedTap=state==='fill'||state==='stopTap';
    const heated=['boil','alert','pourStart','pour'].includes(state);
    visible('flame',state==='boil'||state==='alert');visible('kSteam',heated);
    const cupSteam=part('steam');
    const steamStrength=state==='pour'?ease(clamp((elapsed/timings.pour-.19)/.41,0,1)):
      ['close','fork','wait','remove','reopen','show','eat','success'].includes(state)?1:0;
    visible('steam',steamStrength>0);
    cupSteam.style.opacity=String(steamStrength);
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
    const surface=part('kettle')?.querySelector('[data-opening-water]');
    if(surface)surface.setAttribute('opacity',String(level));
    drawFaucet(openedTap);
    if(state==='pour'){
      const settleTilt=ease(clamp(p/.16,0,1)), untilt=ease(clamp((1-p)/.17,0,1));
      const angle=-43*settleTilt*untilt;
      const returnHome=ease(clamp((p-.92)/.08,0,1));
      const x=(pourOrigin.x+(pourPosition.x-pourOrigin.x)*settleTilt)*(1-returnHome)+kettleHome.x*returnHome;
      const y=(pourOrigin.y+(pourPosition.y-pourOrigin.y)*settleTilt)*(1-returnHome)+kettleHome.y*returnHome;
      transform('kettle',x,y,angle);
      transform('kSteam',x+8,y-36);
      const rad=angle*Math.PI/180;
      const startX=x+spout.x*Math.cos(rad)-spout.y*Math.sin(rad);
      const startY=y+spout.x*Math.sin(rad)+spout.y*Math.cos(rad);
      drawPour(startX,startY,p);
      const bowl=part('cup')?.querySelector('[data-broth]');
      if(bowl){bowl.setAttribute('ry',4+17*p);bowl.setAttribute('opacity',.25+p*.7);}
    }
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
      oil.style.display=activePacket===1&&(drag?.kind==='squeeze'||packetDrain>0)?'':'none';
      const sauce=chosen===2||chosen===4;
      const jet=oil.firstElementChild;
      jet.setAttribute('stroke',sauce?FLAVORS[chosen].broth:'#e4ad55a8');
      jet.setAttribute('stroke-width',sauce?5+squeezed*3:3.8);
      jet.setAttribute('stroke-dasharray',sauce?'18 5':'24 4');
      jet.setAttribute('stroke-dashoffset',String(-elapsed*.046));
    }
    const flakes=part('flakes');
    if(flakes){
      flakes.style.opacity=(drag?.kind==='squeeze'||packetDrain>0)&&activePacket!==1?String(packetDrain?Math.min(1,packetDrain/120):1):'0';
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

  }
  function pointerCoordinates(e){
    const p=board.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
    return p.matrixTransform(board.getScreenCTM().inverse());
  }
  function press(e){
    if(e.button!==0||!e.isPrimary||drag||paused||packetDrain)return;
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
      if(state==='sink'&&within(point,76,272,55)){
        kettleAt=sinkPosition;sfx('place');go('tap');
        if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
          part('kettle')?.animate([{translate:`${point.x-sinkPosition.x}px ${point.y-sinkPosition.y}px`},{translate:'0 0'}],{...settle,duration:185});
        }
      }
      else if(state==='stove'&&within(point,315,264,57)){kettleAt=stovePosition;sfx('place');go('ignite');}
      else if(state==='pourStart'&&point.x>113&&point.x<294&&point.y>=317&&point.y<=491){pourOrigin=point;go('pour');}
      else {transform(id,home.x,home.y);part(id)?.animate([{translate:`${point.x-home.x}px ${point.y-home.y}px`},{translate:'0 0'}],{duration:240,easing:'ease-out'});}
    }else if(state==='fork'&&within(point,forkTop.x,forkTop.y,77)){
      sfx('insert');go('wait');
    }else if(state==='remove'&&distance(point,home)>50){
      sfx('insert');go('reopen');
    }else transform(id,home.x,home.y);
  }
  function finishPacket(){
    if(activePacket===null||packetDrain)return;
    const pointer=drag?.pointer;
    drag=null;
    if(pointer!==undefined&&board.hasPointerCapture(pointer))board.releasePointerCapture(pointer);
    packetDrain=235;
    part('season')?.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'17px 23px'}],settle);
  }
  function clearPacket(){
    seasoned.add(activePacket);activePacket=null;opened=false;squeezed=0;sfx('ding');
    if(seasoned.size===3)go('sink');
    else render();
  }
  function activate(id){
    if(paused||packetDrain)return;
    if(id==='back-art'){back();return;}
    if(id==='start-art'){begin();return;}
    if(id.startsWith('flavor')&&state==='select'){
      const focused=board.contains(document.activeElement);
      chosen=Number(id.at(-1));sfx('choose');render();
      if(focused)part(id)?.focus();
    }else if(id.startsWith('take')&&state==='take'){
      const item=Number(id.at(-1));
      if(taken.has(item))return;
      const [x,y]=takeLocations[item];
      const [endX,endY]=item===3?[forkLeft.x,forkLeft.y]:packageLocations[item];
      taken.add(item);sfx(item===3?'insert':'paper');
      if(taken.size===4)go('season');else render();
      const placed=part(item===3?'placedFork':'placed'+item)||part(item===3?'fork':'packet'+item);
      placed?.animate([{translate:`${x-endX}px ${y-endY}px`},{translate:'0 0'}],settle);
    }else if(id.startsWith('packet')&&state==='season'&&activePacket===null){
      activePacket=Number(id.at(-1));sfx('paper');render();notice.textContent='滑动撕开调料包';
      const [x,y]=packageLocations[activePacket];
      part('season')?.animate([{translate:`${x-218}px ${y-355}px`},{translate:'0 0'}],settle);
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
    if(packetDrain){
      packetDrain=Math.max(0,packetDrain-dt);
      if(!packetDrain)clearPacket();
    }
    if(state==='fill'&&elapsed>=timings.fill){fillLevel=1;sfx('ding');go('stopTap');}
    else if(state==='boil'&&elapsed>=remaining){sfx('ding');go('alert');}
    else if(state==='alert'&&elapsed>=timings.alert){explode();}
    else if(state==='blast'&&elapsed>=850){go('failure');}
    else if(state==='pour'&&elapsed>=timings.pour){fillLevel=0;kettleAt=kettleHome;sfx('ding');go('close');}
    else if(state==='wait'&&elapsed>=timings.wait){sfx('ding');go('remove');}
    else if(state==='show'&&elapsed>=timings.show){go('eat');}
    else if(state==='eat'&&elapsed>=timings.eat){
      completedFlavor=chosen;go('success');sfx('win');void save();
    }else if(state==='eat'){
      const phase=Math.floor(elapsed/550);
      if(second!==phase){
        second=phase;
        if(phase%3===0){
          sfx('slurp');
          if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
            for(const layer of ['eating-character','eating-foreground'])part(layer)?.animate([{translate:'0 0'},{translate:'0 2px',offset:.37},{translate:'0 0'}],
              {duration:680,easing:'ease-in-out'});
          }
        }else if(phase%3===2)sfx('chew');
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
    wakeAudio(true);last=performance.now();
    if(state==='select'&&chosen>=0)go('open');
    else if(state==='failure'||state==='success'){saveStatus.hidden=true;reset();}
    sfx('button');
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
    destroyed=true;cancelAnimationFrame(raf);stopLoopSound(true);stopNoodleEffects();setNoodleAudio(false);
    document.removeEventListener('visibilitychange',visibility);
  }};
}
