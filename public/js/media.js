import {checkedCookies} from './cookie-bake-model.js';
import {dessertArt} from './cookie-bake-art.js';
import {doorSlots,coupletResult} from './couplet-model.js';
import {noodleArtwork} from './noodle-art.js';
import {balloonArtwork} from './balloon-art.js';
import {descentArtwork} from './descent-art.js';
import {jumpKeepsake} from './jump-art.js';
import {christmasPoster} from './christmas-poster.js';
import {dumplingArt,appleArt,woodenFish,mallet} from './festival-art.js';
import {brandName,englishTitle,motto,finale,finaleLine} from './brand.js';
import {paper,ink,colors,palette,background,rect,oval,path,text,symbol,positioned,paintBase,bossArt,decorationBase,decorPieces,spotArt,plantArt,garden,pictureThemes,matchThemes,connectThemes,catchThemes} from './art.js';
import {paintLayers} from './paint.js';
import {memoryImage,renovationRooms,roomImage,propImage,spotImage,sceneImage,drawRenovation,createSpotPair} from './scenes.js';
import {calendar,badgesFor,groups,dateLabel} from './calendar.js';

export const iconCodes = {
  plant:'ebae',snow:'e5aa',calendar:'e7b4',gift:'e276',sound:'e44a',muted:'e45a',chart:'e150',right:'e06c',left:'e058',lock:'e308',flower:'e75e',
  paint:'e6f0',grid:'e464',cards:'e0f8',sparkle:'e6a2',house:'e2c2',heart:'e2a8',search:'e30c',qr:'e3e6',download:'e20c',
  image:'e2ca',sun:'e472',hand:'e298',eraser:'e21e',undo:'e038',redo:'e036',trash:'e4a6',check:'e182',close:'e4f6',
  flask:'e79e',clock:'e19a',medal:'e320',book:'e0e6',next:'e13a'
};
export function iconMarkup(name) {
  return `<i class="icon" aria-hidden="true">&#x${iconCodes[name] ?? iconCodes.sparkle};</i>`;
}
export function make(tag,className='',value) {
  const element=document.createElement(tag);
  if(className)element.className=className;
  if(value!==undefined)element.textContent=value;
  return element;
}
export function canvas(width=480,height=width) {
  const node=document.createElement('canvas');
  node.width=width;node.height=height;
  return node;
}
export function permutation(length) {
  const values=Array.from({length},(_,i)=>i);
  for(let i=values.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[values[i],values[j]]=[values[j],values[i]];}
  return values;
}
export function inside(event,element) {
  const {left,right,top,bottom}=element.getBoundingClientRect();
  return event.clientX>=left&&event.clientX<=right&&event.clientY>=top&&event.clientY<=bottom;
}
export function loadImage(src) {
  return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('图片加载失败，请稍后重试。'));image.src=src;});
}
export async function artwork(day,art={}) {
  const node=canvas();const ctx=node.getContext('2d');
  if((day.type==='dumpling'||day.type==='apple'||day.type==='christmas'||day.type==='jump'||day.type==='descent'||day.type==='balloon'||day.type==='noodles'||day.type==='cat-nook'||day.type==='new-year')&&art.strokes)day={...day,type:'paint'};
  if(day.type==='wood'&&!art.wood&&art.count===30)day={...day,type:'boss'};
  if(day.type==='dumpling'){
    background(ctx,'#f9ded1');oval(ctx,240,275,198,128,'#fff1db');
    for(let i=0;i<9;i++)dumplingArt(ctx,130+i%3*109,205+Math.floor(i/3)*57,.87);
  }else if(day.type==='wood'){
    background(ctx,'#ede4f8');woodenFish(ctx,228,240,1.5);mallet(ctx,301,126,1.14,.42);
    text(ctx,`今日敲击 ${art.count??0} 下`,240,424,{size:25,align:'center'});
  }else if(day.type==='apple'){
    background(ctx,'#fff0df');
    for(let i=0;i<3;i++)appleArt(ctx,122+i*118,233,i===1?1.19:.87,{angle:(i-1)*.21});
  }else if(day.type==='cookie-bake'){
    const cookies=checkedCookies(art.cookies);
    if(!cookies)ctx.drawImage(await loadImage('./assets/puzzle-8.webp?v=4'),0,0,480,480);
    else dessertArt(ctx,await loadImage('/assets/jan07/plate.webp'),cookies,480,480,false);
  }else if(day.type==='warm-tea'){
    if(art.warmTea!==1)ctx.drawImage(await loadImage('./assets/puzzle-6.webp?v=4'),0,0,480,480);
    else{
      const [room,cup]=await Promise.all(['room','cup'].map(name=>loadImage('/assets/jan05/'+name+'.webp')));
      background(ctx,'#f7ecd8');
      ctx.drawImage(room,93,0,294,480);
      const w=196,h=w*cup.height/cup.width;
      ctx.drawImage(cup,240-w/2,284-h/2,w,h);
      text(ctx,'茶暖身心，冬日安然。',240,112,{size:26,align:'center',color:'#7c5239'});
    }
  }else if(day.type==='ad-cleanup'){
    if(art.cleanup!==1)ctx.drawImage(await loadImage('./assets/puzzle-5.webp?v=4'),0,0,480,480);
    else {
      background(ctx,'#f9dfda');
      ctx.drawImage(await loadImage('/assets/jan04/door.webp'),92,0,296,480);
      rect(ctx,119,35,242,115,23,'#fff1de','#f6d38d',3);
      text(ctx,'清理完成！',240,70,{size:26,align:'center',color:'#603b73'});
      const seconds=Math.floor(art.milliseconds/1000);
      text(ctx,`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`,240,113,{size:32,align:'center',color:'#603b73'});
    }
  }else if(day.type==='couplet'){
    const design=coupletResult(art.door,art.window);
    if(!design)ctx.drawImage(await loadImage('./assets/puzzle-4.webp?v=4'),0,0,480,480);
    else{
      const [room,...papers]=await Promise.all(['door',...doorSlots.map(slot=>slot.id)].map(name=>loadImage('/assets/jan03/'+name+'.webp')));
      background(ctx,'#f5c399');
      ctx.save();ctx.translate(59,9);
      ctx.drawImage(room,0,0);
      for(const [i,piece] of design.door.entries()){
        const slot=doorSlots[i];ctx.save();ctx.translate(piece.x,piece.y);ctx.rotate(piece.angle*Math.PI/180);
        ctx.drawImage(papers[i],-slot.w/2,-slot.h/2,slot.w,slot.h);ctx.restore();
      }
      ctx.restore();text(ctx,`福满门庭 · ${design.total} 分`,240,460,{size:27,align:'center',color:'#8e3526'});
    }
  }else if(day.type==='eight-treasure'){
    if(art['eight-treasure']!==1)ctx.drawImage(await loadImage('./assets/puzzle-3.webp?v=4'),0,0,480,480);
    else{
      const [room,rice,greeting]=await Promise.all(['/assets/eight-treasure/scene-blessing.svg','/assets/eight-treasure/rice.svg','/assets/eight-treasure/greeting.svg'].map(loadImage));
      background(ctx,'#ffdfb1');
      ctx.drawImage(room,104,0,272,480);
      ctx.drawImage(greeting,111,90,258,94);
      oval(ctx,240,345,123,38,'#e49974');oval(ctx,240,337,124,36,'#fff4e4');
      ctx.drawImage(rice,108,213,264,159);
    }
  }else if(day.type==='new-year-sweep'){
    if(art['new-year-sweep']!==1)ctx.drawImage(await loadImage('./assets/puzzle-2.webp?v=4'),0,0,480,480);
    else{
      const [room,greeting]=await Promise.all(['room','greeting'].map(name=>loadImage('/assets/new-year-sweep/'+name+'.svg')));
      background(ctx,'#e7bc93');
      ctx.drawImage(room,100,0,280,480);
      ctx.drawImage(greeting,120,149,240,120);
    }
  }else if(day.type==='new-year'&&art['new-year']!==1){
    ctx.drawImage(await loadImage('./assets/puzzle-1.webp?v=4'),0,0,480,480);
  }else if(day.type==='new-year'){
    const [sky,greeting]=await Promise.all(['sky','greeting'].map(name=>loadImage('/assets/new-year-confetti/'+name+'.svg')));
    background(ctx,'#25266d');
    ctx.drawImage(sky,105,0,270,480);
    ctx.drawImage(greeting,112,146,256,80);
    text(ctx,'12 月 31 日 · 跨年礼花',240,289,{size:20,align:'center',color:'#fff1c5'});
  }else if(day.type==='cat-nook'&&art.catNook===1){
    const [room,cat,rim]=await Promise.all(['room','sit','bed-rim'].map(name=>loadImage('/assets/cat-nook/'+name+'.webp')));
    background(ctx,'#f2cfab');
    ctx.drawImage(room,105,0,270,480);
    ctx.drawImage(cat,105+270*152/470,480*417/836,270*167/470,480*176/836);
    ctx.drawImage(rim,105+270*68/470,480*558/836,270*327/470,480*116/836);
  }else if(day.type==='noodles'&&art.noodles===1){
    ctx.drawImage(await noodleArtwork(art.flavor),0,0);
  }else if(day.type==='balloon'&&art.balloon===1){
    ctx.drawImage(await balloonArtwork(),0,0);
  }else if(day.type==='descent'&&art.descent===1){
    ctx.drawImage(await descentArtwork(art.count),0,0);
  }else if(day.type==='jump'&&art.jump===1){
    background(ctx,'#d7efe5');ctx.drawImage(await jumpKeepsake(art.count),38,0,404,480);
  }else if(day.type==='christmas'&&art.version===1){
    background(ctx,'#f5dfc8');ctx.drawImage(await christmasPoster(art),105,0,270,480);
  }else if(day.type==='paint'){
    paintBase(ctx,day.index);
    const brush=canvas(),composite=canvas();
    paintLayers(brush.getContext('2d',{willReadFrequently:true}),node,art.strokes??[],composite.getContext('2d',{willReadFrequently:true}));
    ctx.drawImage(brush,0,0);
  }else if(day.type==='boss')bossArt(ctx,art.count??30);
  else if(day.type==='puzzle')ctx.drawImage(await loadImage(day.art),0,0,480,480);
  else if(day.type==='decorate'){
    const pieces=art.pieces??[];
    if(art.layout===2){
      const room=renovationRooms[day.index];
      const [background,...images]=await Promise.all([sceneImage(roomImage(day.index)),...pieces.map(piece=>sceneImage(propImage(room.items[piece.item])))]);
      const sheet=[];pieces.forEach((piece,index)=>{sheet[piece.item]=images[index];});
      drawRenovation(ctx,day.index,pieces,background,sheet);
    }else{decorationBase(ctx,day.index);decorPieces(ctx,day.index,pieces);}
  }else if(day.type==='memory'&&art.cards===2){
    const images=await Promise.all(Array.from({length:6},(_,index)=>sceneImage(memoryImage(day.index,index))));
    background(ctx,'#f0eadb');
    images.forEach((image,index)=>{
      const x=19+(index%3)*149,y=65+Math.floor(index/3)*177;
      rect(ctx,x,y,143,153,14,'#faf4e9');
      ctx.drawImage(image,x+1,y+5,141,141);
    });
  }else if(day.type==='spot'){
    background(ctx,'#eceee2');
    let a,b;
    if(art.scene===2)[a,b]=createSpotPair(await sceneImage(spotImage(day.index)),day.index);
    else{
      a=canvas();b=canvas();
      spotArt(a.getContext('2d'),day.index,false);spotArt(b.getContext('2d'),day.index,true);
    }
    ctx.drawImage(a,17,132,218,218);ctx.drawImage(b,245,132,218,218);
    text(ctx,'图甲',126,105,{align:'center',size:18});
    text(ctx,'图乙',354,105,{align:'center',size:18});
  }else if(day.type==='plant')plantArt(ctx,day.index+1,art.seed);
  else {
    const sets={memory:pictureThemes,match:matchThemes,connect:connectThemes,catch:catchThemes};
    const motifs=sets[day.type][day.index];
    background(ctx,groups[day.group].hue);
    rect(ctx,40,39,400,402,30,paper);
    if(day.type==='connect'){
      motifs.forEach((name,i)=>{
        const x=138+i%2*168,y=107+Math.floor(i/2)*131;
        path(ctx,`M240 390 Q240 ${y+59} ${x} ${y}`,null,palette[(i+3)%7],5);
        symbol(ctx,name,x,y,80,palette[(i+3)%7]);
      });
    }else motifs.forEach((name,i)=>{
      const x=118+i%3*122,y=159+Math.floor(i/3)*146;
      rect(ctx,x-43,y-43,86,86,19,i%2?'#f1eee1':'#eff1e7');
      symbol(ctx,name,x,y,72,palette[(i+3)%7]);
    });
  }
  return node;
}

function exportFrame(width,height,tag,heading,caption) {
  const node=canvas(width,height);const ctx=node.getContext('2d');
  ctx.fillStyle=paper;ctx.fillRect(0,0,width,height);
  rect(ctx,30,30,width-60,height-60,25,null,'#cbd3bc',2);
  text(ctx,tag,width/2,81,{size:22,color:'#607962',weight:650,align:'center'});
  text(ctx,heading,width/2,131,{size:41,weight:780,align:'center'});
  text(ctx,caption,width/2,height-70,{size:20,color:'#627662',align:'center'});
  return {node,ctx};
}
function drawQuote(ctx,value,x,y,width,size=22) {
  ctx.save();ctx.font=`500 ${size}px "Spring Sans", sans-serif`;
  let line='';const lines=[];
  for(const char of value){if(ctx.measureText(line+char).width>width){lines.push(line);line='';}line+=char;}
  if(line)lines.push(line);ctx.restore();
  lines.forEach((content,index)=>text(ctx,content,x,y+index*size*1.62,{size,align:'center'}));
}
export async function keepsake(day,record) {
  if(day.type==='jump'&&record.art.jump===1)return jumpKeepsake(record.art.count);
  if(day.type==='christmas'&&record.art.version===1)return christmasPoster(record.art);
  await document.fonts.ready;
  const {node,ctx}=exportFrame(760,1000,`${brandName} · ${dateLabel(day.date)}`,day.title,motto);
  ctx.drawImage(await artwork(day,record.art),63,178,634,634);
  drawQuote(ctx,day.quote,380,849,620,21);
  return node;
}
export async function yearPoster(loadRecord,records) {
  await document.fonts.ready;
  const {node,ctx}=exportFrame(800,1620,englishTitle,'NEW YEAR LOADING…','愿新的一年，日子和心情都有颜色。');
  for(const [index,day] of [7,8,9].entries()){
    const y=176+index*452;
    if(records.some(item=>item.day===day)) {
      const record=await loadRecord(day);
      ctx.drawImage(await artwork(calendar[day-1],record.art),175,y,450,450);
    }else{
      rect(ctx,175,y+10,450,430,16,'#f2efe7','#ddd9cc');
      text(ctx,'这一天留白',400,y+225,{align:'center',size:26,color:'#74786a'});
    }
  }
  return node;
}
export async function groupAlbum(group,loadRecord,records) {
  const metadata=groups[group];
  const {node,ctx}=exportFrame(840,1050,brandName,metadata.name,metadata.badge);
  const complete=new Set(records.map(item=>item.day));
  for(let j=0;j<9;j++){
    const day=group*9+j+1;
    const x=58+(j%3)*244,y=198+Math.floor(j/3)*244;
    if(complete.has(day))ctx.drawImage(await artwork(calendar[day-1],(await loadRecord(day)).art),x,y,235,235);
    else rect(ctx,x,y,235,235,16,'#ecece1');
  }
  return node;
}
export async function renovationOverview(loadRecord,records,draft) {
  await document.fonts.ready;
  const {node,ctx}=exportFrame(900,1110,brandName,'新春装修全景','把九天的布置，装进同一个新年。');
  const completed=new Set(records.map(record=>record.day));
  const cells=await Promise.all(renovationRooms.map(async (room,index)=>{
    const day=37+index;
    const painting=day===45&&draft?await artwork(calendar[day-1],draft)
      :completed.has(day)?await artwork(calendar[day-1],(await loadRecord(day)).art)
      :await sceneImage(roomImage(index));
    return {painting,status:day===45&&draft?'今日草稿':completed.has(day)?'已装修':'尚未装修',name:room.name};
  }));
  cells.forEach(({painting,status,name},index)=>{
    const x=55+index%3*265,y=184+Math.floor(index/3)*280;
    ctx.drawImage(painting,x,y,248,248);
    rect(ctx,x+8,y+8,82,27,7,'#fbf2df');
    text(ctx,status,x+49,y+22,{size:14,color:'#964a43',align:'center',weight:650});
    text(ctx,name,x+124,y+263,{size:20,align:'center',weight:700});
  });
  return node;
}

export async function certificate(profile,records,seed=0) {
  await document.fonts.ready;
  const earned=badgesFor(records).filter(item=>item.earned).length;
  const full=records.length===81;
  const {node,ctx}=exportFrame(840,1160,englishTitle,finale,finaleLine);
  text(ctx,`${profile.nickname} 的春日纪念证书`,420,200,{size:27,weight:650,align:'center'});
  const meadow=canvas();garden(meadow.getContext('2d'),records.length,seed,1,records.map(item=>item.day));
  ctx.drawImage(meadow,70,249,700,485);
  const map=new Set(records.map(item=>item.day));
  for(let i=0;i<81;i++){
    const x=78+(i%9)*23,y=774+Math.floor(i/9)*23;
    const group=groups[Math.floor(i/9)];
    rect(ctx,x,y,18,18,5,map.has(i+1)?group.hue:'#e7e8de');
  }
  text(ctx,`实际打卡  ${records.length} / 81 天`,330,799,{size:26,weight:750});
  text(ctx,`获得徽章  ${earned} 枚`,330,853,{size:25});
  text(ctx,'完成日期  2027年3月12日',330,907,{size:25});
  if(full){
    rect(ctx,330,947,372,49,14,'#ebdec2');
    text(ctx,'九九全勤 · 春日守护',516,971,{size:23,weight:750,align:'center'});
  }
  return node;
}

function celebrationFrame(ctx,index,p,final,records,seed,images) {
  if(final){
    garden(ctx,records.length,seed,p,records.map(item=>item.day));
    if(p<.45){
      ctx.save();ctx.globalAlpha=1-p/.45;
      const active=new Set(records.map(item=>item.day));
      for(let i=0;i<81;i++)rect(ctx,134+i%9*24,100+Math.floor(i/9)*24,19,19,5,
        active.has(i+1)?groups[Math.floor(i/9)].hue:'#e5e6dc');
      ctx.restore();
    }
    return;
  }
  background(ctx,groups[index].hue);
  if(index===0){
    if(images?.length){images.forEach((image,j)=>ctx.drawImage(image,30+j*144,85,132,132));}
    else for(let i=0;i<10;i++)positioned(ctx,48+(i*61)%384,76+(i*31)%148,.85,()=>symbol(ctx,'pencil',0,0,74,palette[i]),p*95+i*32);
    text(ctx,'NEW YEAR LOADING…',240,270,{size:28,align:'center',weight:800});
    rect(ctx,95,318,290,12,6,'#fff7ed');
    rect(ctx,95,318,290*p,12,6,'#a87b72');
    text(ctx,`${Math.round(p*100)}%`,240,363,{size:22,align:'center',weight:700});
  }else if(index===1&&images?.length){
    for(let i=0;i<9;i++){
      const x=60+i%3*120,y=60+Math.floor(i/3)*120;
      const t=1-(1-p)**3;
      ctx.drawImage(images[i],x+(i%3-1)*(1-t)*110,y+(Math.floor(i/3)-1)*(1-t)*110,116,116);
    }
  }else if(index===2){
    for(let i=0;i<9;i++){
      const x=100+i%3*141,y=98+Math.floor(i/3)*139;
      const flip=Math.min(1,Math.max(0,p*2-i*.07));
      ctx.save();ctx.translate(x,y);ctx.scale(Math.max(.08,Math.abs(Math.cos(flip*Math.PI))),1);
      rect(ctx,-51,-53,102,106,13,flip>.5?'#fff8e8':'#d3bc85');
      symbol(ctx,flip>.5?pictureThemes[i][i%6]:'snow',0,0,70,palette[i]);ctx.restore();
    }
  }else if(index===3){
    for(let i=0;i<24;i++){
      const t=Math.max(0,p*1.48-i*.019);ctx.save();ctx.globalAlpha=Math.max(0,1-t);
      oval(ctx,27+(i*91)%431,65+(i*133)%370-t*124,13+i%5*5,13+i%5*5,palette[i%12]);ctx.restore();
    }
    symbol(ctx,'smile',240,245,230*p,colors.butter);
  }else if(index===4){
    decorationBase(ctx,0);
    for(let i=0;i<9;i++)symbol(ctx,decorateItems[0][i%8],88+i%3*148,335-Math.floor(i/3)*85-(1-p)*120,60,palette[i]);
  }else if(index===5){
    path(ctx,'M176 183 Q240 201 304 183 Q384 289 332 361 Q240 414 148 361 Q96 298 176 183Z','#d78372');
    path(ctx,'M174 185 H308',null,'#f5d297',12);
    for(let i=0;i<10;i++)symbol(ctx,['redpack','coin','tulip'][i%3],240+(i%5-2)*52*(1-p),68+i*18+p*129,48,palette[i]);
  }else if(index===6){
    for(let i=0;i<9;i++){
      const x=57+i*44,y=169+(i%3)*40;
      path(ctx,`M240 405 Q240 ${405-(405-y)*p} ${240+(x-240)*p} ${405-(405-y)*p}`,null,palette[i],5);
      symbol(ctx,'flower',x,y,65*p,palette[i]);
    }
  }else if(index===7) {
    garden(ctx,22,0,p);
    ctx.save();ctx.globalAlpha=1-p;for(let i=0;i<22;i++)symbol(ctx,'snow',24+(i*71)%430,48+(i*39)%360,25,colors.white);ctx.restore();
  }else plantArt(ctx,Math.min(9,Math.floor(p*10)),seed);
}

export function playSequence(host,{index,final=false,records=[],seed=0,images=[],finish}) {
  const node=canvas();host.prepend(node);
  const ctx=node.getContext('2d');
  let frame,done=false;
  const start=performance.now();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const end=()=>{if(done)return;done=true;cancelAnimationFrame(frame);finish?.();};
  const draw=now=>{
    const p=Math.min(1,(now-start)/(reduced?500:4100));
    celebrationFrame(ctx,index,p,final,records,seed,images);
    if(p<1&&!done)frame=requestAnimationFrame(draw);
    else end();
  };
  frame=requestAnimationFrame(draw);
  return end;
}
