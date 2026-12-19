export const DESCENT_TARGET=30;
export const WIDTH=390;
const BASE_DESCENT_SPEED=96;
export const DESCENT_ACCELERATION_SECONDS=30;
const MAX_DESCENT_MULTIPLIER=3;
const obstacles=['bird','spike','island','crate','barrier','cone','robot'];
const lanes=[75,195,315];
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

export function createDescent(height,random=Math.random){
  return {height,random,x:195,target:195,time:0,scroll:0,hp:100,score:0,coins:0,
    shield:0,invulnerable:0,nextRow:1,safeLane:1,row:0,items:[],over:false,tilt:0};
}
export const actorY=m=>m.height*.515;
export function descentSpeed(m){
  const progress=clamp(m.time/DESCENT_ACCELERATION_SECONDS,0,1);
  const eased=progress*progress*(3-2*progress);
  return BASE_DESCENT_SPEED*(1+(MAX_DESCENT_MULTIPLIER-1)*eased);
}

function addRow(m){
  const previous=m.safeLane;
  const safe=clamp(previous+Math.floor(m.random()*3)-1,0,2);
  const open=new Set([safe,previous]);
  const available=[0,1,2].filter(lane=>!open.has(lane));
  const stage=m.time<20?0:m.time<60?1:2;
  const y=m.height+62;
  const add=(type,lane)=>{
    m.items.push({type,x:lanes[lane],y,age:0,phase:m.random()*Math.PI*2});
  };
  const first=available.splice(Math.floor(m.random()*available.length),1)[0];
  add(obstacles[(m.row+Math.floor(m.random()*(stage+2)))%obstacles.length],first);
  if(stage&&available.length&&m.random()<.7)add(obstacles[(m.row+3)%obstacles.length],available[0]);
  if(m.row%2===1){
    const rewards=['star','heal','shield','star','heal','star'];
    add(rewards[Math.floor(m.row/2)%rewards.length],safe);
  }
  m.safeLane=safe;
  m.row++;
}

const shapes={bird:[28,19],spike:[23,24],island:[36,21],crate:[22,24],barrier:[29,15],cone:[19,22],robot:[26,19],star:[22,22],heal:[26,25],shield:[27,27]};
export function itemX(item){
  return item.x+(item.type==='bird'||item.type==='robot'?Math.sin(item.age*2.3+item.phase)*13:0);
}
function overlaps(x,y,rx,ry,ox,oy,orx,ory){
  return ((x-ox)/(rx+orx))**2+((y-oy)/(ry+ory))**2<1;
}
export function stepDescent(m,dt,keys=0){
  if(m.over)return [];
  const events=[];
  const speed=descentSpeed(m);
  m.time+=dt;
  m.scroll+=dt*speed;
  const previousShield=m.shield;
  m.shield=m.shield<=dt+1e-9?0:m.shield-dt;
  if(previousShield>0&&m.shield===0)events.push('expire');
  m.invulnerable=Math.max(0,m.invulnerable-dt);
  m.target=clamp(m.target+keys*300*dt,67,323);
  const dx=clamp((m.target-m.x)*dt*18,-400*dt,400*dt);
  m.x+=dx;
  m.tilt+=(clamp(dx/Math.max(dt,.001)/36,-10,10)-m.tilt)*Math.min(1,dt*9);
  if(m.time>=m.nextRow){
    addRow(m);
    m.nextRow=m.time+Math.max(1.48,2.66-m.time*.010);
  }
  const y=actorY(m);
  for(const item of m.items){
    if(m.over)break;
    item.y-=dt*speed;
    item.age+=dt;
    if(item.deflected)continue;
    const x=itemX(item);
    const [rx,ry]=shapes[item.type];
    const reward=item.type==='star'||item.type==='heal'||item.type==='shield';
    if(!reward&&!item.warned&&item.y<y+170){item.warned=true;if(Math.abs(m.x-x)<60)events.push('near');}
    const touching=overlaps(m.x,y+43,21,28,x,item.y,rx,ry)
      || !reward&&overlaps(m.x,y-53,67,23,x,item.y,rx,ry);
    if(!touching)continue;
    item.used=true;
    if(item.type==='star'){m.coins+=5;events.push('star');}
    else if(item.type==='heal'){m.hp=Math.min(100,m.hp+20);events.push('heal');}
    else if(item.type==='shield'){m.shield=10;events.push('shield');}
    else if(m.shield>0){item.used=false;item.deflected=true;item.x+=x<m.x?-16:16;events.push('block');}
    else if(m.invulnerable===0){
      m.hp-=20;m.invulnerable=1.3;
      events.push('hit');
      if(m.hp===20)events.push('low');
      if(m.hp===0){m.over=true;events.push('over');}
    }else{item.used=false;item.deflected=true;}
  }
  m.items=m.items.filter(item=>!item.used&&item.y>-90);
  m.score=Math.floor(m.time)+m.coins;
  return events;
}
