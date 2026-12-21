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

// Points are measured on the trimmed sprites, from their top-left corners.
const anchors={
 kettle:{spout:[.035,.215]},
 pot:{spout:[.040,.305],mouth:[.499,.308,.184,.052],water:[.501,.345,.937]},
 cup:{mouth:[.401,.160,.338,.116]},
};
export function vesselGeometry(img,kind,x,y,size,angle=0){
 const scale=size/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale;
 const point=(u,v)=>spinPoint(x,y,(u-.5)*w,(v-.5)*h,angle);
 const shape=anchors[kind];
 const mouth=shape.mouth?{
  center:point(shape.mouth[0],shape.mouth[1]),rx:shape.mouth[2]*w,ry:shape.mouth[3]*h,
 }:undefined;
 return {x,y,w,h,angle,point,mouth,spout:shape.spout?point(...shape.spout):undefined};
}
function potWall(c,g){
 const p=(u,v)=>[(u-.5)*g.w,(v-.5)*g.h];
 c.beginPath();c.moveTo(...p(.330,.305));
 c.bezierCurveTo(...p(.260,.360),...p(.200,.467),...p(.200,.628));
 c.bezierCurveTo(...p(.197,.787),...p(.250,.926),...p(.385,.944));
 c.bezierCurveTo(...p(.470,.964),...p(.602,.954),...p(.664,.932));
 c.bezierCurveTo(...p(.754,.896),...p(.799,.772),...p(.803,.630));
 c.bezierCurveTo(...p(.807,.470),...p(.748,.374),...p(.677,.306));c.closePath();
}
function potSurface(g,level){
 const limited=clampTea(level);
 const [,top,bottom]=anchors.pot.water;
 // Use one world-space height even as the painted glass rotates.
 const floor=g.point(.50,bottom)[1],fill=g.point(.50,top)[1];
 return floor-(floor-fill)*limited;
}
function cupSurface(g,water){
 const {center,rx,ry}=g.mouth;
 return {x:center[0],y:center[1]+ry*(.02+(1-water)*.77),rx:rx*(.94-(1-water)*.27),ry:ry*(.82-(1-water)*.44)};
}

export function kettleArt(c,assets,x,y,size,t,heating=0,angle=0){
 const geometry=vesselGeometry(assets.kettle,'kettle',x,y,size,angle);
 const {w,h}=geometry;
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
 return geometry.spout;
}
function spinPoint(x,y,dx,dy,a){
 return [x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a)];
}

export function potArt(c,assets,x,y,size,state,angle=0){
 const {time:t,tea,water,leaves,infusion,ripple,open,impact}=state;
 const g=vesselGeometry(assets.pot,'pot',x,y,size,angle),{w,h}=g;
 const surface=potSurface(g,water);
 c.save();c.translate(x,y);c.rotate(angle);
 if(open){
  // Keep the spout and the body, and lift only the painted lid.
  const img=assets.pot,cut=.308*img.height;
  c.drawImage(img,0,cut,img.width,img.height-cut,-w/2,-h/2+h*.308,w,h*.692);
  const a=.29*img.width,b=.44*img.width;
  c.drawImage(img,0,0,a,cut,-w*.5,-h*.5,w*.29,h*.308);
  c.drawImage(img,a,0,b,cut,w*.22,-h*.44,w*.44,h*.308);
 }else image(c,assets.pot,0,0,size,size);
 c.save();potWall(c,g);c.clip();
 c.rotate(-angle);
 const localY=surface-y;
 if(water>.005){
  c.beginPath();c.moveTo(-w,localY);
  for(let xx=-w;xx<=w+5;xx+=5)c.lineTo(xx,localY+Math.sin(xx*.075+t*3)*((ripple??0)*1.65+.75));
  c.lineTo(w,h+w);c.lineTo(-w,h+w);c.closePath();
  c.save();c.clip();
  const liquid=c.createLinearGradient(0,localY,0,localY+h*.67);
  liquid.addColorStop(0,'#f6f5db80');liquid.addColorStop(1,'#e6efdf86');c.fillStyle=liquid;
  c.fillRect(-w,localY-4,2*w,h+w);
  if(infusion>0){
   const dye=c.createRadialGradient(0,localY+h*.44,0,0,localY+h*.44,Math.max(2,w*(.17+infusion*.79)));
   dye.addColorStop(0,tea.color+'ee');dye.addColorStop(.68,tea.color+'ba');dye.addColorStop(1,tea.color+'00');
   c.fillStyle=dye;c.fillRect(-w,localY-4,2*w,h+w);
  }
  for(let i=0;i<6;i++){
   const p=(t*.20+i*.17)%1;
   oval(c,-w*.21+(i*31)%(w*.42),localY+3+(1-p)*Math.max(4,h*.43-localY),1.2+p,1.2+p,'#fff9e599');
  }
  c.restore();
  if(ripple>0){
   c.beginPath();c.ellipse((impact??x)-x,localY+2,4+(1-ripple)*w*.18,2+(1-ripple)*4,0,0,tau);
   stroke(c,`rgba(255,252,228,${ripple*.88})`,2);
  }
 }
 if(leaves)for(let i=0;i<23;i++){
  const f=((i*47)%101)/101;
  const px=(f-.5)*w*.49+Math.sin(t*(.67+i%4*.2)+i)*water*(3+infusion*11);
  const floor=g.point(.50,.907)[1]-y;
  const float=tea.kind==='osmanthus'?.89+i%3*.038:tea.kind==='rose'?.42+i%4*.12:.15+i%6*.12;
  const py=floor-i%4*3-Math.max(0,floor-localY)*clampTea(float+Math.sin(t*.7+i)*infusion*.10);
  teaParticle(c,tea,i,px,py,Math.max(1.8,w*(tea.kind==='osmanthus'?.019:.027)),infusion,t*.42+i*.84);
 }
 c.restore();
 if(open){
  oval(c,0,-h*.192,g.mouth.rx+2,g.mouth.ry+1,'#ebf0dc');
  oval(c,0,-h*.193,g.mouth.rx-3,g.mouth.ry-2,'#91aaa2');
  c.beginPath();c.ellipse(0,-h*.192,g.mouth.rx,g.mouth.ry,0,0,Math.PI);
  stroke(c,'#faffecdd',2);
 }
 c.beginPath();c.moveTo(-w*.20,-h*.21);c.bezierCurveTo(-w*.245,-h*.10,-w*.23,h*.04,-w*.19,h*.12);
 stroke(c,'#fffdf2a0',Math.max(2,Math.min(4,w*.02)));
 if(water>.2&&!angle)steam(c,w*.04,-h*.40,t,.60);
 c.restore();
 return g;
}

export function cupArt(c,assets,x,y,size,t,water,tea,ripple=0,impact){
 const g=vesselGeometry(assets.cup,'cup',x,y,size),{w,h,mouth}=g;
 shadow(c,x,y+h*.46,w*.36);
 image(c,assets.cup,x,y,size,size);
 if(water>.01){
  const surf=cupSurface(g,water);
  c.save();c.beginPath();c.ellipse(...mouth.center,mouth.rx,mouth.ry,0,0,tau);c.clip();
  oval(c,surf.x,surf.y,surf.rx,surf.ry,tea.color);
  if(ripple>0){
   c.beginPath();c.ellipse(impact??surf.x,surf.y,4+(1-ripple)*w*.22,2+(1-ripple)*5,0,0,tau);
   stroke(c,`rgba(255,245,214,${ripple*.85})`,2);
  }
  c.restore();
  steam(c,mouth.center[0],y-h*.40,t,.55);
 }
 return g;
}

export function pourImpact(source,target){
 const {center:[x],rx}=target.geometry.mouth;
 return Math.max(x-rx*.56,Math.min(x+rx*.56,source[0]));
}
export function streamInto(c,source,target,water,t,rate,color){
 const {geometry:g,kind}=target;
 const [mx,my]=g.mouth.center;
 const impact=pourImpact(source,target);
 const y=kind==='cup'?cupSurface(g,water).y:potSurface(g,water);
 streamArt(c,source,[impact,my],t,rate,color);
 // The submerged section is clipped separately so neither rim nor glass wall is painted over.
 c.save();
 if(kind==='cup'){
  c.beginPath();c.ellipse(mx,my,g.mouth.rx-2,g.mouth.ry-1,0,0,tau);c.clip();
 }else{
  c.translate(g.x,g.y);potWall(c,g);c.clip();c.translate(-g.x,-g.y);
 }
 c.beginPath();c.moveTo(impact,my);c.lineTo(impact,Math.max(my,y));
 stroke(c,color,2+rate*7);c.restore();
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
