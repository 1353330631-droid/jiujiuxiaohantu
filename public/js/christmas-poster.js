import {christmasAsset,ornamentSource,christmasTree,holidayBulbs,christmasQuote,ornamentSize,christmasFit} from './christmas-design.js';

const imageCache=new Map();
function imageFor(url){
  if(!imageCache.has(url)){
    const img=new Image();
    const loading=new Promise((resolve,reject)=>{
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(new Error('圣诞素材加载失败，请重试。'));
      img.src=url;
    });
    loading.catch(()=>imageCache.delete(url));
    imageCache.set(url,loading);
  }
  return imageCache.get(url);
}
function light(ctx,x,y,size,color){
  const glow=ctx.createRadialGradient(x,y,0,x,y,size);
  glow.addColorStop(0,'#fff9d8');
  glow.addColorStop(.22,color);
  glow.addColorStop(1,'#ffdf7800');
  ctx.fillStyle=glow;ctx.fillRect(x-size,y-size,size*2,size*2);
}
export async function christmasPoster(art){
  const width=1080,height=1920;
  const node=document.createElement('canvas');node.width=width;node.height=height;
  const ctx=node.getContext('2d');
  const [room,tree,...ornaments]=await Promise.all([imageFor(christmasAsset('room.webp')),imageFor(christmasAsset('tree.webp')),...art.pieces.map(p=>imageFor(ornamentSource(p.item)))]);
  await document.fonts.ready;
  ctx.drawImage(room,0,0,width,height);
  const t=christmasTree;
  const halo=ctx.createRadialGradient(width*.5,height*.48,0,width*.5,height*.48,width*.56);
  halo.addColorStop(0,'#ffea9ab0');halo.addColorStop(1,'#ffcf5300');ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
  const {sx,sy}=christmasFit(width,height);
  const xFor=x=>(.5+(x-.5)*sx)*width,yFor=y=>(.52+(y-.52)*sy)*height;
  ctx.drawImage(tree,xFor(t.x),yFor(t.y),t.width*width*sx,t.height*height*sy);
  art.pieces.forEach((p,i)=>{
    const size=width*ornamentSize*p.scale/100;
    ctx.save();ctx.translate(xFor(p.x),yFor(p.y));ctx.rotate(p.angle);
    ctx.drawImage(ornaments[i],-size/2,-size/2,size,size);
    if(p.item===1)for(let j=0;j<5;j++)light(ctx,size*(j-2)*.155,size*(j===0||j===4?-.07:.03),size*.14,'#ffe16c');
    if(p.item===0&&p.y<.37)light(ctx,0,0,size*.57,'#ffd568');
    ctx.restore();
  });
  if(!art.pieces.some(p=>p.item===1)){
    ctx.strokeStyle='#a9ad62';ctx.lineWidth=3;
    for(const row of [holidayBulbs.slice(0,12),holidayBulbs.slice(12,22),holidayBulbs.slice(22)]){
      ctx.beginPath();row.forEach(({x,y},i)=>i?ctx.lineTo(xFor(x),yFor(y)):ctx.moveTo(xFor(x),yFor(y)));ctx.stroke();
    }
    for(const {x,y,color} of holidayBulbs)light(ctx,xFor(x),yFor(y),28,color);
  }
  if(!art.pieces.some(p=>p.item===0&&p.y<.37))light(ctx,xFor(.5),yFor(.195),90,'#ffdd7c');
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const title=(text,y,size)=>{
    ctx.font=`900 ${size}px "Christmas Display","Spring Sans",sans-serif`;ctx.fillStyle='#b73d2e';ctx.strokeStyle='#fff3d4';ctx.lineWidth=size*.14;
    ctx.strokeText(text,width/2,y);ctx.fillText(text,width/2,y);
  };
  title('圣诞快乐',171,118);
  title('开心过圣诞',309,54);
  ctx.fillStyle='#fff1d9';ctx.beginPath();ctx.roundRect(100,1660,880,151,49);ctx.fill();
  ctx.fillStyle='#8e3a27';ctx.font='800 43px "Spring Sans",sans-serif';ctx.fillText(christmasQuote,width/2,1710);
  ctx.font='600 29px "Spring Sans",sans-serif';ctx.fillText('九九消寒，光明加载中',width/2,1771);
  return node;
}
