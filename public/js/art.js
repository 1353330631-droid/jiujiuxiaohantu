export const ink = '#3d5046';
export const paper = '#faf8f2';
export const palette = ['#dc7567','#ee9b65','#efcd71','#89ab7b','#80b5b0','#8db9d2','#aa98ca','#dfa2b6','#a67d61','#35433b','#9c9c9c','#ffffff'];
export const colors = {blue:'#b9d8e8', rose:'#edbaba', butter:'#f4dda1', green:'#b9d5a7', red:'#d96b61', sage:'#71926e', tan:'#d7ae89', plum:'#c8b8df', cream:'#fdf7e9', white:'#fffdfa'};
export const seeds = [{name:'松树',color:'#638a72'},{name:'杏树',color:'#df9387'},{name:'银杏',color:'#d8aa53'}];
export const decorateItems = [
  ['plant','lantern','window','star','flower','gift','cup','heart'],
  ['flower','star','knot','leaf','spark','heart','petal','bell'],
  ['flower','fish','coin','star','leaf','heart','knot','spark'],
  ['broom','candy','orange','gift','dumpling','coin','lantern','heart'],
  ['candy','leaf','flower','star','petal','knot','plant','heart'],
  ['knot','lantern','petal','cloud','star','fish','leaf','flower'],
  ['fish','coin','flower','heart','star','orange','spark','knot'],
  ['dumpling','fish','orange','cup','cake','candy','lantern','flower'],
  ['tulip','petal','flower','leaf','plant','berry','star','heart'],
];
export const pictureThemes = [
  ['dumpling','cup','cookie','bread','soup','cake'],
  ['rabbit','cat','owl','fox','fish','bird'],
  ['book','lamp','pencil','cup','window','clock'],
  ['house','cup','lamp','candle','book','plant'],
  ['orange','apple','pear','berry','plum','leaf'],
  ['mitten','scarf','heart','star','flower','snow'],
  ['smile','wink','heart','cloud','spark','sun'],
  ['cake','bread','cookie','candy','cup','berry'],
  ['plant','leaf','pine','tulip','berry','flower'],
];
export const matchThemes = [
  ['cloud','smile','spark','heart','sun','star'],
  ['pencil','book','clock','cup','lamp','plant'],
  ['candle','cocoa','snow','scarf','mitten','pine'],
  ['smile','cloud','heart','cup','lamp','star'],
  ['orange','apple','pear','berry','plum','leaf'],
  ['cake','bread','cookie','candy','cup','berry'],
  ['tulip','flower','leaf','petal','spark','plant'],
  ['star','coin','sun','spark','gift','bell'],
  ['smile','wink','heart','spark','star','cloud'],
];
export const connectThemes = [
  ['heart','star','flower','gift','knot'],
  ['cat','owl','rabbit','fox','bird'],
  ['book','cup','lamp','window','house'],
  ['coin','knot','star','gift','bell'],
  ['tulip','petal','flower','leaf','plant'],
  ['rain','cloud','sun','leaf','plant'],
  ['lantern','dumpling','coin','knot','flower'],
  ['petal','sun','leaf','rain','heart'],
  ['heart','bird','plant','star','gift'],
];
export const catchThemes = [
  ['dumpling','dumpling','dumpling','star','dumpling'],
  ['gift','redpack','gift','redpack','coin'],
  ['gift','candy','love','knot','heart'],
  ['star','star','spark','star','spark'],
  ['candy','cookie','candy','candy','orange'],
  ['coin','coin','gift','coin','bell'],
  ['knot','leaf','coin','cloud','sun'],
  ['orange','leaf','heart','coin','plant'],
  ['flower','tulip','leaf','petal','flower'],
];

export function path(ctx, description, fill, stroke, width=2) {
  const drawing = new Path2D(description);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  if (fill) {ctx.fillStyle=fill;ctx.fill(drawing);}
  if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(drawing);}
  ctx.restore();
}
export function oval(ctx,x,y,rx,ry,fill,stroke,width=2) {
  ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  ctx.restore();
}
export function rect(ctx,x,y,w,h,r,fill,stroke,width=2) {
  const q=Math.min(r,w*.5,h*.5);
  path(ctx,`M ${x+q} ${y} H ${x+w-q} Q ${x+w} ${y} ${x+w} ${y+q} V ${y+h-q} Q ${x+w} ${y+h} ${x+w-q} ${y+h} H ${x+q} Q ${x} ${y+h} ${x} ${y+h-q} V ${y+q} Q ${x} ${y} ${x+q} ${y} Z`,fill,stroke,width);
}
export function text(ctx,value,x,y,{size=18,color=ink,weight=500,align='left'}={}) {
  ctx.save();ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=`${weight} ${size}px "Spring Sans", "PingFang SC", sans-serif`;
  ctx.fillText(value,x,y);ctx.restore();
}
export function positioned(ctx,x,y,s,run,angle=0) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.scale(s,s);run();ctx.restore();
}
function stem(ctx,x=50,y=80,length=44) {
  path(ctx,`M ${x} ${y} Q ${x+5} ${y-length/2} ${x} ${y-length}`,null,colors.sage,4);
  path(ctx,`M ${x+1} ${y-14} Q ${x+11} ${y-37} ${x+29} ${y-30} Q ${x+24} ${y-14} ${x+1} ${y-14}`,colors.green);
  path(ctx,`M ${x} ${y-9} Q ${x-21} ${y-8} ${x-28} ${y-26} Q ${x-10} ${y-29} ${x} ${y-9}`,colors.sage);
}
function petals(ctx,x,y,r,color,center=colors.butter) {
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2;oval(ctx,x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,r*.58,r*.58,color);}
  oval(ctx,x,y,r*.38,r*.38,center);
}
function star(ctx,x,y,r,color,points=5) {
  const outline=Array.from({length:points*2},(_,i)=>{const a=i*Math.PI/points-Math.PI/2;const l=i%2?r*.39:r;return `${x+Math.cos(a)*l} ${y+Math.sin(a)*l}`;});
  path(ctx,`M ${outline.join(' L ')} Z`,color);
}
function face(ctx,kind='smile') {
  oval(ctx,34,47,3.2,3.4,ink);
  if(kind==='wink') path(ctx,'M 60 47 Q 66 40 72 47',null,ink,3.2);
  else oval(ctx,66,47,3.2,3.4,ink);
  path(ctx,'M 42 62 Q 51 71 60 61',null,ink,3.2);
}
const visual = {
  heart:(c,a)=>path(c,'M50 84 C38 78 13 59 13 39 C13 19 35 15 50 33 C65 15 87 19 87 39 C87 59 62 78 50 84 Z',a),
  gift:(c,a)=>{rect(c,19,40,62,43,8,a);rect(c,14,31,72,16,6,colors.red);rect(c,44,32,11,52,1,colors.cream);path(c,'M50 33 C18 29 21 8 38 15 Q48 20 50 33 C53 19 71 7 77 18 Q80 30 50 33',null,colors.red,5);},
  redpack:(c,a)=>{rect(c,27,15,46,72,8,colors.red);path(c,'M27 25 Q50 56 73 25',null,colors.butter,3);oval(c,50,53,9,9,colors.butter);},
  coin:(c,a)=>{oval(c,50,51,34,34,colors.butter,'#be9461',3);oval(c,50,51,25,25,'#efd088');rect(c,43,44,14,14,3,colors.cream,'#be9461',2);},
  lamp:(c,a)=>{path(c,'M37 78 H71 M56 76 L64 45 L46 31',null,ink,5);path(c,'M29 20 Q47 14 56 31 L32 50 Q19 34 29 20 Z',a);},
  cup:(c,a)=>{path(c,'M68 40 H75 C92 41 89 65 68 66',null,a,7);path(c,'M23 33 H71 V56 Q71 77 47 77 Q23 77 23 56 Z',a);oval(c,47,35,23,7,colors.cream);path(c,'M38 22 Q30 13 40 8 M54 21 Q48 13 57 7',null,colors.tan,3);},
  dumpling:(c,a)=>{path(c,'M13 64 C16 53 23 42 31 38 C43 20 66 23 76 38 Q85 44 90 63 Q88 71 77 77 H26 Q15 75 13 64Z',a??colors.cream,ink,2.8);path(c,'M28 42 Q34 39 38 43 M38 34 Q44 32 48 37 M51 30 Q58 29 62 35 M64 34 Q71 34 74 40',null,ink,2.5);},
  leaf:(c,a)=>{path(c,'M21 72 Q18 28 76 20 Q82 78 21 72 Z',a);path(c,'M18 80 Q38 52 65 31',null,colors.sage,3);},
  tulip:(c,a)=>{stem(c,50,87,51);path(c,'M26 19 L42 32 L50 14 L58 32 L76 19 V36 Q75 56 50 57 Q26 56 26 36 Z',a);},
  plant:(c,a)=>{stem(c,50,68,48);path(c,'M26 60 H74 L66 87 H34 Z',a);rect(c,24,56,52,9,4,'#d29783');},
  flower:(c,a)=>{stem(c,50,87,45);petals(c,50,39,23,a);},
  petal:(c,a)=>petals(c,50,50,33,a),
  sun:(c,a)=>{for(let i=0;i<8;i++){const u=i*Math.PI/4;path(c,`M ${50+Math.cos(u)*31} ${50+Math.sin(u)*31} L ${50+Math.cos(u)*40} ${50+Math.sin(u)*40}`,null,colors.butter,4);}oval(c,50,50,25,25,colors.butter);},
  cloud:(c,a)=>{oval(c,34,58,22,16,a);oval(c,51,46,23,25,a);oval(c,70,57,22,17,a);rect(c,29,54,47,20,9,a);},
  rain:(c,a)=>{path(c,'M50 17 C41 35 24 50 24 65 A26 26 0 0 0 76 65 C76 50 59 35 50 17Z',a);path(c,'M36 65 Q37 75 44 77',null,colors.white,3);},
  snow:(c,a)=>{for(let i=0;i<6;i++)positioned(c,50,50,1,()=>path(c,'M0 0 V-37 M-8 -24 L0 -19 L8 -24',null,a,4),i*60);},
  spark:(c,a)=>star(c,50,50,35,a,4),
  star:(c,a)=>star(c,50,50,38,a),
  book:(c,a)=>{path(c,'M14 27 Q33 22 50 36 Q67 22 86 27 V72 Q62 68 50 81 Q36 68 14 72 Z',a,'#8b8e77',2);path(c,'M50 36 V80 M23 39 Q36 39 43 45 M57 45 Q68 39 77 39 M23 50 Q36 50 43 56 M57 56 Q68 50 77 50',null,colors.white,3);},
  pencil:(c,a)=>{path(c,'M21 73 L57 21 Q68 14 73 26 L36 78 L18 84 Z',a,ink,2);path(c,'M20 72 L36 78 L18 84 Z',colors.cream);path(c,'M57 21 L72 28',null,colors.white,3);},
  clock:(c,a)=>{oval(c,50,51,34,34,a);oval(c,50,51,26,26,colors.white);path(c,'M50 35 V52 L63 57',null,ink,4);},
  house:(c,a)=>{rect(c,25,46,52,38,6,colors.cream);path(c,'M13 48 L49 19 L88 48 Z',a);rect(c,46,57,12,27,4,colors.tan);rect(c,31,54,10,13,2,colors.blue);},
  window:(c,a)=>{rect(c,23,22,54,59,6,a,'#92785f',3);path(c,'M50 24 V80 M25 51 H75',null,colors.white,4);},
  apple:(c,a)=>{path(c,'M49 38 C26 19 13 41 22 66 Q32 87 49 79 Q67 87 78 64 C88 39 75 21 49 38 Z',a);path(c,'M48 37 Q45 19 55 14',null,colors.tan,4);path(c,'M52 30 Q56 12 73 18 Q66 30 52 30 Z',colors.sage);},
  orange:(c,a)=>{oval(c,50,55,30,28,a);path(c,'M50 28 Q54 12 75 18 Q66 34 50 28 Z',colors.sage);oval(c,35,48,5,8,'#fff3c7');},
  pear:(c,a)=>{path(c,'M45 22 Q58 15 65 35 C67 54 83 56 77 72 C71 89 31 89 24 72 Q18 61 31 51 Q36 39 45 22 Z',a);path(c,'M52 23 L57 12',null,colors.tan,5);},
  berry:(c,a)=>{for(const [x,y] of [[39,34],[61,36],[28,53],[52,54],[70,57],[42,72],[61,73]])oval(c,x,y,13,13,a);path(c,'M42 28 Q57 10 72 18 Q67 28 42 28',colors.sage);},
  plum:(c,a)=>{oval(c,45,57,27,31,a);path(c,'M53 27 Q60 16 72 17 Q66 27 53 27',colors.sage);},
  bread:(c,a)=>{path(c,'M23 43 C12 36 23 21 41 21 H57 C80 21 88 34 76 43 V73 Q76 80 69 80 H30 Q23 80 23 73 Z',a,'#aa765d',3);rect(c,32,38,36,32,8,colors.cream);},
  cake:(c,a)=>{path(c,'M20 62 Q50 53 80 62 V81 H20 Z',a);rect(c,20,57,60,11,5,colors.cream);rect(c,46,28,8,30,3,colors.rose);path(c,'M50 26 Q39 20 51 9 Q60 19 50 26 Z',colors.butter);},
  cookie:(c,a)=>{oval(c,50,52,32,31,a);for(const [x,y] of [[38,37],[61,40],[52,62],[31,58],[68,60]])oval(c,x,y,4,4,'#976045');},
  candy:(c,a)=>{path(c,'M32 40 L13 29 V71 L32 60 M68 40 L87 29 V71 L68 60',a);rect(c,29,33,42,34,10,a,'#9c8281',2);path(c,'M46 37 L33 57 M58 37 L46 64 M68 45 L58 64',null,colors.cream,3);},
  candle:(c,a)=>{rect(c,36,39,28,44,5,a);path(c,'M50 33 Q33 29 50 11 Q66 29 50 33 Z',colors.butter);},
  scarf:(c,a)=>{path(c,'M23 25 H71 V46 H49 V83 H28 V46 H23 Z',a);path(c,'M28 53 H48 M28 62 H48 M29 72 H48',null,colors.white,3);},
  mitten:(c,a)=>{path(c,'M33 46 V23 Q33 12 47 12 Q60 12 60 25 V43 Q76 35 80 46 L66 62 L58 79 H31 Q22 62 25 50 Q28 45 33 46Z',a);rect(c,30,73,32,13,4,colors.cream);},
  pine:(c,a)=>{rect(c,45,55,10,30,3,colors.tan);path(c,'M50 11 L72 42 H63 L82 70 H18 L37 42 H28Z',a);},
  lantern:(c,a)=>{path(c,'M45 17 Q50 7 55 17 M50 69 V88 M45 82 L43 90 M55 82 L57 90',null,colors.red,3);oval(c,50,46,29,25,a);path(c,'M42 25 Q24 46 42 67 M58 25 Q76 46 58 67',null,colors.cream,3);rect(c,37,19,26,7,3,colors.tan);rect(c,37,66,26,7,3,colors.tan);},
  fish:(c,a)=>{oval(c,46,50,28,20,a);path(c,'M67 49 L90 33 V67 Z',a);oval(c,34,46,3,3,ink);},
  bell:(c,a)=>{path(c,'M24 65 Q30 62 32 43 Q32 24 50 24 Q68 24 68 43 Q70 62 76 65Z',a);oval(c,50,69,8,8,colors.tan);oval(c,50,22,5,5,colors.tan);},
  knot:(c,a)=>{path(c,'M50 19 L69 39 L50 58 L31 39 Z M49 59 L40 82 M51 59 L60 82 M31 39 L20 30 M69 39 L80 30',null,a,7);oval(c,50,39,7,7,colors.butter);},
  broom:(c,a)=>{path(c,'M62 15 L43 54',null,colors.tan,8);path(c,'M30 53 L53 63 L51 86 L15 69 Z',a);path(c,'M29 60 L23 72 M39 63 L31 78 M48 67 L42 80',null,colors.cream,3);},
  soup:(c,a)=>{path(c,'M18 48 H82 Q75 76 51 76 Q26 76 18 48Z',a);oval(c,50,48,32,7,colors.cream);path(c,'M35 32 Q29 23 40 15 M54 30 Q49 23 57 15',null,colors.tan,3);},
  money:(c)=>{rect(c,9,29,82,48,8,'#85aa84','#466f57',3);rect(c,16,36,68,34,5,'#c7d9a9');oval(c,50,53,14,14,'#699777');path(c,'M44 49 L50 55 L56 49 M50 55 V62 M45 58 H55',null,'#fff7d9',2.5);},
  gold:(c)=>{path(c,'M14 39 Q23 73 49 77 Q77 74 87 40 Q72 52 65 41 Q49 25 35 41 Q27 50 14 39Z','#ebba63','#a87643',3);oval(c,50,45,22,13,'#f6d87c');path(c,'M22 49 Q50 64 78 49',null,'#fff1b9',3);},
  fortune:(c)=>{path(c,'M50 9 L89 49 L50 88 L11 49Z','#c75b54','#eeb466',4);path(c,'M50 16 L81 49 L50 80 L19 49Z',null,'#ec9e71',2);text(c,'福',50,50,{color:'#fff2c4',weight:800,size:36,align:'center'});},
  bomb:(c)=>{oval(c,48,60,29,27,'#393d43','#26292f',3);rect(c,41,26,17,11,3,'#68676a');path(c,'M50 27 Q51 11 67 14 L74 10',null,'#e9b268',5);star(c,76,11,15,'#f0b062',4);oval(c,37,50,6,5,'#74777d');},
  storm:(c)=>{oval(c,33,48,20,15,'#596176');oval(c,50,36,22,22,'#596176');oval(c,70,47,19,17,'#596176');rect(c,23,43,56,20,9,'#596176');path(c,'M53 57 L39 75 H50 L46 90 L68 69 H56 L63 57Z','#f3cd72');},
  smile:(c,a)=>{oval(c,50,51,33,33,a);face(c);},
  wink:(c,a)=>{oval(c,50,51,33,33,a);face(c,'wink');},
  rabbit:(c,a)=>{oval(c,38,28,9,20,a);oval(c,61,28,9,20,a);oval(c,50,59,30,25,a);positioned(c,3,9,.94,()=>face(c));},
  cat:(c,a)=>{path(c,'M21 47 L22 21 L43 35 H56 L77 21 L79 47 Q86 81 50 83 Q14 81 21 47 Z',a);positioned(c,3,8,.94,()=>face(c));},
  fox:(c,a)=>{path(c,'M19 21 L40 37 Q51 34 62 37 L81 21 L77 67 Q65 82 50 85 Q36 82 23 67 Z',a);path(c,'M22 57 Q41 59 50 77 Q59 59 78 57 Q75 78 50 85 Q25 78 22 57 Z',colors.cream);face(c);},
  owl:(c,a)=>{oval(c,50,54,31,34,a);oval(c,38,47,13,13,colors.cream);oval(c,62,47,13,13,colors.cream);oval(c,38,47,4,4,ink);oval(c,62,47,4,4,ink);path(c,'M44 60 H56 L50 68 Z',colors.butter);},
  bird:(c,a)=>{path(c,'M17 67 Q35 42 49 45 Q51 26 69 27 Q83 28 81 44 L91 47 L81 53 Q76 78 46 76 Z',a);oval(c,72,39,3,3,ink);},
};
const aliases={love:'heart',cocoa:'cup'};
export function symbol(ctx,name,x,y,size=72,color) {
  const drawing=visual[aliases[name]??name]??visual.spark;
  const base=color??(name==='snow'?colors.blue:colors.rose);
  positioned(ctx,x-size/2,y-size/2,size/100,()=>drawing(ctx,base));
}

export function background(ctx,fill=paper) {
  ctx.clearRect(0,0,480,480);
  ctx.fillStyle=fill;
  ctx.fillRect(0,0,480,480);
}

const line = '#52685c';
const empty = '#fffdf7';
function outlineSymbol(ctx,glyph,x,y,size) {
  if(glyph==='dumpling') {symbol(ctx,glyph,x,y,size,empty);return;}
  symbol(ctx,glyph,x,y,size,empty);
}
export function paintBase(ctx,index) {
  background(ctx,['#e7f0f1','#f7ede9','#f3ece2','#edf0e5','#f2e9dd','#eee8ea','#e9efe9','#f7eadf','#e9edee'][index]);
  if (index===0) {
    oval(ctx,240,243,212,189,'#d1e2df');
    oval(ctx,240,235,205,188,'#fffdfa','#96b5b3',3);
    oval(ctx,240,235,182,165,'#f4f7ed','#d2e0d8',2);
    for(let row=0;row<3;row++) for(let column=0;column<3;column++) {
      positioned(ctx,125+column*112,127+row*108,1.08,()=>outlineSymbol(ctx,'dumpling',0,0,100),[7,-6,8,-5,5,-8,8,-6,5][row*3+column]);
    }
    return;
  }
  if(index===2){
    path(ctx,'M239 169 C194 122 93 134 86 233 Q74 297 121 357 Q166 408 217 386 Q238 376 258 388 Q314 413 358 350 Q395 298 394 237 C389 137 302 122 239 169Z',empty,line,4);
    path(ctx,'M238 165 Q229 120 251 89 M246 145 Q259 96 315 105 Q296 145 246 145Z',empty,line,4);
    return;
  }
  if(index===3) {
    rect(ctx,211,353,57,63,9,empty,line,4);
    path(ctx,'M240 65 Q319 147 307 151 L280 151 L351 229 Q360 246 332 246 H313 L383 327 Q396 352 368 354 H111 Q84 352 96 329 L166 246 H142 Q120 243 131 229 L201 151 H174 Q160 150 171 137Z',empty,line,4);
    return;
  }
  if(index===4){
    rect(ctx,58,47,184,200,13,empty,line,4);
    path(ctx,'M150 49 V246 M59 149 H240 M49 247 H249',null,line,4);
    path(ctx,'M304 207 H364 L357 264 H313 Z M335 206 Q314 163 295 146 M337 206 Q349 171 371 142 M300 151 Q282 144 279 124 Q304 118 311 150Z M364 153 Q364 122 394 125 Q394 150 364 153Z',empty,line,4);
    oval(ctx,272,350,130,48,empty,line,4);
    path(ctx,'M292 326 Q333 291 365 318 Q392 341 360 359 Q319 369 292 326Z M314 319 L321 340 M337 312 L349 334',empty,line,4);
    oval(ctx,135,347,68,25,empty,line,4);
    path(ctx,'M161 287 Q210 277 192 323 Q178 342 161 330 M87 277 H169 V319 Q167 345 129 345 Q92 345 87 320 Z',empty,line,4);
    oval(ctx,128,278,41,11,empty,line,4);
    return;
  }
  if(index===5){
    rect(ctx,35,236,260,128,25,empty,line,4);
    rect(ctx,47,278,206,69,20,empty,line,4);
    rect(ctx,26,260,48,95,17,empty,line,4);
    rect(ctx,253,257,48,99,17,empty,line,4);
    rect(ctx,99,255,62,49,12,empty,line,3);
    rect(ctx,171,251,56,50,11,empty,line,3);
    path(ctx,'M362 302 V177 M332 305 H391 M329 182 L345 125 H380 L397 182 Z',empty,line,4);
    path(ctx,'M313 375 Q337 331 365 357 Q393 351 406 374 Q439 397 406 412 Q349 422 313 397Z M321 369 L321 345 L345 365 M349 360 L371 349 L375 367 M401 394 Q431 365 444 389',empty,line,3);
    path(ctx,'M74 404 L124 388 L163 400 V416 L117 433 L74 421 Z M74 408 L119 419 L163 404',empty,line,3);
    return;
  }
  const word=['NEW','YEAR','LOADING'][index-6];
  ctx.save();ctx.translate(240,243);ctx.transform(1,0,-.12,1,0,0);
  ctx.font=`900 ${word.length>4?97:125}px "Spring Sans", sans-serif`;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle=line;ctx.lineWidth=4;
  ctx.strokeText(word,0,0,408);ctx.fillStyle=empty;ctx.fillText(word,0,0,408);ctx.restore();
}
export function drawStrokes(ctx,strokes) {
  for(const stroke of strokes){
    const points=stroke.points;
    if(!points.length)continue;
    ctx.save();ctx.strokeStyle=ctx.fillStyle=stroke.color;
    ctx.globalCompositeOperation=stroke.erase?'destination-out':'source-over';
    ctx.lineWidth=stroke.width;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length-1;i++){const [x,y]=points[i];ctx.quadraticCurveTo(x,y,(x+points[i+1][0])/2,(y+points[i+1][1])/2);}
    if(points.length>1){ctx.lineTo(...points.at(-1));ctx.stroke();}
    else {ctx.arc(points[0][0],points[0][1],stroke.width/2,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
}
export function bossArt(ctx,count) {
  background(ctx,'#f3e9e1');
  oval(ctx,241,387,119,22,'#ead7cb');
  path(ctx,'M153 386 Q149 326 188 316 H289 Q334 331 335 386 Z','#fff9ec',ink,3);
  path(ctx,'M239 321 L257 349 L241 381 L222 350 Z','#a88196');
  const cheeks=Math.min(count,30)*1.15;
  oval(ctx,240,221,100+cheeks,105,'#f6c7a1',ink,3);
  path(ctx,'M141 200 Q114 110 197 109 Q243 72 304 112 Q346 130 337 205 Q319 163 276 149 Q239 180 188 154 Q171 171 141 200 Z','#516057',ink,3);
  oval(ctx,201,224,6,8,ink);oval(ctx,278,224,6,8,ink);
  oval(ctx,169-cheeks*.3,255,18+cheeks*.5,12,'#eaa394');
  oval(ctx,311+cheeks*.3,255,18+cheeks*.5,12,'#eaa394');
  if(count>=30){
    path(ctx,'M216 272 Q242 292 264 271',null,ink,5);
    path(ctx,'M328 383 L356 234',null,'#886e60',6);
    path(ctx,'M355 237 Q405 222 447 248 L437 302 Q394 280 344 296 Z',colors.white,ink,3);
    text(ctx,'今日烦恼',394,259,{size:13,align:'center',weight:700});
    text(ctx,'已清零',394,275,{size:13,align:'center',weight:700});
  }else if(count>=20){path(ctx,'M215 282 Q242 260 270 280 M185 211 Q205 199 219 203 M259 203 Q276 199 292 213',null,ink,4);}
  else if(count>=10){oval(ctx,240,266,16,21,'#8c5f5c');path(ctx,'M186 204 L212 199 M264 199 L291 204',null,ink,5);}
  else{path(ctx,'M192 197 L218 209 M259 208 L290 195 M220 272 H261',null,ink,5);}
}
export function decorationBase(ctx,index) {
  background(ctx,['#f6eee0','#f3e2dc','#f8eee0','#f2e6d8','#f2ede3','#e8efea','#f4e3d9','#f2e9db','#eef1e2'][index]);
  if(index===0||index===5){
    rect(ctx,46,51,151,141,9,'#e0ebe2','#a6afa1',3);
    path(ctx,'M120 52 V190 M47 122 H196',null,paper,6);
    rect(ctx,36,312,410,122,28,'#e7d6bc');
    rect(ctx,196,216,192,112,21,'#c4d6b6');
    rect(ctx,209,269,166,60,15,'#acbf9b');
    rect(ctx,174,262,43,72,15,'#b5c9a6');
    rect(ctx,369,262,43,72,15,'#b5c9a6');
    if(index===5)rect(ctx,50,61,340,182,13,'#e0eee1','#8eaa9d',3);
  } else if(index===1) {
    oval(ctx,240,236,127,148,'#db7b70');
    path(ctx,'M206 95 Q99 236 206 377 M242 90 V381 M276 95 Q380 238 276 377 M240 88 V45 M240 382 V445',null,'#edab80',5);
    rect(ctx,188,70,104,36,9,'#b77a5f');rect(ctx,188,364,104,35,9,'#b77a5f');
  } else if(index===2) {
    rect(ctx,125,62,230,346,26,'#d97d72');
    path(ctx,'M128 101 Q240 250 351 101',null,'#efb482',7);
    oval(ctx,240,224,19,19,'#f1cf95');
  } else if(index===3||index===7) {
    oval(ctx,240,246,198,163,'#ddc19e');
    oval(ctx,240,233,193,151,'#f5e0bd');
    if(index===7) for(const [x,y] of [[150,173],[330,173],[240,300]])oval(ctx,x,y,39,36,paper,'#d1b598',3);
    else for(const x of [117,238,354])rect(ctx,x-44,153,88,155,12,'#ead2ae');
  } else if(index===4||index===8){
    path(ctx,'M189 194 H288 Q277 224 296 261 Q341 371 279 401 H203 Q139 380 180 269 Q206 220 189 194 Z','#d7b39c');
    oval(ctx,238,194,50,12,'#edc7ac');path(ctx,'M174 314 H305',null,colors.cream,6);
  } else {
    positioned(ctx,240,230,1,()=>rect(ctx,-128,-128,256,256,20,'#db8279'),45);
    text(ctx,'福',240,235,{size:144,color:'#f4d8a5',weight:800,align:'center'});
  }
}
export function decorPieces(ctx,index,pieces) {
  for(const piece of pieces)positioned(ctx,piece.x,piece.y,piece.scale,()=>symbol(ctx,decorateItems[index][piece.item],0,0,75,palette[[4,0,2,9,3,6,5,7][piece.item]]),piece.angle);
}

export const spots=[[89,87],[369,97],[238,179],[122,357],[359,350]];
const spotProps=[
  ['bird','cloud','plant','cup','tulip'],['lamp','clock','book','cup','plant'],
  ['sun','bird','pine','flower','rabbit'],['petal','tulip','flower','gift','plant'],
  ['cloud','sun','leaf','bread','orange'],['lamp','window','book','cup','cat'],
  ['bird','cloud','house','fox','rabbit'],['sun','bird','flower','plant','heart'],
  ['bird','cloud','tulip','plant','flower'],
];
export function spotArt(ctx,index,variant=false) {
  const sky=['#e3efec','#f1e8db','#deeae8','#f1e6e8','#e2ede6','#e7e9ee','#e4ede4','#e3ebed','#e9eee2'][index];
  background(ctx,sky);
  if([0,1,3,5].includes(index)){
    rect(ctx,41,35,398,282,16,'#f5efe4');
    rect(ctx,76,58,328,224,13,index===0?'#cfe1e6':'#e4e8d8','#b4bda7',4);
    path(ctx,'M240 62 V282 M80 159 H400',null,'#f8f5e9',6);
    rect(ctx,24,295,432,131,19,index===3?'#e1c4ba':'#ddc2a7');
    rect(ctx,24,295,432,18,7,'#c7a787');
  }else{
    path(ctx,'M0 247 Q100 70 244 250 Q379 105 480 228 V480 H0 Z',index===2?'#b4cdb9':'#b6cda0');
    path(ctx,'M0 318 Q160 194 299 307 Q385 226 480 303 V480 H0 Z','#cadaae');
    path(ctx,'M192 480 Q186 407 247 347 Q289 319 253 286 Q342 297 311 345 Q276 402 349 480 Z','#e9d7ad');
    if(index===4)rect(ctx,45,297,145,103,14,'#dbc2bf');
    if(index===7) {
      oval(ctx,200,297,29,29,null,ink,3);oval(ctx,285,297,29,29,null,ink,3);
      path(ctx,'M198 298 L229 248 L253 297 H198 L219 268 H270 L285 297 M226 247 H245 M266 263 L259 246 H279',null,'#9b7166',4);
    }
  }
  const icons=spotProps[index];
  spots.forEach(([x,y],slot)=>{
    const regular=[colors.rose,colors.blue,colors.green,colors.butter,colors.plum][slot];
    const changed=[colors.butter,colors.rose,colors.red,colors.plum,colors.rose][slot];
    if(variant&&slot===1){symbol(ctx,'sun',x,y,74,changed);return;}
    if(variant&&slot===4){symbol(ctx,'tulip',x,y,70,changed);symbol(ctx,'spark',x+30,y-30,35,colors.butter);return;}
    if (variant&&slot===2) symbol(ctx,'gift',x,y,78,changed);
    else if (variant&&slot===3) symbol(ctx,'fish',x,y,78,changed);
    else symbol(ctx,icons[slot],x,y,83,variant?changed:regular);
  });
}

export function plantArt(ctx,stage,seed=0,amount=0) {
  background(ctx,stage>=9?'#e6eed6':'#eef1e4');
  const tint=seeds[seed]?.color??seeds[0].color;
  if(stage>=9){
    path(ctx,'M0 338 Q118 218 267 336 Q387 245 480 329 V480 H0 Z','#bfd3a9');
    symbol(ctx,'sun',376,96,117,colors.butter);
    path(ctx,'M224 391 Q238 261 224 164 H257 Q244 270 258 391 Z','#9d8a67');
    oval(ctx,237,193,92,96,tint);oval(ctx,180,238,61,55,tint);oval(ctx,300,222,66,58,tint);
    for(const [x,y] of [[86,342],[126,375],[355,372],[401,329]])symbol(ctx,'flower',x,y,59,colors.rose);
    return;
  }
  oval(ctx,241,388,146,24,'#dce2cf');
  path(ctx,'M145 262 H336 L313 377 Q309 390 297 390 H182 Q170 390 166 377 Z','#d9ab96');
  rect(ctx,136,249,207,24,11,'#e3bfaa');oval(ctx,240,250,100,17,'#a99277');
  if(stage>=3||amount){
    oval(ctx,240,250,17,9,tint);
  }
  if(stage>=4){
    path(ctx,'M239 251 Q229 220 242 181',null,tint,6);
    path(ctx,'M238 212 Q202 208 196 184 Q227 180 238 212 M240 202 Q243 176 271 173 Q271 201 240 202',tint);
  }
  if(stage>=6){
    path(ctx,'M239 218 Q241 171 237 131',null,tint,6);
    path(ctx,'M238 167 Q203 164 195 136 Q222 130 238 167 M240 158 Q244 119 272 125 Q277 155 240 158',tint);
    symbol(ctx,'sun',367,103,86,colors.butter);
  }
  if(stage>=8){
    path(ctx,'M239 142 Q235 110 245 85',null,tint,5);
    path(ctx,'M241 117 Q245 90 271 91 Q270 119 241 117',tint);
    petals(ctx,245,86,14,colors.rose);
  }
}
export function garden(ctx,count,seed=0,progress=1,days=[]) {
  background(ctx,paper);
  path(ctx,'M0 300 Q140 185 263 290 Q395 190 480 276 V480 H0Z',progress>.3?'#dce8c7':'#d5e4e9');
  path(ctx,'M0 356 Q154 280 329 351 Q411 300 480 348 V480 H0Z','#bfd3a9');
  symbol(ctx,'sun',375,92,111*progress,colors.butter);
  for(let i=0;i<Math.min(count,81);i++){
    const day=days[i]??i+1;
    const x=34+((day*71)%414);
    const y=258+((day*39)%176);
    const growing=progress*count>i;
    symbol(ctx,growing?'flower':'snow',x,y,growing?20+(i%4)*5:20,[colors.rose,colors.butter,colors.white,colors.plum][i%4]);
  }
  const tint=seeds[seed]?.color??seeds[0].color;
  if(progress>.3){
    const p=(progress-.3)/.7;
    path(ctx,`M231 361 H247 L246 ${366-152*p} H232Z`,'#9e8964');
    oval(ctx,239,360-136*p,63*p,60*p,tint);
    oval(ctx,207,365-108*p,37*p,41*p,tint);
    oval(ctx,275,360-119*p,40*p,39*p,tint);
    for(const [x,y] of [[121,169],[347,159]])positioned(ctx,x+progress*21,y-progress*14,.8,()=>{
      oval(ctx,-7,0,7,11,colors.rose);oval(ctx,7,0,7,11,colors.butter);path(ctx,'M0 9 V-9',null,ink,2);
    },-15);
  }
}
