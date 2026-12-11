export const christmasNames=['金色五角星','彩色圣诞灯串','红色雪花球','金色花纹球','拐杖糖','蓝白雪花','圣诞铃铛','红色蝴蝶结','冬青与浆果','姜饼人','圣诞袜','礼物盒','小雪人','圣诞帽','圣诞花环','爱心挂件','旋纹糖果','圣诞小鼓','复古小灯笼','圣诞小天使'];
export const christmasQuote='愿所有美好，都在这个冬日被点亮。';
export const christmasAsset=name=>'/assets/christmas/'+name;
export const ornamentSource=index=>christmasAsset('ornament-'+String(index+1).padStart(2,'0')+'.webp');
export const christmasTree={x:.155,y:.19,width:.69,height:.66};
const treeAspect=524/649;
export function christmasFit(width,height){
  const fittedWidth=Math.min(christmasTree.width*width,christmasTree.height*height*treeAspect);
  const fittedHeight=fittedWidth/treeAspect;
  return {sx:fittedWidth/(christmasTree.width*width),sy:fittedHeight/(christmasTree.height*height)};
}
export const christmasLimit=80;
export const ornamentSize=11.5;

export function validChristmasArt(art){
  if(!art||art.version!==1||typeof art.lit!=='boolean'||!Array.isArray(art.pieces)||art.pieces.length>christmasLimit)return false;
  const ids=new Set();
  const within=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
  return art.pieces.every(p=>{
    if(!p||typeof p.id!=='string'||!/^o[0-9a-z]{1,12}$/.test(p.id)||ids.has(p.id)
      ||!Number.isInteger(p.item)||!within(p.item,0,christmasNames.length-1)
      ||!within(p.x,0,1)||!within(p.y,0,1)||!within(p.scale,.4,2)||!within(p.angle,-Math.PI,Math.PI))return false;
    ids.add(p.id);return true;
  });
}
export function onChristmasTree(x,y){
  const row=(y-christmasTree.y)/christmasTree.height;
  if(row<-.065||row>.88)return false;
  const halfWidth=.045+Math.max(0,row)*.325;
  return Math.abs(x-.5)<=halfWidth;
}
export const holidayBulbs=Array.from({length:29},(_,i)=>{
  const row=i<12?0:i<22?1:2;
  const n=[12,10,7][row],j=i-[0,12,22][row];
  const u=j/(n-1), half=[.245,.185,.112][row];
  return {x:.5-half+u*half*2,y:[.674,.52,.365][row]+.042*Math.sin(u*Math.PI),color:['#ffda72','#ffe8a2','#ff9c77','#a9ecba'][i%4]};
});
