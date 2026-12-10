import {drawStrokes} from './art.js';

export const paintColors = [
  ['朱红','#dc7567'],['砖红','#af4648'],['樱粉','#dfa2b6'],['蜜桃','#f2b6a0'],['橙色','#ee9b65'],['杏色','#f0a272'],
  ['金黄','#efcd71'],['奶油黄','#f8e5a9'],['橄榄绿','#9ba358'],['嫩绿','#a9c489'],['绿色','#89ab7b'],['松绿','#507760'],
  ['青色','#80b5b0'],['湖蓝','#609faa'],['天蓝','#8db9d2'],['靛蓝','#5678aa'],['薰衣草','#aa98ca'],['莓紫','#80658f'],
  ['棕色','#a67d61'],['咖啡色','#7e5848'],['黑色','#35433b'],['暖灰','#9c9c9c'],['珍珠白','#fff5dd'],['白色','#ffffff'],
];
export const brushWidths = [3,8,16,24,36,52,68];

export function paintBucket(layer,base,point,color,composite) {
  const {width,height}=base;
  composite.clearRect(0,0,width,height);
  composite.drawImage(base,0,0);
  composite.drawImage(layer.canvas,0,0);
  const pixels=composite.getImageData(0,0,width,height).data;
  const x=Math.min(width-1,Math.max(0,Math.floor(point[0])));
  const y=Math.min(height-1,Math.max(0,Math.floor(point[1])));
  const start=y*width+x;
  const [r,g,b]=pixels.subarray(start*4,start*4+3);
  const chosen=[1,3,5].map(index=>Number.parseInt(color.slice(index,index+2),16));
  if(r===chosen[0]&&g===chosen[1]&&b===chosen[2])return false;

  const visited=new Uint8Array(width*height);
  const queue=new Int32Array(width*height);
  let tail=1;
  queue[0]=start;visited[start]=1;
  function check(position) {
    if(visited[position])return;
    visited[position]=1;
    const offset=position*4;
    if(Math.max(Math.abs(pixels[offset]-r),Math.abs(pixels[offset+1]-g),Math.abs(pixels[offset+2]-b))<=23)queue[tail++]=position;
  }
  for(let head=0;head<tail;head++){
    const current=queue[head],column=current%width,row=Math.floor(current/width);
    if(column===0||column===width-1||row===0||row===height-1)return false;
    check(current-1);check(current+1);check(current-width);check(current+width);
  }
  if(tail<12)return false;

  const output=layer.getImageData(0,0,width,height);
  for(let i=0;i<tail;i++){
    const j=queue[i]*4;
    output.data[j]=chosen[0];output.data[j+1]=chosen[1];output.data[j+2]=chosen[2];output.data[j+3]=255;
  }
  layer.putImageData(output,0,0);
  return true;
}

export function paintLayers(layer,base,operations,composite) {
  layer.clearRect(0,0,base.width,base.height);
  for(const item of operations){
    if(item.kind==='fill')paintBucket(layer,base,item.point,item.color,composite);
    else drawStrokes(layer,[item]);
  }
}
