export const JUMP_TARGET=10;
export const jumpWidth=390;
export const jumpTuning={
  duration:.84,height:110,windup:.054,spawnDelay:.19,
  initialSpeed:136,maxSpeed:247,increment:3.8,
  stableOverlap:.7,dangerOverlap:.4,fallDuration:.91,celebrationDuration:2.25
};
const foot=16;
const colors=['coral','blue','yellow','mint','lilac'];
const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
function contact(a,b){
  const left=Math.max(a.x-a.w/2,b.x-b.w/2),right=Math.min(a.x+a.w/2,b.x+b.w/2);
  return {left,right,width:Math.max(0,right-left)};
}
function spawn(game){
  const id=++game.sequence;
  const variation=[.92,.77,1,.89,.81,.94][(id-1)%6];
  const w=128*variation,h=[55,49,59,50,46][(id-1)%5];
  const direction=id%2?1:-1;
  game.active={id,x:direction===1?-w/2:jumpWidth+w/2,y:game.top.y-h,w,h,color:colors[(id-1)%colors.length],direction,
    speed:Math.min(jumpTuning.maxSpeed,jumpTuning.initialSpeed+jumpTuning.increment*game.score)};
  return 'slide';
}
export function newJump(height){
  const base={x:195,w:126,h:68,y:Math.min(height*.675,565),color:'yellow',id:0};
  return {state:'standing',time:0,score:0,sequence:0,top:base,stack:[base],playerX:195,feet:base.y,
    spawnAt:.20,active:null,lastLand:-5,camera:0,height,wobble:0,celebrateAt:-5,fallen:null};
}
export function startJump(game){
  if(game.state!=='standing')return false;
  game.state='jumping';
  game.jumpAt=game.time;
  game.jumpGround=game.top.y;
  return true;
}
function lose(game,direction,withBlock){
  if(withBlock&&game.active){
    game.fallen=game.active;
    game.active=null;
  }
  game.state='unstable';
  game.direction=direction||1;
  game.wobble=game.direction;
  game.unsafe=true;
  game.wobbleUntil=game.time+.59;
  return 'warning';
}
function land(game){
  const block=game.active;
  const below=game.top;
  const overlap=contact(block,below);
  const footing=contact({x:game.playerX,w:foot*2},block);
  if(!footing.width)return null;
  const ratio=overlap.width/Math.min(block.w,below.w);
  const center=(block.x*1.22+game.playerX*1.8)/3.02;
  const supported=center>=overlap.left+2&&center<=overlap.right-2;
  const fullFoot=footing.width>=foot*1.03;
  game.feet=block.y;
  if(!supported||ratio<jumpTuning.dangerOverlap||!fullFoot){
    return lose(game,Math.sign((supported?game.playerX:center)-below.x)||block.direction,true);
  }
  // Check the load near the top of the tower against each recent seam.
  // The wider lower tower is treated as anchored once it is out of view.
  let mass=3.02,sum=center*mass,minMargin=Infinity;
  const stack=game.stack;
  let above=block;
  for(let j=stack.length-1;j>=Math.max(0,stack.length-6);j--){
    const base=stack[j],seam=contact(above,base),com=sum/mass;
    minMargin=Math.min(minMargin,com-seam.left,seam.right-com);
    mass+=1;sum+=base.x;above=base;
  }
  if(minMargin<0)return lose(game,Math.sign(center-below.x)||block.direction,true);
  const perfect=ratio>=.84&&Math.abs(block.x-game.playerX)<14&&minMargin>=14;
  game.active=null;
  game.top=block;
  game.stack.push(block);
  if(game.stack.length>21)game.stack.shift();
  game.playerX=clip(game.playerX,block.x-block.w/2+foot,block.x+block.w/2-foot);
  game.score++;
  game.lastLand=game.time;
  game.spawnAt=game.time+jumpTuning.spawnDelay;
  game.state='standing';
  const events=[perfect?'perfect':'land'];
  if(ratio<jumpTuning.stableOverlap||minMargin<9){
    game.state='unstable';game.unsafe=false;game.wobble=Math.sign(block.x-below.x)||1;
    game.wobbleUntil=game.time+.48;events.push('warning');
  }
  if(game.score===JUMP_TARGET){game.celebrateAt=game.time;events.push('weekend');}
  return events;
}
export function stepJump(game,dt){
  const events=[];
  game.time+=dt;
  const target=Math.max(0,game.height*.46-game.top.y);
  game.camera+=(target-game.camera)*(1-Math.exp(-dt*7));
  if(game.state==='unstable'){
    if(game.time>=game.wobbleUntil){
      if(game.unsafe){game.state='falling';game.fallAt=game.time;game.fallFeet=game.feet;events.push('fall');}
      else {game.state='standing';game.wobble=0;}
    }
    return events;
  }
  if(game.state==='falling'){
    if(game.time-game.fallAt>=jumpTuning.fallDuration){game.state='over';events.push('over');}
    return events;
  }
  if(game.state==='over')return events;
  if(!game.active&&game.time>=game.spawnAt)events.push(spawn(game));
  const active=game.active;
  if(active)active.x+=active.speed*active.direction*dt;
  let falling=false;
  const oldFeet=game.feet;
  if(game.state==='jumping'){
    const u=clip((game.time-game.jumpAt-jumpTuning.windup)/jumpTuning.duration,0,1);
    game.feet=game.jumpGround-4*jumpTuning.height*u*(1-u);
    falling=u>.5;
    if(falling&&active&&oldFeet<=active.y&&game.feet>=active.y){
      const result=land(game);
      if(result){events.push(...[result].flat());return events;}
    }
    if(u>=1){game.feet=game.top.y;game.state='standing';events.push('safe');}
  }
  if(active&&game.feet>active.y+3&&game.feet-43<active.y+active.h&&Math.abs(active.x-game.playerX)<active.w/2+foot-3){
    events.push(lose(game,active.direction,true));
  }
  return events;
}
