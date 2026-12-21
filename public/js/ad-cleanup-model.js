export const AD_COUNT=12;
export const RESIDUE_COUNT=4;

export function cleanupClock(now=()=>performance.now()){
  let accumulated=0,startedAt=null;
  const elapsed=()=>accumulated+(startedAt===null?0:now()-startedAt);
  return {
    elapsed,
    resume(){if(startedAt===null)startedAt=now();},
    pause(){accumulated=elapsed();startedAt=null;},
  };
}

export function formatCleanupTime(milliseconds){
  const seconds=Math.floor(milliseconds/1000);
  return [Math.floor(seconds/60),seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
}

const fibers=[0,.35,-.52,.24,-.16,.64,-.4,.11,-.64,.45,-.18,.56,-.36,.18,-.25,0];
export function tearEdge(paper,v){
  const remainder=1-paper.progress;
  if(paper.residue||remainder===1||remainder===0)return remainder;
  const sample=Math.max(0,Math.min(fibers.length-1,v*(fibers.length-1)));
  const index=Math.floor(sample);
  const offset=fibers[index]+((fibers[index+1]??0)-fibers[index])*(sample-index);
  return Math.max(0,Math.min(1,remainder+offset*.072*Math.min(1,paper.progress*8,remainder*8)));
}

export function paperAt(layers,x,y){
  for(let index=layers.length-1;index>=0;index--){
    const paper=layers[index];
    if(paper.progress>=1)continue;
    const radians=paper.angle*Math.PI/180;
    const dx=x-paper.x,dy=y-paper.y;
    const u=(dx*Math.cos(radians)+dy*Math.sin(radians))/paper.width+.5;
    const v=(-dx*Math.sin(radians)+dy*Math.cos(radians))/paper.height+.5;
    const exposed=paper.side<0?1-u:u;
    if(exposed>=0&&exposed<=tearEdge(paper,v)&&v>=0&&v<=1&&(!paper.opaque||paper.opaque(u,v)))return paper;
  }
  return undefined;
}

export function peelProgress(paper,startingProgress,start,current){
  const distance=Math.hypot(current.x-start.x,current.y-start.y);
  const requiredDistance=Math.max(paper.width,paper.height)*(paper.residue ? .55 : .73);
  return Math.max(paper.progress,Math.min(1,startingProgress+distance/requiredDistance));
}
