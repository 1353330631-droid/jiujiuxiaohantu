import {canvas,make} from './media.js';
import {symbol,oval,path,rect} from './art.js';
import {appleArt,dumplingArt,woodenFish} from './festival-art.js';
import {playSound} from './feedback.js';

const route=[[188,627],[94,559],[76,487],[175,415],[273,353],[272,271],[186,212],[110,148],[170,76]];
const routePath='M180 685C180 660 205 644 188 627S113 599 94 559S46 517 76 487S135 440 175 415S269 396 273 353S302 300 272 271S225 241 186 212S86 177 110 148S154 107 170 76S188 32 180 0';
const palettes=[['#bbdce7','#dceced'],['#dceced','#dee7dd'],['#dee7dd','#c5e2e5'],['#c5e2e5','#d9e8c1'],['#d9e8c1','#eed7aa'],['#eed7aa','#c6e4b8'],['#c6e4b8','#bdddb0'],['#bdddb0','#b6dda6'],['#b6dda6','#a9d29b']];
const names=['冬日初遇','暖冬小镇','冰雪森林','冬日暖阳','新春小镇','春意渐生','春日萌芽','春日花园','春日抵达'];
const props=[
 ['dumpling','wood','apple','pine','cup','mitten','gift','moon','sun'],
 ['spark','gift','house','bread','book','cup','scarf','rabbit','lamp'],
 ['cake','fox','pencil','candle','pear','mitten','smile','cookie','pine'],
 ['cloud','book','cocoa','heart','orange','cake','tulip','star','sun'],
 ['lantern','window','redpack','broom','orange','fish','knot','dumpling','flower'],
 ['dumpling','redpack','heart','star','candy','coin','leaf','bell','tulip'],
 ['heart','bird','cup','spark','flower','rain','lantern','petal','cloud'],
 ['window','plant','leaf','flower','bread','book','rabbit','bird','tulip'],
 ['plant','leaf','spark','rain','flower','sun','broom','petal','pine'],
];
const nature=[
 [['house',65,365,91,'#bd927c'],['pine',299,500,85,'#65958e'],['snow',53,224,28,'#ebf6f5'],['mitten',294,119,48,'#ce817a']],
 [['house',73,370,104,'#ce9a73'],['house',306,182,79,'#dfaa81'],['pine',292,534,72,'#668f81'],['cup',62,233,49,'#dda988']],
 [['pine',58,377,144,'#7298aa'],['pine',319,511,117,'#588e89'],['rabbit',324,146,53,'#f6e6d0'],['snow',73,243,35,'#f6fffa']],
 [['sun',287,127,73,'#ebbe68'],['house',57,366,80,'#c68c64'],['leaf',284,515,45,'#7aa17d'],['pine',54,260,72,'#70a191']],
 [['house',53,333,99,'#d38d64'],['lantern',318,197,64,'#dd6c58'],['redpack',72,72,43,'#d86e60'],['flower',277,529,49,'#e89371']],
 [['leaf',53,349,62,'#83ac7c'],['bird',304,144,51,'#80a8a2'],['plant',290,514,59,'#66a174'],['tulip',72,249,54,'#eeaa81']],
 [['rain',67,365,37,'#8cbfc7'],['flower',309,519,55,'#f3aa81'],['plant',286,147,61,'#70a16e'],['bird',63,235,42,'#83aea3']],
 [['tulip',56,372,72,'#ed9e82'],['bird',304,124,61,'#e2a670'],['flower',324,483,60,'#f1dd9e'],['plant',66,222,56,'#6da472']],
 [['pine',67,355,124,'#73a574'],['flower',310,523,70,'#f2cf86'],['tulip',64,222,60,'#e69478'],['tree',288,147,95,'#779b6d']],
];
const puff='<path d="M14 57C-2 53-1 32 18 27C14 10 39 2 51 14C58-4 86-4 96 14C118 0 141 13 138 30C159 28 167 52 146 60C124 68 41 69 14 57Z"/>';
const art=(name,color='#a9bb85',size=72)=>{
 const image=canvas(96),c=image.getContext('2d');
 if(name==='wood')woodenFish(c,48,47,.33);
 else if(name==='dumpling')dumplingArt(c,48,53,.75);
 else if(name==='apple')appleArt(c,48,55,.56);
 else symbol(c,name==='tree'?'plant':name,48,47,size,color);
 image.setAttribute('aria-hidden','true');return image;
};
export function trailNavArt(index){return art(['house','gift','star'][index],['#efe1a4','#f1b996','#f6dc8d'][index],72);}
function terrain(stage){
 const [top,bottom]=palettes[stage], node=canvas(360,685),c=node.getContext('2d');
 const color=c.createLinearGradient(0,0,0,685);color.addColorStop(0,bottom);color.addColorStop(1,top);
 c.fillStyle=color;c.fillRect(0,0,360,685);
 if(stage<=3){
  path(c,'M0 130Q85 98 163 129Q241 148 360 105V200Q260 235 170 211Q70 172 0 222Z','#eff8f14d');
  path(c,'M0 466Q66 424 113 446Q238 499 360 438V573Q269 588 134 557Q62 531 0 575Z','#f6faf275');
 }else if(stage===5)path(c,'M-6 278Q141 202 221 293Q280 351 367 323V378Q276 406 182 329Q89 263-6 334Z','#99cacc');
 else path(c,'M0 444Q66 411 140 453Q247 490 360 414V477Q273 547 184 520Q75 484 0 542Z','#eef0c359');
 for(let i=0;i<32;i++){
  const x=(i*73+19)%360,y=(i*139+42)%680;
  if(stage<3)oval(c,x,y,2+i%3,1+i%2,'#fffaf6a0');
  else if(i%4===0)symbol(c,'flower',x,y,12+i%5,stage===4?'#e68f77':'#faf1b9');
  else path(c,`M${x-4} ${y}q1-7 5 0q3-8 5-1`,null,'#79a17b80',1.8);
 }
 if(stage===0){
   oval(c,312,377,23,7,'#b1c9cb55');
   oval(c,312,355,19,22,'#fff9ef','#abcbd0',2);oval(c,311,328,15,16,'#fff9ef','#abcbd0',2);
   path(c,'M297 341q14 7 29-1l2 8q-17 7-31-1Z','#dc8f85');
   path(c,'M320 348l9 13l-7 2l-5-12Z','#de8a80');
   oval(c,305,327,2,2,'#678288');oval(c,314,327,2,2,'#678288');
   path(c,'M309 331l12 2l-12 2Z','#e4a36c');
 }
 if(stage===1)path(c,'M80 333q-13-16 2-27q17-10-1-24',null,'#f8f3e0b0',9);
 if(stage===8){
   symbol(c,'flower',300,352,78,'#f3a595');symbol(c,'flower',66,560,53,'#ffdf8f');
 }
 for(const [name,x,y,k,tint] of nature[stage]){
   oval(c,x,y+k*.27,k*.46,k*.1,'#5e826f23');symbol(c,name==='tree'?'plant':name,x,y,k,tint);
 }
 c.lineCap='round';c.setLineDash([8,10]);
 path(c,routePath,null,'#fffaf1',5.5);
 node.className='trail-land';node.setAttribute('aria-hidden','true');return node;
}
export function buildTrail({calendar,groups,state,isTest,onDay,onLocked,has}){
 const wrapper=make('section','trail-scroll');
 wrapper.setAttribute('aria-label','消寒地图');
 const map=make('div','trail-map');wrapper.append(map);
 const current=Math.min(81,Math.max(1,state.activeDay));
 let reveal=false;
 if(state.activeDay>=1&&state.activeDay<=81){
  const key='spring:trail:'+ (isTest?'try:':'')+state.today;
  try{reveal=!localStorage.getItem(key);if(reveal)localStorage.setItem(key,'1');}catch{}
 }
 for(let stage=8;stage>=0;stage--){
  const region=make('section','trail-region');region.setAttribute('aria-label',groups[stage].nine+' '+names[stage]);
  region.append(terrain(stage));
  if(stage<3||stage===6){
   const weather=make('div',`trail-weather ${stage===6?'spring-rain':'winter-snow'}`);
   for(let i=0;i<11;i++){
    const grain=make('i');
    grain.style.left=((i*37+3)%100)+'%';grain.style.top=((i*17+5)%97)+'%';
    grain.style.animationDelay=(-i*.91)+'s';weather.append(grain);
   }
   region.append(weather);
  }
  const label=make('h2','trail-label',groups[stage].nine+' · '+names[stage]);region.append(label);
  const days=calendar.slice(stage*9,stage*9+9);
  const future=days.filter(day=>!isTest&&!has(day.day)&&day.day>state.activeDay);
  if(future.length){
   const clouds=make('div','trail-clouds');
   const lastFuture=days.indexOf(future[0]);
   clouds.style.height=((route[lastFuture][1]+37)/6.85)+'%';
   for(let i=0;i<12;i++){
    const puffNode=make('span','trail-puff');puffNode.style.left=([-28,11,46,77][i%4])+'%';puffNode.style.top=(Math.floor(i/4)*33+(i%2)*9-16)+'%';
    puffNode.style.animationDelay=(-i*.81)+'s';
    puffNode.innerHTML='<svg viewBox="0 0 162 69" aria-hidden="true">'+puff+'</svg>';clouds.append(puffNode);
   }
   region.append(clouds);
  }
  for(const [i,day] of days.entries()){
   const done=has(day.day),now=day.day===state.activeDay,locked=!isTest&&!done&&day.day>state.activeDay,missed=!isTest&&!done&&day.day<state.activeDay;
   const tile=make('button',`trail-node${done?' trail-done':now?' trail-today':locked?' trail-locked':missed?' trail-missed':''}`);
   tile.type='button';tile.dataset.day=day.day;
   const [x,y]=route[i];tile.style.left=x/3.6+'%';tile.style.top=y/6.85+'%';
   const labelText=done?'已点亮':now?'今日游戏':locked?'未解锁':missed?'已错过':'可试玩';
   tile.setAttribute('aria-label',`第 ${day.day} 天，${day.title}，${labelText}`);
   tile.append(art(props[stage][i],'#d98972'),make('small','trail-date',day.date.slice(5).replace('-','/')));
   if(done)tile.append(make('b','trail-done-mark','✓'));
   if(now&&!done)tile.append(make('b','trail-today-tag',isTest?'当前试玩':'今日游戏'));
   if(reveal&&now&&!done){
    tile.classList.add('trail-reveal');
    const mist=make('div','trail-mist');
    mist.innerHTML='<svg viewBox="0 0 162 69" aria-hidden="true">'+puff+'</svg><svg viewBox="0 0 162 69" aria-hidden="true">'+puff+'</svg>';
    tile.append(mist);
   }
   tile.onclick=()=>{
    playSound(locked?'hint':'tap');
    if(locked){tile.classList.remove('trail-shake');void tile.offsetWidth;tile.classList.add('trail-shake');onLocked(day,true);}
    else if(missed)onLocked(day,false);
    else onDay(day,done);
   };
   region.append(tile);
  }
  map.append(region);
 }
 requestAnimationFrame(()=>{
  const tile=wrapper.querySelector(`[data-day="${current}"]`);
  if(current===1)wrapper.scrollTop=wrapper.scrollHeight;
  else if(tile)wrapper.scrollTop+=tile.getBoundingClientRect().top-wrapper.getBoundingClientRect().top-wrapper.clientHeight*.6;
  if(reveal&&!isTest)playSound('opening');
 });
 return wrapper;
}
