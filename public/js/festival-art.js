import {oval,path,rect,symbol} from './art.js';

const red='#e96662', rim='#bf7857', flour='#fff1d5';
const outline=(c,d,fill,stroke=rim,w=3)=>path(c,d,fill,stroke,w);
const at=(c,x,y,k,draw,a=0)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);draw();c.restore();};
const face=(c,x,y)=>{oval(c,x-13,y+3,7,4,'#f2ad96');oval(c,x+13,y+3,7,4,'#f2ad96');oval(c,x-7,y,2.3,3,'#88533e');oval(c,x+7,y,2.3,3,'#88533e');path(c,`M${x-3} ${y+5}q3 5 6 0`,null,'#88533e',1.8);};

export function dumplingArt(c,x,y,k=1,smile=true){
  at(c,x,y,k,()=>{
    outline(c,'M-45 13Q-53 1-41-6Q-42-16-30-17Q-29-28-16-26Q-8-36 1-29Q13-36 20-25Q33-28 35-16Q50-16 48-4Q59 11 44 18Q12 29-31 22Z','#ffe6b7');
    path(c,'M-38 13Q-29-18 0-19Q28-20 43 13Q12 23-29 17Z','#fff3d8');
    path(c,'M-30-17l4 7m10-16l2 9m14-12v9m17-5l-2 8m17-1l-4 9',null,'#eab37b',2.8);
    if(smile)face(c,0,4);
  });
}
export function appleArt(c,x,y,k=1,{peel=0,bites=0,core=false,angle=0}={}){
  at(c,x,y,k,()=>{
    const shape='M0-36C-34-56-63-33-61 1C-60 30-42 55-23 56Q-8 57 0 51Q15 61 31 52C51 39 67 15 59-12C52-40 26-45 0-36Z';
    outline(c,'M-3-32Q0-49-6-63Q0-70 7-64Q9-47 4-34Z','#8d533b','#8d533b',1);
    path(c,'M5-45Q20-71 47-58Q42-37 9-40Z','#73a77f');
    path(c,'M9-43Q25-51 42-56',null,'#527d5b',2);
    if(core){
      outline(c,'M-34-35Q0-48 34-35Q8-12 20 24L36 41Q14 54 0 43Q-17 53-36 40Q-12 15-20-10Z','#ffe4ac','#edaf76');
      path(c,'M-34-35Q0-48 34-35L26-29Q0-35-28-25ZM-36 40Q-11 30 0 40Q16 30 36 41Q15 54 0 43Q-18 53-36 40Z',red);
      oval(c,1,4,3,6,'#a66f53');
      return;
    }
    c.save();
    if(bites){
      const mask=new Path2D('M-100-100H100V100H-100Z');
      [[58,-18,21],[51,16,23],[32,49,20],[-58,16,21],[-48,-12,22],[-40,49,19]].slice(0,bites).forEach(([bx,by,r])=>{mask.moveTo(bx+r,by);mask.arc(bx,by,r,0,Math.PI*2);});
      c.clip(mask,'evenodd');
    }
    outline(c,shape,'#ffdda1','#eaaa69',2);
    c.save();c.clip(new Path2D(shape));
    for(let band=0;band<7;band++){
      if(peel>band)continue;
      const py=-50+band*16;
      path(c,`M-70 ${py}Q0 ${py+14} 70 ${py-9}L70 ${py+9}Q0 ${py+29} -70 ${py+18}Z`,band%2?'#ed665a':'#f17264');
    }
    oval(c,-32,-13,8,15,peel>3?'#ffedc5':'#ff9c88');
    c.restore();c.restore();
  },angle);
}
export function woodenFish(c,x,y,k=1,press=1){
  at(c,x,y,k,()=>{
    c.scale(1,press);
    oval(c,0,82,116,20,'#dbd4f6');oval(c,0,80,84,11,'#cec3ef');
    outline(c,'M-101 31C-96-15-47-67 1-69C57-72 89-38 101 12C118 22 117 59 88 76C54 99-46 99-82 76Q-106 58-101 31Z','#dd8c55','#c78250',2);
    path(c,'M-101 31C-96-15-47-67 1-69C57-72 89-38 101 12Q87 8 77 18Q111 30 101 52C55 83-52 84-92 52Z','#f4b571');
    path(c,'M-45 31Q17-15 77 7Q94 12 101 16',null,'#914b36',12);
    path(c,'M-72 2Q-43-44-12-42Q0-40-16-26Q-32-4-62 8Q-76 12-72 2Z','#ffd8a3');
    path(c,'M-79 51Q-51 65-28 64',null,'#efab65',3);
  });
}
export function mallet(c,x,y,k,angle){
  at(c,x,y,k,()=>{
    outline(c,'M5-7h99q18 0 18 12q0 13-18 13H4Z','#bc744d','#ae6645',2);
    path(c,'M12-5h96q12 0 13 7H5Z','#dc955e');
    oval(c,-3,5,32,32,'#efc694');
    outline(c,'M-33 1Q-30-26-6-29Q22-32 26-5Q28 21 0 27Q-28 29-33 1Z','#ffebc1','#edc795',2);
    path(c,'M-21-10q10-14 25-10',null,'#fff6de',5);
  },angle);
}
export function kitchenBoard(c){
  c.fillStyle='#fff1e5';c.fillRect(0,0,360,420);
  path(c,'M0 195Q180 178 360 190V420H0Z','#ffd6cf');
  c.save();c.globalAlpha=.24;
  c.fillStyle='#e6958d';for(let i=0;i<12;i++)c.fillRect(i*33,192,14,230);
  c.fillStyle='#fff3e9';for(let i=0;i<8;i++)c.fillRect(0,196+i*33,360,15);
  c.restore();
  outline(c,'M56 87Q182 70 303 87Q323 92 330 121L353 357Q355 383 326 390H35Q7 385 11 354L38 118Q43 96 56 87Z','#eda36e','#d28b5b',3);
  outline(c,'M58 78Q183 65 301 80Q320 84 325 111L348 348Q351 372 325 379H33Q8 374 12 351L41 113Q44 87 58 78Z','#f7bd86','#e9a672',3);
  for(let i=0;i<7;i++)path(c,`M${35+i%2*27} ${110+i*35}Q155 ${92+i*38} ${308-i%2*20} ${111+i*34}`,null,'#efb075',2);
  rect(c,301,145,19,55,9,'#d18b5d');rect(c,305,151,11,40,6,'#f7c4a2');
  for(let i=0;i<30;i++){const x=43+(i*47)%272,y=109+(i*29)%243;oval(c,x,y,1+(i%5),1+(i%4),'#ffe1b3');}
}
export function bowl(c,x,y,k,filled=0,angle=0){
  at(c,x,y,k,()=>{
    oval(c,0,82,104,17,'#d7836950');
    outline(c,'M-108-5Q-103 81-16 89Q77 99 106 3Z','#f29693','#cf716e',4);
    oval(c,0,0,109,61,'#ffe9da');oval(c,0,-1,99,52,'#f9b0ab');
    if(filled){
      c.save();c.translate(0,-2);c.scale(1,.45);c.rotate(angle);
      oval(c,0,0,92,99,'#efa789');
      for(let i=0;i<filled*19;i++){
        const t=i*2.4,r=Math.sqrt((i+1)/77)*87;
        oval(c,Math.cos(t)*r,Math.sin(t)*r,5+i%6,6+i%4,['#e77f72','#fbb29a','#ffe3b6','#93a958'][i%4]);
      }
      c.restore();
    }
    face(c,0,68);
  });
}
export function rollingPin(c,x,y,k){
  at(c,x,y,k,()=>{
    outline(c,'M-110-10H110Q127-10 127 0T110 10H-110Q-127 10-127 0T-110-10Z','#cb8050');
    outline(c,'M-86-20Q-98-20-98-7v16q0 13 12 13H86q13 0 13-13V-7q0-13-13-13Z','#f3a75d');
    path(c,'M-74-12h109',null,'#ffca8c',5);
  });
}
export function pot(c,x,y,k,amount,boiling,t){
  at(c,x,y,k,()=>{
    rect(c,-115,64,230,42,15,'#a97167');
    oval(c,-111,3,31,24,'#e58c7c');oval(c,111,3,31,24,'#e58c7c');oval(c,-116,2,13,10,'#f9bb96');oval(c,116,2,13,10,'#f9bb96');
    outline(c,'M-106-22Q-105 53-73 72Q0 104 75 70Q105 51 106-22Z','#ed9486','#bf7767',4);
    oval(c,0,-17,107,48,'#fff1db');oval(c,0,-17,98,39,'#a9cfda');
    for(let i=0;i<amount;i++)dumplingArt(c,(i%3-1)*46,-30+Math.floor(i/3)*11+(boiling?Math.sin(i+t*3)*4:0),.33,false);
    if(boiling)for(let i=0;i<11;i++){let v=(t*20+i*17)%73;oval(c,(i*37)%166-83,-5-v*.3,3+i%4,2+i%4,'#e4f8fd');}
    if(boiling)for(let i=-1;i<=1;i++)path(c,`M${i*38-10} 101q-10-14 10-28q19 20 9 28Z`,'#ffb768','#e88659',2);
    path(c,'M-60 47q8-9 18-2l6 11q-15 6-23-9ZM60 47q-8-9-18-2l-6 11q15 6 23-9Z','#ffd096');face(c,0,53);
  });
}
export function basket(c,x,y,k){
  at(c,x,y,k,()=>{
    oval(c,0,42,69,12,'#dcad8462');
    outline(c,'M-70-12Q-66 37-43 42Q0 54 43 42Q66 37 70-12Z','#ecaa63','#d88e51');
    for(let i=-2;i<=2;i++)path(c,`M${i*22} 0q-2 24 4 40`,null,'#f7bd7d',3);
    path(c,'M-58 17q58 23 116 0M-48 33q48 18 96 0',null,'#d99853',2);
    oval(c,0,-12,73,15,'#ffca87');oval(c,0,-13,62,9,'#b87643');
    path(c,'M-62 1q62 21 124 0l-2 7q-62 21-120 0Z','#e9635c');
    outline(c,'M0 14Q-29-4-28 15Q-33 30-7 25L-15 37Q0 34 4 25Q20 39 23 34L14 24Q33 29 29 13Q28 1 0 14Z','#f37769','#de5c51',2);
    rect(c,-8,12,16,12,4,'#df5f55');
  });
}
export function peeler(c,x,y,k){
  at(c,x,y,k,()=>{
    outline(c,'M-25 2l-13-23h76L25 2l-15 8v13h-20V10Z','#d6dddd','#a4b4b4',3);
    path(c,'M-25-15h51',null,'#fefbfa',5);
    outline(c,'M-10 14h20q7 0 7 8v48q-1 16-17 16t-17-15V24q0-10 7-10Z','#79ad85','#5e9170',3);
    oval(c,0,70,6,6,'#588668');
  },-.58);
}
export function wasteBin(c,x,y,k,open){
  at(c,x,y,k,()=>{
    oval(c,0,65,65,13,'#b5c9ae');
    outline(c,'M-66-17h132l-12 73Q6 77-52 56Z','#78a589','#588872',3);
    oval(c,0,-18,64,17,'#567964');
    at(c,open?37:0,open?-64:-25,1,()=>{outline(c,'M-66 1Q-66-13 0-15Q65-13 66 1L64 8Q0 26-64 8Z','#8cba97','#6d9e80');rect(c,-15,-18,30,9,4,'#639276');},open?-.36:0);
    path(c,'M-12 21l10-13l11 15h-8l10 12l11-16h-7l9 14l-11 11H-2l4-6l-11-5l-7 10l-8-14l8-12Z','#f2f6df');
  });
}
export function snowGarden(c,{foreground=true}={}){
  c.fillStyle='#fff3e6';c.fillRect(0,0,360,420);
  path(c,'M0 120q20-23 43-8q23-14 45 6q6 8 0 10H0ZM285 67q16-23 35-12q24-16 40 7v13h-75Z','#fff9ee');
  path(c,'M0 365q70-29 170-5q110 27 190-2v62H0Z','#fafffc');
  path(c,'M0 397q58-20 126-8q120 19 234-11v42H0Z','#e5eee9');
  if(!foreground)return;
  for(const [x,y,k] of [[21,341,.75],[336,325,1]]){
    at(c,x,y,k,()=>{
      rect(c,-5,9,10,26,3,'#b58369');
      path(c,'M0-64Q-10-47-21-31l7 3q-12 19-23 28q21 14 37 1q17 13 37-2Q28-8 14-29l7-2Q10-46 0-64Z','#66957a');
      path(c,'M0-64q-10 17-21 33q9 6 21-5q13 10 21 5Q10-47 0-64ZM-14-28q-8 14-15 20q16 9 29-5q12 13 29 5q-8-6-15-20Q0-15-14-28Z','#f5faf2');
    });
  }
  symbol(c,'gift',319,391,45,'#e98572');symbol(c,'gift',32,393,35,'#df8a71');
}
