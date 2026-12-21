import {cookieBakeGame,prepareCookieBake} from './cookie-bake-game.js';
import {warmTeaGame,prepareWarmTea} from './warm-tea-game.js';
import {adCleanupGame,prepareAdCleanup} from './ad-cleanup-game.js';
import {coupletGame,prepareCouplet} from './couplet-game.js';
import {eightTreasure,prepareEightTreasure} from './eight-treasure.js';
import {newYearSweep,prepareNewYearSweep} from './new-year-sweep.js';
import {newYearConfetti,prepareNewYearConfetti} from './new-year-confetti.js';
import {catNook,prepareCatNook} from './cat-nook.js';
import {noodleGame,prepareNoodleShop} from './noodle-game.js';
import {balloonGame} from './balloon-game.js';
import {descentGame} from './descent-game.js';
import {jumpGame} from './jump-game.js';
import {JUMP_TARGET} from './jump-physics.js';
import {christmasGame} from './christmas-game.js';
import {christmasPoster} from './christmas-poster.js';
import {labelArt,preloadFestival} from './festival-assets.js';
import {dumplingGame,woodGame,appleGame,woodAwards,awardArt} from './festival-games.js';
import {buildTrail,trailNavArt} from './trail.js';
import {brandMark,brandName,englishTitle,motto,finale,finaleLine,playOpening,brandWordmark,snowMotion} from './brand.js';
import {feedback,clearFeedback,soundEnabled,setSoundEnabled,playSound,musicScene,musicEnabled,setMusicEnabled,vibrationEnabled,setVibration,volumeLevel,setVolumeLevel,musicPlaying,previewMusic} from './feedback.js';
import {calendar,groups,START,END,SPRING,dayNumber,dateLabel,badgesFor,weekdays} from './calendar.js';
import {colors,plantArt} from './art.js';
import {iconMarkup as icon,make,canvas,artwork,keepsake,groupAlbum,yearPoster,renovationOverview,certificate,playSequence,loadImage} from './media.js';
import {mountGame,plantHint} from './games.js';

const isTest=location.pathname.replace(/\/$/,'')==='/try';
const apiPath=isTest?'/api/test/':'/api/';
const header=document.querySelector('#header');
const main=document.querySelector('#main');
const footer=document.querySelector('#footer');
const dialog=document.querySelector('#dialog');
const dialogTitle=document.querySelector('#dialog-title');
const dialogBody=document.querySelector('#dialog-body');
const closeButton=document.querySelector('#close-dialog');
closeButton.innerHTML=icon('close');
const tabs=[['calendar','calendar','消寒地图'],['collection','gift','我的收藏'],['settings','chart','设置']];
const weeks='日一二三四五六';
let state,screen='loading',tab='calendar',activeTestDay=1,controller,renderVersion=0,saveBusy=false,enterBusy=false,lastFocus,modalVersion=0,stopSequence,refreshing=false;
const recordCache=new Map();
let litDay;

if(isTest){
  try{const requested=Number(new URLSearchParams(location.search).get('day'));const saved=requested||Number(sessionStorage.getItem('spring:try:day'));if(Number.isInteger(saved)&&saved>=1&&saved<=81)activeTestDay=saved;}catch{}
}

function button(label,{glyph='',className='',handler,after=false}={}) {
  const item=make('button',className);item.type='button';
  item.append(make('span','',label));
  if(glyph){if(after)item.insertAdjacentHTML('beforeend',icon(glyph));else item.insertAdjacentHTML('afterbegin',icon(glyph));}
  if(handler)item.addEventListener('click',event=>{
    if(!item.matches('.trail-music,.tab-button'))playSound('tap');
    handler(event);
  });
  return item;
}
function moveTop() {window.scrollTo({top:0,behavior:'auto'});}
function message(text) {return make('p','inline-error',text);}
function weekday(date){return weekdays[new Date(date+'T12:00:00Z').getUTCDay()];}
function has(day){return state?.records.some(record=>record.day===day);}
function setStatus(text=''){const element=main.querySelector('[data-status]');if(element){element.hidden=!text;element.textContent=text;}}
async function api(route,body){
  let response, data;
  try{
    response=await fetch(apiPath+route,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    data=await response.json();
  }catch{throw new Error('网络连接暂时有些慢，请重试。');}
  if(!response.ok){const error=new Error(data.message||'服务暂时不可用。');error.status=response.status;throw error;}
  return data;
}
let stateReceivedAt=0;
async function readState(){
  const current=await api(isTest?`state?day=${activeTestDay}`:'state');
  stateReceivedAt=performance.now();
  return current;
}
async function getRecord(day) {
  if(!recordCache.has(day)) {
    recordCache.set(day,api(`record?day=${day}`).catch(error=>{recordCache.delete(day);throw error;}));
  }
  return recordCache.get(day);
}
function clearGame() {controller?.destroy?.();controller=undefined;}
function setScreen(name){
  const trail=main.querySelector('.trail-scroll');
  if(trail)mapScrollTop=trail.scrollTop;
  clearGame();clearFeedback();screen=name;const version=++renderVersion;
  document.body.dataset.screen=name;
  if(name!=='game')musicScene(name==='home'?(state?.activeDay>=46?'spring':'winter'):'opening');
  document.body.dataset.season = !state||state.activeDay<28?'winter':state.activeDay<55?'thaw':'spring';main.removeAttribute('aria-busy');drawShell();main.replaceChildren();return version;}

function drawShell(){
  header.replaceChildren();
  const brand=make('a','wordmark');brand.href=isTest?'/try':'/';
  brand.innerHTML=`<span class="brand-logo">${icon('plant')}</span><span><strong>九九消寒</strong><small>${englishTitle}</small></span>`;
  brand.addEventListener('click',event=>{if(state?.profile){event.preventDefault();goHome();}});
  header.append(brand);
  const actions=make('div','header-actions');
  if(isTest){
    const tag=make('span','test-tag','独立试玩');actions.append(tag);
    const live=make('a','light-link','正式版');live.href='/';actions.append(live);
  } else {
    actions.append(button('分享游戏',{glyph:'qr',className:'quiet-button',handler:showShare}));
  }
  const sound=button('音效',{className:'quiet-button sound-toggle',handler:()=>{
    setSoundEnabled(!soundEnabled());refreshSoundToggle();
  }});
  function refreshSoundToggle(){
    const on=soundEnabled();
    sound.innerHTML=icon(on?'sound':'muted')+'<span>音效</span>';
    sound.setAttribute('aria-pressed',String(on));
    sound.setAttribute('aria-label',on?'关闭音效':'开启音效');
    sound.title=on?'关闭音效':'开启音效';
  }
  refreshSoundToggle();actions.prepend(sound);
  header.append(actions);
  footer.replaceChildren();
  const season=make('span','footer-title','冬至 2026.12.22  —  植树节 2027.03.12');
  footer.append(season);
  const link=make('a','light-link',isTest?'回正式活动':'试玩工作台');link.href=isTest?'/':'/try';footer.append(link);
}

function showIntro(){
  setScreen('intro');
  const hero=make('section','snow-login');
  hero.innerHTML=`
    ${snowMotion()}
    <div class="snow-login-title">
      <h1 class="brand-heading">${brandMark()}</h1>
      <p class="english-title">${englishTitle}</p>
      <p class="tagline">${motto}</p>
    </div>
    <form class="journey-form">
      <label class="sr-only" for="nickname">昵称（选填）</label>
      <input id="nickname" name="nickname" type="text" maxlength="16" autocomplete="nickname" placeholder="给自己起个昵称（选填）">
      <p data-status role="status" class="inline-error" hidden></p>
      <button class="snow-enter" type="submit">开启消寒之旅 ${icon('right')}</button>
      <a class="snow-trial" href="/try">先去试玩</a>
    </form>`;
  main.append(hero);
  hero.querySelector('form').addEventListener('submit',async event=>{
    event.preventDefault();
    if(enterBusy)return;
    enterBusy=true;
    const action=hero.querySelector('[type=submit]');action.disabled=true;
    setStatus('');
    try {await api('profile',{nickname:hero.querySelector('input').value});state=await readState();goHome();}
    catch(error){setStatus(error.message);}
    finally{action.disabled=false;enterBusy=false;}
  });
}
function showTrialWelcome(){
  setScreen('gate');
  const box=make('section','access-card');
  box.innerHTML=`
  <div class="round-mark">${icon('flask')}</div>
  <h1>试玩工作台</h1>
  <p>可以预览任意一天，试玩作品会保存在这份独立日历里。</p>
  <form class="journey-form">
    <p data-status role="status" class="inline-error" hidden></p>
    <button type="submit" class="primary">进入试玩 ${icon('right')}</button>
  </form>`;
  main.append(box);
  box.querySelector('form').addEventListener('submit',async event=>{
    event.preventDefault();if(enterBusy)return;enterBusy=true;
    const action=box.querySelector('[type=submit]');action.disabled=true;
    setStatus('');
    try{
      await api('unlock',{});
      state=await readState();goHome();
    }catch(error){setStatus(error.message);}
    finally{enterBusy=false;action.disabled=false;}
  });
}
function showLoadError(error){
  setScreen('error');
  const box=make('section','access-card');
  box.innerHTML=`<div class="round-mark">${icon('cloud')}</div><h1>稍等一小会儿</h1>`;
  box.append(make('p','',error.message),button('重新加载',{className:'primary',handler:initialize}));main.append(box);
}

function tryControls(){
  const bar=make('section','try-controls');
  const label=make('label','', '切换试玩日期');
  const picker=make('select');picker.id='test-day';
  label.htmlFor=picker.id;
  calendar.forEach(day=>{const option=make('option','',`${day.day} · ${dateLabel(day.date)} · ${day.title}`);option.value=day.day;option.selected=day.day===activeTestDay;picker.append(option);});
  const prev=button('上一天',{glyph:'left',className:'small-button',handler:()=>selectDay(activeTestDay-1)});
  const next=button('下一天',{glyph:'right',after:true,className:'small-button',handler:()=>selectDay(activeTestDay+1)});
  prev.disabled=activeTestDay<=1;next.disabled=activeTestDay>=81;
  bar.append(label,prev,picker,next);
  picker.addEventListener('change',()=>selectDay(Number(picker.value)));
  return bar;
}
async function selectDay(day){
  if(day<1||day>81||refreshing)return;
  refreshing=true;
  const previous=activeTestDay;
  activeTestDay=day;
  try{state=await readState();try{sessionStorage.setItem('spring:try:day',String(day));}catch{}goHome('calendar',day);}
  catch(error){activeTestDay=previous;showLoadError(error);}
  finally{refreshing=false;}
}

let mapScrollTop;
let returnMapDay;
function goHome(next=tab,jumpDay){
  if(calendar[state?.activeDay-1]?.type==='noodles')void prepareNoodleShop().catch(()=>{});
  tab=next;
  setScreen('home');
  document.body.dataset.home=tab;
  if(tab==='calendar'){
    const hud=make('header','trail-hud');
    const active=calendar[clampDay(state.activeDay)-1];
    const phase=make('span','trail-phase');
    const destination=returnMapDay;
    returnMapDay=undefined;
    const count=state.records.length;
    const title=make('strong');title.innerHTML=brandWordmark();
    hud.append(title,phase,make('span','trail-progress',`${count} / 81`));
    const music=button('',{className:'trail-music',handler:()=>{
      setMusicEnabled(!musicEnabled()||(!musicPlaying()&&volumeLevel('music')>0));updateMapMusic();
    }});
    music.dataset.musicControl='';
    music.setAttribute('aria-label','背景音乐');
    hud.append(music);
    main.append(hud);updateMapMusic();
    if(isTest)main.append(tryControls());
    const dates=make('div','trail-range');
    const range=make('span');
    dates.append(range);
    const short=day=>day.date.slice(5).replace('-','/');
    const showStage=stage=>{
      phase.textContent=groups[stage].nine;
      range.textContent=short(calendar[stage*9])+' – '+short(calendar[stage*9+8]);
    };
    showStage(calendar[(jumpDay??active.day)-1].group);
    main.append(dates);
    main.append(buildTrail({focusDay:destination,jumpDay,scrollTop:mapScrollTop,calendar,groups,state,isTest,has,litDay,onStage:showStage,onDay(day,done){
      returnMapDay=day.day;
      if(done&&!(day.type==='wood'&&(isTest||day.day===state.activeDay)))showRecord(day.day);
      else startGame(day.day);
    },onLocked(day,locked){showSimpleDialog(day.title,locked?`${dateLabel(day.date)}开启，届时再来探索吧。`:'这一天已经过去，后面的旅程仍会照常开启。');}}));
    main.append(navigation());
    litDay=undefined;
    return;
  }
  main.append(dashboard());
  if(tab==='collection')main.append(collectionPanel());
  if(tab==='progress'){main.append(progressPanel(),calendarPanel());}
  if(tab==='settings')main.append(settingsPanel());
  main.append(navigation());
  moveTop();
}
function updateMapMusic(){
  const music=main.querySelector('.trail-music');
  if(!music)return;
  const playing=musicPlaying();
  music.querySelector('span').textContent=playing?'音乐开':'音乐关';
  music.setAttribute('aria-pressed',String(playing));
}
document.addEventListener('spring-audiochange',updateMapMusic);
function clampDay(day){return Math.min(81,Math.max(1,day));}
function settingsPanel(inGame=false){
  const section=make('section','calendar-panel settings-panel');
  section.append(make('h2','','设置'));
  for(const [label,get,set] of [['背景音乐',musicEnabled,setMusicEnabled],['游戏音效',soundEnabled,setSoundEnabled],['震动反馈',vibrationEnabled,setVibration]]){
    const row=make('label','settings-row'),toggle=make('input');
    toggle.type='checkbox';toggle.checked=get();toggle.addEventListener('change',()=>set(toggle.checked));
    row.append(make('strong','',label),toggle);section.append(row);
  }
  for(const [kind,label] of [['music','音乐音量'],['effects','音效音量']]){
    const row=make('label','settings-row'),volume=make('input','settings-volume');
    volume.type='range';volume.min='0';volume.max='100';volume.value=String(Math.round(volumeLevel(kind)*100));
    volume.addEventListener('input',()=>setVolumeLevel(kind,Number(volume.value)/100));
    row.append(make('strong','',label),volume);section.append(row);
  }
  const previews=make('div','sound-previews');
  previews.append(button('试听音乐',{className:'outline-button',handler:()=>previewMusic(state?.activeDay>=46?'spring':'winter')}),
    button('试听音效',{className:'outline-button',handler:()=>playSound('collect',{preview:true})}));
  section.append(previews);
  if(inGame)return section;
  section.append(button('查看我的进度',{className:'primary',handler:()=>goHome('progress')}),
    button('分享游戏',{className:'outline-button',handler:showShare}));
  const alternate=make('a','light-link',isTest?'回正式活动':'开放试玩');alternate.href=isTest?'/':'/try';section.append(alternate);
  return section;
}
function dashboard(){
  const d=state.activeDay;
  const active=calendar[d-1];
  const count=state.records.length;
  const before=d<1;
  const ended=d>81;
  const springDays=Math.max(0,dayNumber(SPRING)-dayNumber(state.today));
  const date=`${dateLabel(state.today)}  ${active?.weekday??weekday(state.today)}`;
  const group=active?groups[active.group]:null;
  const section=make('section','dashboard');
  const feature=make('div','dashboard-art');
  feature.innerHTML=`<div class="banner-copy"><p class="banner-date">${icon('calendar')} ${date}</p><h1 class="brand-heading">${brandMark(count)}</h1><p class="banner-caption"></p><span class="banner-chip"></span></div><img src="/assets/seasons.webp?v=4" alt="" width="1100" height="733">`;
  feature.querySelector('.banner-caption').textContent=count===81?finaleLine:before?motto:ended?'冬日已过去，春日花园还在等你。':group.note;
  feature.querySelector('.banner-chip').textContent=before?'冬至 · 即将开启':ended?'春日已至':`${group.nine} · ${active.festival||active.term||group.name}`;
  const summary=make('div','summary-card');
  summary.innerHTML=`<div class="summary-top"><span>${icon('plant')} 我的消寒进度</span><strong><b>${count}</b> / 81</strong></div><progress aria-label="已打卡天数" max="81" value="${count}"></progress><div class="summary-meta"><span>${icon('clock')} <span></span></span></div>`;
  summary.querySelector('.summary-meta span span').textContent=before?`距离冬至 ${1-d} 天`:springDays?`距离立春 ${springDays} 天`:ended?'81 天旅程已结束':'立春已到 · 春意渐浓';
  if(active){
    const action=button(active.type==='wood'?'继续敲木鱼':has(d)?'查看今日作品':'开始今日小游戏',{glyph:has(d)?'image':'right',after:true,className:'primary small',handler:()=>has(d)&&active.type!=='wood'?showRecord(d):startGame(d)});
    summary.append(action);
  }else if(ended&&has(81))summary.append(button('查看春日纪念证书',{glyph:'medal',className:'primary small',handler:showCertificate}));
  section.append(feature,summary);
  return section;
}
function navigation(){
  const nav=make('nav','tabs');nav.setAttribute('aria-label','游戏主导航');
  for(const [index,[key,,label]] of tabs.entries()){
    const control=button(label,{className:'tab-button',handler:()=>{playSound('navigate');goHome(key);}});
    control.prepend(trailNavArt(index));
    if(key===tab)control.setAttribute('aria-current','page');nav.append(control);
  }
  return nav;
}
function calendarPanel(){
  const section=make('section','calendar-panel');
  const heading=make('div','panel-heading');
  heading.innerHTML='<div><h2>消寒日历</h2><p>九段冬日旅程，等你一天一天点亮。</p></div>';
  const legend=make('div','calendar-legend');
  for(const [cls,label] of [['done','已点亮'],['today','今天'],['future','未解锁'],['missed','已错过']]){
    const cell=make('span');cell.append(make('i',cls),make('span','',label));legend.append(cell);
  }
  heading.append(legend);section.append(heading);
  const rows=make('div','calendar-rows');
  groups.forEach((group,index)=>{
    const row=make('div','calendar-row');row.style.setProperty('--group-color',group.hue);
    const label=make('div','row-label');label.append(make('strong','',group.nine),make('span','',group.name));row.append(label);
    for(let slot=0;slot<9;slot++){
      const day=calendar[index*9+slot];
      const done=has(day.day);
      const available=isTest||day.day===state.activeDay;
      const stateClass=done?'done':available?day.day===state.activeDay?'today':'test-day':day.day>state.activeDay?'future':'missed';
      const tile=make('button',`day-tile ${stateClass}`);
      tile.type='button';tile.dataset.day=day.day;
      tile.setAttribute('aria-label',`${dateLabel(day.date)}，${day.title}，${{done:'已点亮',today:'今日待完成','test-day':'可试玩',future:'未解锁',missed:'已错过'}[stateClass]}`);
      tile.disabled=!(done||available);
      tile.innerHTML=`<span class="tile-numeral">${Number(day.date.slice(-2))}</span>${icon(done?group.icon:stateClass==='future'?'lock':stateClass==='missed'?'':'sparkle')}`;
      if(stateClass==='missed')tile.querySelector('.icon').remove();
      if(stateClass==='today')tile.dataset.current='true';
      tile.addEventListener('click',()=>{
        if(done)showRecord(day.day);
        else if(available)startGame(day.day);
      });row.append(tile);
    }
    rows.append(row);
  });
  section.append(rows);
  if(!isTest&&state.activeDay<1)section.append(make('p','calendar-note','冬至北京时间 00:00 点亮第一格。之后每天只开放当天的小游戏。'));
  return section;
}
function collectionPanel(){
  const section=make('section','calendar-panel');
  const heading=make('div','panel-heading');heading.innerHTML='<div><h2>我的收藏</h2><p>留住那些已经点亮的小日子。</p></div>';
  section.append(heading);
  if(!state.records.length&&state.wood<100){section.append(empty('gift','还没有作品','每点亮一天，收藏里就会多一张纪念卡。'));return section;}
  const list=make('div','collection-grid');
  const shown=state.records.toReversed?.()??[...state.records].reverse();
  for(const record of shown){
    const day=calendar[record.day-1], group=groups[day.group];
    const card=make('button','collection-card');card.type='button';
    const thumb=make('span','collection-art');thumb.style.backgroundColor=group.hue;thumb.innerHTML=icon(group.icon);
    const copy=make('span','collection-copy');copy.append(make('strong','',day.title),make('small','',`${dateLabel(day.date)} · ${group.nine}`));
    card.append(thumb,copy);card.addEventListener('click',()=>showRecord(day.day));list.append(card);
  }
  section.append(list);
  if(state.wood>=100){
    const medals=make('div','badges wood-collection');
    woodAwards.slice(0,Math.floor(state.wood/100)).forEach((name,index)=>{
      const badge=make('div','badge-card earned'),image=canvas(90);
      awardArt(image.getContext('2d'),index,45,43,82);
      badge.append(image,make('strong','',name),make('small','',`${(index+1)*100} 下`));medals.append(badge);
    });
    section.append(make('h3','','敲木鱼称号'),medals);
  }
  const special=make('div','output-actions');
  if(has(45))special.append(button('查看九天装修全景',{glyph:'house',className:'outline-button',handler:()=>showRenovation()}));
  if(has(9))special.append(button('保存新年海报',{glyph:'download',className:'outline-button',handler:showPoster}));
  if(has(81))special.append(button('春日纪念证书',{glyph:'medal',className:'primary small',handler:showCertificate}));
  if(special.children.length)section.append(special);
  return section;
}
function empty(glyph,title,body) {
  const box=make('div','empty');box.innerHTML=`<span>${icon(glyph)}</span>`;
  box.append(make('strong','',title),make('p','',body));return box;
}
function progressPanel(){
  const section=make('section','calendar-panel');
  const earned=badgesFor(state.records);
  const heading=make('div','panel-heading');
  heading.innerHTML=`<div><h2>我的进度</h2><p>已点亮 ${state.records.length} 天 · 获得 ${earned.filter(item=>item.earned).length} 枚阶段徽章</p></div>`;
  section.append(heading);
  const badges=make('div','badges');
  earned.forEach(group=>{
    const card=make('article',`badge-card ${group.earned?'earned':''}`);
    const seal=make('span',`badge-seal badge-${group.index}`);seal.style.setProperty('--badge-color',group.hue);seal.innerHTML=icon(group.icon);
    const count=state.records.filter(record=>Math.floor((record.day-1)/9)===group.index).length;
    card.append(seal,make('strong','',group.badge),make('small','',`${group.nine} · ${count}/9`));
    if(group.earned)card.append(button('查看作品集',{glyph:'book',className:'small-button',handler:()=>showAlbum(group.index)}));
    badges.append(card);
  });
  section.append(badges);
  if(state.plant||has(81)){
    const plant=make('article','plant-card');
    const image=canvas();plantArt(image.getContext('2d'),state.plant?.stage??9,state.plant?.seed??0);
    const copy=make('div');copy.append(make('h3','','我的春日小树'),make('p','',has(81)?'小树已经在春日花园安家。':`已经走到成长第 ${state.plant.stage} 步。`));
    if(has(81))copy.append(button('查看春日纪念证书',{glyph:'medal',className:'outline-button',handler:showCertificate}));
    plant.append(image,copy);section.append(plant);
  }
  return section;
}

const woodKey='spring:wood:'+(isTest?'trial':'2026-12-23');
let woodQueued=0,woodSent=0,woodFlight=null,woodTimer;
function rememberWood(count){
  woodQueued=Math.max(count,woodQueued);
  try{localStorage.setItem(woodKey,String(woodQueued));}catch{}
  if(woodSent===0&&!woodFlight){flushWood().catch(()=>{});return;}
  if(!woodTimer){
    woodTimer=setTimeout(()=>{woodTimer=undefined;flushWood().catch(()=>{});},300);
  }
}
async function flushWood(){
  if(woodFlight)await woodFlight;
  if(woodSent>=woodQueued)return;
  const count=woodQueued;
  woodFlight=fetch(apiPath+'wood',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({count})})
    .then(async response=>{
      if(!response.ok)throw new Error('敲击进度暂未同步，请稍后重试。');
      woodSent=Math.max(count,woodSent);
      if(state)state.wood=(await response.json()).count;
      recordCache.delete(2);
    }).finally(()=>{woodFlight=null;});
  return woodFlight;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushWood().catch(()=>{});});
window.addEventListener('pagehide',()=>flushWood().catch(()=>{}));

async function startGame(dayIndex,replay=false){
  if(has(dayIndex)&&!(dayIndex===2&&(isTest||state.activeDay===2))&&!(replay&&(isTest||([4,5,13,14,15,17].includes(dayIndex)&&state.activeDay===dayIndex)))){showRecord(dayIndex);return;}
  if(isTest&&dayIndex!==activeTestDay){
    try{
      const prior=activeTestDay;activeTestDay=dayIndex;
      try{state=await readState();try{sessionStorage.setItem('spring:try:day',String(activeTestDay));}catch{}}
      catch(error){activeTestDay=prior;throw error;}
    }catch(error){showSimpleDialog('无法切换日期',error.message);return;}
  }
  if(dayIndex!==state.activeDay||screen==='game')return;
  const day=calendar[dayIndex-1];
  let shopCups,images;
  if(['noodles','cat-nook','new-year','new-year-sweep','eight-treasure','couplet','ad-cleanup','warm-tea','cookie-bake'].includes(day.type)){
    const pendingVersion=renderVersion;
    try{
      if(day.type==='noodles')shopCups=await prepareNoodleShop();
      else if(day.type==='cat-nook')await prepareCatNook();
      else if(day.type==='new-year')await prepareNewYearConfetti();
      else if(day.type==='new-year-sweep')await prepareNewYearSweep();
      else if(day.type==='cookie-bake')images=await prepareCookieBake();
      else if(day.type==='warm-tea')images=await prepareWarmTea();
      else if(day.type==='ad-cleanup')images=await prepareAdCleanup();
      else if(day.type==='couplet')await prepareCouplet();
      else await prepareEightTreasure();
    }
    catch(error){
      if(renderVersion===pendingVersion)showSimpleDialog(day.title,error.message);
      return;
    }
    if(renderVersion!==pendingVersion||screen==='game'||state.activeDay!==dayIndex)return;
  }
  const version=setScreen('game');
  const special={dumpling:dumplingGame,wood:woodGame,apple:appleGame}[day.type];
  document.body.dataset.game=day.type;
  if(day.type==='christmas'){openChristmas(day,version);return;}
  if(day.type==='jump'){openJump(day,version);return;}
  if(['descent','balloon','noodles','cat-nook','new-year','new-year-sweep','eight-treasure','couplet','ad-cleanup','warm-tea','cookie-bake'].includes(day.type)){
    if(day.type==='eight-treasure')musicScene('dumpling');
    else if(!['cat-nook','new-year','new-year-sweep'].includes(day.type))musicScene(day.type);
    const mount={balloon:balloonGame,descent:descentGame,noodles:noodleGame,'cat-nook':catNook,'new-year':newYearConfetti,'new-year-sweep':newYearSweep,'eight-treasure':eightTreasure,couplet:coupletGame,'ad-cleanup':adCleanupGame,'warm-tea':warmTeaGame,'cookie-bake':cookieBakeGame}[day.type];
    const stage=make('section');main.append(stage);
    controller=mount(stage,{
      shopCups,images,saveCanvas,
      back:()=>goHome('calendar'),
      complete:async value=>{
        if(has(day.day)&&!['couplet','ad-cleanup','warm-tea','cookie-bake'].includes(day.type))return;
        const art=['couplet','ad-cleanup','warm-tea','cookie-bake'].includes(day.type)?value:day.type==='cat-nook'?{catNook:1}:day.type==='noodles'?{noodles:1,flavor:value}:{[day.type]:1,count:value};
        const result=await api('checkin',{day:day.day,art});
        if(renderVersion!==version)return;
        const next=await readState();
        if(renderVersion!==version)return;
        state=next;recordCache.delete(day.day);
        if(result.created)litDay=day.day;
        return result;
      }
    });
    return;
  }
  musicScene(special?day.type:['memory','puzzle','match','connect','spot'].includes(day.type)?'puzzle':['decorate','catch'].includes(day.type)?'festival':day.group<5?'winter':'spring');
  const article=make('section',day.type==='decorate'?'daily-panel renovation-panel':'daily-panel');
  const header=make('div','game-header');
  const back=button('回消寒日历',{glyph:'left',className:'quiet-button',handler:()=>{if(day.type==='wood')flushWood().catch(()=>{});goHome('calendar');}});
  if(special){
    preloadFestival();
    back.setAttribute('aria-label','回消寒地图');
    header.append(button('设置',{className:'game-settings quiet-button',handler:()=>{openDialog('设置');dialogBody.append(settingsPanel(true));}}));
  }
  header.append(back);
  const facts=make('p','daily-kicker',`${dateLabel(day.date)} · ${groups[day.group].nine}${day.festival||day.term?' · '+(day.festival||day.term):''}`);
  const title=make('h1','',day.title);
  if(day.type==='dumpling'||day.type==='apple'){
    const crest=make('span','festival-crest');
    crest.innerHTML=day.type==='dumpling'
      ? '<svg viewBox="0 0 48 45" aria-hidden="true"><path d="M13 34 7 23C-2 13 10 5 17 8 23-2 37 1 40 9 51 11 48 23 39 23L35 35Z" fill="#fff6e8" stroke="#9c5a4d" stroke-width="3"/><path d="M15 26q9 3 21-2" fill="none" stroke="#e6bbad" stroke-width="3"/></svg>'
      : '<svg viewBox="0 0 48 45" aria-hidden="true"><path d="M22 25Q4 28 5 9L14 13 18 5Q30 6 26 24Q33 11 44 15L41 22 47 28Q41 39 25 31Z" fill="#619375"/><path d="m20 25 17-7m-17 7-8-12" stroke="#437458" stroke-width="2"/><circle cx="20" cy="28" r="6" fill="#d95154"/><circle cx="29" cy="30" r="6" fill="#eb776b"/></svg>';
    title.append(crest);
  }
  if(day.type==='dumpling'||day.type==='apple'){
    labelArt(title,day.type==='dumpling'?'kitchen-title':'apple-title');
    labelArt(back,day.type==='dumpling'?'kitchen-home':'apple-back');
  }else if(day.type==='wood'){
    labelArt(back,'wood-home');
    labelArt(header.querySelector('.game-settings'),'wood-settings');
  }
  const explanation=make('p','daily-instruction',day.type==='plant'?plantHint(day.index):day.hint);
  header.append(facts,title,explanation);article.append(header);
  const play=make('div',`game-content type-${day.type}`);
  const footer=make('div','game-footer');
  const status=make('p','inline-error');status.role='status';status.dataset.status='';status.hidden=true;
  const saveInScene=()=>finishGame(day,version,finish,replay,day.type==='apple');
  const finish=button(day.type==='wood'?(has(2)?'返回消寒地图':'结束今日打卡'):day.type==='paint'?'完成作品并打卡':'完成今日打卡',{glyph:'check',className:'primary',handler:saveInScene});
  finish.disabled=true;
  if(day.type==='paint'){
    const exportNow=button('保存当前画面',{glyph:'download',className:'outline-button',handler:async()=>{
      try{await saveCanvas(await keepsake(day,{art:controller.data()}),`${day.title}.png`);}catch(error){setStatus(error.message);}
    }});
    footer.append(exportNow);
  }
  const saveKeepsake=button('保存纪念图片',{glyph:'download',className:'outline-button',handler:async()=>{
    try{await saveCanvas(await keepsake(day,{art:controller.data()}),`${day.title}.png`);}catch(error){setStatus(error.message);}
  }});
  if(day.type==='dumpling')footer.append(saveKeepsake);
  saveKeepsake.hidden=true;
  if(day.day===45)footer.append(button('查看九天装修全景',{glyph:'house',className:'outline-button',handler:()=>showRenovation(controller.data())}));
  footer.append(finish);article.append(play,status,footer);main.append(article);
  saveBusy=false;
  const options={plant:state.plant,ready:value=>{
    if(saveBusy)return;
    finish.disabled=!value;
    if(day.type==='dumpling')saveKeepsake.hidden=!value;
    if(day.type==='apple'){
      if(value)queueMicrotask(saveInScene);
      return;
    }
    if(special&&day.type!=='wood')finish.hidden=!value;
  },
    preview:(src,title)=>{const result=openDialog(title);const image=make('img','dialog-art');image.src=src;image.alt=title;dialogBody.append(image);return result;}};
  if(special&&day.type!=='wood')finish.hidden=true;
  if(day.type==='wood'){
    let local=0;try{local=Number(localStorage.getItem(woodKey))||0;}catch{}
    options.count=Math.max(state.wood??0,local);
    woodSent=state.wood??0;woodQueued=options.count;
    if(woodQueued>woodSent)rememberWood(woodQueued);
    options.progress=rememberWood;
  }
  controller=special?special(play,options):mountGame(play,day,options);
  if(day.type==='wood'&&!isTest){
    const deadline=Date.parse('2026-12-24T00:00:00+08:00');
    const untilMidnight=Math.max(0,deadline-state.serverNow-(performance.now()-stateReceivedAt));
    const mounted=controller;
    const timer=setTimeout(()=>{
      play.inert=true;
      setStatus('新的一天到来啦，正在保存并返回地图。');
      syncDate();
    },untilMidnight+50);
    controller={...mounted,destroy(){clearTimeout(timer);mounted.destroy();}};
  }
  moveTop();
}

function openJump(day,version){
  musicScene('jump');
  const stage=make('section');
  main.append(stage);
  controller=jumpGame(stage,{
    back:()=>goHome('calendar'),
    complete:async()=>{
      if(has(day.day))return;
      const result=await api('checkin',{day:day.day,art:{jump:1,count:JUMP_TARGET}});
      if(renderVersion!==version)return;
      const next=await readState();
      if(renderVersion!==version)return;
      state=next;recordCache.delete(day.day);
      if(result.created)litDay=day.day;
    }
  });
}

function openChristmas(day,version){
  musicScene('christmas');
  const stage=make('section');
  main.append(stage);
  const status=make('p','christmas-hint');
  status.hidden=true;status.role='status';
  const retry=button('重试打卡',{className:'christmas-red',handler:()=>checkIn()});
  retry.hidden=true;
  let saving=false;
  let saved=has(day.day);
  async function checkIn(){
    if(saving||saved||renderVersion!==version||!controller?.data().lit)return;
    saving=true;retry.hidden=true;status.hidden=false;status.textContent='正在保存圣诞作品…';
    try{
      const result=await api('checkin',{day:day.day,art:controller.data()});
      if(renderVersion!==version)return;
      state=await readState();
      if(renderVersion!==version)return;
      saved=true;recordCache.delete(day.day);
      if(result.created)litDay=day.day;
      status.textContent='圣诞作品已收藏 · 今日已打卡';
    }catch(error){
      if(renderVersion===version){status.textContent=error.message;retry.hidden=false;}
    }finally{saving=false;}
  }
  controller=christmasGame(stage,{
    back:()=>goHome('calendar'),draftKey:(isTest?'trial:':'live:')+encodeURIComponent(state.profile.nickname),
    ready:yes=>{
      if(yes)checkIn();
      else{status.hidden=true;retry.hidden=true;}
    },
    save:async art=>{
      if(!art.lit)return;
      try{await saveCanvas(await christmasPoster(art),'开心过圣诞-我的圣诞树.png');}
      catch(error){showSimpleDialog('暂时无法保存',error.message);}
    }
  });
  const stateBar=make('div','christmas-save-state');stateBar.append(status,retry);stage.append(stateBar);
}

async function finishGame(day,version,finish,replay,stayInScene=false){
  if(saveBusy||!controller||renderVersion!==version)return;
  saveBusy=true;
  finish.disabled=true;setStatus('');
  const old=state.records;
  const art=controller.data();
  if(replay&&day.type!=='wood'){saveBusy=false;if(stayInScene)showSavedApple(day,{art});else showSuccess(day,{art},false);return;}
  try{
    if(day.type==='wood'){
      await flushWood();
      await flushWood();
      if(has(2)){goHome('calendar');return;}
    }
    const outcome=await api('checkin',{day:day.day,art});
    if(renderVersion!==version)return;
    state=await readState();
    recordCache.delete(day.day);
    const record=await getRecord(day.day);
    if(renderVersion!==version)return;
    if(outcome.created)litDay=day.day;
    const completedGroup=badgesFor(state.records)[day.group].earned;
    const newlyEarned=completedGroup&&!badgesFor(old)[day.group].earned;
    if(stayInScene)showSavedApple(day,record);
    else showSuccess(day,record,newlyEarned);
    if(newlyEarned)playSound('celebrate');
    if(outcome.created&&(day.day===9||newlyEarned||day.day===81))animateReward(day,newlyEarned);
  }catch(error){
    if(renderVersion===version){setStatus(error.message);finish.disabled=false;if(stayInScene)finish.hidden=false;}
  }finally{saveBusy=false;}
}

function showSavedApple(day,record){
  const status=main.querySelector('.festival-hint');
  if(status)status.textContent='平安夜打卡成功。';
  main.querySelector('.game-footer').replaceChildren(
    button('保存纪念图片',{glyph:'download',className:'primary',handler:async()=>saveCanvas(await keepsake(day,record),`${day.title}.png`)}),
    button('返回消寒地图',{className:'outline-button',handler:()=>goHome('calendar')})
  );
}

function showSuccess(day,record,newBadge){
  const version=setScreen('success');
  const card=make('section','success-card');
  const stamp=make('div','success-stamp');stamp.innerHTML=icon('check');
  const kicker=make('p','daily-kicker',`${dateLabel(day.date)} · ${groups[day.group].nine}`);
  const title=make('h1','',day.day===81?'春天已抵达。':'今日打卡成功');
  const count=make('p','',`已完成 ${state.records.length} / 81 天`);
  const quote=make('blockquote','',day.quote);
  const work=make('div','success-work');const actions=make('div','output-actions');
  card.append(stamp,kicker,title,count,work,quote);
  if(newBadge){
    const badge=make('p','success-badge');badge.innerHTML=`${icon('medal')} 获得「${groups[day.group].badge}」徽章`;card.append(badge);
  }
  actions.append(button('保存图片',{glyph:'download',className:'primary',handler:async()=>saveCanvas(await keepsake(day,record),`${day.title}.png`)}));
  if(day.day===45)actions.append(button('查看九天装修全景',{glyph:'house',className:'outline-button',handler:()=>showRenovation()}));
  if(day.day===9)actions.append(button('查看新年海报',{glyph:'image',className:'outline-button',handler:showPoster}));
  if(day.day===81)actions.append(button('春日纪念证书',{glyph:'medal',className:'outline-button',handler:showCertificate}));
  card.append(actions,button('返回首页',{glyph:'left',className:'quiet-button',handler:()=>goHome('calendar')}));
  main.append(card);moveTop();
  requestAnimationFrame(()=>feedback('complete',stamp));
  artwork(day,record.art).then(drawing=>{if(renderVersion===version)work.replaceChildren(drawing);}).catch(error=>work.append(message(error.message)));
}

function openDialog(title){
  if(!dialog.open)lastFocus=document.activeElement;
  const id=++modalVersion;
  dialogTitle.textContent=title;dialogBody.replaceChildren();
  if(!dialog.open){
    if(typeof dialog.showModal==='function')dialog.showModal();
    else {dialog.setAttribute('open','');dialog.setAttribute('aria-modal','true');dialog.classList.add('dialog-fallback');}
  }
  closeButton.focus();
  return id;
}
function closeDialog(){
  if(!dialog.open)return;
  if(typeof dialog.close==='function')dialog.close();
  else {dialog.removeAttribute('open');onDialogClose();}
}
function onDialogClose(){
  const end=stopSequence;stopSequence=undefined;
  ++modalVersion;
  end?.();
  if(lastFocus?.isConnected)lastFocus.focus();
}
closeButton.addEventListener('click',closeDialog);
dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog();});
dialog.addEventListener('close',onDialogClose);
function showSimpleDialog(title,body){openDialog(title);dialogBody.append(make('p','dialog-copy',body));}

function saveAs(node,filename) {
  const path=node.toDataURL('image/png');
  const link=make('a');link.download=filename;link.href=path;link.click();
}
async function saveCanvas(node,filename){
  try {
    if(!/MicroMessenger/i.test(navigator.userAgent)) {saveAs(node,filename);return;}
    const url=node.toDataURL('image/png');
    openDialog('保存到手机');
    const image=make('img','dialog-art');image.src=url;image.alt=filename;
    dialogBody.append(make('p','dialog-copy','长按下面的图片，选择保存到手机。'),image);
  } catch {showSimpleDialog('暂时无法保存','图片生成失败，请稍后再试。');}
}
async function showImageExport(title,filename,produce,detail=''){
  const id=openDialog(title);
  dialogBody.append(make('p','dialog-copy','正在整理作品…'));
  try{
    const image=await produce();
    if(id!==modalVersion)return;
    dialogBody.replaceChildren();
    if(detail)dialogBody.append(make('p','dialog-copy',detail));
    image.className='dialog-art';dialogBody.append(image);
    const actions=make('div','output-actions');
    actions.append(button('保存图片',{glyph:'download',className:'primary',handler:()=>saveCanvas(image,filename)}));dialogBody.append(actions);
  }catch(error){if(id===modalVersion)dialogBody.replaceChildren(message(error.message));}
}
async function showRecord(dayNumber){
  const day=calendar[dayNumber-1];
  const expectedModal=modalVersion+1;
  await showImageExport(day.title,`${day.title}.png`,async()=>keepsake(day,await getRecord(dayNumber)),`${dateLabel(day.date)} · ${groups[day.group].nine} · 已打卡`);
  if(dayNumber===45&&expectedModal===modalVersion){
    dialogBody.querySelector('.output-actions')?.append(button('查看九天装修全景',{glyph:'house',className:'outline-button',handler:()=>showRenovation()}));
  }
  if((isTest||(['christmas','jump','descent','balloon','noodles','cat-nook','new-year','new-year-sweep','eight-treasure','couplet','ad-cleanup','warm-tea','cookie-bake'].includes(day.type)&&state.activeDay===dayNumber))&&expectedModal===modalVersion){
    const actions=dialogBody.querySelector('.output-actions');
    actions?.append(button('再试玩一次',{glyph:'redo',className:'outline-button',handler:()=>{closeDialog();startGame(dayNumber,true);}}));
  }
}
function showPoster(){
  return showImageExport('新年海报','九九消寒-新年海报.png',()=>yearPoster(getRecord,state.records));
}
function showRenovation(draft) {
  return showImageExport('新春装修全景','九九消寒-新春装修全景.png',
    ()=>renovationOverview(getRecord,state.records,draft),'已保存的房间和今天的布置会一起出现在这里。');
}
function showAlbum(index) {
  if(index===4){showRenovation();return;}
  if(index===0){showPoster();return;}
  return showImageExport(groups[index].name,`九九消寒-${groups[index].name}.png`,()=>groupAlbum(index,getRecord,state.records));
}
function showCertificate(){
  if(!has(81))return;
  return showImageExport('春日纪念证书','九九消寒-春日纪念证书.png',async()=>certificate(state.profile,state.records,(await getRecord(81)).art.seed));
}
async function animateReward(day,earned){
  const final=day.day===81;
  const id=openDialog(final?finale:day.day===9?'新年正在加载':groups[day.group].badge);
  dialogBody.append(make('p','dialog-copy',final?'每一格点亮的日子，都在这里长成花。':'一段冬日旅程，变成一份纪念。'));
  let images=[];
  if(day.group===0||day.group===1){
    const list=day.group===0?[7,8,9]:Array.from({length:9},(_,i)=>10+i);
    images=await Promise.all(list.map(async index=>{
      try{return has(index)?await artwork(calendar[index-1],(await getRecord(index)).art):null;}
      catch{return null;}
    }));
    if(day.group===0)images=images.filter(Boolean);
    else if(images.some(item=>!item))images=[];
  }
  if(id!==modalVersion)return;
  const animation=make('div','reward-motion');dialogBody.prepend(animation);
  const skip=button('跳过动画',{className:'quiet-button',handler:()=>stopSequence?.()});dialogBody.append(skip);
  stopSequence=playSequence(animation,{index:day.group,final,records:state.records,seed:state.plant?.seed,images,finish:()=>{
    stopSequence=undefined;
    if(id!==modalVersion)return;
    skip.remove();
    const actions=make('div','output-actions');
    if(final)actions.append(button('查看春日纪念证书',{glyph:'medal',className:'primary',handler:showCertificate}));
    else if(day.day===9)actions.append(button('查看新年海报',{glyph:'image',className:'primary',handler:showPoster}));
    else if(earned)actions.append(button('查看阶段作品集',{glyph:'book',className:'primary',handler:()=>showAlbum(day.group)}));
    actions.append(button('回到纪念卡',{className:'outline-button',handler:closeDialog}));dialogBody.append(actions);
  }});
}
async function showShare(){
  const id=openDialog(brandName);
  const address=new URL(isTest?'/try':'/',location.href).href;
  dialogBody.append(make('p','dialog-copy','正在生成二维码…'));
  try{
    const {toDataURL}=await import('/assets/qr.js');
    const image=make('img','share-qr');
    image.src=await toDataURL(address,{width:300,margin:3,color:{dark:'#35433b',light:'#ffffff'}});
    image.alt=brandName+'游戏二维码';
    if(id!==modalVersion)return;
    dialogBody.replaceChildren(image,make('p','dialog-copy','微信扫一扫，和朋友一起等春天。'));
    const url=make('p','share-url',address);dialogBody.append(url);
    const control=button('复制游戏链接',{glyph:'qr',className:'outline-button',handler:async()=>{
      try{await navigator.clipboard.writeText(address);control.querySelector('span').textContent='已复制';}
      catch{const selection=getSelection();const range=document.createRange();range.selectNodeContents(url);selection.removeAllRanges();selection.addRange(range);control.querySelector('span').textContent='请手动复制链接';}
    }});dialogBody.append(control);
  }catch(error){if(id===modalVersion)dialogBody.replaceChildren(message('二维码暂时无法加载。'),make('p','share-url',address));}
}

async function initialize(){
  drawShell();
  try{
    state=await readState();
    if(state.profile)goHome('calendar');
    else showIntro();
  }catch(error){
    if(isTest&&error.status===401)showTrialWelcome();
    else showLoadError(error);
  }
}
async function syncDate(){
  if(isTest||!state||refreshing||saveBusy||enterBusy||document.visibilityState==='hidden')return;
  refreshing=true;
  try{
    const update=await readState();
    const previous=state.today;
    const changed=state.records.length!==update.records.length;
    state=update;
    if((previous!==state.today||changed)&&screen==='home')goHome();
    else if(previous!==state.today&&screen==='game'){
      if(document.body.dataset.game==='wood'){
        goHome('calendar');
        showSimpleDialog('新的一天到来啦','去看看新的春日旅程吧。');
      }else setStatus('北京时间已经跨日，今天的新游戏在消寒日历里。');
    }
  }catch{}finally{refreshing=false;}
}
const ready=initialize();
playOpening({sound:()=>playSound('opening'),ready});
if(!isTest){
  setInterval(syncDate,30000);
  document.addEventListener('visibilitychange',syncDate);
}
