import {canvas,make} from './media.js';
import {symbol,oval,path,rect} from './art.js';
import {appleArt,dumplingArt,woodenFish,mallet} from './festival-art.js';
import {feedback,playSound} from './feedback.js';

const route=[[188,627],[94,559],[76,487],[175,415],[273,353],[272,271],[186,212],[110,148],[170,76]];
const winterRoute=[[217,635],[125,551],[65,455],[174,383],[282,310],[277,236],[183,170],[106,111],[168,55]];
const winterPath='M218 685C211 670 247 657 217 635S141 588 125 551S45 507 65 455S136 390 174 383S269 418 282 310S332 257 277 236S227 205 183 170S83 155 106 111S149 79 168 55S179 17 180 0';
const routePath='M180 685C180 660 205 644 188 627S113 599 94 559S46 517 76 487S135 440 175 415S269 396 273 353S302 300 272 271S225 241 186 212S86 177 110 148S154 107 170 76S188 32 180 0';
const palettes=[['#bbdce7','#dceced'],['#dceced','#dee7dd'],['#dee7dd','#c5e2e5'],['#c5e2e5','#d9e8c1'],['#d9e8c1','#eed7aa'],['#eed7aa','#c6e4b8'],['#c6e4b8','#bdddb0'],['#bdddb0','#b6dda6'],['#b6dda6','#a9d29b']];
const skies=['#91c3ed','#9caee5','#aec6eb','#a6cdf0','#97c8ea','#b6deeb','#aaecf0','#a8e9f3','#b0eaf6'];
const names=['冬日初遇','暖冬小镇','冰雪森林','冬日暖阳','新春小镇','春意渐生','春日萌芽','春日花园','春日抵达'];
const props=[
 ['dumpling','wood','apple','pine','cup','star','gift','moon','sun'],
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
 if(name==='wood'){woodenFish(c,43,56,.33);mallet(c,63,33,.25,-.35);}
 else if(name==='dumpling')dumplingArt(c,48,53,.75);
 else if(name==='apple')appleArt(c,48,55,.56);
 else if(name==='gear'){
  const gear=Array.from({length:48},(_,i)=>{
   const angle=(i/48)*2*Math.PI,r=[26,26,32,32,32,26][i%6];
   return `${i?'L':'M'}${48+Math.cos(angle)*r} ${46+Math.sin(angle)*r}`;
  }).join(' ');
  path(c,gear+'Z',color,'#a8d3db',3);oval(c,48,46,12,12,'#fcfaf4','#6598a8',3);
 }else if(name==='pine')paintPine(c,48,78,.61);
 else if(name==='house')paintHouse(c,48,71,.6);
 else symbol(c,name==='tree'?'plant':name,48,47,size,color);
 image.setAttribute('aria-hidden','true');return image;
};
export function trailNavArt(index){return art(['house','gift','gear'][index],['#ed9c72','#f4b05c','#75adbc'][index],72);}
function paintPine(c,x,y,scale){
 c.save();c.translate(x,y);c.scale(scale,scale);
 rect(c,-6,-14,12,20,2,'#a47865');
 const needles=c.createLinearGradient(-30,0,30,0);needles.addColorStop(0,'#3d7378');needles.addColorStop(.5,'#639792');needles.addColorStop(1,'#376f75');
 path(c,'M0-98Q-6-90-22-69Q-25-61-17-59Q-30-43-35-39Q-40-30-28-29Q-39-17-44-10Q-46 3-24 3Q-12 4-2 0Q10 4 24 2Q46 2 41-9L28-29Q39-29 33-40L17-59Q25-62 21-69Z',needles);
 const snow=c.createLinearGradient(0,-93,0,1);snow.addColorStop(0,'#fffdfa');snow.addColorStop(1,'#c2d9ed');
 path(c,'M0-99Q4-99 8-90L20-73Q26-64 16-64Q9-68 2-70Q-6-64-18-65Q-27-68-19-77L-7-93Q-4-100 0-99ZM-16-56q12 4 17-2q13 7 17 1l12 15q7 11-6 10q-12-5-23-3q-14 6-26 3q-11-1-7-8ZM-25-26q7 3 14-1q12-4 25 2q8 3 15-1l10 14q5 10-9 9q-20-6-32-1q-24 5-37-1q-6-2-2-7Z',snow);
 c.restore();
}
function paintHouse(c,x,y,scale){
 c.save();c.translate(x,y);c.scale(scale,scale);
 rect(c,19,-70,12,20,3,'#b97664');
 path(c,'M-39-38 0-68 38-39 36 10H-39Z','#f5d39d');
 path(c,'M15-53 38-39 36 10H16Z','#cea584');
 rect(c,19,-19,12,31,5,'#a97b66');
 rect(c,-23,-33,20,21,5,'#fff4b8','#d89b57',2);
 path(c,'M-13-32v18m-9-10h18',null,'#e6ad66',2);
 path(c,'M-43-38-4-72Q0-75 6-71l36 32q5 8-6 7L0-62-35-33q-13 4-8-5Z','#dc7d71');
 path(c,'M-48-41-7-78Q0-81 8-76l39 35q4 7-5 6Q22-45 4-64 0-67-4-65l-34 29q-11 3-10-5Z','#fffaf3');
 c.restore();
}
function winterTerrain(){
 const node=canvas(360,685),c=node.getContext('2d');
 const sky=c.createLinearGradient(0,0,120,685);sky.addColorStop(0,'#85bae4');sky.addColorStop(1,'#d1e7f5');
 c.fillStyle=sky;c.fillRect(0,0,360,685);
 path(c,'M0 241Q86 190 141 239Q193 268 249 216Q316 180 360 215V685H0Z','#79b0d850');
 path(c,'M0 450Q91 418 169 445Q272 475 360 389V685H0Z','#f8fdff35');
 path(c,'M0 569Q103 531 190 572Q282 601 360 546V685H0Z','#e5f1fd66');
 for(const [x,y,k] of [[12,285,1],[345,359,.72]]){
  c.save();c.translate(x,y);c.scale(k,k);
  path(c,'M0 14Q1-27-4-68M-1-23l-17-16m16 29 25-21m-26-13 15-15',null,'#a27e72',4.5);
  for(const [a,b,r] of [[-18,-43,4],[-4,-71,6],[12,-61,5],[23,-34,5],[-7,-49,4]])oval(c,a,b,r,r*1.7,'#fffdf8');
  c.restore();
 }
 paintHouse(c,76,281,.78);
 path(c,'M0 284Q59 268 120 293Q143 301 151 312Q71 339 0 325Z','#fffefa');
 paintPine(c,320,522,.8);
 path(c,'M360 510Q331 498 294 514Q277 518 258 535Q282 542 360 533Z','#f8fcff');
 path(c,'M0 631Q57 606 117 645Q158 665 204 649Q241 665 287 649Q325 622 360 628V685H0Z','#fffdf7');
 path(c,'M0 668Q54 648 93 665Q151 689 197 661Q237 682 277 666Q312 647 360 657V685H0Z','#d9eafa');
 for(const [x,y,k] of [[110,210,21],[330,244,20],[202,478,24],[31,592,26]])symbol(c,'snow',x,y,k,'#fffefa');
 for(let i=0;i<24;i++)oval(c,(i*79+23)%360,(i*67+21)%685,2+i%4,2+i%4,'#fffdf5d0');
 c.lineCap='round';c.setLineDash([6,12]);path(c,winterPath,null,'#fffdf7',5);
 node.className='trail-land';node.setAttribute('aria-hidden','true');return node;
}
function terrain(stage){
 if(stage===0)return winterTerrain();
 const [top,bottom]=palettes[stage], node=canvas(360,685),c=node.getContext('2d');
 const color=c.createLinearGradient(0,0,0,685);color.addColorStop(0,skies[stage]);color.addColorStop(1,stage<4?'#dce8fa':stage<6?'#abdcd8':top);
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
 if(stage<6){
  path(c,'M0 540Q90 515 157 553T360 531V685H0Z',stage<4?'#f2f8ff':'#c9e9e5');
  path(c,'M0 622Q57 602 133 642T360 613V685H0Z','#fffcf3');
  if(stage===1||stage===2)paintHouse(c,stage===1?22:320,stage===1?282:371,.76);
  if(stage===3||stage===5)paintPine(c,stage===3?22:333,470,.61);
  if(stage===1)for(let i=0;i<14;i++){const a=i*Math.PI/7;path(c,`M${44+Math.cos(a)*12} ${69+Math.sin(a)*12}l${Math.cos(a)*20} ${Math.sin(a)*20}`,null,'#fff0cc9e',2);}
 }else{
  path(c,'M0 311Q81 254 162 318Q247 267 360 307V685H0Z','#afdba8');
  path(c,'M0 401Q79 350 176 407Q277 357 360 397V685H0Z','#cbe9a9');
  if(stage===8)path(c,'M360 471Q235 442 201 482Q171 512 267 526Q320 535 360 521Z','#9edce7');
  for(let i=0;i<19;i++){
   const x=i%2?15+(i*17)%48:300+(i*13)%48;
   symbol(c,'flower',x,363+(i*49)%310,17+i%4*5,stage===7?'#ffe15a':'#f6a5bf');
  }
 }
 for(const [name,x,y,k,tint] of nature[stage]){
   oval(c,x,y+k*.27,k*.46,k*.1,'#5e826f23');symbol(c,name==='tree'?'plant':name,x,y,k,tint);
 }
 const seamColor=stage===1?'#85bae4':skies[stage-1];
 const seam=c.createLinearGradient(0,625,0,685);
 seam.addColorStop(0,seamColor+'00');
 seam.addColorStop(1,seamColor);
 c.fillStyle=seam;c.fillRect(0,625,360,60);
 c.lineCap='round';c.setLineDash([8,10]);
 path(c,routePath,null,'#fffaf1',5.5);
 node.className='trail-land';node.setAttribute('aria-hidden','true');return node;
}
export function buildTrail({focusDay,jumpDay,scrollTop,calendar,groups,state,isTest,onStage,onDay,onLocked,has,litDay}){
 const wrapper=make('section','trail-scroll');
 wrapper.setAttribute('aria-label','消寒地图');
 const map=make('div','trail-map');wrapper.append(map);
 const current=Math.min(81,Math.max(1,state.activeDay));
 let reveal=false;
 if(state.activeDay>=1&&state.activeDay<=81){
  const key='spring:trail:'+ (isTest?'try:':'')+state.today;
  try{reveal=!localStorage.getItem(key);if(reveal)localStorage.setItem(key,'1');}catch{}
 }
 const regions=[];
 for(let stage=groups.length-1;stage>=0;stage--){
  const region=make('section','trail-region');region.setAttribute('aria-label',groups[stage].nine+' '+names[stage]);
  region.append(terrain(stage));
  region.classList.add('trail-paged');
  const positions=stage===0?winterRoute:route;
  if(stage<3||stage===6){
   const weather=make('div',`trail-weather ${stage===6?'spring-rain':'winter-snow'}`);
   for(let i=0;i<11;i++){
    const grain=make('i');
    grain.style.left=((i*37+3)%100)+'%';grain.style.top=((i*17+5)%97)+'%';
    grain.style.animationDelay=(-i*.91)+'s';weather.append(grain);
   }
   region.append(weather);
  }
  const days=calendar.slice(stage*9,stage*9+9);
  for(const [i,day] of days.entries()){
   const done=has(day.day),now=day.day===state.activeDay,locked=!isTest&&!done&&day.day>state.activeDay,missed=!isTest&&!done&&day.day<state.activeDay;
   const tile=make('button',`trail-node${done?' trail-done':now?' trail-today':locked?' trail-locked':missed?' trail-missed':''}`);
   tile.type='button';tile.dataset.day=day.day;
   const [x,y]=positions[i];tile.style.left=x/3.6+'%';tile.style.top=y/6.85+'%';
   const labelText=done?'已点亮':now?'今日游戏':locked?'未解锁':missed?'已错过':'可试玩';
   tile.setAttribute('aria-label',`第 ${day.day} 天，${day.title}，${labelText}`);
   const tint=stage===0?['#ffcf85','#ba8057','#ec695c','#5b9291','#e77c6d','#efbf60','#e6ad74','#ffe1a1','#f2c76e'][i]:'#d98972';
   tile.append(art(({dumpling:'dumpling',wood:'wood',apple:'apple',christmas:'pine',jump:'cake',descent:'cloud',balloon:'gift',noodles:'dumpling','cat-nook':'fox','new-year':'spark','new-year-sweep':'broom','eight-treasure':'cake'})[day.type]??props[stage][i],tint),make('small','trail-date',day.date.slice(5).replace('-','/')));
   if(day.day===litDay&&done)tile.classList.add('trail-fresh');
   if(done)tile.append(make('b','trail-done-mark','✓'));
   if(now&&!done)tile.append(make('b','trail-today-tag',isTest?'当前试玩':'今日游戏'));
   if(reveal&&now&&!done){
    tile.classList.add('trail-reveal');
    const mist=make('div','trail-mist');
    mist.setAttribute('aria-hidden','true');
    for(const side of ['left','right']){
     const bank=make('span','trail-cloud-bank '+side);
     bank.innerHTML=Array.from({length:3},()=>'<svg viewBox="0 0 162 69">'+puff+'</svg>').join('');
     mist.append(bank);
    }
    region.append(mist);
    mist.style.top=y/6.85+'%';
    mist.style.left=x/3.6+'%';
    mist.addEventListener('animationend',event=>{if(event.target===mist)mist.remove();});
   }
   tile.onclick=()=>{
    feedback(locked?'hint':'tap',tile);
    if(locked){tile.classList.remove('trail-shake');void tile.offsetWidth;tile.classList.add('trail-shake');onLocked(day,true);}
    else if(missed)onLocked(day,false);
    else{
     const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:155;
     if(tile.disabled)return;
     tile.disabled=true;
     tile.classList.add('trail-entering');
     setTimeout(()=>{tile.disabled=false;if(tile.isConnected)onDay(day,done);},delay);
    }
   };
   region.append(tile);
  }
  map.append(region);regions.push(region);
 }
 let visibleStage;
 const updateStage=()=>{
  const sectionHeight=regions[0].getBoundingClientRect().height;
  if(!sectionHeight)return;
  const index=Math.min(regions.length-1,Math.floor((wrapper.scrollTop+wrapper.clientHeight/2)/sectionHeight));
  const stage=regions.length-1-index;
  if(stage!==visibleStage){visibleStage=stage;onStage(stage);}
 };
 wrapper.addEventListener('scroll',updateStage,{passive:true});
 requestAnimationFrame(()=>{
  if(!wrapper.isConnected)return;
  const tile=wrapper.querySelector(`[data-day="${current}"]`);
  const target=jumpDay?wrapper.querySelector(`[data-day="${jumpDay}"]`):tile;
  if(jumpDay||scrollTop===undefined){
   wrapper.scrollTop+=target.getBoundingClientRect().top-wrapper.getBoundingClientRect().top+target.offsetHeight/2-wrapper.clientHeight/2;
  }else wrapper.scrollTop=scrollTop;
  updateStage();
  if(focusDay)wrapper.querySelector(`[data-day="${focusDay}"]`)?.focus({preventScroll:true});
  const completed=wrapper.querySelector('.trail-fresh');
  if(completed)feedback('collect',completed);
  if(reveal&&!isTest&&tile&&scrollTop===undefined){
   playSound('cloud');
   setTimeout(()=>{if(tile.isConnected)feedback('unlock',tile);},350);
  }
 });
 return wrapper;
}
