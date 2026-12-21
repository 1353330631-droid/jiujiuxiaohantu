import {clampTea} from './warm-tea-model.js';

export const W=390,H=760;
export const jars=[[92,280],[195,280],[298,280],[135,454],[255,454]];
export const scoopJar=[84,463],scoopHome=[283,510],potHome=[189,449];
export const kettleHome=[297,470],potTarget=[162,432],cupTarget=[158,481],cupHome=[195,453];
const tau=Math.PI*2;
function oval(c,x,y,w,h,color){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
}
function stroke(c,color,n){
 c.strokeStyle=color;c.lineWidth=n;c.lineCap='round';c.lineJoin='round';c.stroke();
}
export function image(c,img,x,y,w,h){
 const scale=Math.min(w/img.width,h/img.height),width=img.width*scale,height=img.height*scale;
 c.drawImage(img,x-width/2,y-height/2,width,height);
 return {width,height};
}
function shadow(c,x,y,w){oval(c,x,y,w,9,'#77482e22');}
export function jarArt(c,img,x,y,w,h,open=0){
 const s=Math.min(w/img.width,h/img.height),dw=img.width*s,dh=img.height*s,lid=Math.round(img.height*.21);
 const left=x-dw/2,top=y-dh/2;
 shadow(c,x,top+dh,dw*.45);
 if(open){
  oval(c,x,top+dh*.22,dw*.38,dh*.075,'#8d684f');
  c.drawImage(img,0,lid,img.width,img.height-lid,left,top+lid*s,dw,dh-lid*s);
  c.save();c.translate(x+open*16,top+lid*s*.5-open*24);c.rotate(open*.17);
  c.drawImage(img,0,0,img.width,lid,-dw/2,-lid*s/2,dw,lid*s);c.restore();
 }else image(c,img,x,y,w,h);
}

export function teaParticle(c,tea,index,x,y,size,open,turn){
 c.save();c.translate(x,y);c.rotate(turn);
 const blossom=tea.petal&&(tea.kind==='osmanthus'||index%3===0);
 if(blossom){
  const petals=tea.kind==='osmanthus'?4:tea.kind==='rose'?3:5;
  for(let p=0;p<petals;p++){
   const angle=p*tau/petals;
   c.save();c.rotate(angle);
   oval(c,0,-size*(.14+open*.36),size*(.2+open*.23),size*(.34+open*.19),tea.petal);
   c.beginPath();c.moveTo(-size*.17,-size*.39);c.quadraticCurveTo(0,-size*.55,size*.17,-size*.41);
   stroke(c,tea.kind==='rose'?'#b45b734f':'#b4824266',.65);c.restore();
  }
  oval(c,0,0,size*.16,size*.13,tea.kind==='rose'?'#af5e71':'#dba454');
 }else{
  const length=size*(.54+open*1.16),height=size*(.18+open*.20);
  c.beginPath();c.moveTo(-length*.62,height*.22);c.quadraticCurveTo(-length*.22,-height*1.5,length*.65,-height*.33);
  c.quadraticCurveTo(length*.12,height*1.58,-length*.62,height*.22);c.fillStyle=tea.leaf;c.fill();
  c.beginPath();c.moveTo(-length*.48,height*.15);c.quadraticCurveTo(0,-height*.2,length*.45,-height*.23);
  stroke(c,'#fff5ce80',.7);
 }
 c.restore();
}

function steam(c,x,y,t,power){
 for(let i=0;i<4;i++){
  const phase=(t*.32+i*.24)%1,xx=x-27+i*18+Math.sin(t*1.5+i)*5,yy=y-phase*43;
  c.beginPath();c.moveTo(xx,yy+16);c.bezierCurveTo(xx-15,yy+3,xx+14,yy-6,xx+4,yy-22);
  stroke(c,`rgba(255,255,250,${Math.sin(phase*Math.PI)*power*.64})`,6-i*.55);
 }
}

export function kettleArt(c,assets,x,y,size,t,heating=0,angle=0){
 const scale=Math.min(size/assets.kettle.width,size/assets.kettle.height);
 const w=assets.kettle.width*scale,h=assets.kettle.height*scale;
 c.save();c.translate(x,y);c.rotate(angle);
 image(c,assets.kettle,0,0,size,size);
 if(heating){
  oval(c,w*.13,h*.31,5.6,3.2,'#ffb64d');
  c.save();c.beginPath();c.roundRect(-w*.19,-h*.10,w*.32,h*.32,8);c.clip();
  c.fillStyle='#fff7dd4d';c.fillRect(-w*.18,-h*.10,w*.30,h*.32);
  for(let i=0;i<Math.ceil(heating*13);i++){
   const phase=(t*(.7+i%3*.13)+i*.34)%1,xx=-w*.16+(i*17)%(w*.29);
   oval(c,xx,h*.19-phase*h*.30,1+phase*1.5,1+phase*1.5,'#fffdf2ca');
  }
  c.beginPath();c.moveTo(-w*.18,-h*.03);c.quadraticCurveTo(0,-h*.03+Math.sin(t*9)*3,w*.13,-h*.03);
  stroke(c,'#fff9e7a0',2);c.restore();
  steam(c,-w*.41,-h*.24,t,heating);
 }
 c.restore();
 return spinPoint(x,y,-w*.46,-h*.20,angle);
}
function spinPoint(x,y,dx,dy,a){
 return [x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a)];
}

export function potArt(c,assets,x,y,size,state,angle=0){
 const {time:t,tea,water,leaves,infusion,ripple}=state;
 const sc=Math.min(size/assets.pot.width,size/assets.pot.height),w=assets.pot.width*sc,h=assets.pot.height*sc;
 c.save();c.translate(x,y);c.rotate(angle);
 image(c,assets.pot,0,0,size,size);
 c.save();
 const l=-w*.25,r=w*.29,top=-h*.245,bottom=h*.38,surface=bottom-water*(bottom-top);
 c.beginPath();c.moveTo(l,top);c.quadraticCurveTo(-w*.38,h*.32,-w*.14,bottom);
 c.quadraticCurveTo(w*.06,bottom+.08*h,w*.21,bottom);c.quadraticCurveTo(w*.34,h*.25,r,top);c.closePath();c.clip();
 if(water>.005){
  c.beginPath();c.moveTo(l-20,surface);
  for(let xx=l-20;xx<r+21;xx+=5)c.lineTo(xx,surface+Math.sin(xx*.075+t*3)*((ripple??0)*2.6+1.3));
  c.lineTo(r+24,bottom+12);c.lineTo(l-24,bottom+12);c.closePath();
  const liquid=c.createLinearGradient(0,surface,0,bottom);
  liquid.addColorStop(0,'#f6f5db80');liquid.addColorStop(1,'#e6efdf76');c.fillStyle=liquid;c.fill();c.save();c.clip();
  if(infusion>0){
   const dye=c.createRadialGradient(w*.025,bottom-12,0,w*.025,bottom-12,Math.max(2,w*(.12+infusion*.86)));
   dye.addColorStop(0,tea.color+'ee');dye.addColorStop(.68,tea.color+'ba');dye.addColorStop(1,tea.color+'00');
   c.fillStyle=dye;c.fillRect(l-24,surface-6,r-l+48,bottom-surface+20);
  }
  for(let i=0;i<6;i++){
   const phase=(t*.20+i*.17)%1;
   oval(c,l+13+(i*31)%(r-l-20)+Math.sin(t+i)*4,bottom-phase*(bottom-surface),1.1+phase,1.1+phase,'#fff9e599');
  }
  if(ripple>0){
   c.beginPath();c.ellipse(w*.025,surface+2,4+(1-ripple)*w*.17,2+(1-ripple)*5,0,0,tau);
   stroke(c,`rgba(255,252,228,${ripple*.88})`,2);
  }
  c.restore();
 }
 if(leaves)for(let i=0;i<23;i++){
  const f=((i*47)%101)/101,px=l+14+f*(r-l-24)+Math.sin(t*(.67+i%4*.2)+i)*water*(3+infusion*12);
  const float=tea.kind==='osmanthus'?.89+i%3*.038:tea.kind==='rose'?.42+i%4*.12:.15+i%6*.12;
  const py=bottom-5-i%4*3-(bottom-surface)*clampTea(float+Math.sin(t*.7+i)*infusion*.10);
  teaParticle(c,tea,i,px,py,Math.max(1.8,w*(tea.kind==='osmanthus'?.019:.027)),infusion,t*.42+i*.84);
 }
 c.restore();
 c.beginPath();c.moveTo(-w*.20,-h*.21);c.bezierCurveTo(-w*.245,-h*.10,-w*.23,h*.04,-w*.19,h*.12);
 stroke(c,'#fffdf2a0',Math.max(2,Math.min(4,w*.02)));
 if(water>.2&&!angle)steam(c,w*.04,-h*.40,t,.60);
 c.restore();
 return spinPoint(x,y,-w*.46,-h*.17,angle);
}

export function cupArt(c,assets,x,y,size,t,water,tea,ripple=0){
 const s=Math.min(size/assets.cup.width,size/assets.cup.height),w=assets.cup.width*s,h=assets.cup.height*s;
 shadow(c,x,y+h*.46,w*.36);
 image(c,assets.cup,x,y,size,size);
 if(water>.01){
  const yy=y-h*.275+(1-water)*h*.105;
  oval(c,x-w*.065,yy,w*(.27+.065*water),h*(.063+.041*water),tea.color);
  if(ripple>0){
   c.beginPath();c.ellipse(x-w*.065,yy,4+(1-ripple)*w*.22,2+(1-ripple)*6,0,0,tau);
   stroke(c,`rgba(255,245,214,${ripple*.85})`,2);
  }
  steam(c,x-w*.066,y-h*.40,t,.55);
 }
}
export function streamArt(c,[sx,sy],[ex,ey],t,rate,color){
 const sway=Math.sin(t*15)*1.4;
 c.beginPath();c.moveTo(sx,sy);c.bezierCurveTo(sx-10,sy+25,ex+sway,ey-38,ex,ey);
 stroke(c,color,2.6+rate*10);
 c.beginPath();c.moveTo(sx+1,sy);c.bezierCurveTo(sx-6,sy+25,ex+2,ey-38,ex+1,ey);
 stroke(c,'#fffdf1a0',1.1+rate*2);
}

export function sparkle(c,x,y,size,color){
 c.beginPath();c.moveTo(x,y-size);c.quadraticCurveTo(x+size*.2,y-size*.2,x+size,y);
 c.quadraticCurveTo(x+size*.2,y+size*.2,x,y+size);c.quadraticCurveTo(x-size*.2,y+size*.2,x-size,y);
 c.quadraticCurveTo(x-size*.2,y-size*.2,x,y-size);c.fillStyle=color;c.fill();
}
