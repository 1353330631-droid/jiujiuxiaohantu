export const COOKIE_LIMIT=6;
export const BAKE_SECONDS=10;
export const FROSTING=['#fff4dc','#ed9aa7','#9ebca3','#e2b064','#a797c7','#986851'];
export const TOPPINGS=['巧克力豆','彩色糖粒','草莓酱','蓝莓','坚果碎','小糖珠','白色糖霜','彩色糖霜'];
export const INGREDIENTS=['面粉','鸡蛋','黄油','白糖'];
export const MOLDS=['爱心','星星','小熊','兔子','花朵','圆形'];
export const clampCookie=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const tau=2*Math.PI;
export const roundDough=()=>Array.from({length:64},(_,i)=>{
 const a=i*tau/64,r=1+Math.sin(a*3)*.027;
 return [Math.cos(a)*r,Math.sin(a)*r*.90];
});
export function containsPoint(path,x,y){
 let inside=false;
 for(let i=0,j=path.length-1;i<path.length;j=i++){
  const [ax,ay]=path[i],[bx,by]=path[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside;
}
export function polygonArea(points){
 return Math.abs(points.reduce((total,[x,y],i)=>{
  const [nx,ny]=points[(i+1)%points.length];return total+x*ny-y*nx;
 },0))/2;
}
export function grabDough(path,x,y){
 // Keep the actual vertices, inserting samples only on long edges before a pull.
 const outline=path.flatMap(([px,py],i)=>{
  const [nx,ny]=path[(i+1)%path.length];
  const n=Math.ceil(Math.hypot(nx-px,ny-py)/.11)||1;
  return Array.from({length:n},(_,j)=>[px+(nx-px)*j/n,py+(ny-py)*j/n]);
 });
 const source=outline.length<=120?outline:path;
 let edge=0,min=Infinity;
 for(let i=0;i<source.length;i++){
  const d=Math.hypot(source[i][0]-x,source[i][1]-y);
  if(d<min){edge=i;min=d;}
 }
 const length=[0];let perimeter=0;
 for(let j=0;j<source.length;j++){
  const [ax,ay]=source[(edge+j)%source.length],[bx,by]=source[(edge+j+1)%source.length];
  perimeter+=Math.hypot(bx-ax,by-ay);length.push(perimeter);
 }
 return {source,edge,min,weights:length.slice(0,-1).map(d=>{
  const arc=Math.min(d,perimeter-d);
  return arc>.61?0:(1-(arc/.61)**2)**2;
 })};
}
export function pullDough(grab,dx,dy,bounds=[-1.65,1.65,-1.7,1.7]){
 const [l,r,t,b]=bounds;
 return grab.source.map(([x,y],i)=>{
  const weight=grab.weights[(i-grab.edge+grab.source.length)%grab.source.length];
  return [clampCookie(x+dx*weight,l,r),clampCookie(y+dy*weight,t,b)];
 });
}
export function rollDough(path,dx,dy,atX,atY){
 const distance=Math.hypot(dx,dy),ux=dx/distance,uy=dy/distance,strength=Math.min(.092,distance*.003);
 return path.map(([x,y])=>{
  const parallel=x*ux+y*uy;
  const local=.3+.7*Math.exp(-((x-atX)**2+(y-atY)**2));
  return [clampCookie(x+ux*parallel*strength*local,-1.55,1.55),
   clampCookie(y+uy*parallel*strength*local,-1.55,1.55)];
 });
}
export function moldOutline(index){
 if(index===0)return Array.from({length:64},(_,i)=>{
  const a=i*tau/64;
  return [16*Math.sin(a)**3/19,-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/19-.12];
 });
 if(index===1)return Array.from({length:10},(_,i)=>{
  const a=i*Math.PI/5-Math.PI/2,r=i%2?.47:.99;return [Math.cos(a)*r,Math.sin(a)*r];
 });
 if(index===2||index===3){
  // The radial silhouettes keep both ears connected to the dough.
  return Array.from({length:64},(_,i)=>{
   const a=i*tau/64;
   const tip=index===2?.32:.69,spread=index===2?.23:.155;
   const ears=Math.exp(-(((a-4.21)/spread)**2))+Math.exp(-(((a-5.21)/spread)**2));
   const r=.72+tip*ears;return [Math.cos(a)*r,Math.sin(a)*r+(index===3?.17:.05)];
  });
 }
 return Array.from({length:64},(_,i)=>{
  const a=i*tau/64,r=index===4?.79+.18*Math.cos(a*5):.92;return [Math.cos(a)*r,Math.sin(a)*r];
 });
}
export function cutOutline(trace,dough){
 if(trace.length<9||Math.hypot(trace[0][0]-trace.at(-1)[0],trace[0][1]-trace.at(-1)[1])>.29)return null;
 const path=trace.filter((_,i)=>i%Math.max(1,Math.ceil(trace.length/112))===0);
 if(polygonArea(path)<.085||path.some(([x,y])=>!containsPoint(dough,x,y)))return null;
 return path;
}
export function biteCount(cookie){
 return Math.round(clampCookie(polygonArea(cookie.path)*cookie.scale**2*.80+2.1,3,6));
}
const inRange=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export function checkedCookies(values){
 if(!Array.isArray(values)||values.length<1||values.length>COOKIE_LIMIT)return null;
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(n=>inRange(n,-1.8,1.8));
 const valid=values.every((item,i)=>item&&item.id===i&&inRange(item.scale,.45,1.6)
  &&inRange(item.thickness,.18,1.3)&&inRange(item.rotation,-Math.PI,Math.PI)
  &&Array.isArray(item.path)&&item.path.length>=8&&item.path.length<=120&&item.path.every(point)&&polygonArea(item.path)>.04
  &&Array.isArray(item.decor)&&item.decor.length<=220&&item.decor.every(mark=>mark
   &&Number.isInteger(mark.kind)&&inRange(mark.kind,0,7)&&Number.isInteger(mark.color)&&inRange(mark.color,0,5)
   &&inRange(mark.size,.018,.19)&&Array.isArray(mark.points)&&mark.points.length<=52&&mark.points.length>0&&mark.points.every(point)));
 if(!valid||values.some(item=>item.decor.reduce((count,mark)=>count+mark.points.length,0)>1350))return null;
 const tidy=p=>p.map(n=>Math.round(n*1000)/1000);
 return values.map(({id,scale,thickness,rotation,path,decor})=>({id,scale,thickness,rotation,path:path.map(tidy),baked:true,
  decor:decor.map(({kind,color,size,points})=>({kind,color,size,points:points.map(tidy)}))}));
}
