import {FROSTING,biteCount} from './cookie-bake-model.js';
export const BW=390,BH=760;
const tau=Math.PI*2;
export const ingredients=[[91,248],[301,248],[92,541],[300,541]];
export const doughOrigin=[195,406],doughRadius=94;
export const traySlots=[[104,396],[195,396],[286,396],[104,478],[195,478],[286,478]];
export const plateSlots=[[108,361],[195,361],[282,361],[108,446],[195,446],[282,446]];
export const storageSlots=[[92,564],[195,564],[298,564],[92,655],[195,655],[298,655]];
export function ellipse(c,x,y,rx,ry,fill){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=fill;c.fill();
}
export function box(c,x,y,w,h,r,color){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
export function sprite(c,img,x,y,w,h){
 const scale=Math.min(w/img.width,h/img.height),a=img.width*scale,b=img.height*scale;
 c.drawImage(img,x-a/2,y-b/2,a,b);
}
function line(c,color,width){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
export function traceCookie(c,path){
 c.moveTo(...path[0]);
 for(let i=1;i<path.length;i++)c.lineTo(...path[i]);
 c.closePath();
}
function mixColor(a,b,t){
 const value=i=>Math.round(a[i]+(b[i]-a[i])*t);
 return `rgb(${value(0)},${value(1)},${value(2)})`;
}
const spread=Array.from({length:6},(_,i)=>[Math.cos(i*2.4)*(i+1)/6,Math.sin(i*2.4)*(i+1)/6]);
export function drawTopping(c,mark,bake=0){
 const {kind,color,size,points}=mark,[x,y]=points[0];
 if(kind===2||kind>=6){
  const paint=kind===2?'#ce6676':kind===6?FROSTING[0]:FROSTING[color];
  c.beginPath();c.moveTo(x,y);
  points.forEach(p=>c.lineTo(...p));
  line(c,'#9c66473b',size*1.14);
  if(points.length===1)ellipse(c,x,y,size*.48,size*.48,paint);
  else line(c,paint,size);
  return;
 }
 if(kind===1){
  for(let i=0;i<6;i++){
   const [dx,dy]=spread[i],xx=x+dx*size*1.6,yy=y+dy*size*1.6;
   c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+size*.27,yy+size*.13*(i%2?-1:1));
   line(c,FROSTING[(color+i)%6],size*.18);
  }
 }else if(kind===3){
  ellipse(c,x,y,size*.68,size*.61,'#727ca6');ellipse(c,x-size*.20,y-size*.21,size*.21,size*.14,'#bcc6dd');
 }else if(kind===4){
  for(const [dx,dy] of spread.slice(0,4))ellipse(c,x+dx*size,y+dy*size,size*.27,size*.18,'#c18f58');
 }else if(kind===5){
  ellipse(c,x,y,size*.43,size*.43,FROSTING[color]);ellipse(c,x-size*.1,y-size*.14,size*.14,size*.10,'#fff9eb');
 }else{
  ellipse(c,x,y,size*(.54+bake*.07),size*.44,'#815342');
  ellipse(c,x-size*.10,y-size*.11,size*.25,size*.10,'#a8755f');
 }
}
export function cookieArt(c,cookie,x,y,r,bake=0){
 const size=r*cookie.scale*(1+bake*.075);
 c.save();c.translate(x,y);c.rotate(cookie.rotation);c.scale(size,size);
 c.beginPath();traceCookie(c,cookie.path);
 c.save();c.clip();
 // Intersect with the complement of each bite so overlapping bites stay removed.
 for(const [px,py,radius] of cookie.bites??[]){
  c.beginPath();c.rect(-4,-4,8,8);c.moveTo(px+radius,py);c.arc(px,py,radius,0,tau);c.clip('evenodd');
 }
 c.beginPath();traceCookie(c,cookie.path);
 const g=c.createLinearGradient(0,-1,0,1);
 g.addColorStop(0,mixColor([255,225,159],[247,197,117],bake));
 g.addColorStop(1,mixColor([235,188,112],[204,133,73],bake));
 c.fillStyle=g;c.fill();
 line(c,mixColor([223,173,106],[177,111,62],bake),.055+cookie.thickness*.038);
 for(const mark of cookie.decor)drawTopping(c,mark,bake);
 c.restore();c.restore();
}
export function dessertArt(c,plate,cookies,width,height,bites=true){
 c.fillStyle='#f8e5cd';c.fillRect(0,0,width,height);
 const size=Math.min(width,height),x=width/2,y=height*.55;
 sprite(c,plate,x,y,size*.92,size*.72);
 const spreadY=cookies.length>3?.12:.03;
 cookies.forEach((cookie,i)=>{
  const row=Math.floor(i/3),cols=Math.min(3,cookies.length-row*3);
  const column=i%3-(cols-1)/2;
  cookieArt(c,bites?cookie:{...cookie,bites:[]},x+column*size*.234,y+(row-(cookies.length>3?.5:0))*size*spreadY,size*.102,1);
 });
}
export function doughArt(c,path,scale,thickness,press){
 const cookie={path,scale,thickness,rotation:0,decor:[]};
 const low=Math.max(...path.map(p=>p[1]))*doughRadius*scale;
 const depth=3+thickness*11;
 c.save();c.globalAlpha=.73;
 ellipse(c,doughOrigin[0],doughOrigin[1]+low+depth*.6,103*scale,5+thickness*8,'#8c572c45');
 c.restore();
 const side=c.createLinearGradient(0,0,0,depth);
 side.addColorStop(0,'#dfac68');side.addColorStop(1,'#bc854d');
 c.save();c.translate(...doughOrigin);c.translate(0,depth);c.scale(doughRadius*scale,doughRadius*scale);
 c.beginPath();traceCookie(c,path);c.fillStyle=side;c.fill();c.restore();
 cookieArt(c,cookie,...doughOrigin,doughRadius);
 if(press){
  c.save();c.translate(...doughOrigin);c.scale(doughRadius*scale,doughRadius*scale);
  c.beginPath();traceCookie(c,path);c.clip();
  const g=c.createRadialGradient(press.x,press.y,0,press.x+.035,press.y+.02,.32);
  g.addColorStop(0,`rgba(162,110,65,${press.strength*.33})`);g.addColorStop(.72,`rgba(238,184,110,${press.strength*.19})`);g.addColorStop(1,'#fff3cc00');
  ellipse(c,press.x,press.y,.35,.30,g);c.restore();
 }
}
export function ingredientArt(c,i,x,y,scale=1,cracked=false){
 c.save();c.translate(x,y);c.scale(scale,scale);
 if(i===1){
  const shell=new Path2D('M0 -27C14 -27 23 -7 22 8C21 25 -19 27 -22 9C-24 -9 -14 -28 0 -27Z');
  c.fillStyle='#edc79e';c.fill(shell);
  ellipse(c,-7,-10,6,11,'#f9dec1');
  if(cracked){c.beginPath();c.moveTo(-16,0);c.lineTo(-6,-5);c.lineTo(0,3);c.lineTo(7,-2);c.lineTo(17,1);line(c,'#a67654',2);}
 }else if(i===2){
  box(c,-26,-14,52,30,8,'#eeb962');box(c,-26,-17,52,24,8,'#ffdb8e');box(c,-19,-12,19,4,2,'#fff0bc');
 }else{
  box(c,-24,-25,48,50,11,i===0?'#eac7a6':'#d4ddd0');
  ellipse(c,0,-19,22,9,i===0?'#fff0db':'#fcf4e7');
  box(c,-15,-1,30,16,6,i===0?'#fff5df':'#f3f5e9');
 }
 c.restore();
}
export function spoonArt(c,x,y,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);
 c.beginPath();c.moveTo(-41,0);c.lineTo(31,0);line(c,'#b7845e',8);
 ellipse(c,32,0,18,11,'#ce9e73');ellipse(c,33,-1,12,7,'#af7753');c.restore();
}
export function boardArt(c){
 box(c,30,295,330,230,25,'#b7845e');box(c,29,282,332,231,24,'#d3a77d');box(c,38,291,314,209,20,'#dbb48d');
 for(let i=0;i<4;i++){c.beginPath();c.moveTo(57,327+i*44);c.bezierCurveTo(111,316+i*44,246,336+i*44,333,322+i*44);line(c,'#c499755e',1.4);}
}
export function trayArt(c,x,y,w,h){
 box(c,x-w/2,y-h/2+5,w,h,20,'#819395');
 box(c,x-w/2,y-h/2,w,h,20,'#c4d0ce');
 box(c,x-w/2+8,y-h/2+8,w-16,h-16,15,'#ecdec7');
}
export function ovenArt(c,img,door,heat){
 sprite(c,img,195,290,345,292);
 // These measurements follow the window of the oven sprite.
 const left=71,top=257,w=245,h=126;
 if(door>0||heat>0){
  box(c,left,top,w,h,14,heat?'#9b6550':'#6a6860');
  if(heat){
   const g=c.createRadialGradient(195,290,12,195,324,137);g.addColorStop(0,'#ffc66b');g.addColorStop(1,'#8e5547');
   box(c,left+3,top+3,w-6,h-6,12,g);
  }
  if(door){
   c.save();c.translate(0,top+h);
   box(c,left,-3,w,8+door*39,10,'#adc4b8');
   box(c,left+10,door*8,w-20,door*27,7,'#cbdcd2');c.restore();
  }
 }
}
export function nextBite(cookie){
 const i=(cookie.bites??[]).length,n=biteCount(cookie);
 const x=-1.28+i/Math.max(1,n-1)*2.5;
 return [x,-.15+Math.sin(i*2)*.30,.63+i*.14];
}
