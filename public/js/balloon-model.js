export const BALLOON_COUNT=10;
export const INFLATE_DURATION=5000;
export const SPAWN_INTERVAL_MIN=400;
export const SPAWN_INTERVAL_MAX=800;
export const BURST_DURATION=800;
export const SHRINK_DURATION=600;
export const MAX_BALLOON_WIDTH_RATIO=1.2;
export const MAX_BALLOON_HEIGHT_RATIO=.8;
export const PALETTE=['#f799bc','#c4a5f4','#ffe27b','#b7e697','#76c5f3','#ffab91','#cab1f5','#ffb9d3','#83dacf','#ffe995'];
const slots=[
  [.61,.195,.235,-13],[.26,.239,.151,10],[.831,.321,.171,8],[.114,.361,.156,11],
  [.476,.459,.185,-9],[.225,.538,.177,12],[.75,.523,.153,10],
  [.466,.657,.158,11],[.817,.687,.185,11],[.144,.763,.175,-12]
];
const order=[4,1,5,0,3,2,8,6,7,9];
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
export function createBalloons(random=Math.random){
  let entry=0;
  return order.map(id=>{
    const [x,y,size,angle]=slots[id];
    const balloon={id,x,y,size,angle,entry,phase:random()*Math.PI*2,popped:false};
    entry+=SPAWN_INTERVAL_MIN+random()*(SPAWN_INTERVAL_MAX-SPAWN_INTERVAL_MIN);
    return balloon;
  });
}
export function floating(balloon,time,w,h,{ready=false,reduced=false}={}){
  const arrival=ready?1:clamp((time-balloon.entry)/1660,0,1);
  const phase=balloon.phase+time*(.0014+balloon.id*.00004);
  const size=balloon.size*w;
  return {
    x:w*balloon.x+(reduced?0:Math.sin(phase)*5),
    y:mix(h+size,h*balloon.y,1-(1-arrival)**3)+(reduced?0:Math.cos(phase)*6),
    w:size,h:size*1.13,angle:balloon.angle+(reduced?0:Math.sin(phase)*3),
    opacity:ready?1:clamp(arrival*5,0,1),phase:reduced?0:phase
  };
}
export function inflated(from,elapsed,w,h,reduced=false){
  const t=clamp(elapsed/INFLATE_DURATION,0,1);
  const growth=1-(1-t)**1.55;
  const center=smooth(clamp(t*2,0,1));
  const finalW=Math.min(w*MAX_BALLOON_WIDTH_RATIO,h*.73);
  const finalH=Math.min(h*MAX_BALLOON_HEIGHT_RATIO,finalW*1.34);
  const tension=reduced?0:Math.sin(elapsed*.044)*Math.max(0,t-.78)*17;
  return {
    x:mix(from.x,w*.5,center)+tension,y:mix(from.y,h*.475,center),
    w:mix(from.w,finalW,growth),h:mix(from.h,finalH,growth),
    angle:mix(from.angle,0,center)+tension*.38,opacity:1,phase:from.phase+t
  };
}
export function shrinking(from,to,elapsed){
  const t=clamp(elapsed/SHRINK_DURATION,0,1),ease=1-(1-t)**3*Math.cos(t*4);
  return {...to,x:mix(from.x,to.x,ease),y:mix(from.y,to.y,ease),
    w:mix(from.w,to.w,ease),h:mix(from.h,to.h,ease),angle:mix(from.angle,to.angle,ease)};
}
export function containsBalloon(shape,x,y){
  const a=shape.angle*Math.PI/180,dx=x-shape.x,dy=y-shape.y;
  return ((dx*Math.cos(a)+dy*Math.sin(a))/(shape.w*.51))**2+
    ((dy*Math.cos(a)-dx*Math.sin(a))/(shape.h*.51))**2<1.08;
}
